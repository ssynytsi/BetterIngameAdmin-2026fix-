---@class BiaTickets
BiaTickets = class 'BiaTickets'

-- ============================================================================
-- Per-game-mode ticket setting: one percentage per mode through
-- vars.gameModeCounter, written before the next level loads.  cc:tickets
-- ============================================================================

---@type BiaManager
local m_BiaManager = require('BiaManager')

-- Config ---------------------------------------------------------------------

-- key = engine game mode name, value = percentage for vars.gameModeCounter
local MODE_PERCENT = {
	ConquestLarge0 = 150,
	ConquestAssaultLarge0 = 150,
	ConquestSmall0 = 150,
	ConquestAssaultSmall0 = 150,
	ConquestAssaultSmall1 = 150,
	RushLarge0 = 125,
	SquadRush0 = 125,
	TeamDeathMatch0 = 125,
	TeamDeathMatchC0 = 125,
	SquadDeathMatch0 = 125,
	Domination0 = 125,
	Scavenger0 = 125,
	TankSuperiority0 = 125,
	AirSuperiority0 = 125,
	CaptureTheFlag0 = 100,
}

-- Modes that are not listed above keep this percentage (100 = game default).
local DEFAULT_PERCENT = 100

-- Seconds after Server:RoundOver before the counter is written (the round end
-- screen is up, the next level has not started loading yet).
local APPLY_DELAY = 3

-- State ----------------------------------------------------------------------

function BiaTickets:RegisterApi()
	NetEvents:Subscribe('BiaGetTicketSettings', self, self.OnGetTicketSettings)
	NetEvents:Subscribe('BiaSetTicketsEnabled', self, self.OnSetTicketsEnabled)
	NetEvents:Subscribe('BiaSetTicketPercent', self, self.OnSetTicketPercent)
end

function BiaTickets:__init()
	self.m_PendingAt = nil
	self.m_RoundOver = false

	Events:Subscribe('Extension:Loaded', self, self.OnExtensionLoaded)
	Events:Subscribe('Level:LoadResources', self, self.OnLoadResources)
	Events:Subscribe('Server:RoundOver', self, self.OnRoundOver)
	Events:Subscribe('Level:Loaded', self, self.OnLevelLoaded)
	Events:Subscribe('Level:Destroy', self, self.OnLevelDestroy)
	Events:Subscribe('Engine:Update', self, self.OnEngineUpdate)

	self:RegisterApi()
end

-- Helpers --------------------------------------------------------------------

local function Try(p_Fn)
	local s_Ok, s_A = pcall(p_Fn)

	if not s_Ok then
		return false, tostring(s_A)
	end

	return true, s_A
end

-- Percent this mode should use.
function BiaTickets:PercentFor(p_GameMode)
	local s_Percent = self:GetPercent(p_GameMode)

	if MODE_PERCENT[p_GameMode] == nil then
		return s_Percent, 'unlisted, default'
	end

	return s_Percent, 'listed'
end

-- Reads vars.gameModeCounter; returns number or nil.
function BiaTickets:ReadCounter()
	local s_Ok, s_Resp = Try(function()
		return RCON:SendCommand('vars.gameModeCounter')
	end)

	-- RCON answers { 'OK', '<value>' }: the number is the SECOND word  cc:tickets
	if not s_Ok or type(s_Resp) ~= 'table' or s_Resp[1] ~= 'OK' or s_Resp[2] == nil then
		return nil, type(s_Resp) == 'table' and table.concat(s_Resp, ',') or tostring(s_Resp)
	end

	return tonumber(s_Resp[2]), table.concat(s_Resp, ',')
end

-- Writes vars.gameModeCounter.
function BiaTickets:WriteCounter(p_Percent)
	local s_Ok, s_Resp = Try(function()
		return RCON:SendCommand('vars.gameModeCounter', { tostring(p_Percent) })
	end)

	if not s_Ok or type(s_Resp) ~= 'table' then
		return false, tostring(s_Resp)
	end

	return s_Resp[1] == 'OK', table.concat(s_Resp, ',')
end

-- Mode of a map list entry: p_Which = 1 -> current (the map being loaded),
-- 2 -> next (the map after the current one). Returns mode, map, log text.
function BiaTickets:ModeAt(p_Which)
	local s_Ok, s_Args = Try(function()
		return m_BiaManager:GetMapRotationArgs()
	end)

	if not s_Ok or type(s_Args) ~= 'table' then
		return nil, nil, 'map list unavailable: ' .. tostring(s_Args)
	end

	local s_List = s_Args[1]
	local s_Idx = s_Args[2]

	if type(s_List) ~= 'table' or type(s_Idx) ~= 'table' then
		return nil, nil, 'map list empty'
	end

	local s_Count = tonumber(s_List[1]) or 0
	local s_Wpm = tonumber(s_List[2]) or 3
	local s_Next = tonumber(s_Idx[p_Which]) or 0

	if s_Count < 1 or s_Next < 0 or s_Next >= s_Count then
		return nil, nil, string.format('bad indices (count=%s next=%s)', tostring(s_Count), tostring(s_Next))
	end

	local s_Map = s_List[3 + s_Next * s_Wpm]
	local s_Mode = s_List[4 + s_Next * s_Wpm]

	return tostring(s_Mode), tostring(s_Map), string.format('index %d (%s / %s)', s_Next, tostring(s_Map), tostring(s_Mode))
end

-- Core -----------------------------------------------------------------------

function BiaTickets:ApplyForNextMap()
	if not self:Enabled() then
		return
	end

	local s_Mode, s_Map, s_Detail = self:ModeAt(2)

	if s_Mode == nil then
		print('BIA - TICKETS - could not resolve the next map: ' .. s_Detail)
		return
	end

	if s_Mode == 'nil' then
		print('BIA - TICKETS - next map ' .. s_Detail .. ' has no game mode, skipped')
		return
	end

	local s_Percent, s_Why = self:PercentFor(s_Mode)
	local s_Ok, s_Resp = self:WriteCounter(s_Percent)

	if s_Ok then
		print(string.format('BIA - TICKETS - next map %s: set gameModeCounter to %d%% (%s mode, %s)',
			s_Detail, s_Percent, s_Mode, s_Why))
	else
		print(string.format('BIA - TICKETS - next map %s: setting %d%% FAILED (%s)',
			s_Detail, s_Percent, tostring(s_Resp)))
	end
end

-- Writes the counter for the level that is loading right now. This is what
-- makes the FIRST map after a server start (and every map change) honour the
-- settings, because the engine reads the counter while the level loads.
function BiaTickets:ApplyForLoadingMap(p_Reason)
	if not self:Enabled() then
		return
	end

	local s_Mode, s_Map, s_Detail = self:ModeAt(1)

	if s_Mode == nil then
		print('BIA - TICKETS - (' .. p_Reason .. ') could not resolve the loading map: ' .. s_Detail)
		return
	end

	local s_Percent, s_Why = self:PercentFor(s_Mode)
	local s_Ok, s_Resp = self:WriteCounter(s_Percent)

	if s_Ok then
		print(string.format('BIA - TICKETS - (%s) loading map %s: set gameModeCounter to %d%% (%s mode, %s)',
			p_Reason, s_Detail, s_Percent, s_Mode, s_Why))
	else
		print(string.format('BIA - TICKETS - (%s) loading map %s: setting %d%% FAILED (%s)',
			p_Reason, s_Detail, s_Percent, tostring(s_Resp)))
	end
end

-- Events ---------------------------------------------------------------------

function BiaTickets:OnExtensionLoaded()
	if self:Enabled() then
		-- Startup.txt has run by now: remember ITS counter as the value to restore
		-- when ticket control is switched off.
		local s_Current = self:ReadCounter()
		local s_Ours = self:GetPercent(tostring(SharedUtils:GetCurrentGameMode()))

		if s_Current ~= nil and math.abs(s_Current - s_Ours) > 0.5 then
			m_BiaManager:SetSetting('tickets_prev', tostring(math.floor(s_Current + 0.5)))
		end
	end

	self:ApplyForLoadingMap('extension loaded, first map')
end

function BiaTickets:OnLoadResources()
	self:ApplyForLoadingMap('level loading')
end

function BiaTickets:OnRoundOver(p_RoundTime, p_WinningTeam)
	self.m_RoundOver = true
	self.m_PendingAt = SharedUtils:GetTimeMS() + APPLY_DELAY * 1000
end

function BiaTickets:OnEngineUpdate(p_DeltaTime, p_SimulationDeltaTime)
	if self.m_PendingAt == nil then
		return
	end

	if SharedUtils:GetTimeMS() < self.m_PendingAt then
		return
	end

	self.m_PendingAt = nil
	self:ApplyForNextMap()
end

function BiaTickets:OnLevelLoaded(p_LevelName, p_GameMode, p_Round, p_RoundsPerMap)
	local s_Wanted, s_Why = self:PercentFor(p_GameMode)
	local s_Current, s_Detail = self:ReadCounter()

	if s_Current == nil then
		print(string.format('BIA - TICKETS - level loaded %s / %s: could not read gameModeCounter (%s)',
			tostring(p_LevelName), tostring(p_GameMode), tostring(s_Detail)))
	else
		print(string.format('BIA - TICKETS - level loaded %s / %s: gameModeCounter=%d%%, wanted %d%% (%s)',
			tostring(p_LevelName), tostring(p_GameMode), math.floor(s_Current + 0.5), s_Wanted, s_Why))

		if math.abs(s_Current - s_Wanted) > 0.5 then
			print('BIA - TICKETS - this round keeps ' .. math.floor(s_Current + 0.5)
				.. '%, the counter is corrected at the next round end')
		end
	end

	self.m_RoundOver = false
end

function BiaTickets:OnLevelDestroy()
	self.m_PendingAt = nil
	self.m_RoundOver = false
end


-- ============================================================================
-- Settings + WebUI API (admin only)
--
-- Stored in mod.db through BiaManager so a restart keeps them:
--   tickets_enabled      '1' / '0'   master switch (default OFF: Startup.txt rules)
--   tickets_pct_<mode>   number      percentage for vars.gameModeCounter
--   tickets_prev         number      the counter the server had before ticket
--                                    control was switched on; restored on off
-- ============================================================================

local TICKET_MIN = 25
local TICKET_MAX = 1000

function BiaTickets:Allowed(p_Player)
	if p_Player == nil or p_Player.name == nil then
		return false
	end

	return m_BiaManager:IsAllowed(p_Player.name, 'map')
end

-- off unless an admin switched it on: a fresh install must not override the
-- vars.gameModeCounter that Startup.txt sets
function BiaTickets:Enabled()
	return m_BiaManager:GetSetting('tickets_enabled') == '1'
end

function BiaTickets:DefaultPercent(p_GameMode)
	local s_Percent = MODE_PERCENT[p_GameMode]

	if s_Percent == nil then
		return DEFAULT_PERCENT
	end

	return s_Percent
end

function BiaTickets:GetPercent(p_GameMode)
	local s_Saved = tonumber(m_BiaManager:GetSetting('tickets_pct_' .. p_GameMode))

	if s_Saved ~= nil then
		return math.max(TICKET_MIN, math.min(TICKET_MAX, math.floor(s_Saved + 0.5)))
	end

	return self:DefaultPercent(p_GameMode)
end

-- Rows for the UI, in a fixed, readable order.
local MODE_ORDER = {
	'ConquestLarge0',
	'ConquestAssaultLarge0',
	'ConquestSmall0',
	'ConquestAssaultSmall0',
	'ConquestAssaultSmall1',
	'RushLarge0',
	'SquadRush0',
	'TeamDeathMatch0',
	'TeamDeathMatchC0',
	'SquadDeathMatch0',
	'Domination0',
	'Scavenger0',
	'TankSuperiority0',
	'AirSuperiority0',
	'CaptureTheFlag0'
}

function BiaTickets:Payload()
	local s_Rows = {}

	for _, l_Mode in ipairs(MODE_ORDER) do
		s_Rows[#s_Rows + 1] = {
			mode = l_Mode,
			pct = self:GetPercent(l_Mode),
			def = self:DefaultPercent(l_Mode)
		}
	end

	local s_Current = self:ReadCounter()
	local s_NextMode = self:ModeAt(2)

	return {
		enabled = self:Enabled() and 1 or 0,
		min = TICKET_MIN,
		max = TICKET_MAX,
		current = s_Current or -1,
		currentMode = tostring(SharedUtils:GetCurrentGameMode()),
		nextMode = tostring(s_NextMode or ''),
		rows = s_Rows
	}
end

-- admin settings go to the players allowed to edit them, not to everyone
function BiaTickets:BroadcastSettings()
	local s_Payload = nil

	for _, l_Player in pairs(PlayerManager:GetPlayers()) do
		if self:Allowed(l_Player) then
			s_Payload = s_Payload or self:Payload()
			NetEvents:SendTo('BiaTicketSettings', l_Player, s_Payload)
		end
	end
end

function BiaTickets:OnGetTicketSettings(p_Player)
	if not self:Allowed(p_Player) then
		return
	end

	NetEvents:SendTo('BiaTicketSettings', p_Player, self:Payload())
end

function BiaTickets:OnSetTicketsEnabled(p_Player, p_Payload)
	if not self:Allowed(p_Player) then
		return
	end

	local s_Value = p_Payload

	if type(p_Payload) == 'string' then
		local s_Ok, s_Decoded = pcall(json.decode, p_Payload)

		if s_Ok then
			s_Value = s_Decoded
		end
	end

	local s_Enabled = (s_Value == true or s_Value == 'true' or s_Value == 1 or s_Value == '1')
	local s_WasEnabled = self:Enabled()

	if s_Enabled == s_WasEnabled then
		NetEvents:SendTo('BiaTicketSettings', p_Player, self:Payload())
		return
	end

	if s_Enabled then
		-- remember what the server used before we take over the counter
		local s_Before = self:ReadCounter()

		if s_Before ~= nil then
			m_BiaManager:SetSetting('tickets_prev', tostring(math.floor(s_Before + 0.5)))
		end

		m_BiaManager:SetSetting('tickets_enabled', '1')
		-- the current round keeps its value, this takes effect from the next one
		local s_Mode = tostring(SharedUtils:GetCurrentGameMode())
		local s_Percent = self:GetPercent(s_Mode)
		self:WriteCounter(s_Percent)
		print(string.format('BIA - TICKETS - admin %s ENABLED ticket control (was %s%%, next round: %d%%)',
			tostring(p_Player.name), tostring(s_Before), s_Percent))
	else
		m_BiaManager:SetSetting('tickets_enabled', '0')
		-- give the server its own value back (Startup.txt / whatever was set)
		local s_Prev = tonumber(m_BiaManager:GetSetting('tickets_prev')) or 100
		self:WriteCounter(s_Prev)
		print(string.format('BIA - TICKETS - admin %s DISABLED ticket control (gameModeCounter restored to %d%%)',
			tostring(p_Player.name), s_Prev))
	end

	local s_By = p_Player.name
	m_BiaManager:LogLater('tickets_enabled', s_By, function()
		return s_By .. (self:Enabled() and ' enabled' or ' disabled') .. ' adaptive ticket control'
	end)
	NetEvents:SendTo('BiaTicketSettings', p_Player, self:Payload())
	self:BroadcastSettings()
end

function BiaTickets:OnSetTicketPercent(p_Player, p_Payload)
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

	if type(s_Data) ~= 'table' or s_Data.mode == nil or s_Data.percent == nil then
		return
	end

	local s_Mode = tostring(s_Data.mode)
	local s_Percent = tonumber(s_Data.percent)

	if MODE_PERCENT[s_Mode] == nil or s_Percent == nil then
		return
	end

	s_Percent = math.max(TICKET_MIN, math.min(TICKET_MAX, math.floor(s_Percent + 0.5)))
	m_BiaManager:SetSetting('tickets_pct_' .. s_Mode, tostring(s_Percent))

	print(string.format('BIA - TICKETS - admin %s set %s to %d%% (from the next round)',
		tostring(p_Player.name), s_Mode, s_Percent))

	local s_By = p_Player.name
	m_BiaManager:LogLater('tickets_pct_' .. s_Mode, s_By, function()
		return string.format('%s set %s ticket count to %d%%', s_By, s_Mode, self:GetPercent(s_Mode))
	end)
	NetEvents:SendTo('BiaTicketSettings', p_Player, self:Payload())
end

return BiaTickets()
