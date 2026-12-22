---@class GameAdmin
GameAdmin = class 'GameAdmin'

function GameAdmin:__init()
	self.m_AdminList = {}

	Events:Subscribe('GameAdmin:Player', self, self.OnGameAdminPlayer)
	Events:Subscribe('GameAdmin:Clear', self, self.OnGameAdminClear)
	-- keep the last gameadmin list in mod.db for hot reloads  cc:hot-reload-rights
	Events:Subscribe('Extension:Loaded', self, function()
		self:RestoreCache()
	end)
end

function GameAdmin:SaveCache()
	pcall(function()
		require('BiaManager'):SetSetting('gameadmin_cache', json.encode(self.m_AdminList))
	end)
end

function GameAdmin:RestoreCache()
	if next(self.m_AdminList) ~= nil then
		return
	end

	pcall(function()
		local s_Saved = require('BiaManager'):GetSetting('gameadmin_cache')
		local s_List = s_Saved and json.decode(s_Saved) or nil

		if type(s_List) == 'table' then
			for l_Name, l_Abilities in pairs(s_List) do
				if type(l_Name) == 'string' and type(l_Abilities) == 'table' then
					self.m_AdminList[l_Name] = l_Abilities
				end
			end
		end
	end)
end

function GameAdmin:OnGameAdminPlayer(p_PlayerName, p_Abilities)
	self.m_AdminList[p_PlayerName] = p_Abilities
	self:SaveCache()
	local s_Player = PlayerManager:GetPlayerByName(p_PlayerName)

	if s_Player ~= nil then
		NetEvents:SendTo('AdminPlayer', s_Player, p_Abilities)
	end
end

function GameAdmin:OnGameAdminClear()
	for l_AdminName, l_Abilities in pairs(self.m_AdminList) do
		local s_Admin = PlayerManager:GetPlayerByName(l_AdminName)

		if s_Admin ~= nil then
			NetEvents:SendTo('AdminPlayer', s_Admin)
		end
	end

	self.m_AdminList = {}
	self:SaveCache()
end

function GameAdmin:OnAuthenticated(p_Player)
	if self:IsAdmin(p_Player.name) then
		NetEvents:SendTo('AdminPlayer', p_Player, self.m_AdminList[p_Player.name])
		print("ADMIN - ADMIN JOINED - Admin " .. p_Player.name .. " has joined the server.")
	end
end

function GameAdmin:IsAdmin(p_PlayerName)
	if self.m_AdminList[p_PlayerName] then
		return true
	else
		return false
	end
end

function GameAdmin:CanMovePlayers(p_PlayerName)
	if self.m_AdminList[p_PlayerName] and self.m_AdminList[p_PlayerName].canMovePlayers then
		return true
	else
		return false
	end
end

function GameAdmin:CanKillPlayers(p_PlayerName)
	if self.m_AdminList[p_PlayerName] and self.m_AdminList[p_PlayerName].canKillPlayers then
		return true
	else
		return false
	end
end

function GameAdmin:CanKickPlayers(p_PlayerName)
	if self.m_AdminList[p_PlayerName] and self.m_AdminList[p_PlayerName].canKickPlayers then
		return true
	else
		return false
	end
end

function GameAdmin:CanTemporaryBanPlayers(p_PlayerName)
	if self.m_AdminList[p_PlayerName] and self.m_AdminList[p_PlayerName].canTemporaryBanPlayers then
		return true
	else
		return false
	end
end

function GameAdmin:CanPermanentlyBanPlayers(p_PlayerName)
	if self.m_AdminList[p_PlayerName] and self.m_AdminList[p_PlayerName].canPermanentlyBanPlayers then
		return true
	else
		return false
	end
end

function GameAdmin:CanEditGameAdminList(p_PlayerName)
	if self.m_AdminList[p_PlayerName] and self.m_AdminList[p_PlayerName].canEditGameAdminList then
		return true
	else
		return false
	end
end

function GameAdmin:CanUseMapFunctions(p_PlayerName)
	if self.m_AdminList[p_PlayerName] and self.m_AdminList[p_PlayerName].canUseMapFunctions then
		return true
	else
		return false
	end
end

function GameAdmin:CanAlterServerSettings(p_PlayerName)
	if self.m_AdminList[p_PlayerName] and self.m_AdminList[p_PlayerName].canAlterServerSettings then
		return true
	else
		return false
	end
end

function GameAdmin:GetAdminRightsOfPlayer(p_PlayerName)
	return self.m_AdminList[p_PlayerName]
end

return GameAdmin()
