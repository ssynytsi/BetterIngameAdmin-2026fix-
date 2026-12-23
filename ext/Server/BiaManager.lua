---@class BiaManager
-- Server side of BetterIngameAdmin:
--   persistent map queue, ban/admin lists, map votes, admin say/yell,
--   maplist reload, instavote and a persistent admin action log.
BiaManager = class 'BiaManager'

---@type GameAdmin
local m_GameAdmin = require('GameAdmin')
---@type ServerOwner
local m_ServerOwner = require('ServerOwner')
---@type BiaLog
local m_BiaLog = require('BiaLog')

local LOG_KEEP = 1000        -- cap for UNPROTECTED rows (protected days are never trimmed)
local LOG_SEND = 100        -- rows sent to the WebUI
local LOG_DEBOUNCE = 15     -- seconds: settings changes are logged once, this long after the last change
local VOTE_SECONDS = 60
-- map vote turnout: this share of the real players has to vote (yes + no),
-- and yes has to outnumber no. Admins change it in "Select Next Map".
local VOTE_SHARE_DEFAULT, VOTE_SHARE_MIN, VOTE_SHARE_MAX = 30, 10, 100 -- percent
local YELL_SECONDS = "8"
local FAV_MAX = 10
local FAV_MAPS_MAX = 64
local BIGYELL_SECONDS = 6
local PAYLOAD_MAX = 16384   -- bytes; bigger NetEvent payloads are dropped unread
local INSTA_COOLDOWN = 120 -- seconds between instavotes by regular players (admins bypass)
local MAPVOTE_COOLDOWN = 120 -- seconds between map-vote starts; global for non-admins (admins bypass)
local LOG_MAX_AGE_DAYS = 6   -- auto-clean deletes rows this old or older...
local LOG_CLEAN_EVERY_DAYS = 6 -- ...and runs once every this many days
local LOG_PROTECT_DAYS = 3   -- the last N calendar days that HAVE log entries are never auto-deleted
-- End-of-round screen profiles (seconds): menu / win message / scoreboard.
local EOR_DEFAULTS = {
	insta = { menu = 2, msg = 2, board = 2 },
	regular = { menu = 15, msg = 4, board = 4 }
}
local EOR_MIN, EOR_MAX = 2, 60 -- values under 2s can crash the game
-- How Insta / Next Round change the map:
--  'endround' = mapList.endRound (real end of round, EOR screen with the profile above)
--  'restart'  = mapList.runNextRound, then mapList.restartRound once the new map has loaded
local MAP_CHANGE_MODES = { endround = true, restart = true }
local ROUNDEND_MIN = 5  -- only reported by the [EOR] debug line in EndRoundWith (fork)
local ROUNDEND_MAX = 55
local RESTART_DELAY = 2 -- seconds after the new level loads
local RESTART_MAX_TRIES = 3 -- restartRound is refused while the round spins up: retry, 5 s apart
local ROT_MIN_MAP_SECONDS = 180 -- maps shorter than this don't count in rotation stats


local function Popup(p_Player, p_Title, p_Text)
	NetEvents:SendTo('PopupResponse', p_Player, { p_Title, p_Text })
end

-- Client payloads are untrusted: size-capped, decoded inside pcall, and the
-- caller says which Lua type it expects ('table', 'string', 'number',
-- 'boolean'); anything else comes back as nil.
local function DecodePayload(p_Payload, p_Want)
	local s_Value = p_Payload

	if type(p_Payload) == 'string' then
		if #p_Payload > PAYLOAD_MAX then
			return nil
		end

		local s_Ok, s_Decoded = pcall(json.decode, p_Payload)

		if s_Ok and s_Decoded ~= nil then
			s_Value = s_Decoded
		end
	end

	if p_Want ~= nil and type(s_Value) ~= p_Want then
		return nil
	end

	return s_Value
end

-- engine codes are [A-Za-z0-9_]: anything else is dropped before it reaches RCON
local function CleanCode(p_Value)
	if type(p_Value) ~= 'string' or #p_Value > 40 then
		return ''
	end

	return (p_Value:gsub('[^%w_]', ''))
end

-- per player + key rate limit for public handlers (map list, rotation stats)
local s_RateNext = {}

local function RateLimited(p_Player, p_Key, p_Seconds)
	if p_Player == nil or p_Player.name == nil then
		return true
	end

	local s_Key = p_Player.name .. '|' .. p_Key
	local s_Now = SharedUtils:GetTime()

	if (s_RateNext[s_Key] or 0) > s_Now then
		return true
	end

	s_RateNext[s_Key] = s_Now + p_Seconds
	return false
end

-- English names for server-side chat lines (the WebUI localises codes itself)
local MAP_NAMES = {
	MP_001 = 'Grand Bazaar', MP_003 = 'Tehran Highway', MP_007 = 'Caspian Border', MP_011 = 'Seine Crossing',
	MP_012 = 'Operation Firestorm', MP_013 = 'Damavand Peak', MP_017 = 'Noshahr Canals', MP_018 = 'Kharg Island',
	MP_Subway = 'Operation Metro', XP1_001 = 'Strike at Karkand', XP1_002 = 'Gulf of Oman', XP1_003 = 'Sharqi Peninsula',
	XP1_004 = 'Wake Island', XP2_Factory = 'Scrapmetal', XP2_Office = 'Operation 925', XP2_Palace = 'Donya Fortress',
	XP2_Skybar = 'Ziba Tower', XP3_Desert = 'Bandar Desert', XP3_Alborz = 'Alborz Mountains', XP3_Shield = 'Armored Shield',
	XP3_Valley = 'Death Valley', XP4_Quake = 'Epicenter', XP4_FD = 'Markaz Monolith', XP4_Parl = 'Azadi Palace',
	XP4_Rubble = 'Talah Market', XP5_001 = 'Operation Riverside', XP5_002 = 'Nebandan Flats', XP5_003 = 'Kiasar Railroad',
	XP5_004 = 'Sabalan Pipeline'
}

local MODE_NAMES = {
	ConquestLarge0 = 'Conquest 64', ConquestSmall0 = 'Conquest', ConquestAssaultLarge0 = 'Conquest Assault 64',
	ConquestAssaultSmall0 = 'Conquest Assault', ConquestAssaultSmall1 = 'Conquest Assault: Day 2', RushLarge0 = 'Rush',
	SquadRush0 = 'Squad Rush', SquadDeathMatch0 = 'Squad Deathmatch', TeamDeathMatch0 = 'Team Deathmatch',
	TeamDeathMatchC0 = 'TDM Close Quarters', Domination0 = 'Conquest Domination', GunMaster0 = 'Gun Master',
	TankSuperiority0 = 'Tank Superiority', Scavenger0 = 'Scavenger', CaptureTheFlag0 = 'Capture the Flag',
	AirSuperiority0 = 'Air Superiority'
}

-- cut to at most p_Max bytes without splitting a multi-byte UTF-8 character
local function Utf8Cut(p_Text, p_Max)
	if #p_Text <= p_Max then
		return p_Text
	end

	local s_End = p_Max

	-- step back over continuation bytes (10xxxxxx) to the start of the char
	while s_End > 0 and p_Text:byte(s_End + 1) ~= nil and p_Text:byte(s_End + 1) >= 128 and p_Text:byte(s_End + 1) < 192 do
		s_End = s_End - 1
	end

	return p_Text:sub(1, s_End)
end

local function Timestamp()
	if os ~= nil and os.date ~= nil then
		local s_Ok, s_Time = pcall(os.date, '%Y-%m-%d %H:%M')
		if s_Ok and s_Time ~= nil then
			return s_Time
		end
	end
	return string.format('+%ds', math.floor(SharedUtils:GetTime()))
end

-- Region settings + admin log housekeeping (SQLite only, no Lua os dependency)

-- Every row carries `created` = unix seconds (INTEGER).
local LOG_UNPROTECTED_SQL = [[
	date(created, 'unixepoch', 'localtime') <> date(?, 'unixepoch', 'localtime')
	AND date(created, 'unixepoch', 'localtime') NOT IN (
		SELECT d FROM (
			SELECT DISTINCT date(created, 'unixepoch', 'localtime') AS d FROM admin_log
			WHERE date(created, 'unixepoch', 'localtime') < date(?, 'unixepoch', 'localtime')
			ORDER BY d DESC LIMIT ]] .. LOG_PROTECT_DAYS .. [[
		)
	)]]

local function DbNow()
	local s_Rows = SQL:Query([[SELECT CAST(strftime('%s', 'now') AS INTEGER) AS now,
		strftime('%Y-%m-%d %H:%M', 'now', 'localtime') AS ts]])

	if s_Rows and s_Rows[1] then
		return tonumber(s_Rows[1]['now']) or 0, tostring(s_Rows[1]['ts'] or '')
	end

	return 0, Timestamp()
end

function BiaManager:GetSetting(p_Key)
	if not self:OpenDb() then
		return nil
	end

	local s_Rows = SQL:Query('SELECT value FROM bia_settings WHERE key = ?', p_Key)
	SQL:Close()

	if s_Rows and s_Rows[1] then
		return s_Rows[1]['value']
	end

	return nil
end

function BiaManager:SetSetting(p_Key, p_Value)
	if not self:OpenDb() then
		return
	end

	SQL:Query('INSERT OR REPLACE INTO bia_settings (key, value) VALUES (?, ?)', p_Key, tostring(p_Value))
	SQL:Close()
end

-- Runs on every level load, but only acts once every LOG_CLEAN_EVERY_DAYS:
-- deletes rows LOG_MAX_AGE_DAYS old or older, except rows from today and from
-- the LOG_PROTECT_DAYS most recent dates that have entries.
function BiaManager:AutoCleanLog()
	if not self:OpenDb() then
		return
	end

	local s_Now = DbNow()
	local s_LastRows = SQL:Query("SELECT value FROM bia_settings WHERE key = 'log_cleaned_at'")
	local s_Last = s_LastRows and s_LastRows[1] and tonumber(s_LastRows[1]['value']) or nil

	if s_Now <= 0 then
		SQL:Close()
		return
	end

	if s_Last == nil then
		-- first run: start the 6-day clock now, delete nothing yet
		SQL:Query("INSERT OR REPLACE INTO bia_settings (key, value) VALUES ('log_cleaned_at', ?)", tostring(s_Now))
		SQL:Close()
		return
	end

	if s_Now - s_Last < LOG_CLEAN_EVERY_DAYS * 86400 then
		SQL:Close()
		return
	end

	SQL:Query('DELETE FROM admin_log WHERE created <= ? AND ' .. LOG_UNPROTECTED_SQL,
		s_Now - LOG_MAX_AGE_DAYS * 86400, s_Now, s_Now)
	local s_Changed = SQL:Query('SELECT changes() AS n')
	local s_Deleted = s_Changed and s_Changed[1] and tonumber(s_Changed[1]['n']) or 0
	SQL:Query("INSERT OR REPLACE INTO bia_settings (key, value) VALUES ('log_cleaned_at', ?)", tostring(s_Now))
	SQL:Close()

	print('BIA - LOG - auto-clean removed ' .. s_Deleted .. ' entr(y/ies) older than ' .. LOG_MAX_AGE_DAYS .. ' days')

	if s_Deleted > 0 then
		self:LoadLog()
	end
end

-- Region admin log categories (same order + words as BIA_LOG_CATS in globals.js)
local LOG_CATS = {
	{ id = 'chat', words = { ' said: ', ' yelled: ', ' big-yelled: ' } },
	{ id = 'danger', words = { 'kicked', 'banned', 'unbanned' } },
	{ id = 'player', words = { ' to team ', ' killed ', 'promoted', 'admin rights', 'removed admin', 'swapped teams', 'assisted' } },
	{ id = 'map', words = { 'queue', 'favorite', 'maplist', 'insta', 'map vote', 'next map', 'next round', 'restarted the round', 'forced', 'map change' } },
	{ id = 'settings', words = { 'preset', 'mod settings', 'server name', 'end-of-round', 'round end', 'enemy kit', 'password' } },
	{ id = 'upkeep', words = { 'admin log', 'rotation stats' } }
}

-- categories with their own Clear + On/Off controls in the admin log
local LOG_SWITCHABLE = { chat = true, map = true, settings = true }
local LOG_CAT_LABEL = { chat = 'Chat messages', map = 'Map rotation & votes', settings = 'Server & mod settings' }

local function LogCategory(p_Text)
	local s_Lower = string.lower(p_Text)

	for _, l_Cat in ipairs(LOG_CATS) do
		for _, l_Word in ipairs(l_Cat.words) do
			if s_Lower:find(l_Word, 1, true) then
				return l_Cat.id
			end
		end
	end

	return 'other'
end

function BiaManager:LogCatsPayload()
	local s_Off = {}

	for l_Id, _ in pairs(LOG_SWITCHABLE) do
		s_Off[l_Id] = self:GetSetting('logcat_off_' .. l_Id) == '1'
	end

	return { off = s_Off }
end

function BiaManager:OnSetLogCat(p_Player, p_Payload)
	if not self:IsAllowed(p_Player.name, 'admin') then
		Popup(p_Player, 'Not allowed.', 'Changing the admin log needs the "Can Edit Rights" permission or server owner.')
		return
	end

	local s_Data = DecodePayload(p_Payload, 'table')

	if s_Data == nil or not LOG_SWITCHABLE[s_Data.cat] then
		return
	end

	local s_On = s_Data.on == true
	self:SetSetting('logcat_off_' .. s_Data.cat, s_On and '0' or '1')
	-- written directly (not debounced): it decides what gets recorded
	self:Log(p_Player.name, p_Player.name .. (s_On and ' turned on' or ' turned off') .. ' admin log category ' .. LOG_CAT_LABEL[s_Data.cat])
	NetEvents:Broadcast('BiaLogCats', self:LogCatsPayload())
	self:OnGetAdminLog(p_Player)
end

function BiaManager:OnClearLogCat(p_Player, p_Payload)
	if not self:IsAllowed(p_Player.name, 'admin') then
		Popup(p_Player, 'Not allowed.', 'Clearing the admin log needs the "Can Edit Rights" permission or server owner.')
		return
	end

	local s_Cat = DecodePayload(p_Payload, 'string')

	if s_Cat == nil or not LOG_SWITCHABLE[s_Cat] or not self:OpenDb() then
		return
	end

	local s_Rows = SQL:Query('SELECT id, text FROM admin_log') or {}
	local s_Ids = {}

	for _, l_Row in ipairs(s_Rows) do
		if LogCategory(tostring(l_Row['text'] or '')) == s_Cat then
			s_Ids[#s_Ids + 1] = math.floor(tonumber(l_Row['id']) or 0)
		end
	end

	-- delete in chunks (the ids are our own integers, safe to inline)
	for i = 1, #s_Ids, 200 do
		local s_Chunk = {}

		for j = i, math.min(#s_Ids, i + 199) do
			s_Chunk[#s_Chunk + 1] = tostring(s_Ids[j])
		end

		SQL:Query('DELETE FROM admin_log WHERE id IN (' .. table.concat(s_Chunk, ',') .. ')')
	end

	SQL:Close()
	self:LoadLog()
	self:Log(p_Player.name, p_Player.name .. ' cleared admin log category ' .. LOG_CAT_LABEL[s_Cat] .. ' (' .. #s_Ids .. ' entries)')
	self:OnGetAdminLog(p_Player)
end
-- Endregion

function BiaManager:OnClearAdminLog(p_Player)
	-- clearing the log removes the audit trail, so it needs admin-list rights (or owner)
	if not self:IsAllowed(p_Player.name, 'admin') then
		Popup(p_Player, 'Not allowed.', 'Clearing the admin log needs the "Can Edit Rights" permission or server owner.')
		return
	end

	if self:OpenDb() then
		SQL:Query('DELETE FROM admin_log')
		SQL:Close()
	end

	self.m_Log = {}
	self.m_LogLoaded = true
	-- the clear itself is the first entry of the fresh log
	self:Log(p_Player.name, p_Player.name .. ' cleared the admin log')
	NetEvents:SendTo('BiaAdminLog', p_Player, self.m_Log)
end

-- Endregion
-- shared surfaces (native chat/yell) can't draw CJK: any 3-byte UTF-8
-- message goes to the per-client WebUI overlay instead
local function AnnounceSay(p_Text)
	RCON:SendCommand('admin.say', { p_Text, 'all' })
end

local function AnnounceYell(p_Text, p_Seconds)
	RCON:SendCommand('admin.yell', { p_Text, tostring(p_Seconds or 10), 'all' })
end
function BiaManager:__init()
	self.m_QueueRandom = false
	self.m_Queue = {}
	self.m_QueueLoaded = false
	self.m_Log = {}
	self.m_LogLoaded = false
	self.m_MapVote = nil
	self.m_VoteTick = 0
	self.m_WarmupUntil = 0
	self.m_MapCount = 0
	self.m_InstaReadyAt = 0
	self.m_InstaOpen = nil -- instavote_open, read lazily from mod.db
	self.m_MapVoteReadyAt = 0
	self.m_VoteShare = nil -- mapvote_share, read lazily from mod.db
	-- roster: [name] = true (authenticated human), false (known bot), nil (unknown)
	self.m_RealPlayers = {}
	self.m_RosterDirty = false
	self.m_RosterTick = 0
	self.m_RosterSig = ''
	self.m_PendingLogs = {}

	NetEvents:Subscribe('SaveMapQueue', self, self.OnSaveMapQueue)
	NetEvents:Subscribe('GetMapQueue', self, self.OnGetMapQueue)
	NetEvents:Subscribe('GetBanList', self, self.OnGetBanList)
	NetEvents:Subscribe('UnbanPlayer', self, self.OnUnbanPlayer)
	NetEvents:Subscribe('GetAdminList', self, self.OnGetAdminList)
	NetEvents:Subscribe('AddAdmin', self, self.OnAddAdmin)
	NetEvents:Subscribe('RemoveAdmin', self, self.OnRemoveAdmin)
	NetEvents:Subscribe('AnnounceQueue', self, self.OnAnnounceQueue)
	NetEvents:Subscribe('StartMapVote', self, self.OnStartMapVote)
	NetEvents:Subscribe('MapVoteYes', self, self.OnMapVoteYes)
	NetEvents:Subscribe('MapVoteNo', self, self.OnMapVoteNo)

	-- v3
	NetEvents:Subscribe('BiaGetMapRotation', self, self.OnGetMapRotation)
	NetEvents:Subscribe('BiaReloadMapList', self, self.OnReloadMapList)
	NetEvents:Subscribe('BiaInstaMap', self, self.OnInstaMap)
	NetEvents:Subscribe('BiaSay', self, self.OnSay)
	NetEvents:Subscribe('BiaGetBotList', self, self.OnGetBotList)
	NetEvents:Subscribe('BiaCancelMapVote', self, self.OnCancelMapVote)
	NetEvents:Subscribe('BiaGetAdminLog', self, self.OnGetAdminLog)
	NetEvents:Subscribe('BiaGetFavs', self, self.OnGetFavs)
	NetEvents:Subscribe('BiaSaveFav', self, self.OnSaveFav)
	NetEvents:Subscribe('BiaDeleteFav', self, self.OnDeleteFav)
	NetEvents:Subscribe('BiaApplyFav', self, self.OnApplyFav)
	NetEvents:Subscribe('BiaGetRoundEnd', self, self.OnGetRoundEnd)
	NetEvents:Subscribe('BiaSetRoundEnd', self, self.OnSetRoundEnd)
	NetEvents:Subscribe('BiaSetVoteShare', self, self.OnSetVoteShare)
	NetEvents:Subscribe('BiaClientReady', self, self.OnClientReady)

	-- Admin.lua (and anything else) logs through this event
	Events:Subscribe('BIA:Log', self, self.OnLog)

	-- ONE handler per engine event.
	Events:Subscribe('Player:Left', self, self.OnPlayerLeft)
	Events:Subscribe('Player:Authenticated', self, self.OnPlayerAuthenticated)
	Events:Subscribe('Level:LoadResources', self, self.OnLoadResources)
	Events:Subscribe('Level:Loaded', self, self.OnLevelLoaded)
	Events:Subscribe('Server:RoundOver', self, self.OnRoundOver)
	Events:Subscribe('Level:Destroy', self, self.OnLevelDestroy)
	Events:Subscribe('Engine:Update', self, self.OnEngineUpdate)

	self.m_Eor = {}
	self.m_EorActive = nil
	self.m_RoundEnding = false
	self.m_MapChangeMode = nil
	self.m_HideEnemyKits = nil
	self.m_StatsBanked = false
	self.m_StatBase = nil
	self.m_LevelStart = nil
	self.m_RestartAfterLoad = false
	self.m_RestartAt = nil
	self.m_ResetWarned = false

	NetEvents:Subscribe('BiaClearAdminLog', self, self.OnClearAdminLog)
	NetEvents:Subscribe('BiaClearLogCat', self, self.OnClearLogCat)
	NetEvents:Subscribe('BiaSetLogCat', self, self.OnSetLogCat)
	NetEvents:Subscribe('BiaGetEnemyKits', self, self.OnGetEnemyKits)
	NetEvents:Subscribe('BiaSetEnemyKits', self, self.OnSetEnemyKits)
	NetEvents:Subscribe('BiaGetRotationStats', self, self.OnGetRotationStats)
	NetEvents:Subscribe('BiaGetEorProfiles', self, self.OnGetEorProfiles)
	NetEvents:Subscribe('BiaSetEorProfile', self, self.OnSetEorProfile)
	NetEvents:Subscribe('BiaSetMapChangeMode', self, self.OnSetMapChangeMode)
	NetEvents:Subscribe('BiaSetInstaOpen', self, self.OnSetInstaOpen)
	NetEvents:Subscribe('BiaResetRotationStats', self, self.OnResetRotationStats)

	self:RegisterEorRcon()

	RCON:RegisterCommand('bia.reload', RemoteCommandFlag.RequiresLogin, function(p_Command, p_Args, p_LoggedIn)
		local s_Ok, s_Count = pcall(function()
			return self:SoftReload()
		end)

		if not s_Ok then
			return { 'Error', tostring(s_Count) }
		end

		print('BIA - RELOAD - soft reload done, state re-sent to ' .. tostring(s_Count) .. ' player(s)')
		return { 'OK', tostring(s_Count) }
	end)

	-- hot reload: players already on the server never fire Authenticated again
	self:SeedRosterFromServer()

	-- hot reload during a running level: start the rotation clock + baseline
	-- now (else the next round end reports "elapsed=nil, no baseline")
	pcall(function()
		if SharedUtils:GetLevelName() ~= nil then
			self.m_LevelStart = SharedUtils:GetTime()
			self:StartRoundStats()
		end
	end)
end

-- The server owner is not in gameAdmin's adminList, so every CanX check returns
-- false for them. Owner always passes.
function BiaManager:IsAllowed(p_Name, p_Right)
	if m_ServerOwner:IsOwner(p_Name) then
		return true
	end

	if p_Right == 'map' then
		return m_GameAdmin:CanUseMapFunctions(p_Name)
	elseif p_Right == 'ban' then
		return m_GameAdmin:CanPermanentlyBanPlayers(p_Name)
	elseif p_Right == 'admin' then
		return m_GameAdmin:CanEditGameAdminList(p_Name)
	elseif p_Right == 'any' then
		return m_GameAdmin:IsAdmin(p_Name)
	end

	return false
end

-- Region real-player roster: human = fired Player:Authenticated; after a hot
-- reload a player is unknown until the account GUID decides.  cc:roster

local ZERO_GUID = '00000000-0000-0000-0000-000000000000'

local function HasAccount(p_Player)
	local s_Ok, s_Guid = pcall(function()
		return p_Player.accountGuid
	end)

	if not s_Ok or s_Guid == nil then
		return nil
	end

	local s_Text = tostring(s_Guid)

	if s_Text == '' or s_Text == 'nil' then
		return nil
	end

	return s_Text ~= ZERO_GUID
end

function BiaManager:SeedRosterFromServer()
	for _, l_Player in pairs(PlayerManager:GetPlayers()) do
		if l_Player.name ~= nil and self.m_RealPlayers[l_Player.name] == nil then
			self:ResolveUnknown(l_Player)
		end
	end
end

-- returns true / false / nil (still unknown)
function BiaManager:ResolveUnknown(p_Player)
	local s_Account = HasAccount(p_Player)

	if s_Account ~= nil then
		self.m_RealPlayers[p_Player.name] = s_Account
		self.m_RosterDirty = true
	end

	return s_Account
end

function BiaManager:RosterState(p_Player)
	if p_Player == nil or p_Player.name == nil then
		return false
	end

	local s_State = self.m_RealPlayers[p_Player.name]

	if s_State == nil then
		s_State = self:ResolveUnknown(p_Player)
	end

	return s_State
end

function BiaManager:IsRealPlayer(p_Player)
	return self:RosterState(p_Player) == true
end

function BiaManager:IsKnownBot(p_Player)
	return self:RosterState(p_Player) == false
end

function BiaManager:OnPlayerLeft(p_Player)
	if p_Player ~= nil and p_Player.name ~= nil then
		self.m_RealPlayers[p_Player.name] = nil
		self.m_RosterDirty = true
	end
end

function BiaManager:BotListPayload()
	local s_Bots = {}
	local s_Unknown = {}

	for _, l_Player in pairs(PlayerManager:GetPlayers()) do
		if l_Player.name ~= nil then
			local s_State = self:RosterState(l_Player)

			if s_State == false then
				s_Bots[#s_Bots + 1] = l_Player.name
			elseif s_State == nil then
				s_Unknown[#s_Unknown + 1] = l_Player.name
			end
		end
	end

	return { names = s_Bots, unknown = s_Unknown }
end

-- Names of the online bots (+ still-unknown players). The admin UI uses this
-- instead of guessing from the BOT_ name prefix.
function BiaManager:OnGetBotList(p_Player)
	if not self:IsAllowed(p_Player.name, 'any') or RateLimited(p_Player, 'botlist', 1) then
		return
	end

	NetEvents:SendTo('BiaBotList', p_Player, self:BotListPayload())
end

-- push a fresh bot list to every online admin (join / leave / bot spawn)
function BiaManager:PushBotListToAdmins()
	local s_Payload = nil

	for _, l_Player in pairs(PlayerManager:GetPlayers()) do
		if l_Player.name ~= nil and self:IsRealPlayer(l_Player) and self:IsAllowed(l_Player.name, 'any') then
			s_Payload = s_Payload or self:BotListPayload()
			NetEvents:SendTo('BiaBotList', l_Player, s_Payload)
		end
	end
end

-- bots don't fire Authenticated/Left reliably, so the player set is also
-- compared every 3 s; a change (or a join/leave) refreshes the admins' cache
function BiaManager:RosterTick(p_Delta)
	self.m_RosterTick = self.m_RosterTick + p_Delta

	if self.m_RosterTick < 3 then
		return
	end

	self.m_RosterTick = 0
	local s_Names = {}

	for _, l_Player in pairs(PlayerManager:GetPlayers()) do
		if l_Player.name ~= nil then
			s_Names[#s_Names + 1] = l_Player.name
		end
	end

	table.sort(s_Names)
	local s_Sig = table.concat(s_Names, '\n')

	if s_Sig ~= self.m_RosterSig then
		self.m_RosterSig = s_Sig
		self.m_RosterDirty = true
	end

	if self.m_RosterDirty then
		self.m_RosterDirty = false
		self:PushBotListToAdmins()
	end
end

-- Endregion

-- Region mod.db (every path closes the handle)

function BiaManager:OpenDb()
	if not SQL:Open() then
		print('BIA - SQL:Open failed')
		return false
	end

	local s_Tables = {
		[[CREATE TABLE IF NOT EXISTS map_queue (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			position INTEGER,
			map_index INTEGER,
			map_name TEXT,
			map_mode TEXT,
			is_random BOOLEAN
		)]],
		[[CREATE TABLE IF NOT EXISTS admin_log (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			ts TEXT,
			admin TEXT,
			text TEXT
		)]],
		[[CREATE TABLE IF NOT EXISTS fav_queues (
			name TEXT PRIMARY KEY,
			data TEXT,
			updated TEXT
		)]],
		[[CREATE TABLE IF NOT EXISTS bia_settings (
			key TEXT PRIMARY KEY,
			value TEXT
		)]],
		[[CREATE TABLE IF NOT EXISTS rotation_stats (
			name TEXT PRIMARY KEY,
			kills INTEGER,
			deaths INTEGER,
			score INTEGER,
			maps INTEGER
		)]]
	}

	for _, l_Query in ipairs(s_Tables) do
		if not SQL:Query(l_Query) then
			print('BIA - SQL create failed: ' .. tostring(SQL:Error()))
			SQL:Close()
			return false
		end
	end

	-- one-time upgrade: admin_log gets the unix-time `created` column  cc:admin-log-created
	if not self.m_DbMigrated then
		self.m_DbMigrated = true
		SQL:Query('ALTER TABLE admin_log ADD COLUMN created INTEGER')
		SQL:Query([[UPDATE admin_log SET created = CAST(strftime('%s', ts, 'utc') AS INTEGER)
			WHERE created IS NULL AND ts LIKE '____-__-__ __:__']])
		SQL:Query([[UPDATE admin_log SET created = CAST(strftime('%s', 'now') AS INTEGER) WHERE created IS NULL]])
	end

	return true
end

function BiaManager:LoadQueue()
	if not self:OpenDb() then
		return
	end

	local s_Results = SQL:Query('SELECT * FROM map_queue ORDER BY position ASC')
	SQL:Close()

	self.m_Queue = {}
	self.m_QueueRandom = false

	if not s_Results then
		return
	end

	for _, l_Row in pairs(s_Results) do
		if l_Row['is_random'] == 1 or l_Row['is_random'] == true then
			self.m_QueueRandom = true
		end

		local s_Index = tonumber(l_Row['map_index'])

		if s_Index ~= nil then
			table.insert(self.m_Queue, {
				index = s_Index,
				name = tostring(l_Row['map_name'] or ''),
				mode = tostring(l_Row['map_mode'] or '')
			})
		end
	end

	print('BIA - QUEUE - Loaded ' .. #self.m_Queue .. ' queued map(s) (random=' .. tostring(self.m_QueueRandom) .. ')')
end

function BiaManager:SaveQueue()
	if not self:OpenDb() then
		return false
	end

	-- one transaction instead of one disk sync per row
	local s_InTx = SQL:Query('BEGIN TRANSACTION') and true or false

	if not SQL:Query('DELETE FROM map_queue') then
		print('BIA - QUEUE - Failed to clear table: ' .. tostring(SQL:Error()))
		if s_InTx then SQL:Query('ROLLBACK') end
		SQL:Close()
		return false
	end

	local s_RandomFlag = self.m_QueueRandom and 1 or 0

	for i, l_Entry in ipairs(self.m_Queue) do
		if not SQL:Query('INSERT INTO map_queue (position, map_index, map_name, map_mode, is_random) VALUES (?, ?, ?, ?, ?)',
			i, tonumber(l_Entry.index) or 0, tostring(l_Entry.name or ''), tostring(l_Entry.mode or ''), s_RandomFlag) then
			print('BIA - QUEUE - Failed to insert row ' .. i .. ': ' .. tostring(SQL:Error()))
			if s_InTx then SQL:Query('ROLLBACK') end
			SQL:Close()
			return false
		end
	end

	if s_InTx then
		SQL:Query('COMMIT')
	end

	SQL:Close()
	return true
end

function BiaManager:LoadLog()
	self.m_LogLoaded = true

	if not self:OpenDb() then
		return
	end

	local s_Results = SQL:Query('SELECT * FROM admin_log ORDER BY id DESC LIMIT ' .. LOG_SEND)
	SQL:Close()

	self.m_Log = {}

	if not s_Results then
		return
	end

	-- newest first
	for _, l_Row in pairs(s_Results) do
		table.insert(self.m_Log, {
			t = tostring(l_Row['ts'] or ''),
			text = tostring(l_Row['text'] or '')
		})
	end
end

-- Events:Dispatch('BIA:Log', adminName, text)
function BiaManager:OnLog(p_Admin, p_Text)
	-- a category switched off in the admin log is simply not recorded
	local s_Cat = LogCategory(tostring(p_Text or ''))

	if LOG_SWITCHABLE[s_Cat] and self:GetSetting('logcat_off_' .. s_Cat) == '1' then
		return
	end

	if not self.m_LogLoaded then
		self:LoadLog()
	end

	if not self:OpenDb() then
		return
	end

	local s_Now, s_Ts = DbNow()
	local s_Entry = { t = s_Ts, text = tostring(p_Text or '') }
	table.insert(self.m_Log, 1, s_Entry)

	while #self.m_Log > LOG_SEND do
		table.remove(self.m_Log)
	end

	if not SQL:Query('INSERT INTO admin_log (ts, admin, text, created) VALUES (?, ?, ?, ?)', s_Ts, tostring(p_Admin or ''), s_Entry.text, s_Now) then
		print('BIA - LOG - insert failed: ' .. tostring(SQL:Error()))
	end

	-- size cap: at most LOG_KEEP UNPROTECTED rows. Today and the protected
	-- days are never trimmed, however many rows they hold.
	SQL:Query('DELETE FROM admin_log WHERE id IN (SELECT id FROM admin_log WHERE ' .. LOG_UNPROTECTED_SQL ..
		' ORDER BY created DESC, id DESC LIMIT -1 OFFSET ' .. LOG_KEEP .. ')', s_Now, s_Now)
	SQL:Close()
end

-- Settings changes are logged ONCE, LOG_DEBOUNCE seconds after the last
-- change with the same key: holding a +/- button no longer writes 30 rows.
-- p_Text may be a function, evaluated at flush time (final value).
function BiaManager:LogLater(p_Key, p_Admin, p_Text)
	self.m_PendingLogs = self.m_PendingLogs or {}
	self.m_PendingLogs[p_Key] = { at = SharedUtils:GetTime() + LOG_DEBOUNCE, admin = p_Admin, text = p_Text }
end

function BiaManager:FlushPendingLogs(p_All)
	if self.m_PendingLogs == nil then
		return
	end

	local s_Now = SharedUtils:GetTime()

	for l_Key, l_Entry in pairs(self.m_PendingLogs) do
		if p_All or s_Now >= l_Entry.at then
			self.m_PendingLogs[l_Key] = nil
			local s_Text = l_Entry.text

			if type(s_Text) == 'function' then
				local s_Ok, s_Result = pcall(s_Text)
				s_Text = s_Ok and s_Result or nil
			end

			if s_Text ~= nil then
				self:Log(l_Entry.admin, tostring(s_Text))
			end
		end
	end
end

function BiaManager:Log(p_Admin, p_Text)
	print('BIA - ' .. p_Text)
	self:OnLog(p_Admin, p_Text)
end

-- Endregion

-- Region map list

-- mapList.list returns at most 100 maps per call (BF3 RCON), so page through
-- with an offset. Returns { {count, wordsPerMap, words...}, {current, next} }
-- which is exactly what the WebUI's getCurrentMapRotation() expects.
function BiaManager:GetMapRotationArgs()
	local s_Words = {}
	local s_WordsPerMap = 3
	local s_Total = 0
	local s_Offset = 0

	for _ = 1, 20 do
		local s_Resp

		if s_Offset == 0 then
			s_Resp = RCON:SendCommand('mapList.list')
		else
			s_Resp = RCON:SendCommand('mapList.list', { tostring(s_Offset) })
		end

		if s_Resp == nil or s_Resp[1] ~= 'OK' then
			break
		end

		local s_Count = tonumber(s_Resp[2]) or 0
		s_WordsPerMap = tonumber(s_Resp[3]) or 3

		for i = 4, 3 + s_Count * s_WordsPerMap do
			table.insert(s_Words, s_Resp[i] or '')
		end

		s_Total = s_Total + s_Count

		if s_Count < 100 then
			break
		end

		s_Offset = s_Offset + s_Count
	end

	local s_List = { tostring(s_Total), tostring(s_WordsPerMap) }

	for _, l_Word in ipairs(s_Words) do
		table.insert(s_List, l_Word)
	end

	local s_Indices = ' '
	local s_Idx = RCON:SendCommand('mapList.getMapIndices')

	if s_Idx ~= nil and s_Idx[2] ~= nil then
		table.remove(s_Idx, 1)
		s_Indices = s_Idx
	end

	self.m_MapCount = s_Total
	return { s_List, s_Indices }, s_Total
end

-- engine codes + English label of a 1-based map list index, read from the
-- server's own map list (never from the client)
function BiaManager:MapAt(p_Index)
	local s_Args = self:GetMapRotationArgs()
	local s_List = s_Args[1]
	local s_Wpm = tonumber(s_List[2]) or 3
	local s_Count = tonumber(s_List[1]) or 0
	local s_Index = math.floor(tonumber(p_Index) or 0)

	if s_Index < 1 or s_Index > s_Count then
		return nil
	end

	local s_Base = 3 + (s_Index - 1) * s_Wpm
	local s_Map = tostring(s_List[s_Base] or '')
	local s_Mode = tostring(s_List[s_Base + 1] or '')
	local s_Name = MAP_NAMES[s_Map] or s_Map
	local s_ModeName = MODE_NAMES[s_Mode] or s_Mode

	return {
		index = s_Index,
		map = s_Map,
		gm = s_Mode,
		name = s_Name,
		modeName = s_ModeName,
		label = s_ModeName ~= '' and (s_Name .. ' (' .. s_ModeName .. ')') or s_Name
	}
end

function BiaManager:BroadcastMapRotation()
	local s_Args = self:GetMapRotationArgs()
	NetEvents:Broadcast('MapRotation', s_Args)
end

function BiaManager:OnGetMapRotation(p_Player)
	-- mapList.list pages through RCON: public, so rate limited per player
	if RateLimited(p_Player, 'maprot', 1) then
		return
	end

	local s_Args = self:GetMapRotationArgs()
	NetEvents:SendTo('BiaMapRotation', p_Player, s_Args)
end

function BiaManager:OnReloadMapList(p_Player)
	if not self:IsAllowed(p_Player.name, 'map') then
		return
	end

	local s_Resp = RCON:SendCommand('mapList.load')

	if s_Resp == nil or s_Resp[1] ~= 'OK' then
		local s_Parts = {}

		if s_Resp ~= nil then
			for _, l_Word in ipairs(s_Resp) do
				table.insert(s_Parts, tostring(l_Word))
			end
		end

		local s_Reason = #s_Parts > 0 and table.concat(s_Parts, ' ') or 'no response'
		print('BIA - MAPLIST - mapList.load failed: ' .. s_Reason)
		Popup(p_Player, 'Reload failed.', 'Server said: ' .. s_Reason .. '. The whole file is rejected if ONE line is bad (unknown map name, mode that map does not have, or a hidden BOM / empty line). The old rotation is still active.')
		return
	end

	local s_Args, s_Count = self:GetMapRotationArgs()
	NetEvents:Broadcast('MapRotation', s_Args)
	self:Log(p_Player.name, p_Player.name .. ' reloaded maplist.txt (' .. s_Count .. ' maps)')
	Popup(p_Player, 'Map list reloaded.', s_Count .. ' maps loaded from maplist.txt. If the order changed, check the queue - it stores list positions.')
end

-- Endregion

-- Region queue

function BiaManager:BroadcastQueue()
	NetEvents:Broadcast('MapQueue', { random = self.m_QueueRandom, maps = self.m_Queue })
end

function BiaManager:ApplyNextMap()
	if #self.m_Queue == 0 then
		return false
	end

	local s_Index = tonumber(self.m_Queue[1].index)

	if s_Index == nil then
		return false
	end

	-- WebUI list is 1-based, mapList.setNextMapIndex is 0-based.
	RCON:SendCommand('mapList.setNextMapIndex', { tostring(s_Index - 1) })
	print('BIA - QUEUE - Next map set to index ' .. (s_Index - 1) .. ' (' .. tostring(self.m_Queue[1].name) .. ')')
	return true
end

function BiaManager:PickRandomHead()
	if self.m_QueueRandom and #self.m_Queue > 1 then
		-- never pick the map that just went to the back (index #queue)
		local s_Pick = MathUtils:GetRandomInt(1, #self.m_Queue - 1)
		local s_Chosen = table.remove(self.m_Queue, s_Pick)
		table.insert(self.m_Queue, 1, s_Chosen)
	end
end

function BiaManager:OnSaveMapQueue(p_Player, p_Payload)
	if not self:IsAllowed(p_Player.name, 'map') then
		print('BIA - QUEUE - Save denied for ' .. p_Player.name)
		return
	end

	local s_Data = DecodePayload(p_Payload, 'table')

	if s_Data == nil then
		print('BIA - QUEUE - SaveMapQueue: invalid payload from ' .. p_Player.name)
		return
	end

	self.m_QueueLoaded = true
	self.m_QueueRandom = s_Data.random == true
	self.m_Queue = {}

	-- names come from our own map list (English, for chat): the client's
	-- labels are in that admin's UI language and were not trusted anyway
	if type(s_Data.maps) == 'table' then
		local s_Rot = self:GetMapRotationArgs()
		local s_List = s_Rot[1]
		local s_Wpm = tonumber(s_List[2]) or 3
		local s_Count = tonumber(s_List[1]) or 0

		for _, l_Entry in ipairs(s_Data.maps) do
			if #self.m_Queue >= 256 then
				break
			end

			local s_Index = type(l_Entry) == 'table' and tonumber(l_Entry.index) or nil

			if s_Index ~= nil then
				s_Index = math.floor(s_Index)
			end

			if s_Index ~= nil and s_Index >= 1 and (s_Count == 0 or s_Index <= s_Count) then
				local s_Base = 3 + (s_Index - 1) * s_Wpm
				local s_Map = tostring(s_List[s_Base] or '')
				local s_Gm = tostring(s_List[s_Base + 1] or '')

				table.insert(self.m_Queue, {
					index = s_Index,
					name = MAP_NAMES[s_Map] or (s_Map ~= '' and s_Map or ('MAP ' .. s_Index)),
					mode = MODE_NAMES[s_Gm] or s_Gm
				})
			end
		end
	end

	local s_Ok = self:SaveQueue()

	if #self.m_Queue > 0 then
		self:ApplyNextMap()
		self:BroadcastMapRotation()
	end

	self:BroadcastQueue()

	if s_Ok then
		print('BIA - QUEUE - ' .. p_Player.name .. ' saved queue (' .. #self.m_Queue .. ' maps, random=' .. tostring(self.m_QueueRandom) .. ')')
	else
		print('BIA - QUEUE - Save FAILED for ' .. p_Player.name)
	end
end

function BiaManager:OnGetMapQueue(p_Player)
	NetEvents:SendTo('MapQueue', p_Player, { random = self.m_QueueRandom, maps = self.m_Queue })
end

-- The UI says it is loaded (boot.js): re-send rights + state. Never assigns
-- a NEW owner.  cc:hot-reload-rights
function BiaManager:OnClientReady(p_Player)
	if p_Player == nil or RateLimited(p_Player, 'ready', 5) then
		return
	end

	-- answered 2 s later, not inside the reload burst: the client has just
	-- re-created its UI and every module is still re-subscribing
	self.m_ReadyQueue = self.m_ReadyQueue or {}
	self.m_ReadyQueue[p_Player.name] = SharedUtils:GetTime() + 2
end

function BiaManager:ProcessReadyQueue()
	if self.m_ReadyQueue == nil then
		return
	end

	local s_Now = SharedUtils:GetTime()

	for l_Name, l_At in pairs(self.m_ReadyQueue) do
		if s_Now >= l_At then
			self.m_ReadyQueue[l_Name] = nil
			local s_Player = PlayerManager:GetPlayerByName(l_Name)

			if s_Player ~= nil then
				self:SendReadyState(s_Player)
			end
		end
	end
end

-- bia.reload: re-read BIA's settings from mod.db, re-send rights + UI state;
-- other extensions untouched; code changes still need a full reload.  cc:bia-reload
function BiaManager:SoftReload()
	self.m_VoteShare = nil
	self.m_HideEnemyKits = nil
	self.m_MapChangeMode = nil
	self.m_InstaOpen = nil
	self.m_Eor = {}
	self.m_LogLoaded = false
	self:LoadLog()
	self.m_QueueLoaded = false
	self:LoadQueue()

	for _, l_Name in ipairs({ 'BiaKills', 'BiaWelcome', 'BiaRound', 'BiaTickets' }) do
		pcall(function()
			local s_Plugin = require(l_Name)
			s_Plugin.m_EnabledLoaded = false

			if s_Plugin.LoadValues ~= nil then
				s_Plugin:LoadValues()
			end
		end)
	end

	m_BiaLog.m_Level = nil
	require('ServerOwner'):LoadOwner()
	require('GameAdmin'):RestoreCache()
	self:SeedRosterFromServer()
	self:BroadcastQueue()

	local s_Count = 0

	for _, l_Player in pairs(PlayerManager:GetPlayers()) do
		if self:IsRealPlayer(l_Player) then
			self:SendReadyState(l_Player)
			s_Count = s_Count + 1
		end
	end

	self.m_RosterDirty = true
	return s_Count
end

function BiaManager:SendReadyState(p_Player)
	local s_Owner = require('ServerOwner')

	if s_Owner.m_Owner ~= nil and s_Owner.m_Owner == p_Player.name then
		NetEvents:SendTo('ServerOwnerRights', p_Player)
	end

	require('GameAdmin'):OnAuthenticated(p_Player)

	pcall(function()
		require('ModSettings'):OnAuthenticated(p_Player)
		require('GeneralSettings'):OnAuthenticated(p_Player)
	end)

	if #self.m_Queue > 0 or self.m_QueueRandom then
		NetEvents:SendTo('MapQueue', p_Player, { random = self.m_QueueRandom, maps = self.m_Queue })
	end

	self:OnGetEnemyKits(p_Player)
	self:OnGetEorProfiles(p_Player)
	NetEvents:SendTo('BiaVoteShare', p_Player, { pct = self:GetVoteShare() })
	NetEvents:SendTo('BiaLogLevel', p_Player, m_BiaLog:Level())
	print('BIA - READY - UI ready from ' .. p_Player.name .. ', rights re-sent')
end

function BiaManager:OnPlayerAuthenticated(p_Player)
	self.m_RealPlayers[p_Player.name] = true
	self.m_RosterDirty = true

	if #self.m_Queue > 0 or self.m_QueueRandom then
		NetEvents:SendTo('MapQueue', p_Player, { random = self.m_QueueRandom, maps = self.m_Queue })
	end

	self:OnGetEnemyKits(p_Player)
	self:OnGetEorProfiles(p_Player)
	NetEvents:SendTo('BiaVoteShare', p_Player, { pct = self:GetVoteShare() })
	NetEvents:SendTo('BiaLogLevel', p_Player, m_BiaLog:Level())
end

-- The queue only advances when the map that actually loaded IS the queue head.
function BiaManager:OnLevelLoaded(p_LevelName, p_GameMode, p_Round, p_RoundsPerMap)
	self.m_WarmupUntil = SharedUtils:GetTime() + 12
	self:ClearMapVote()

	if not self.m_QueueLoaded then
		self:LoadQueue()
		self.m_QueueLoaded = true
	end

	local s_Args, s_Count = self:GetMapRotationArgs()
	print('BIA - MAPLIST - ' .. s_Count .. ' map(s) in the server rotation')

	if #self.m_Queue > 0 then
		local s_Current = nil

		if type(s_Args[2]) == 'table' then
			s_Current = tonumber(s_Args[2][1])
		end

		local s_Head = tonumber(self.m_Queue[1].index)

		if s_Current == nil or s_Head == nil or s_Head - 1 == s_Current then
			local s_Played = table.remove(self.m_Queue, 1)
			table.insert(self.m_Queue, s_Played)
			self:PickRandomHead()
		else
			print('BIA - QUEUE - Loaded map is not the queue head, queue kept as is')
		end

		self:SaveQueue()
		self:ApplyNextMap()
		self:BroadcastMapRotation()
	end

	self:BroadcastQueue()

	-- round state, EOR profile, rotation clock, log housekeeping
	m_BiaLog:Info('LEVEL', 'level loaded, map change mode=%s', tostring(self:GetMapChangeMode()))
	m_BiaLog:Info('VERIFY', 'level mode=%s', tostring(self:GetMapChangeMode()))
	self.m_RoundEnding = false
	self.m_RoundEndingSince = nil
	self.m_EndRoundCheckAt = nil
	self.m_LevelStart = SharedUtils:GetTime()
	-- restart timers belong to the map that just went away
	self.m_RestartStatsAt = nil
	self.m_RestartTries = nil

	if self.m_RestartAfterLoad or self.m_ResetScoresAfterLoad then
		-- 'restart' map change mode, or an endRound that the server refused and
		-- that fell back to runNextRound: restartRound resets the carried scores
		self.m_RestartAfterLoad = false
		self.m_ResetScoresAfterLoad = false
		self.m_RestartAt = SharedUtils:GetTime() + RESTART_DELAY
	end

	self:SendEor('regular')
	self:AutoCleanLog()
	self:StartRoundStats()
	self.m_RosterDirty = true
end

function BiaManager:OnAnnounceQueue(p_Player)
	if not self:IsAllowed(p_Player.name, 'map') then
		return
	end

	if #self.m_Queue == 0 then
		RCON:SendCommand('admin.say', { 'Map queue is empty.', 'all' })
		return
	end

	local s_Parts = {}

	for i = 1, math.min(#self.m_Queue, 5) do
		table.insert(s_Parts, i .. '. ' .. tostring(self.m_Queue[i].name))
	end

	if #self.m_Queue > 5 then
		table.insert(s_Parts, '... +' .. (#self.m_Queue - 5) .. ' more')
	end

	local s_Msg = 'Next maps: ' .. table.concat(s_Parts, ' | ')

	if self.m_QueueRandom then
		s_Msg = s_Msg .. ' (random mode)'
	end

	RCON:SendCommand('admin.say', { s_Msg, 'all' })
end

-- Instavote: a map vote like the Vote button (same window, F8/F9, turnout);
-- when it passes the map loads right away (LoadInstaMap) instead of becoming
-- the next map. Players only when "Instavote for everyone" is on, with their
-- own cooldown; admins/owner always.  cc:instavote
function BiaManager:OnInstaMap(p_Player, p_Payload)
	if SharedUtils:GetTime() < (self.m_WarmupUntil or 0) then
		Popup(p_Player, "Can't vote in pre-round.", 'Wait until the round has started, then try again.')
		return
	end

	if self.m_MapVote ~= nil then
		Popup(p_Player, 'Vote in progress.', 'A map vote is already running.')
		return
	end

	-- only the index is taken from the client; the label comes from our list
	local s_Data = DecodePayload(p_Payload)
	local s_Index = nil

	if type(s_Data) == 'table' then
		s_Index = tonumber(s_Data.index)
	elseif type(s_Data) == 'number' then
		s_Index = s_Data
	end

	local s_Entry = s_Index ~= nil and self:MapAt(s_Index) or nil

	if s_Entry == nil then
		Popup(p_Player, 'Error.', 'That map is not in the rotation anymore. Refresh the list.')
		return
	end

	local s_IsAdmin = self:IsAllowed(p_Player.name, 'map')

	if not s_IsAdmin and not self:IsInstaOpen() then
		Popup(p_Player, 'Error.', 'Only admins can instavote on this server.')
		m_BiaLog:Warn('VERIFY', 'instavote requester=%s admin=0 open=0 result=deny', p_Player.name)
		return
	end

	local s_Now = SharedUtils:GetTime()

	if not s_IsAdmin then
		local s_Wait = math.ceil((self.m_InstaReadyAt or 0) - s_Now)

		if s_Wait > 0 then
			Popup(p_Player, 'Instavote cooling down.', 'The next instavote is available in ' .. s_Wait .. 's.')
			m_BiaLog:Warn('VERIFY', 'instavote requester=%s admin=0 open=1 result=cooldown wait=%s', p_Player.name, tostring(s_Wait))
			return
		end

		self.m_InstaReadyAt = s_Now + INSTA_COOLDOWN
	end

	m_BiaLog:Info('VERIFY', 'instavote requester=%s admin=%s open=%s result=vote map=%s', p_Player.name, s_IsAdmin and '1' or '0', self:IsInstaOpen() and '1' or '0', s_Entry.label)
	self:StartMapVote(p_Player, s_Entry, true)
end

-- a passed instavote: set the voted map as next and end the round now
function BiaManager:LoadInstaMap(p_Vote)
	local s_Label = p_Vote.label
	local s_Resp = RCON:SendCommand('mapList.setNextMapIndex', { tostring(p_Vote.index - 1) })

	if s_Resp == nil or s_Resp[1] ~= 'OK' then
		AnnounceSay('Instavote passed, but loading ' .. s_Label .. ' failed.')
		m_BiaLog:Error('INSTA', 'setNextMapIndex failed: %s', tostring(s_Resp and s_Resp[1]))
		return
	end

	m_BiaLog:Info('VERIFY', 'vote result=pass map=%s insta=1', s_Label)
	AnnounceSay('Instavote passed: ' .. s_Label .. ' - loading now (' .. p_Vote.yesCount .. 'Y / ' .. p_Vote.noCount .. 'N).')
	self:EndRoundWith('insta')
	self:OnLog(p_Vote.starter, 'Instavote passed: ' .. s_Label)
	m_BiaLog:Info('INSTA', '%s insta-loaded %s (%sY/%sN)', tostring(p_Vote.starter), s_Label, p_Vote.yesCount, p_Vote.noCount)
end

-- Endregion

-- Region say / yell

function BiaManager:OnSay(p_Player, p_Payload)
	if not self:IsAllowed(p_Player.name, 'any') then
		return
	end

	local s_Data = DecodePayload(p_Payload, 'table')

	if s_Data == nil then
		return
	end

	local s_Text = tostring(s_Data.text or ''):gsub('[%c]', ' ')
	s_Text = Utf8Cut(s_Text, 110)

	if s_Text:match('^%s*$') then
		return
	end

	if s_Data.yell == 'big' then
		s_Text = Utf8Cut(s_Text, 90)
		NetEvents:Broadcast('BiaBigYell', { text = s_Text, from = p_Player.name, seconds = BIGYELL_SECONDS })
		self:Log(p_Player.name, p_Player.name .. ' BIG-yelled: ' .. s_Text)
	elseif s_Text:find('[\224-\239]') ~= nil then
		-- 3-byte UTF-8 = Chinese/Japanese (Cyrillic is 2-byte and works in
		-- BF3 chat). BF3 can't draw CJK, so every client's BIA draws it.
		local s_Kind = s_Data.yell == true and 'yell' or 'say'
		NetEvents:Broadcast('BiaChatOverlay', { kind = s_Kind, text = s_Text, from = p_Player.name, seconds = tonumber(YELL_SECONDS) })
		self:Log(p_Player.name, p_Player.name .. (s_Kind == 'yell' and ' yelled: ' or ' said: ') .. s_Text)
	elseif s_Data.yell == true then
		RCON:SendCommand('admin.yell', { s_Text, YELL_SECONDS, 'all' })
		self:Log(p_Player.name, p_Player.name .. ' yelled: ' .. s_Text)
	else
		RCON:SendCommand('admin.say', { '[' .. p_Player.name .. '] ' .. s_Text, 'all' })
		self:Log(p_Player.name, p_Player.name .. ' said: ' .. s_Text)
	end
end

-- Endregion

-- Region ban list

function BiaManager:FormatBanDuration(p_BanType, p_Value)
	if p_BanType == 'perm' then
		return 'permanent'
	end

	if p_BanType == 'rounds' then
		return (p_Value or '?') .. ' round(s)'
	end

	local s_Seconds = tonumber(p_Value)

	if s_Seconds == nil then
		return 'unknown'
	end

	local s_Minutes = s_Seconds / 60

	if s_Minutes < 60 then
		return string.format('%.0f min', s_Minutes)
	end

	local s_Hours = s_Minutes / 60

	if s_Hours < 24 then
		return string.format('%.1f hrs', s_Hours)
	end

	return string.format('%.1f days', s_Hours / 24)
end

function BiaManager:OnGetBanList(p_Player)
	if not self:IsAllowed(p_Player.name, 'ban') then
		return
	end

	local s_Bans = {}
	local s_Offset = 0

	-- banList.list is paged (100 per call) just like mapList.list
	for _ = 1, 10 do
		local s_Response

		if s_Offset == 0 then
			s_Response = RCON:SendCommand('banList.list')
		else
			s_Response = RCON:SendCommand('banList.list', { tostring(s_Offset) })
		end

		if s_Response == nil or s_Response[1] ~= 'OK' then
			break
		end

		local i = 2
		local s_PageCount = 0

		while s_Response[i] ~= nil and s_Response[i + 1] ~= nil do
			local s_IdType = s_Response[i]
			local s_Id = s_Response[i + 1]

			if s_IdType == 'name' or s_IdType == 'guid' then
				table.insert(s_Bans, {
					name = s_Id,
					idType = s_IdType,
					reason = self:FormatBanDuration(s_Response[i + 2], s_Response[i + 3]) .. ' - ' .. (s_Response[i + 4] or 'no reason')
				})
			end

			s_PageCount = s_PageCount + 1
			i = i + 5
		end

		if s_PageCount < 100 then
			break
		end

		s_Offset = s_Offset + s_PageCount
	end

	NetEvents:SendTo('BanList', p_Player, s_Bans)
end

function BiaManager:OnUnbanPlayer(p_Player, p_Name)
	if not self:IsAllowed(p_Player.name, 'ban') then
		return
	end

	-- the list shows name AND guid bans; try both id types
	RCON:SendCommand('banList.remove', { 'name', p_Name })
	RCON:SendCommand('banList.remove', { 'guid', p_Name })
	RCON:SendCommand('banList.save')
	self:Log(p_Player.name, p_Player.name .. ' unbanned ' .. tostring(p_Name))

	Popup(p_Player, 'Unbanned.', tostring(p_Name) .. ' has been removed from the ban list.')
	self:OnGetBanList(p_Player)
end

-- Endregion

-- Region admin list

function BiaManager:OnGetAdminList(p_Player)
	if not self:IsAllowed(p_Player.name, 'admin') then
		return
	end

	local s_Admins = {}
	local s_OwnerResponse = RCON:SendCommand('vars.serverOwner')

	if s_OwnerResponse ~= nil and s_OwnerResponse[2] ~= nil and s_OwnerResponse[2] ~= 'OwnerNotSet' then
		table.insert(s_Admins, { name = s_OwnerResponse[2], rights = 'server owner (all rights)' })
	end

	local s_Response = RCON:SendCommand('gameAdmin.list')

	if s_Response ~= nil and s_Response[1] == 'OK' then
		local i = 2

		while s_Response[i] ~= nil do
			local s_Count = tonumber(s_Response[i + 1])

			if s_Count == nil then
				break
			end

			table.insert(s_Admins, { name = s_Response[i], rights = s_Count .. ' right(s)' })
			i = i + 2 + s_Count
		end
	end

	NetEvents:SendTo('AdminList', p_Player, s_Admins)
end

function BiaManager:OnAddAdmin(p_Player, p_Name)
	if not self:IsAllowed(p_Player.name, 'admin') then
		return
	end

	if type(p_Name) ~= 'string' or p_Name == '' then
		return
	end

	-- bots never authenticate, so the real-player registry is the reliable test
	local s_Target = PlayerManager:GetPlayerByName(p_Name)

	if s_Target ~= nil and not self:IsRealPlayer(s_Target) then
		Popup(p_Player, 'That is a bot.', p_Name .. ' cannot be promoted.')
		return
	end

	-- name + 13 rights, order required by gameAdmin
	RCON:SendCommand('gameAdmin.add', {
		p_Name,
		'true',  -- canMovePlayers
		'true',  -- canKillPlayers
		'true',  -- canKickPlayers
		'false', -- canTemporaryBanPlayers
		'false', -- canPermanentlyBanPlayers
		'false', -- canEditGameAdminList
		'false', -- canEditBanList
		'false', -- canEditMapList
		'false', -- canUseMapFunctions
		'false', -- canAlterServerSettings
		'false', -- canEditReservedSlotsList
		'false', -- canEditTextChatModerationList
		'false'  -- canShutdownServer
	})
	RCON:SendCommand('gameAdmin.save')
	self:Log(p_Player.name, p_Player.name .. ' promoted ' .. p_Name .. ' to admin')

	Popup(p_Player, 'Admin added.', p_Name .. ' is now an admin with move, kill and kick rights.')
	self:OnGetAdminList(p_Player)
end

function BiaManager:OnRemoveAdmin(p_Player, p_Name)
	if not self:IsAllowed(p_Player.name, 'admin') then
		return
	end

	RCON:SendCommand('gameAdmin.remove', { p_Name })
	RCON:SendCommand('gameAdmin.save')
	self:Log(p_Player.name, p_Player.name .. ' removed admin ' .. tostring(p_Name))

	self:OnGetAdminList(p_Player)
end

function BiaManager:OnGetAdminLog(p_Player)
	if not self:IsAllowed(p_Player.name, 'any') then
		return
	end

	if not self.m_LogLoaded then
		self:LoadLog()
	end

	NetEvents:SendTo('BiaAdminLog', p_Player, self.m_Log)
	NetEvents:SendTo('BiaLogCats', p_Player, self:LogCatsPayload())
end

-- Endregion

-- Region map vote

function BiaManager:ClearMapVote(p_Silent)
	if self.m_MapVote ~= nil and not p_Silent then
		NetEvents:Broadcast('MapVoteEnd', { success = false, name = self.m_MapVote.name or '', map = self.m_MapVote.map, gm = self.m_MapVote.gm, cancelled = true })
	end

	self.m_MapVote = nil
end

function BiaManager:VoteCounts()
	return {
		yes = self.m_MapVote.yesCount,
		no = self.m_MapVote.noCount,
		needed = self.m_MapVote.needed
	}
end

function BiaManager:OnStartMapVote(p_Player, p_Payload)
	if SharedUtils:GetTime() < (self.m_WarmupUntil or 0) then
		Popup(p_Player, "Can't vote in pre-round.", 'Wait until the round has started, then try again.')
		return
	end

	if self.m_MapVote ~= nil then
		Popup(p_Player, 'Vote in progress.', 'A map vote is already running.')
		return
	end

	-- one global cooldown for map votes started by regular players
	local s_IsAdmin = self:IsAllowed(p_Player.name, 'map')

	if not s_IsAdmin then
		local s_Wait = math.ceil((self.m_MapVoteReadyAt or 0) - SharedUtils:GetTime())

		if s_Wait > 0 then
			Popup(p_Player, 'Cooldown is running.', 'Please wait ' .. s_Wait .. ' seconds and try again.')
			return
		end
	end

	-- Only the 1-based list index is read from the client.
	local s_Data = DecodePayload(p_Payload, 'table')

	if s_Data == nil then
		return
	end

	local s_Entry = self:MapAt(s_Data.index)

	if s_Entry == nil then
		return
	end

	self:StartMapVote(p_Player, s_Entry, false)

	if not s_IsAdmin then
		self.m_MapVoteReadyAt = SharedUtils:GetTime() + MAPVOTE_COOLDOWN
	end
end

-- one map vote for both buttons: Vote (passed = next map / queue head) and
-- Insta (passed = loads right away). Same window, F8/F9, turnout and rules.
function BiaManager:StartMapVote(p_Player, s_Entry, p_Insta)
	local s_PlayerCount = self:CountRealPlayers()
	local s_Seconds = VOTE_SECONDS

	if s_PlayerCount <= 1 then
		s_Seconds = 1
	end

	self.m_MapVote = {
		index = s_Entry.index,
		map = s_Entry.map,
		gm = s_Entry.gm,
		name = s_Entry.name,
		mode = s_Entry.modeName,
		label = s_Entry.label,
		starter = p_Player.name,
		yes = { [p_Player.name] = true },
		no = {},
		yesCount = 1,
		noCount = 0,
		endsAt = SharedUtils:GetTime() + s_Seconds,
		-- TURNOUT needed (yes + no), see TryResolveMapVote
		needed = math.max(1, math.ceil(s_PlayerCount * self:GetVoteShare() / 100)),
		playerCount = s_PlayerCount,
		insta = p_Insta == true
	}

	NetEvents:Broadcast('MapVoteStart', {
		map = s_Entry.map,
		gm = s_Entry.gm,
		name = s_Entry.name,
		mode = s_Entry.modeName,
		seconds = s_Seconds,
		yes = 1,
		no = 0,
		needed = self.m_MapVote.needed,
		insta = p_Insta == true
	})

	if p_Insta then
		AnnounceSay(p_Player.name .. ' started an instavote: ' .. s_Entry.label .. ' - loads right away if it passes - F8 yes / F9 no')
		self:Log(p_Player.name, p_Player.name .. ' started an instavote for ' .. s_Entry.label)
	else
		AnnounceSay(p_Player.name .. ' started a vote for next map: ' .. s_Entry.label .. ' - F8 yes / F9 no')
		self:Log(p_Player.name, p_Player.name .. ' started a map vote for ' .. s_Entry.label)
	end
end

function BiaManager:CountRealPlayers()
	local s_Count = 0

	for _, l_Player in pairs(PlayerManager:GetPlayers()) do
		if self:IsRealPlayer(l_Player) then
			s_Count = s_Count + 1
		end
	end

	return s_Count
end

-- map vote turnout share in percent (mod.db mapvote_share)
function BiaManager:GetVoteShare()
	if self.m_VoteShare == nil then
		local s_Saved = tonumber(self:GetSetting('mapvote_share'))
		self.m_VoteShare = math.max(VOTE_SHARE_MIN, math.min(VOTE_SHARE_MAX, math.floor(s_Saved or VOTE_SHARE_DEFAULT)))
	end

	return self.m_VoteShare
end

function BiaManager:OnSetVoteShare(p_Player, p_Payload)
	if not self:IsAllowed(p_Player.name, 'map') then
		return
	end

	local s_Pct = tonumber(DecodePayload(p_Payload))

	if s_Pct == nil then
		return
	end

	s_Pct = math.max(VOTE_SHARE_MIN, math.min(VOTE_SHARE_MAX, math.floor(s_Pct / 5 + 0.5) * 5))
	self.m_VoteShare = s_Pct
	self:SetSetting('mapvote_share', tostring(s_Pct))
	NetEvents:Broadcast('BiaVoteShare', { pct = s_Pct })
	local s_By = p_Player.name
	self:LogLater('voteshare', s_By, function()
		return s_By .. ' set the map vote turnout to ' .. self:GetVoteShare() .. '%'
	end)
end

function BiaManager:CastVote(p_Player, p_Yes)
	local s_Vote = self.m_MapVote

	if s_Vote == nil then
		return
	end

	-- only real players vote (bots never send this, but unknown/forged senders
	-- must not count either: the turnout is computed from real players)
	if not self:IsRealPlayer(p_Player) then
		return
	end

	local s_Name = p_Player.name
	local s_Mine = p_Yes and s_Vote.yes or s_Vote.no
	local s_Other = p_Yes and s_Vote.no or s_Vote.yes

	if s_Mine[s_Name] then
		return
	end

	if s_Other[s_Name] then
		s_Other[s_Name] = nil

		if p_Yes then
			s_Vote.noCount = math.max(0, s_Vote.noCount - 1)
		else
			s_Vote.yesCount = math.max(0, s_Vote.yesCount - 1)
		end
	end

	s_Mine[s_Name] = true

	if p_Yes then
		s_Vote.yesCount = s_Vote.yesCount + 1
	else
		s_Vote.noCount = s_Vote.noCount + 1
	end

	NetEvents:Broadcast('MapVoteUpdate', self:VoteCounts())

	-- resolve early only when the result can no longer change
	if s_Vote.playerCount > 1 then
		local s_Remaining = math.max(0, s_Vote.playerCount - s_Vote.yesCount - s_Vote.noCount)
		local s_Turnout = s_Vote.yesCount + s_Vote.noCount
		local s_YesWins = s_Vote.yesCount > s_Vote.noCount + s_Remaining and s_Turnout >= s_Vote.needed
		local s_YesLost = s_Vote.noCount >= s_Vote.yesCount + s_Remaining

		if s_YesWins or s_YesLost then
			self:TryResolveMapVote(true)
		end
	end
end

function BiaManager:OnMapVoteYes(p_Player)
	self:CastVote(p_Player, true)
end

function BiaManager:OnMapVoteNo(p_Player)
	self:CastVote(p_Player, false)
end

function BiaManager:OnCancelMapVote(p_Player)
	if not self:IsAllowed(p_Player.name, 'map') or self.m_MapVote == nil then
		return
	end

	local s_Name = self.m_MapVote.label
	self:ClearMapVote()
	AnnounceSay('Map vote for ' .. s_Name .. ' was cancelled by an admin.')
	self:Log(p_Player.name, p_Player.name .. ' cancelled the map vote for ' .. s_Name)
end

function BiaManager:TryResolveMapVote(p_ForceExpire)
	local s_Vote = self.m_MapVote
	if s_Vote == nil then
		return
	end
	local s_Expired = p_ForceExpire or (SharedUtils:GetTime() >= s_Vote.endsAt)
	if not s_Expired then
		return
	end
	local s_TotalVotes = s_Vote.yesCount + s_Vote.noCount
	local s_MetQuorum = s_TotalVotes >= s_Vote.needed
	local s_Success = s_MetQuorum and s_Vote.yesCount > s_Vote.noCount
	local s_Msg = s_Vote.label
	if s_Success and s_Vote.insta then
		NetEvents:Broadcast('MapVoteEnd', { success = true, name = s_Vote.name, mode = s_Vote.mode, map = s_Vote.map, gm = s_Vote.gm, insta = true })
		self.m_MapVote = nil
		self:LoadInstaMap(s_Vote)
		return
	elseif s_Success then
		-- the voted map becomes the queue head (next map)
		local s_Found = nil

		for l_i, l_Entry in ipairs(self.m_Queue) do
			if tonumber(l_Entry.index) == tonumber(s_Vote.index) then
				s_Found = table.remove(self.m_Queue, l_i)
				break
			end
		end

		if s_Found == nil then
			s_Found = { index = s_Vote.index, name = s_Vote.name, mode = s_Vote.mode }
		end

		-- the voted map becomes the queue head (next map)
		table.insert(self.m_Queue, 1, s_Found)
		self:SaveQueue()
		self:ApplyNextMap()
		self:BroadcastMapRotation()
		self:BroadcastQueue()
		m_BiaLog:Info('VERIFY', 'vote result=pass map=%s moved_to_head=1 head=%s', s_Msg, tostring(self.m_Queue[1] and self.m_Queue[1].name))
		AnnounceSay('Map vote passed: ' .. s_Msg .. ' is next (' .. s_Vote.yesCount .. 'Y / ' .. s_Vote.noCount .. 'N).')
		m_BiaLog:Info('VOTE', 'passed: %s (%sY/%sN)', s_Msg, s_Vote.yesCount, s_Vote.noCount)
		AnnounceYell('Next Map: ' .. s_Msg, 10)
		self:OnLog(s_Vote.starter, 'Map vote passed: ' .. s_Msg)
	else
		m_BiaLog:Warn('VERIFY', 'vote result=fail map=%s insta=%s', s_Msg, s_Vote.insta and '1' or '0')
		AnnounceSay((s_Vote.insta and 'Instavote failed for ' or 'Map vote failed for ') .. s_Msg .. ' (' .. s_Vote.yesCount .. 'Y / ' .. s_Vote.noCount .. 'N).')
		m_BiaLog:Warn('VOTE', 'failed: %s (%sY/%sN)', s_Msg, s_Vote.yesCount, s_Vote.noCount)
	end
	NetEvents:Broadcast('MapVoteEnd', { success = s_Success, name = s_Vote.name, mode = s_Vote.mode, map = s_Vote.map, gm = s_Vote.gm, insta = s_Vote.insta })
	self.m_MapVote = nil
end
function BiaManager:OnEngineUpdate(p_Delta)
	self:OnEngineUpdateRound(p_Delta)

	if self.m_MapVote == nil then
		return
	end

	self.m_VoteTick = self.m_VoteTick + p_Delta

	if self.m_VoteTick < 0.5 then
		return
	end

	self.m_VoteTick = 0

	if SharedUtils:GetTime() < (self.m_WarmupUntil or 0) then
		print('BIA - MAPVOTE - Cancelled (pre-round / level load)')
		self:ClearMapVote()
		return
	end

	if SharedUtils:GetTime() >= self.m_MapVote.endsAt then
		self:TryResolveMapVote(true)
	end
end

-- Endregion

-- Region favorite queues (max 10, mod.db table fav_queues)

function BiaManager:ReadFavs()
	local s_Favs = {}

	if not self:OpenDb() then
		return s_Favs
	end

	local s_Rows = SQL:Query('SELECT name, data FROM fav_queues ORDER BY name COLLATE NOCASE ASC')
	SQL:Close()

	if not s_Rows then
		return s_Favs
	end

	for _, l_Row in pairs(s_Rows) do
		local s_Data = json.decode(tostring(l_Row['data'] or '')) or {}
		table.insert(s_Favs, {
			name = tostring(l_Row['name'] or ''),
			maps = type(s_Data.maps) == 'table' and s_Data.maps or {},
			random = s_Data.random == true
		})
	end

	return s_Favs
end

function BiaManager:OnGetFavs(p_Player)
	if not self:IsAllowed(p_Player.name, 'map') then
		return
	end

	NetEvents:SendTo('BiaFavs', p_Player, self:ReadFavs())
end

function BiaManager:OnSaveFav(p_Player, p_Payload)
	if not self:IsAllowed(p_Player.name, 'map') then
		return
	end

	local s_Data = DecodePayload(p_Payload)

	if type(s_Data) ~= 'table' then
		return
	end

	local s_Name = Utf8Cut(tostring(s_Data.name or ''):gsub('[%c]', ' '), 48)

	if s_Name:match('^%s*$') then
		return
	end

	-- Stored per entry: engine codes (map + gm). Those are what makes a
	-- favorite work with ANY maplist.txt; the index is only a hint. Codes are
	-- taken from our own list when the index still points at a map.
	local s_Maps = {}

	if type(s_Data.maps) == 'table' then
		for _, l_Entry in ipairs(s_Data.maps) do
			if #s_Maps >= FAV_MAPS_MAX then
				break
			end

			if type(l_Entry) == 'table' then
				local s_Index = tonumber(l_Entry.index)
				local s_Map = CleanCode(l_Entry.map)
				local s_Gm = CleanCode(l_Entry.gm)

				if (s_Map == '' or s_Gm == '') and s_Index ~= nil then
					local s_At = self:MapAt(s_Index)

					if s_At ~= nil then
						s_Map, s_Gm = s_At.map, s_At.gm
					end
				end

				if s_Map ~= '' and s_Gm ~= '' then
					table.insert(s_Maps, {
						index = s_Index,
						map = s_Map,
						gm = s_Gm,
						name = MAP_NAMES[s_Map] or s_Map,
						mode = MODE_NAMES[s_Gm] or s_Gm
					})
				end
			end
		end
	end

	if #s_Maps == 0 then
		return
	end

	local s_Existing = self:ReadFavs()
	local s_Replace = false

	for _, l_Fav in ipairs(s_Existing) do
		if l_Fav.name == s_Name then
			s_Replace = true
		end
	end

	if not s_Replace and #s_Existing >= FAV_MAX then
		Popup(p_Player, 'Favorites full.', 'Delete a saved queue first (max ' .. FAV_MAX .. ').')
		return
	end

	if not self:OpenDb() then
		return
	end

	local s_Json = json.encode({ maps = s_Maps, random = s_Data.random == true })

	if not SQL:Query('INSERT OR REPLACE INTO fav_queues (name, data, updated) VALUES (?, ?, ?)', s_Name, s_Json, Timestamp()) then
		print('BIA - FAVS - save failed: ' .. tostring(SQL:Error()))
	end

	SQL:Close()
	self:Log(p_Player.name, p_Player.name .. ' saved favorite queue "' .. s_Name .. '" (' .. #s_Maps .. ' maps)')
	NetEvents:SendTo('BiaFavs', p_Player, self:ReadFavs())
end

function BiaManager:OnDeleteFav(p_Player, p_Payload)
	if not self:IsAllowed(p_Player.name, 'map') then
		return
	end

	local s_Name = DecodePayload(p_Payload, 'string')

	if s_Name == nil or #s_Name > 96 then
		return
	end

	if not self:OpenDb() then
		return
	end

	SQL:Query('DELETE FROM fav_queues WHERE name = ?', s_Name)
	SQL:Close()
	self:Log(p_Player.name, p_Player.name .. ' deleted favorite queue "' .. s_Name .. '"')
	NetEvents:SendTo('BiaFavs', p_Player, self:ReadFavs())
end

-- Load a favorite by engine code (map + mode); maps missing from the rotation
-- are added to the LIVE rotation only.  cc:favorites
function BiaManager:OnApplyFav(p_Player, p_Payload)
	if not self:IsAllowed(p_Player.name, 'map') then
		return
	end

	local s_Data = DecodePayload(p_Payload)

	if type(s_Data) ~= 'table' or type(s_Data.maps) ~= 'table' then
		return
	end

	local s_Args = self:GetMapRotationArgs()
	local s_List = s_Args[1]
	local s_Wpm = tonumber(s_List[2]) or 3
	local s_Count = tonumber(s_List[1]) or 0

	local function FindIndex(p_Map, p_Mode)
		local s_Map = string.lower(p_Map)
		local s_Mode = string.lower(p_Mode)

		for i = 1, s_Count do
			local s_Base = 3 + (i - 1) * s_Wpm

			if string.lower(tostring(s_List[s_Base])) == s_Map and string.lower(tostring(s_List[s_Base + 1])) == s_Mode then
				return i
			end
		end

		return nil
	end

	local s_Queue = {}
	local s_Added = {}
	local s_Failed = {}
	local s_Stored = {}
	local s_Checked = 0

	for _, l_Entry in ipairs(s_Data.maps) do
		s_Checked = s_Checked + 1

		if s_Checked > FAV_MAPS_MAX or type(l_Entry) ~= 'table' then
			break
		end

		local s_Map = CleanCode(l_Entry.map)
		local s_Mode = CleanCode(l_Entry.gm)
		local s_Label = MAP_NAMES[s_Map] or s_Map

		if s_Map ~= '' and s_Mode ~= '' then
			table.insert(s_Stored, { map = s_Map, gm = s_Mode, name = s_Label, mode = MODE_NAMES[s_Mode] or s_Mode })
		end

		if s_Map ~= '' and s_Mode ~= '' then
			local s_Index = FindIndex(s_Map, s_Mode)

			if s_Index == nil then
				local s_Resp = RCON:SendCommand('mapList.add', { s_Map, s_Mode, '1' })

				if s_Resp ~= nil and s_Resp[1] == 'OK' then
					s_Count = s_Count + 1
					table.insert(s_List, s_Map)
					table.insert(s_List, s_Mode)
					table.insert(s_List, '1')

					for _ = 4, s_Wpm do
						table.insert(s_List, '')
					end

					s_Index = s_Count
					table.insert(s_Added, s_Label)
				else
					table.insert(s_Failed, s_Label .. ' (' .. tostring(s_Resp and s_Resp[1]) .. ')')
				end
			end

			if s_Index ~= nil then
				table.insert(s_Queue, { index = s_Index, name = s_Label, mode = MODE_NAMES[s_Mode] or s_Mode })
			end
		end
	end

	self.m_QueueLoaded = true
	self.m_Queue = s_Queue
	self.m_QueueRandom = s_Data.random == true
	self:SaveQueue()

	-- an old favorite (saved before codes were stored) that the client could
	-- resolve is written back with codes, silently, so it never needs it again
	local s_FavName = type(s_Data.name) == 'string' and s_Data.name or nil

	if s_FavName ~= nil and #s_Stored > 0 and self:OpenDb() then
		local s_Rows = SQL:Query('SELECT data FROM fav_queues WHERE name = ?', s_FavName)

		if s_Rows and s_Rows[1] then
			local s_Ok, s_Old = pcall(json.decode, tostring(s_Rows[1]['data'] or ''))
			local s_NeedsUpgrade = false

			if s_Ok and type(s_Old) == 'table' and type(s_Old.maps) == 'table' then
				for _, l_Old in ipairs(s_Old.maps) do
					if type(l_Old) == 'table' and (l_Old.map == nil or l_Old.gm == nil) then
						s_NeedsUpgrade = true
					end
				end
			end

			if s_NeedsUpgrade then
				SQL:Query('UPDATE fav_queues SET data = ? WHERE name = ?',
					json.encode({ maps = s_Stored, random = s_Data.random == true }), s_FavName)
			end
		end

		SQL:Close()
	end

	if #self.m_Queue > 0 then
		self:ApplyNextMap()
	end

	self:BroadcastMapRotation()
	self:BroadcastQueue()
	self:Log(p_Player.name, p_Player.name .. ' loaded favorite queue "' .. tostring(s_Data.name or '') .. '" (' .. #s_Queue .. ' maps)')

	if #s_Added > 0 or #s_Failed > 0 then
		local s_Msg = ''

		if #s_Added > 0 then
			s_Msg = 'Added to the live rotation: ' .. table.concat(s_Added, ', ') .. '. '
		end

		if #s_Failed > 0 then
			s_Msg = s_Msg .. 'Could not add: ' .. table.concat(s_Failed, ', ') .. ' (map/DLC not installed on the server, or mode not available on that map).'
		end

		Popup(p_Player, 'Favorite loaded.', s_Msg)
	end
end

-- Endregion

-- Region round-end wait

function BiaManager:GetRoundEndWait()
	local s_R = self:GetEor('regular')
	return s_R.menu + s_R.msg + s_R.board
end

function BiaManager:OnGetRoundEnd(p_Player)
	self:OnGetEorProfiles(p_Player)
end

function BiaManager:OnSetRoundEnd(p_Player, p_Payload)
	if not self:IsAllowed(p_Player.name, 'map') then
		return
	end

	local s_Total = tonumber(DecodePayload(p_Payload) or p_Payload)

	if s_Total == nil then
		return
	end

	local s_R = self:GetEor('regular')
	self:OnSetEorProfile(p_Player, { kind = 'regular', menu = s_Total - s_R.msg - s_R.board, msg = s_R.msg, board = s_R.board })
end


-- Endregion

-- v3.3 additions: enemy kit icons, end of round, rotation stats
-- Region enemy kit icons (server-wide, admin controlled)

function BiaManager:GetHideEnemyKits()
	if self.m_HideEnemyKits == nil then
		self.m_HideEnemyKits = self:GetSetting('hide_enemy_kits') == '1'
	end

	return self.m_HideEnemyKits
end

function BiaManager:OnGetEnemyKits(p_Player)
	NetEvents:SendTo('BiaKitPolicy', p_Player, { hide = self:GetHideEnemyKits() })
end

function BiaManager:OnSetEnemyKits(p_Player, p_Payload)
	if not self:IsAllowed(p_Player.name, 'any') then
		return
	end

	local s_Hide = DecodePayload(p_Payload)
	s_Hide = s_Hide == true or s_Hide == 'true' or s_Hide == 1

	self.m_HideEnemyKits = s_Hide
	self:SetSetting('hide_enemy_kits', s_Hide and '1' or '0')
	NetEvents:Broadcast('BiaKitPolicy', { hide = s_Hide })
	local s_By = p_Player.name
	self:LogLater('enemykits', s_By, function()
		return s_By .. (self:GetHideEnemyKits() and ' hid' or ' showed') .. ' enemy kit icons on the scoreboard'
	end)
end

-- Endregion

-- Region end of round (mapList.endRound + EOR screen profiles)  cc:endround

function BiaManager:GetEor(p_Kind)
	self.m_Eor = self.m_Eor or {}

	if self.m_Eor[p_Kind] == nil then
		local s_Def = EOR_DEFAULTS[p_Kind]
		local s_Saved = json.decode(self:GetSetting('eor_' .. p_Kind) or '') or {}
		local function C(p_V, p_D)
			return math.max(EOR_MIN, math.min(EOR_MAX, tonumber(p_V) or p_D))
		end

		self.m_Eor[p_Kind] = {
			menu = C(s_Saved.menu, s_Def.menu),
			msg = C(s_Saved.msg, s_Def.msg),
			board = C(s_Saved.board, s_Def.board)
		}
	end

	return self.m_Eor[p_Kind]
end

-- push a profile to the server-side and every client-side copy of the module
function BiaManager:SendEor(p_Kind)
	local s_E = self:GetEor(p_Kind)
	self.m_EorActive = s_E
	Events:Dispatch('BIA:EorTimes', s_E.menu, s_E.msg, s_E.board)
	NetEvents:Broadcast('BIA:EorTimes', s_E.menu, s_E.msg, s_E.board)
end

function BiaManager:WinningTeam()
	local s_Teams = SharedUtils:GetCurrentGameMode() == 'SquadDeathMatch0' and 4 or 2
	local s_Best, s_BestTickets = 1, nil

	for l_Team = 1, s_Teams do
		local s_T = TicketManager:GetTicketCount(l_Team) or 0

		if s_BestTickets == nil or s_T > s_BestTickets then
			s_Best, s_BestTickets = l_Team, s_T
		end
	end

	return s_Best
end

-- End the current round with an EOR profile; the next map loads after it.
function BiaManager:GetMapChangeMode()
	if self.m_MapChangeMode == nil then
		local s_Saved = self:GetSetting('map_change_mode')
		self.m_MapChangeMode = MAP_CHANGE_MODES[s_Saved] and s_Saved or 'endround'
	end

	return self.m_MapChangeMode
end

function BiaManager:OnSetMapChangeMode(p_Player, p_Payload)
	if not self:IsAllowed(p_Player.name, 'map') then
		return
	end

	local s_Mode = DecodePayload(p_Payload)

	if type(s_Mode) ~= 'string' then
		s_Mode = tostring(p_Payload)
	end

	if not MAP_CHANGE_MODES[s_Mode] then
		return
	end

	self.m_MapChangeMode = s_Mode
	self:SetSetting('map_change_mode', s_Mode)
	local s_By = p_Player.name
	self:LogLater('mapchange', s_By, function()
		return s_By .. ' set map change method to ' .. (self:GetMapChangeMode() == 'restart' and 'next map + restart' or 'end round')
	end)
	NetEvents:Broadcast('BiaEorProfiles', self:EorPayload())
end

-- 'restart' mode: hard switch now, restartRound once the new map is loaded
function BiaManager:NextAndRestart(p_Kind)
	self.m_RoundEnding = true
	self.m_RoundEndingSince = SharedUtils:GetTime()
	self.m_RestartAfterLoad = true
	m_BiaLog:Info('VERIFY', 'mapchange restart_after_load kind=%s', tostring(p_Kind))
	print('BIA - MAPCHANGE - runNextRound, restartRound after load (' .. p_Kind .. ')')
	RCON:SendCommand('mapList.runNextRound')
end

-- Map change for Insta and Next Round (insta EOR profile). End round mode has
-- safety nets: stale flag, own restarts, 8 s watchdog.  cc:endround-guards
function BiaManager:EndRoundWith(p_Kind)
	local s_Mode = self:GetMapChangeMode()
	local s_Now = SharedUtils:GetTime()
	m_BiaLog:Debug('EOR', 'round end wait bounds: %s..%s s', ROUNDEND_MIN, ROUNDEND_MAX)
	m_BiaLog:Info('VERIFY', 'mapchange kind=%s mode=%s', tostring(p_Kind), tostring(s_Mode))
	print('BIA - MAPCHANGE - ' .. tostring(p_Kind) .. ' requested, mode=' .. tostring(s_Mode))

	if self.m_RoundEnding then
		local s_E = self.m_EorActive or self:GetEor('regular')
		local s_Limit = (s_E.menu or 0) + (s_E.msg or 0) + (s_E.board or 0) + 30

		if self.m_RoundEndingSince ~= nil and s_Now - self.m_RoundEndingSince > s_Limit then
			print('BIA - MAPCHANGE - stale round-ending flag (' .. tostring(math.floor(s_Now - self.m_RoundEndingSince)) .. 's old) cleared')
			self.m_RoundEnding = false
		else
			m_BiaLog:Warn('EOR', 'round already ending, ignored (%s)', tostring(p_Kind))
			return
		end
	end

	if s_Mode == 'restart' then
		self:NextAndRestart(p_Kind)
		return
	end

	self:SendEor(p_Kind)
	local s_OkTeam, s_Team = pcall(function()
		return self:WinningTeam()
	end)

	if not s_OkTeam or s_Team == nil then
		s_Team = 1
	end

	self.m_RoundOverSeen = false
	local s_Resp = RCON:SendCommand('mapList.endRound', { tostring(s_Team) })

	if s_Resp ~= nil and s_Resp[1] == 'OK' then
		self.m_RoundEnding = true
		self.m_RoundEndingSince = s_Now
		self.m_EndRoundCheckAt = s_Now + 8
		m_BiaLog:Info('VERIFY', 'mapchange endround=ok kind=%s', tostring(p_Kind))
		print('BIA - MAPCHANGE - endRound OK (' .. tostring(p_Kind) .. ', winner team ' .. tostring(s_Team) .. ')')
	else
		m_BiaLog:Warn('VERIFY', 'mapchange endround=refused kind=%s rc=%s', tostring(p_Kind), tostring(s_Resp and s_Resp[1]))
		print('BIA - MAPCHANGE - endRound refused (' .. tostring(s_Resp and s_Resp[1]) .. '), using runNextRound + restart')
		self:HardSwitch()
	end
end

-- the RoundOver that our own restartRound causes must not count as a round end
function BiaManager:MarkOwnRestart()
	self.m_OwnRestartUntil = SharedUtils:GetTime() + 10
end

-- runNextRound now; restartRound after the load resets the carried scores
function BiaManager:HardSwitch()
	self.m_RoundEnding = true
	self.m_RoundEndingSince = SharedUtils:GetTime()
	self.m_ResetScoresAfterLoad = true
	RCON:SendCommand('mapList.runNextRound')
end

-- endRound said OK but the round never ended: change the map anyway
function BiaManager:CheckEndRound()
	if self.m_EndRoundCheckAt == nil or SharedUtils:GetTime() < self.m_EndRoundCheckAt then
		return
	end

	self.m_EndRoundCheckAt = nil

	if not self.m_RoundOverSeen then
		print('BIA - MAPCHANGE - endRound answered OK but the round did not end: using runNextRound + restart')
		self:HardSwitch()
	end
end


-- Whether instavote is open to regular players: mod.db instavote_open, default 0 (admins only)
function BiaManager:IsInstaOpen()
	if self.m_InstaOpen == nil then
		self.m_InstaOpen = self:GetSetting('instavote_open') == '1'
	end

	return self.m_InstaOpen == true
end

function BiaManager:OnSetInstaOpen(p_Player, p_Payload)
	if not self:IsAllowed(p_Player.name, 'map') then
		return
	end

	local s_Data = DecodePayload(p_Payload)
	local s_On = s_Data == true or s_Data == 1 or s_Data == '1' or s_Data == 'true'

	self.m_InstaOpen = s_On
	self:SetSetting('instavote_open', s_On and '1' or '0')
	m_BiaLog:Info('VERIFY', 'instavote_open set=%s by=%s', tostring(s_On), p_Player.name)
	NetEvents:Broadcast('BiaInstaPolicy', { open = s_On })
	local s_By = p_Player.name
	self:LogLater('instaopen', s_By, function()
		return s_By .. (self:IsInstaOpen() and ' opened instavote to all players' or ' limited instavote to admins')
	end)
end

function BiaManager:EorPayload()
	return { insta = self:GetEor('insta'), regular = self:GetEor('regular'), mode = self:GetMapChangeMode(), instaOpen = self:IsInstaOpen(), min = EOR_MIN }
end

function BiaManager:OnGetEorProfiles(p_Player)
	NetEvents:SendTo('BiaEorProfiles', p_Player, self:EorPayload())
end

function BiaManager:OnSetEorProfile(p_Player, p_Payload)
	if not self:IsAllowed(p_Player.name, 'map') then
		return
	end

	local s_Data = DecodePayload(p_Payload)

	if type(s_Data) ~= 'table' or EOR_DEFAULTS[s_Data.kind] == nil then
		return
	end

	local function Clamp(p_V, p_Old)
		local s_V = math.floor(tonumber(p_V) or p_Old)
		return math.max(EOR_MIN, math.min(EOR_MAX, s_V))
	end

	local s_Old = self:GetEor(s_Data.kind)
	local s_New = { menu = Clamp(s_Data.menu, s_Old.menu), msg = Clamp(s_Data.msg, s_Old.msg), board = Clamp(s_Data.board, s_Old.board) }
	self.m_Eor[s_Data.kind] = s_New
	self:SetSetting('eor_' .. s_Data.kind, json.encode(s_New))

	-- regular is the live profile between map changes
	if s_Data.kind == 'regular' and not self.m_RoundEnding then
		self:SendEor('regular')
	end

	-- one log line, LOG_DEBOUNCE seconds after the last change
	local s_By = p_Player.name
	self:LogLater('eor', s_By, function()
		local s_Insta = self:GetEor('insta')
		local s_Reg = self:GetEor('regular')
		local s_Total = s_Reg.menu + s_Reg.msg + s_Reg.board
		return s_By .. ' set end-of-round timing: regular ' .. s_Reg.menu .. '/' .. s_Reg.msg .. '/' .. s_Reg.board
			.. 's (total ' .. s_Total .. 's), instavote ' .. s_Insta.menu .. '/' .. s_Insta.msg .. '/' .. s_Insta.board .. 's'
	end)
	NetEvents:Broadcast('BiaEorProfiles', self:EorPayload())
end

-- Endregion

-- Region v3.3: RCON compatibility + round hooks

function BiaManager:RegisterEorRcon()
	local s_Ok = pcall(function()
		RCON:RegisterCommand('vars.endOfRoundTime', RemoteCommandFlag.RequiresLogin, function(p_Command, p_Args, p_LoggedIn)
			local s_R = self:GetEor('regular')

			if p_Args ~= nil and p_Args[1] ~= nil then
				local s_New = {
					menu = math.max(EOR_MIN, math.min(EOR_MAX, tonumber(p_Args[1]) or s_R.menu)),
					msg = math.max(EOR_MIN, math.min(EOR_MAX, tonumber(p_Args[2]) or s_R.msg)),
					board = math.max(EOR_MIN, math.min(EOR_MAX, tonumber(p_Args[3]) or s_R.board))
				}
				self.m_Eor.regular = s_New
				self:SetSetting('eor_regular', json.encode(s_New))

				if not self.m_RoundEnding then
					self:SendEor('regular')
				end

				NetEvents:Broadcast('BiaEorProfiles', self:EorPayload())
				s_R = s_New
			end

			return { 'OK', tostring(s_R.menu), tostring(s_R.msg), tostring(s_R.board) }
		end)
	end)

	if not s_Ok then
		print('BIA - EOR - vars.endOfRoundTime already registered (is the standalone EOR mod still installed? remove it)')
	end
end

function BiaManager:OnRoundOver(p_RoundTime, p_WinningTeam)
	self.m_RoundOverSeen = true

	-- our own restartRound (after a map change, or the Restart button) is not
	-- a round end: setting the flag there left it stuck when no level load followed
	if self.m_OwnRestartUntil ~= nil and SharedUtils:GetTime() < self.m_OwnRestartUntil then
		self:BankRoundStats()
		return
	end

	self.m_RoundEnding = true
	self.m_RoundEndingSince = SharedUtils:GetTime()
	print('BIA - STATS - round over, banking (elapsed='
		.. tostring(self.m_LevelStart and math.floor(SharedUtils:GetTime() - self.m_LevelStart) or 'nil') .. 's)')
	self:BankRoundStats()
end

function BiaManager:OnLevelDestroy()
	-- maps ended by a hard switch never fire RoundOver
	self:BankRoundStats()
	-- back to Regular BEFORE the next level's EOR instances load, so an
	-- Instavote profile never leaks into the next map's natural round end
	self:SendEor('regular')
	-- pending settings logs belong to this session, write them now
	self:FlushPendingLogs(true)
end

-- Endregion

-- Region per-round stats + rotation totals (baseline if the engine refuses
-- the reset; totals banked once per map).  cc:rotation-stats

function BiaManager:StatsOf(p_Player)
	return tonumber(p_Player.kills) or 0, tonumber(p_Player.deaths) or 0, tonumber(p_Player.score) or 0
end

function BiaManager:StartRoundStats()
	self.m_StatsBanked = false
	self.m_StatBase = {}
	local s_ResetOk = true

	for _, l_Player in pairs(PlayerManager:GetPlayers()) do
		local s_Ok = pcall(function()
			l_Player.kills = 0
			l_Player.deaths = 0
			l_Player.score = 0
		end)

		if not s_Ok then
			s_ResetOk = false
		end

		local s_K, s_D, s_S = self:StatsOf(l_Player)
		self.m_StatBase[l_Player.name] = { k = s_K, d = s_D, s = s_S }
	end

	if not s_ResetOk and not self.m_ResetWarned then
		self.m_ResetWarned = true
		print('BIA - STATS - player kills/deaths/score are read-only here; rotation totals use per-map baselines')
	end

	-- rotation rollover
	local s_Played = tonumber(self:GetSetting('rot_maps_played')) or 0
	local s_Length = #self.m_Queue > 0 and #self.m_Queue or (self.m_MapCount > 0 and self.m_MapCount or 0)

	if s_Length > 0 and s_Played >= s_Length then
		self:ClearRotationStats()
		print('BIA - STATS - rotation complete (' .. s_Played .. ' maps), totals reset')
	end
end

function BiaManager:RoundDelta(p_Player)
	local s_K, s_D, s_S = self:StatsOf(p_Player)
	local s_Base = (self.m_StatBase or {})[p_Player.name]

	-- player joined mid-round: no baseline, everything is this round
	if s_Base == nil then
		return s_K, s_D, s_S
	end

	return math.max(0, s_K - s_Base.k), math.max(0, s_D - s_Base.d), math.max(0, s_S - s_Base.s)
end

-- a map counts as played only after ROT_MIN_MAP_SECONDS (pre-round alone doesn't)
function BiaManager:MapCounts()
	-- fallback: if Level:Loaded was ever missed (mod reloaded mid-session) the
	-- clock starts here instead of blocking rotation totals forever
	if self.m_LevelStart == nil then
		self.m_LevelStart = SharedUtils:GetTime()
		print('BIA - STATS - rotation clock was missing, started now')
		return false
	end

	return (SharedUtils:GetTime() - self.m_LevelStart) >= ROT_MIN_MAP_SECONDS
end

function BiaManager:BankRoundStats()
	if self.m_StatsBanked then
		return
	end

	if self.m_StatBase == nil then
		-- Level:Loaded never ran (mod reloaded mid-map): everything counts as this map
		self.m_StatBase = {}
		print('BIA - STATS - no baseline for this map, banking full player values')
	end

	self.m_StatsBanked = true

	-- too short (e.g. skipped right after pre-round): nothing from it counts
	if not self:MapCounts() then
		print('BIA - STATS - map lasted under ' .. ROT_MIN_MAP_SECONDS .. 's, not counted in rotation totals')
		return
	end

	local s_Counts = true

	if not self:OpenDb() then
		return
	end

	local s_InTx = SQL:Query('BEGIN TRANSACTION') and true or false
	local s_MapInc = s_Counts and 1 or 0

	for _, l_Player in pairs(PlayerManager:GetPlayers()) do
		local s_K, s_D, s_S = self:RoundDelta(l_Player)
		-- update-then-insert (works on any SQLite version, unlike ON CONFLICT)
		SQL:Query('UPDATE rotation_stats SET kills = kills + ?, deaths = deaths + ?, score = score + ?, maps = maps + ? WHERE name = ?',
			s_K, s_D, s_S, s_MapInc, l_Player.name)
		local s_Changed = SQL:Query('SELECT changes() AS n')

		if not (s_Changed and s_Changed[1] and tonumber(s_Changed[1]['n']) == 1) then
			SQL:Query('INSERT INTO rotation_stats (name, kills, deaths, score, maps) VALUES (?, ?, ?, ?, ?)', l_Player.name, s_K, s_D, s_S, s_MapInc)
		end
	end

	local s_Rows = SQL:Query("SELECT value FROM bia_settings WHERE key = 'rot_maps_played'")
	local s_Played = (s_Rows and s_Rows[1] and tonumber(s_Rows[1]['value']) or 0) + s_MapInc
	SQL:Query("INSERT OR REPLACE INTO bia_settings (key, value) VALUES ('rot_maps_played', ?)", tostring(s_Played))

	if s_InTx then
		SQL:Query('COMMIT')
	end

	SQL:Close()
	print('BIA - STATS - map banked into rotation totals (' .. s_Played .. ' map(s) this rotation, '
		.. #PlayerManager:GetPlayers() .. ' player row(s))')
end

function BiaManager:ClearRotationStats()
	if self:OpenDb() then
		SQL:Query('DELETE FROM rotation_stats')
		SQL:Query("INSERT OR REPLACE INTO bia_settings (key, value) VALUES ('rot_maps_played', '0')")
		SQL:Close()
	end
end

-- totals + the live (not yet banked) current map, sorted by score
function BiaManager:OnGetRotationStats(p_Player)
	-- the panel refreshes every 30 s; anything faster is a client hammering it
	if RateLimited(p_Player, 'rotstats', 2) then
		return
	end

	local s_ByName = {}
	local s_Played = 0

	-- diagnostics: one debug line per minute (SharedUtils:GetTime() is seconds)
	local s_Now = SharedUtils:GetTime()
	if self.m_RotDbgAt == nil or (s_Now - self.m_RotDbgAt) >= 60 then
		self.m_RotDbgAt = s_Now
		print('BIA - STATS - debug: levelStart=' .. tostring(self.m_LevelStart)
			.. ' elapsed=' .. tostring(self.m_LevelStart and (s_Now - self.m_LevelStart) or 'nil')
			.. ' banked=' .. tostring(self.m_StatsBanked)
			.. ' base=' .. tostring(self.m_StatBase and #self.m_StatBase or 'nil')
			.. ' mapCounts=' .. tostring(self:MapCounts())
			.. ' queue=' .. tostring(#self.m_Queue)
			.. ' mapCount=' .. tostring(self.m_MapCount)
			.. ' players=' .. tostring(#PlayerManager:GetPlayers()))
	end

	if self:OpenDb() then
		local s_Rows = SQL:Query('SELECT * FROM rotation_stats')

		if s_Rows then
			for _, l_Row in pairs(s_Rows) do
				local s_Name = tostring(l_Row['name'])
				s_ByName[s_Name] = {
					name = s_Name,
					k = tonumber(l_Row['kills']) or 0,
					d = tonumber(l_Row['deaths']) or 0,
					s = tonumber(l_Row['score']) or 0,
					m = tonumber(l_Row['maps']) or 0
				}
			end
		end

		local s_P = SQL:Query("SELECT value FROM bia_settings WHERE key = 'rot_maps_played'")
		s_Played = s_P and s_P[1] and tonumber(s_P[1]['value']) or 0
		SQL:Close()
	end

	-- the running map only shows up once it's long enough to count
	local s_Live = not self.m_StatsBanked and self:MapCounts()
	local s_LiveMap = s_Live and 1 or 0

	for _, l_Player in pairs(PlayerManager:GetPlayers()) do
		local s_E = s_ByName[l_Player.name]

		if s_E == nil then
			s_E = { name = l_Player.name, k = 0, d = 0, s = 0, m = 0 }
			s_ByName[l_Player.name] = s_E
		end

		s_E.online = true

		if s_Live then
			local s_K, s_D, s_S = self:RoundDelta(l_Player)
			s_E.k = s_E.k + s_K
			s_E.d = s_E.d + s_D
			s_E.s = s_E.s + s_S
			s_E.m = s_E.m + s_LiveMap
		end
	end

	local s_List = {}

	for _, l_E in pairs(s_ByName) do
		table.insert(s_List, l_E)
	end

	table.sort(s_List, function(a, b)
		return a.s > b.s
	end)

	while #s_List > 128 do
		table.remove(s_List)
	end

	local s_Length = #self.m_Queue > 0 and #self.m_Queue or self.m_MapCount

	NetEvents:SendTo('BiaRotationStats', p_Player, {
		played = s_Played + s_LiveMap,
		length = s_Length,
		rows = s_List
	})
end

function BiaManager:OnResetRotationStats(p_Player)
	if not self:IsAllowed(p_Player.name, 'any') then
		return
	end

	self:ClearRotationStats()
	-- the current map counts from now
	self:StartRoundStats()
	self:Log(p_Player.name, p_Player.name .. ' reset the rotation stats')
	self:OnGetRotationStats(p_Player)
end

-- Region v3.3 event handlers (driven by the extra subscriptions in __init__;
-- the 0.3.1 handlers above stay registered and unchanged)

function BiaManager:OnLoadResources()
	self:SendEor('regular')
end

-- restart retries, stats re-baseline, debounced logs, roster refresh
function BiaManager:OnEngineUpdateRound(p_Delta)
	if self.m_RestartAt ~= nil and SharedUtils:GetTime() >= self.m_RestartAt then
		self.m_RestartAt = nil
		local s_Attempt = (self.m_RestartTries or 0) + 1
		self:MarkOwnRestart()
		local s_Resp = RCON:SendCommand('mapList.restartRound')

		if s_Resp ~= nil and s_Resp[1] == 'OK' then
			m_BiaLog:Info('VERIFY', 'restart attempt=%s result=ok', tostring(s_Attempt))
			-- the engine zeroes kills/deaths right after the restart, so the
			-- rotation baselines have to be taken again (else 0 for this map)
			self.m_RestartStatsAt = SharedUtils:GetTime() + 5
		else
			-- refused while the round is still spinning up: try again
			self.m_RestartTries = (self.m_RestartTries or 0) + 1

			if self.m_RestartTries < RESTART_MAX_TRIES then
				self.m_RestartAt = SharedUtils:GetTime() + 5
				m_BiaLog:Warn('VERIFY', 'restart attempt=%s result=refused rc=%s', tostring(s_Attempt), tostring(s_Resp and s_Resp[1]))
			else
				self.m_RestartTries = nil
				m_BiaLog:Error('VERIFY', 'restart result=gave_up attempts=%s', tostring(s_Attempt))
			end
		end
	end

	if self.m_RestartStatsAt ~= nil and SharedUtils:GetTime() >= self.m_RestartStatsAt then
		self.m_RestartStatsAt = nil
		self.m_RestartTries = nil
		self:StartRoundStats()
		print('BIA - STATS - baselines re-taken after the reset restart')
	end

	self:CheckEndRound()
	self:ProcessReadyQueue()
	self:FlushPendingLogs(false)
	self:RosterTick(p_Delta)
end

-- Endregion

return BiaManager()
