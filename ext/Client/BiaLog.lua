---@class BiaLog
-- Client-side unified log: prints messages from the front-end biaLog() and key
-- client Lua events by level to the client console. Same levels as the server
-- (0 off / 1 error / 2 warn / 3 info / 4 debug / 5 trace), default 3; the client
BiaLog = class 'BiaLog'

-- 6 = ALL: like TRACE (everything) but without the menu=open/closed lines
local NAMES = { 'OFF', 'ERROR', 'WARN', 'INFO', 'DEBUG', 'TRACE', 'ALL' }
local MAX_LEVEL = 6

-- the UI chatter that level 6 leaves out
local function IsMenuChatter(p_Text)
	return string.find(p_Text, 'menu=open', 1, true) ~= nil or string.find(p_Text, 'menu=closed', 1, true) ~= nil
end
local DEFAULT_LEVEL = 0 -- off by default, like the server
local BUFFER_MAX = 200
local RATE_LIMIT = 10

local s_Print = print

function BiaLog:__init()
	self:RegisterVars()
	-- the server sends its level on join and whenever bia.loglevel changes it
	NetEvents:Subscribe('BiaLogLevel', self, self.OnServerLevel)
end

function BiaLog:OnServerLevel(p_Level)
	local s_Level = tonumber(p_Level)

	if s_Level == nil then
		return
	end

	self:SetLevel(s_Level)
	WebUI:ExecuteJS('biaLogSetLevel(' .. tostring(math.floor(self.m_Level)) .. ')')
end

function BiaLog:RegisterVars()
	self.m_Level = DEFAULT_LEVEL
	self.m_Buffer = {}
	self.m_Rate = {}
end

function BiaLog:Level()
	return self.m_Level
end

function BiaLog:SetLevel(p_Level)
	local s_Level = tonumber(p_Level) or DEFAULT_LEVEL

	if s_Level < 0 then
		s_Level = 0
	end

	if s_Level > MAX_LEVEL then
		s_Level = MAX_LEVEL
	end

	self.m_Level = s_Level
	self:Info('LOG', 'client log level set to %s', NAMES[s_Level + 1] or tostring(s_Level))
end

function BiaLog:Enabled(p_Level)
	return p_Level <= self.m_Level
end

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
	-- client Lua lines also go to the server console (UI lines are sent by
	-- FromWebUI; the level-change line would come once per player)
	local s_Tag = tostring(p_Tag)

	if string.sub(s_Tag, 1, 3) ~= 'UI/' and s_Tag ~= 'LOG' then
		pcall(function()
			NetEvents:Send('BiaClientLog', { level = p_Level, tag = s_Tag, msg = s_Text })
		end)
	end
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

-- front-end biaLog() arrives through WebUI:BiaLog
function BiaLog:FromWebUI(p_Payload)
	local s_Data = p_Payload

	if type(s_Data) == 'string' then
		local s_Ok, s_Decoded = pcall(json.decode, s_Data)

		if s_Ok then
			s_Data = s_Decoded
		end
	end

	if type(s_Data) ~= 'table' then
		return
	end

	local s_Level = tonumber(s_Data.level) or 3
	local s_Tag = tostring(s_Data.tag or 'UI')
	local s_Msg = tostring(s_Data.msg or '')

	self:Write(s_Level, 'UI/' .. s_Tag, '%s', s_Msg)

	-- also forwarded to the server: client log files are often missing, the server log
	pcall(function()
		NetEvents:Send('BiaClientLog', { level = s_Level, tag = s_Tag, msg = s_Msg })
	end)
end

function BiaLog:Dump(p_Count)
	local s_Count = tonumber(p_Count) or #self.m_Buffer
	local s_From = math.max(1, #self.m_Buffer - s_Count + 1)

	for i = s_From, #self.m_Buffer do
		s_Print(self.m_Buffer[i])
	end
end

return BiaLog()