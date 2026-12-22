---@class BiaWelcome
-- Welcome / leave notices, rotating announcements + feature tips (extra plugin).
-- Settings: mod.db welcome_<key>; each client draws the line.  cc:hud-not-chat
BiaWelcome = class 'BiaWelcome'

local m_BiaManager = require('BiaManager')
local m_BiaLog = require('BiaLog')

-- key -> { kind, default, min, max, step }
local SETTINGS = {
	join = { kind = 'bool', def = true }, -- welcome line for the player + join notice
	leave = { kind = 'bool', def = true }, -- leave notice for everyone
	rotating = { kind = 'bool', def = true }, -- rotating announcements
	interval = { kind = 'num', def = 180, min = 30, max = 1800, step = 30 }
}

-- rotation counter: ticks even with the plugin off (feature tips are each
-- player's own switch); each client picks its line  cc:tips
local ANNOUNCEMENT_WRAP = 1000000

function BiaWelcome:__init()
	self.m_Enabled = false
	self.m_EnabledLoaded = false
	self.m_Values = nil
	self.m_NextAt = nil
	self.m_Index = 0
	-- names we saw authenticate: a bot never does, and BiaManager forgets a
	-- player as soon as Player:Left fires, so keep our own copy for the notice
	self.m_Known = {}
	-- names already welcomed THIS SESSION.
	self.m_Welcomed = {}
	self.m_Pending = {}

	-- hot reload: whoever is already playing has been welcomed before
	for _, l_Player in pairs(PlayerManager:GetPlayers()) do
		if l_Player.name ~= nil then
			self.m_Welcomed[l_Player.name] = true
		end
	end

	Events:Subscribe('Player:Authenticated', self, self.OnPlayerAuthenticated)
	Events:Subscribe('Player:Left', self, self.OnPlayerLeft)
	Events:Subscribe('Player:EnteredLevel', self, self.OnPlayerEnteredLevel)
	Events:Subscribe('Level:Loaded', self, self.OnLevelLoaded)
	Events:Subscribe('Engine:Update', self, self.OnEngineUpdate)

	NetEvents:Subscribe('BiaGetWelcomeSettings', self, self.OnGetWelcomeSettings)
	NetEvents:Subscribe('BiaSetWelcomeEnabled', self, self.OnSetWelcomeEnabled)
	NetEvents:Subscribe('BiaSetWelcomeValue', self, self.OnSetWelcomeValue)
end

-- ============================================================================
-- settings
-- ============================================================================

function BiaWelcome:Enabled()
	if not self.m_EnabledLoaded then
		self.m_EnabledLoaded = true

		-- off until an admin switches it on
		if m_BiaManager:GetSetting('welcome_enabled') == '1' then
			self.m_Enabled = true
		end
	end

	return self.m_Enabled == true
end

function BiaWelcome:Clamp(p_Def, p_Value)
	local s_Value = tonumber(p_Value) or p_Def.def

	if p_Def.min ~= nil and s_Value < p_Def.min then
		s_Value = p_Def.min
	end

	if p_Def.max ~= nil and s_Value > p_Def.max then
		s_Value = p_Def.max
	end

	return s_Value
end

function BiaWelcome:LoadValues()
	if self.m_Values ~= nil then
		return
	end

	self.m_Values = {}

	for l_Key, l_Def in pairs(SETTINGS) do
		local s_Saved = m_BiaManager:GetSetting('welcome_' .. l_Key)
		local s_Value = l_Def.def

		if l_Def.kind == 'bool' then
			if s_Saved == '1' then
				s_Value = true
			elseif s_Saved == '0' then
				s_Value = false
			end
		elseif s_Saved ~= nil then
			s_Value = self:Clamp(l_Def, tonumber(s_Saved))
		end

		self.m_Values[l_Key] = s_Value
	end
end

function BiaWelcome:GetValue(p_Key)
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

function BiaWelcome:Payload()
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

-- ============================================================================
-- broadcast
-- ============================================================================

function BiaWelcome:Feed(p_Payload)
	local s_Ok, s_Err = pcall(function()
		NetEvents:Broadcast('BiaWelcomeFeed', p_Payload)
	end)

	if not s_Ok then
		m_BiaLog:Error('BIAWELCOME', 'BIA - WELCOME - broadcast failed: ' .. tostring(s_Err))
	end
end

-- ============================================================================
-- events
-- ============================================================================

function BiaWelcome:OnPlayerAuthenticated(p_Player)
	if p_Player == nil or p_Player.name == nil then
		return
	end

	local s_Name = p_Player.name
	self.m_Known[s_Name] = true

	-- Player:Authenticated fires before the client UI exists, so the actual
	-- welcome waits for Player:EnteredLevel. This deadline is the fallback
	-- in case that event never arrives.
	self.m_Pending[s_Name] = SharedUtils:GetTime() + 12
end

-- Player:EnteredLevel(player): the client is in the level and its UI is up
function BiaWelcome:OnPlayerEnteredLevel(p_Player)
	self:Welcome(p_Player)
end

-- sends the welcome to the player (once per level) and the join notice
function BiaWelcome:Welcome(p_Player)
	if p_Player == nil or p_Player.name == nil then
		return
	end

	local s_Name = p_Player.name

	if self.m_Welcomed[s_Name] == true then
		return
	end

	self.m_Welcomed[s_Name] = true
	self.m_Pending[s_Name] = nil

	if not self:Enabled() or not self:GetValue('join') then
		return
	end

	if not m_BiaManager:IsRealPlayer(p_Player) then
		return
	end

	NetEvents:SendTo('BiaWelcomeFeed', p_Player, { kind = 'welcome', name = s_Name })
	self:Feed({ kind = 'join', name = s_Name })
end

function BiaWelcome:OnPlayerLeft(p_Player)
	if p_Player == nil or p_Player.name == nil then
		return
	end

	local s_Name = p_Player.name
	self.m_Pending[s_Name] = nil
	self.m_Welcomed[s_Name] = nil

	if self.m_Known[s_Name] ~= true then
		-- player joined before the mod loaded (or it is a bot): stay quiet
		return
	end

	self.m_Known[s_Name] = nil

	if not self:Enabled() or not self:GetValue('leave') then
		return
	end

	self:Feed({ kind = 'leave', name = s_Name })
end

function BiaWelcome:OnLevelLoaded(p_LevelName, p_GameMode, p_Round, p_RoundsPerMap)
	self.m_NextAt = nil
	-- m_Welcomed is NOT cleared: Player:EnteredLevel fires on every map, and
	-- a player who was here last level must not get the welcome again
	self.m_Pending = {}
end

function BiaWelcome:OnEngineUpdate(p_DeltaTime, p_SimulationDeltaTime)
	local s_Now = SharedUtils:GetTime()

	-- fallback welcome for players whose EnteredLevel never arrived
	for l_Name, l_At in pairs(self.m_Pending) do
		if s_Now >= l_At then
			self.m_Pending[l_Name] = nil

			local l_Player = PlayerManager:GetPlayerByName(l_Name)

			if l_Player ~= nil then
				self:Welcome(l_Player)
			end
		end
	end

	if self.m_NextAt == nil then
		self.m_NextAt = s_Now + self:GetValue('interval')
		return
	end

	if s_Now < self.m_NextAt then
		return
	end

	self.m_NextAt = s_Now + self:GetValue('interval')
	self.m_Index = self.m_Index % ANNOUNCEMENT_WRAP + 1
	self:Feed({ kind = 'announce', n = self.m_Index, general = self:Enabled() and self:GetValue('rotating') == true })
end

-- ============================================================================
-- WebUI API (admin only)
-- ============================================================================

function BiaWelcome:Allowed(p_Player)
	if p_Player == nil or p_Player.name == nil then
		return false
	end

	return m_BiaManager:IsAllowed(p_Player.name, 'map')
end

function BiaWelcome:OnGetWelcomeSettings(p_Player)
	if not self:Allowed(p_Player) then
		return
	end

	NetEvents:SendTo('BiaWelcomeSettings', p_Player, self:Payload())
end

function BiaWelcome:OnSetWelcomeEnabled(p_Player, p_Payload)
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
	m_BiaManager:SetSetting('welcome_enabled', s_On and '1' or '0')
	local s_By = p_Player.name
	m_BiaManager:LogLater('welcome_enabled', s_By, function()
		return s_By .. (self:Enabled() and ' enabled' or ' disabled') .. ' welcome messages'
	end)

	NetEvents:SendTo('BiaWelcomeSettings', p_Player, self:Payload())
end

function BiaWelcome:OnSetWelcomeValue(p_Player, p_Payload)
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
		m_BiaManager:SetSetting('welcome_' .. s_Data.key, s_On and '1' or '0')
	else
		self.m_Values[s_Data.key] = self:Clamp(s_Def, s_Data.value)
		m_BiaManager:SetSetting('welcome_' .. s_Data.key, tostring(self.m_Values[s_Data.key]))
	end

	local s_By = p_Player.name
	local s_Key = s_Data.key
	m_BiaManager:LogLater('welcome_' .. s_Key, s_By, function()
		return s_By .. ' set welcome ' .. s_Key .. ' to ' .. tostring(self:GetValue(s_Key))
	end)

	NetEvents:SendTo('BiaWelcomeSettings', p_Player, self:Payload())
end

return BiaWelcome()