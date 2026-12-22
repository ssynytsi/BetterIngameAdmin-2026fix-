---@class BiaLog
-- Server-side unified log (the print system).
-- Levels: 0 off / 1 error / 2 warn / 3 info / 4 debug / 5 trace, stored in mod.db
-- as log_level and kept across restarts. This file must be required first in
-- __init__.lua: it captures the original print before the global one is silenced,
BiaLog = class 'BiaLog'

-- 6 = ALL: like TRACE (everything) but without the menu=open/closed lines
local NAMES = { 'OFF', 'ERROR', 'WARN', 'INFO', 'DEBUG', 'TRACE', 'ALL' }
local MAX_LEVEL = 6

-- the UI chatter that level 6 leaves out
local function IsMenuChatter(p_Text)
	return string.find(p_Text, 'menu=open', 1, true) ~= nil or string.find(p_Text, 'menu=closed', 1, true) ~= nil
end
-- OFF by default (verification/diagnostics are opt-in). Turn on from the
-- server console / RCON: bia.loglevel 1 (errors) .. 5 (trace), 6 (all but
-- menu=open/closed); 0 = off again.
local DEFAULT_LEVEL = 0
local BUFFER_MAX = 200 -- keep the last 200 lines in memory for BiaLog:Dump()
local RATE_LIMIT = 8 -- at most 8 lines per tag+level per second, so spam cannot slow the server

-- keep the original print at load time (the global print is not silenced yet)
local s_Print = print

function BiaLog:__init()
	self:RegisterVars()
	self:RegisterEvents()
end

function BiaLog:RegisterVars()
	self.m_Level = nil
	self.m_Buffer = {}
	self.m_Rate = {}
end

function BiaLog:RegisterEvents()
	Events:Subscribe('Extension:Loaded', self, function()
		self.m_Ready = true
	end)
	NetEvents:Subscribe('BiaSetLogLevel', self, self.OnSetLogLevel)
	NetEvents:Subscribe('BiaClientLog', self, self.OnClientLog)

	-- bia.verify: dump a snapshot from the server console/RCON on demand, as verifiable evidence
	RCON:RegisterCommand('bia.verify', RemoteCommandFlag.RequiresLogin, function(p_Command, p_Args, p_LoggedIn)
		self:DumpSnapshot()
		return { 'OK' }
	end)

	-- bia.loglevel [0-6]: read or set the server log level (kept in mod.db)
	RCON:RegisterCommand('bia.loglevel', RemoteCommandFlag.RequiresLogin, function(p_Command, p_Args, p_LoggedIn)
		if p_Args ~= nil and p_Args[1] ~= nil then
			local s_New = tonumber(p_Args[1])

			if s_New == nil then
				return { 'InvalidArguments' }
			end

			self:SetLevel(s_New, 'RCON')
		end

		return { 'OK', tostring(self:Level()), NAMES[self:Level() + 1] or '?' }
	end)
end

-- lazy BiaManager lookup to avoid a require cycle
local function GetManager()
	local s_Ok, s_Manager = pcall(require, 'BiaManager')
	if s_Ok and s_Manager ~= nil then
		return s_Manager
	end
	return nil
end

function BiaLog:Level()
	if self.m_Level == nil then
		-- Until Extension:Loaded the other modules are still being required;
		-- requiring BiaManager from inside a print() then would recurse into
		-- half-loaded modules. Use the default until everything is loaded.
		if not self.m_Ready then
			return DEFAULT_LEVEL
		end

		local s_Manager = GetManager()
		local s_Saved = nil

		if s_Manager ~= nil then
			s_Saved = s_Manager:GetSetting('log_level')
		end

		local s_Value = tonumber(s_Saved)

		if s_Value == nil then
			s_Value = DEFAULT_LEVEL
		end

		self.m_Level = s_Value
	end

	return self.m_Level
end

-- logs forwarded from the client biaLog(): merged into the server log, so one file is enough
function BiaLog:OnClientLog(p_Player, p_Payload)
	if type(p_Payload) ~= 'table' then
		return
	end

	-- a client must not log at level 0 ("off" passes every filter) or above trace
	local s_Level = math.max(1, math.min(5, math.floor(tonumber(p_Payload.level) or 3)))
	local s_Tag = tostring(p_Payload.tag or 'UI')
	local s_Msg = tostring(p_Payload.msg or '')

	if #s_Msg > 200 then
		s_Msg = string.sub(s_Msg, 1, 200)
	end

	local s_Name = '?'

	if p_Player ~= nil and p_Player.name ~= nil then
		s_Name = p_Player.name
	end

	self:Write(s_Level, 'CLIENT', '%s [%s] %s', s_Name, s_Tag, s_Msg)
end

-- print the current config + recent log; used with [BIA][VERIFY] lines for proof/debugging
function BiaLog:DumpSnapshot()
	local s_Manager = GetManager()
	s_Print('[BIA][VERIFY] ==== snapshot ====')
	s_Print('[BIA][VERIFY] log_level=' .. tostring(self:Level()))

	if s_Manager ~= nil then
		local s_Ok1, s_Mode = pcall(function() return s_Manager:GetMapChangeMode() end)
		local s_Ok2, s_Open = pcall(function() return s_Manager:IsInstaOpen() end)

		if s_Ok1 then
			s_Print('[BIA][VERIFY] map_change_mode=' .. tostring(s_Mode))
		end

		if s_Ok2 then
			s_Print('[BIA][VERIFY] instavote_open=' .. tostring(s_Open))
		end
	end

	self:Dump(120)
end
function BiaLog:SetLevel(p_Level, p_By)
	local s_Level = tonumber(p_Level) or DEFAULT_LEVEL

	if s_Level < 0 then
		s_Level = 0
	end

	if s_Level > MAX_LEVEL then
		s_Level = MAX_LEVEL
	end

	self.m_Level = s_Level

	local s_Manager = GetManager()

	if s_Manager ~= nil then
		s_Manager:SetSetting('log_level', tostring(s_Level))
	end

	-- clients (client Lua + WebUI) follow the server level
	pcall(function()
		NetEvents:Broadcast('BiaLogLevel', s_Level)
	end)

	self:Info('LOG', 'level set to %s%s', NAMES[s_Level + 1] or tostring(s_Level),
		p_By ~= nil and (' by ' .. tostring(p_By)) or '')
end

-- level forced from __init__.lua (BIA_LOG_LEVEL_AT_START); bia.loglevel still overrides it
function BiaLog:ForceLevel(p_Level)
	local s_Level = tonumber(p_Level)

	if s_Level ~= nil then
		self.m_Level = math.max(0, math.min(MAX_LEVEL, math.floor(s_Level)))
	end
end

-- print() replacement: the classic BIA / original-mod logs, printed only at
-- level 6 (never menu=open/closed). Levels 1-5 are not affected.  cc:logging
function BiaLog:FromPrint(...)
	if self:Level() ~= MAX_LEVEL then
		return
	end

	local s_Parts = {}

	for i = 1, select('#', ...) do
		s_Parts[#s_Parts + 1] = tostring((select(i, ...)))
	end

	local s_Text = table.concat(s_Parts, '\t')

	if IsMenuChatter(s_Text) then
		return
	end

	table.insert(self.m_Buffer, s_Text)

	if #self.m_Buffer > BUFFER_MAX then
		table.remove(self.m_Buffer, 1)
	end

	s_Print(s_Text)
end

-- always printed, whatever the level (update check result)
function BiaLog:Always(p_Text)
	s_Print(tostring(p_Text))
end

function BiaLog:Enabled(p_Level)
	return p_Level <= self:Level()
end

-- args are pcall-protected: a bad format string cannot crash the caller
function BiaLog:Write(p_Level, p_Tag, p_Fmt, ...)
	if not self:Enabled(p_Level) then
		return
	end

	local s_Now = SharedUtils:GetTime()
	local s_Key = tostring(p_Tag) .. ':' .. tostring(p_Level)
	local s_Rec = self.m_Rate[s_Key]

	if s_Rec == nil or s_Now - s_Rec.at >= 1 then
		self.m_Rate[s_Key] = { at = s_Now, n = 1 }
	else
		s_Rec.n = s_Rec.n + 1

		if s_Rec.n > RATE_LIMIT then
			return
		end
	end

	local s_Ok, s_Text = pcall(string.format, p_Fmt, ...)

	if not s_Ok then
		s_Text = tostring(p_Fmt)
	end

	if self.m_Level == MAX_LEVEL and IsMenuChatter(s_Text) then
		return
	end

	local s_Line = '[BIA][' .. (NAMES[p_Level + 1] or '?') .. '][' .. tostring(p_Tag) .. '] ' .. s_Text

	table.insert(self.m_Buffer, s_Line)

	while #self.m_Buffer > BUFFER_MAX do
		table.remove(self.m_Buffer, 1)
	end

	s_Print(s_Line)
end

function BiaLog:Error(p_Tag, p_Fmt, ...)
	self:Write(1, p_Tag, p_Fmt, ...)
end

function BiaLog:Warn(p_Tag, p_Fmt, ...)
	self:Write(2, p_Tag, p_Fmt, ...)
end

function BiaLog:Info(p_Tag, p_Fmt, ...)
	self:Write(3, p_Tag, p_Fmt, ...)
end

function BiaLog:Debug(p_Tag, p_Fmt, ...)
	self:Write(4, p_Tag, p_Fmt, ...)
end

function BiaLog:Trace(p_Tag, p_Fmt, ...)
	self:Write(5, p_Tag, p_Fmt, ...)
end

-- replay recent log lines (server console debugging)
function BiaLog:Dump(p_Count)
	local s_Count = tonumber(p_Count) or #self.m_Buffer
	local s_From = math.max(1, #self.m_Buffer - s_Count + 1)

	for i = s_From, #self.m_Buffer do
		s_Print(self.m_Buffer[i])
	end
end

-- admins can change the level at runtime (WebUI event -> NetEvent)
function BiaLog:OnSetLogLevel(p_Player, p_Level)
	if p_Player == nil or p_Player.name == nil then
		return
	end

	local s_Manager = GetManager()

	if s_Manager == nil or not s_Manager:IsAllowed(p_Player.name, 'any') then
		return
	end

	self:SetLevel(p_Level, p_Player.name)
end

return BiaLog()