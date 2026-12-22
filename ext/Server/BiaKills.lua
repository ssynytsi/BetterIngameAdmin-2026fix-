---@class BiaKills
-- Kill announcements (ProCon "Server Kills" port). Settings: mod.db kills_<key>,
-- page Extra plugins -> Broadcast. Each client draws the line.  cc:hud-not-chat
BiaKills = class 'BiaKills'

local m_BiaManager = require('BiaManager')
local m_BiaLog = require('BiaLog')

-- key -> { kind, default, min, max, step } (min/max/step only for numbers)
local SETTINGS = {
	first_blood = { kind = 'bool', def = true },
	kill_streak_start = { kind = 'num', def = 5, min = 2, max = 50, step = 1 },
	kill_streak_interval = { kind = 'num', def = 5, min = 1, max = 50, step = 1 },
	kill_streak_end = { kind = 'num', def = 10, min = 2, max = 100, step = 1 },
	death_streak_start = { kind = 'num', def = 5, min = 2, max = 50, step = 1 },
	death_streak_interval = { kind = 'num', def = 5, min = 1, max = 50, step = 1 },
	death_streak_end = { kind = 'num', def = 10, min = 2, max = 100, step = 1 },
	multikill_window = { kind = 'num', def = 3, min = 1, max = 10, step = 0.5 },
	bots = { kind = 'bool', def = true }, -- announce kills whose victim is a bot
	special = { kind = 'bool', def = true }, -- knife / defib / repair tool / road kill
	headshot = { kind = 'bool', def = false }, -- independent of 'special'
	big = { kind = 'bool', def = true }, -- first blood / big streaks use the huge banner
	rate_limit = { kind = 'num', def = 1, min = 0, max = 5, step = 0.5 }
}

-- ============================================================================
-- State
-- ============================================================================

function BiaKills:__init()
	self.m_Enabled = false
	self.m_EnabledLoaded = false
	self.m_Values = nil
	self:ResetRoundState()

	Events:Subscribe('Player:Killed', self, self.OnPlayerKilled)
	Events:Subscribe('Server:RoundOver', self, self.OnRoundOver)
	Events:Subscribe('Server:RoundReset', self, self.OnRoundReset)
	Events:Subscribe('Level:Loaded', self, self.OnLevelLoaded)
	Events:Subscribe('Player:Left', self, self.OnPlayerLeft)

	NetEvents:Subscribe('BiaGetKillSettings', self, self.OnGetKillSettings)
	NetEvents:Subscribe('BiaSetKillsEnabled', self, self.OnSetKillsEnabled)
	NetEvents:Subscribe('BiaSetKillValue', self, self.OnSetKillValue)
	NetEvents:Subscribe('BiaResetKillSettings', self, self.OnResetKillSettings)
end

function BiaKills:ResetRoundState()
	self.m_FirstBlood = false
	self.m_KillStreak = {}
	self.m_DeathStreak = {}
	self.m_Multikill = {}
	self.m_LastAnnounce = 0
end

-- The module loads before the database is guaranteed to be open, so both the
-- switch and the values are read on first use (or when the page asks for them).
function BiaKills:Enabled()
	if not self.m_EnabledLoaded then
		self.m_EnabledLoaded = true

		if m_BiaManager:GetSetting('kills_enabled') == '1' then
			self.m_Enabled = true
		end
	end

	return self.m_Enabled == true
end

function BiaKills:LoadValues()
	if self.m_Values ~= nil then
		return
	end

	self.m_Values = {}

	for l_Key, l_Def in pairs(SETTINGS) do
		local s_Saved = m_BiaManager:GetSetting('kills_' .. l_Key)
		local s_Value = l_Def.def

		if l_Def.kind == 'bool' then
			if s_Saved == '1' then
				s_Value = true
			elseif s_Saved == '0' then
				s_Value = false
			end
		elseif s_Saved ~= nil then
			local s_Num = tonumber(s_Saved)

			if s_Num ~= nil then
				s_Value = self:Clamp(l_Def, s_Num)
			end
		end

		self.m_Values[l_Key] = s_Value
	end
end

function BiaKills:Clamp(p_Def, p_Value)
	local s_Value = tonumber(p_Value) or p_Def.def

	if p_Def.min ~= nil and s_Value < p_Def.min then
		s_Value = p_Def.min
	end

	if p_Def.max ~= nil and s_Value > p_Def.max then
		s_Value = p_Def.max
	end

	if p_Def.step ~= nil and p_Def.step < 1 then
		s_Value = math.floor(s_Value / p_Def.step + 0.5) * p_Def.step
	end

	return s_Value
end

function BiaKills:GetValue(p_Key)
	self:LoadValues()
	local s_Def = SETTINGS[p_Key]

	if s_Def == nil then
		return false
	end

	local s_Value = self.m_Values[p_Key]

	if s_Value == nil then
		return s_Def.def
	end

	return s_Value
end

-- Bots are not recognised by their name: BiaManager records everyone who really
-- authenticated (Player:Authenticated) and a bot never does, so that registry
-- is the only reliable test.
function BiaKills:IsReal(p_Player)
	if p_Player == nil then
		return false
	end

	return m_BiaManager:IsRealPlayer(p_Player) == true
end

-- ============================================================================
-- Broadcast (structured: every client renders it in its own language)
-- ============================================================================

function BiaKills:Feed(p_Kind, p_Tags)
	local s_Now = SharedUtils:GetTime()

	if s_Now - self.m_LastAnnounce < self:GetValue('rate_limit') then
		return
	end

	self.m_LastAnnounce = s_Now

	local s_Big = false

	if self:GetValue('big') then
		if p_Kind == 'first_blood' or p_Kind == 'kill_streak_end' then
			s_Big = true
		elseif p_Kind == 'kill_streak' and (p_Tags.n or 0) >= 10 then
			s_Big = true
		end
	end

	local s_Ok, s_Err = pcall(function()
		NetEvents:Broadcast('BiaKillFeed', {
			kind = p_Kind,
			name = p_Tags.name or p_Tags.killer or p_Tags.victim or '',
			killer = p_Tags.killer or '',
			victim = p_Tags.victim or '',
			n = math.floor(tonumber(p_Tags.n) or 0),
			big = s_Big and 1 or 0
		})
	end)

	if not s_Ok then
		m_BiaLog:Error('BIAKILLS', 'BIA - KILLS - feed failed: ' .. tostring(s_Err))
	end
end

-- ============================================================================
-- Kill event
-- ============================================================================

-- Player:Killed(player, inflictor, position, weapon, isRoadKill, isHeadShot,
--               wasVictimInReviveState, info)
--   player     = the player who died
--   inflictor  = the killer, nil for suicides / world damage
function BiaKills:OnPlayerKilled(p_Victim, p_Inflictor, p_Position, p_Weapon, p_RoadKill, p_HeadShot, p_ReviveState, p_Info)
	if not self:Enabled() then
		return
	end

	-- one bad event must never spam the console or break the round loop
	local s_Ok, s_Err = pcall(self.HandleKill, self, p_Victim, p_Inflictor, p_Position, p_Weapon, p_RoadKill, p_HeadShot, p_ReviveState, p_Info)

	if not s_Ok then
		self.m_ErrorCount = (self.m_ErrorCount or 0) + 1

		if self.m_ErrorCount <= 3 then
			m_BiaLog:Error('BIAKILLS', 'BIA - KILLS - handler error: ' .. tostring(s_Err))
		end
	end
end

-- State is counted first, for every kill (bots and humans alike), and only
-- then is it decided what gets ANNOUNCED.
function BiaKills:HandleKill(p_Victim, p_Inflictor, p_Position, p_Weapon, p_RoadKill, p_HeadShot, p_ReviveState, p_Info)
	if p_Victim == nil then
		return
	end

	local s_Victim = p_Victim.name

	if s_Victim == nil or s_Victim == '' then
		return
	end

	local s_Killer = nil

	if p_Inflictor ~= nil then
		s_Killer = p_Inflictor.name
	end

	if s_Killer == '' or s_Killer == s_Victim then
		s_Killer = nil -- suicide / world damage
	end

	-- a teamkill is not a kill: no first blood, no streak, no multikill.
	-- (In Squad Deathmatch every squad is its own team, so this still works.)
	local s_TeamKill = s_Killer ~= nil and p_Inflictor.teamId == p_Victim.teamId

	local s_KillerReal = s_Killer ~= nil and self:IsReal(p_Inflictor)
	local s_VictimReal = self:IsReal(p_Victim)
	local s_Now = SharedUtils:GetTime()

	-- 1. state ------------------------------------------------------------
	local s_VictimStreak = self.m_KillStreak[s_Victim] or 0
	local s_KillerDeaths = s_Killer ~= nil and (self.m_DeathStreak[s_Killer] or 0) or 0
	local s_Deaths = (self.m_DeathStreak[s_Victim] or 0) + 1

	self.m_KillStreak[s_Victim] = 0
	self.m_DeathStreak[s_Victim] = s_Deaths
	self.m_Multikill[s_Victim] = nil

	local s_Streak = 0
	local s_Multi = nil

	if s_Killer ~= nil and not s_TeamKill then
		s_Streak = (self.m_KillStreak[s_Killer] or 0) + 1
		self.m_KillStreak[s_Killer] = s_Streak
		self.m_DeathStreak[s_Killer] = 0

		s_Multi = self.m_Multikill[s_Killer]

		if s_Multi == nil or s_Now - s_Multi.at > self:GetValue('multikill_window') then
			s_Multi = { count = 0, at = s_Now }
			self.m_Multikill[s_Killer] = s_Multi
		end

		s_Multi.count = s_Multi.count + 1
		s_Multi.at = s_Now
	end

	-- 2. presentation -----------------------------------------------------
	-- a human on a death streak: announced whoever killed him (bots too)
	if s_VictimReal then
		local s_DStart = self:GetValue('death_streak_start')
		local s_DInterval = self:GetValue('death_streak_interval')

		if s_Deaths >= s_DStart and (s_Deaths - s_DStart) % s_DInterval == 0 then
			self:Feed('death_streak', { victim = s_Victim, name = s_Victim, n = s_Deaths })
		end
	end

	-- everything below is about a real player's kill
	if s_Killer == nil or s_TeamKill or not s_KillerReal then
		return
	end

	-- "Announce kills on bots" off: a bot victim is not worth a line
	if not s_VictimReal and not self:GetValue('bots') then
		return
	end

	local s_Tags = { killer = s_Killer, victim = s_Victim }

	-- first blood of the round (the yell banner is the important one)
	if self:GetValue('first_blood') and not self.m_FirstBlood then
		self.m_FirstBlood = true
		self:Feed('first_blood', s_Tags)
	end

	-- the victim was on a streak: announce who ended it
	if s_VictimStreak >= self:GetValue('kill_streak_end') then
		self:Feed('kill_streak_end', { killer = s_Killer, victim = s_Victim, name = s_Victim, n = s_VictimStreak })
	end

	-- the killer was on a death streak: announce that it is over
	if s_KillerDeaths >= self:GetValue('death_streak_end') then
		self:Feed('death_streak_end', { killer = s_Killer, name = s_Killer, n = s_KillerDeaths })
	end

	local s_Start = self:GetValue('kill_streak_start')
	local s_Interval = self:GetValue('kill_streak_interval')

	if s_Streak >= s_Start and (s_Streak - s_Start) % s_Interval == 0 then
		self:Feed('kill_streak', { killer = s_Killer, name = s_Killer, n = s_Streak })
	end

	-- special kills describe the same kill better than a generic line
	local s_Kind = nil

	if self:GetValue('special') then
		local s_Weapon = p_Weapon ~= nil and string.lower(tostring(p_Weapon)) or ''

		if p_RoadKill then
			s_Kind = 'roadkill'
		elseif p_Info ~= nil and DamageType ~= nil and p_Info.damageType == DamageType.Melee then
			s_Kind = 'knife'
		elseif string.find(s_Weapon, 'knife', 1, true) ~= nil or string.find(s_Weapon, 'melee', 1, true) ~= nil then
			s_Kind = 'knife'
		elseif string.find(s_Weapon, 'defib', 1, true) ~= nil then
			s_Kind = 'defib'
		elseif string.find(s_Weapon, 'repair', 1, true) ~= nil then
			s_Kind = 'repair'
		end
	end

	-- headshots have their own switch
	if s_Kind == nil and p_HeadShot and self:GetValue('headshot') then
		s_Kind = 'headshot'
	end

	if s_Kind ~= nil then
		self:Feed(s_Kind, s_Tags)
	end

	-- multikill: kills chained inside the configured window
	if s_Multi ~= nil and s_Multi.count >= 2 then
		self:Feed('multikill', { killer = s_Killer, name = s_Killer, n = s_Multi.count })
	end
end

-- ============================================================================
-- Round / player lifecycle
-- ============================================================================

function BiaKills:OnRoundOver(p_RoundTime, p_WinningTeam)
	self.m_FirstBlood = false
end

function BiaKills:OnRoundReset()
	self:ResetRoundState()
end

function BiaKills:OnLevelLoaded(p_LevelName, p_GameMode, p_Round, p_RoundsPerMap)
	self:ResetRoundState()
end

function BiaKills:OnPlayerLeft(p_Player)
	if p_Player == nil or p_Player.name == nil then
		return
	end

	local s_Name = p_Player.name
	self.m_KillStreak[s_Name] = nil
	self.m_DeathStreak[s_Name] = nil
	self.m_Multikill[s_Name] = nil
end

-- ============================================================================
-- WebUI API (admin only)
-- ============================================================================

function BiaKills:Payload()
	self:Enabled()
	self:LoadValues()

	local s_Rows = {}

	for l_Key, l_Def in pairs(SETTINGS) do
		s_Rows[#s_Rows + 1] = {
			key = l_Key,
			kind = l_Def.kind,
			value = self.m_Values[l_Key],
			def = l_Def.def,
			min = l_Def.min,
			max = l_Def.max,
			step = l_Def.step
		}
	end

	return { enabled = self.m_Enabled and 1 or 0, rows = s_Rows }
end

function BiaKills:Allowed(p_Player)
	if p_Player == nil or p_Player.name == nil then
		return false
	end

	return m_BiaManager:IsAllowed(p_Player.name, 'map')
end

function BiaKills:OnGetKillSettings(p_Player)
	if not self:Allowed(p_Player) then
		return
	end

	NetEvents:SendTo('BiaKillSettings', p_Player, self:Payload())
end

function BiaKills:OnSetKillsEnabled(p_Player, p_Payload)
	if not self:Allowed(p_Player) then
		return
	end

	self:Enabled()

	local s_Value = p_Payload

	if type(p_Payload) == 'string' then
		local s_Ok, s_Decoded = pcall(json.decode, p_Payload)

		if s_Ok then
			s_Value = s_Decoded
		end
	end

	local s_On = s_Value == true or s_Value == 1 or s_Value == '1' or s_Value == 'true'

	self.m_Enabled = s_On
	self.m_EnabledLoaded = true
	m_BiaManager:SetSetting('kills_enabled', s_On and '1' or '0')
	local s_By = p_Player.name
	m_BiaManager:LogLater('kills_enabled', s_By, function()
		return s_By .. (self:Enabled() and ' enabled' or ' disabled') .. ' kill announcements'
	end)

	if not s_On then
		self:ResetRoundState()
	end

	NetEvents:SendTo('BiaKillSettings', p_Player, self:Payload())
end

function BiaKills:OnSetKillValue(p_Player, p_Payload)
	if not self:Allowed(p_Player) then
		return
	end

	local s_Data = p_Payload

	if type(p_Payload) == 'string' then
		local s_Ok, s_Decoded = pcall(json.decode, p_Payload)

		if s_Ok then
			s_Data = s_Decoded
		end
	end

	if type(s_Data) ~= 'table' or s_Data.key == nil then
		return
	end

	local s_Def = SETTINGS[s_Data.key]

	if s_Def == nil then
		return
	end

	self:LoadValues()

	if s_Def.kind == 'bool' then
		local s_On = s_Data.value == true or s_Data.value == 1 or s_Data.value == '1'
		self.m_Values[s_Data.key] = s_On
		m_BiaManager:SetSetting('kills_' .. s_Data.key, s_On and '1' or '0')
	else
		self.m_Values[s_Data.key] = self:Clamp(s_Def, s_Data.value)
		m_BiaManager:SetSetting('kills_' .. s_Data.key, tostring(self.m_Values[s_Data.key]))
	end

	local s_By = p_Player.name
	local s_Key = s_Data.key
	m_BiaManager:LogLater('kills_' .. s_Key, s_By, function()
		return s_By .. ' set kill announcement ' .. s_Key .. ' to ' .. tostring(self:GetValue(s_Key))
	end)
	NetEvents:SendTo('BiaKillSettings', p_Player, self:Payload())
end

function BiaKills:OnResetKillSettings(p_Player)
	if not self:Allowed(p_Player) then
		return
	end

	self.m_Values = {}

	for l_Key, l_Def in pairs(SETTINGS) do
		self.m_Values[l_Key] = l_Def.def

		if l_Def.kind == 'bool' then
			m_BiaManager:SetSetting('kills_' .. l_Key, l_Def.def and '1' or '0')
		else
			m_BiaManager:SetSetting('kills_' .. l_Key, tostring(l_Def.def))
		end
	end

	m_BiaManager:Log(p_Player.name, p_Player.name .. ' reset the kill announcement settings')
	NetEvents:SendTo('BiaKillSettings', p_Player, self:Payload())
end

return BiaKills()