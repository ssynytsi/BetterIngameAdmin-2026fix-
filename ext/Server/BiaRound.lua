---@class BiaRound
-- Round summary (extra plugin): most kills, top score and ACE squad of the last
-- round, sent at the next round start; each client draws it.  cc:hud-not-chat
BiaRound = class 'BiaRound'

local m_BiaManager = require('BiaManager')
local m_BiaLog = require('BiaLog')

function BiaRound:__init()
	self.m_Enabled = false
	self.m_EnabledLoaded = false
	self.m_Summary = nil
	self.m_Pending = false

	Events:Subscribe('Server:RoundOver', self, self.OnRoundOver)
	Events:Subscribe('Server:RoundReset', self, self.OnRoundReset)
	Events:Subscribe('Level:Loaded', self, self.OnLevelLoaded)

	NetEvents:Subscribe('BiaGetRoundSettings', self, self.OnGetRoundSettings)
	NetEvents:Subscribe('BiaSetRoundEnabled', self, self.OnSetRoundEnabled)
end

function BiaRound:Enabled()
	if not self.m_EnabledLoaded then
		self.m_EnabledLoaded = true

		local s_Saved = m_BiaManager:GetSetting('round_enabled')

		-- off until an admin switches it on
		if s_Saved == '1' then
			self.m_Enabled = true
		end
	end

	return self.m_Enabled == true
end

function BiaRound:Payload()
	self:Enabled()
	return { enabled = self.m_Enabled and 1 or 0 }
end

-- RoundOver: the round stats are still valid, collect them now
function BiaRound:OnRoundOver(p_RoundTime, p_WinningTeam)
	if not self:Enabled() then
		return
	end

	self:Collect()
	self.m_Pending = self.m_Summary ~= nil
end

-- RoundReset: the next round starts, show what happened in the last one
function BiaRound:OnRoundReset()
	if not self.m_Pending or not self:Enabled() then
		return
	end

	self.m_Pending = false
	self:Send()
end

-- map change: no RoundReset for a new map, send it there instead
function BiaRound:OnLevelLoaded(p_LevelName, p_GameMode, p_Round, p_RoundsPerMap)
	if not self.m_Pending or not self:Enabled() then
		return
	end

	self.m_Pending = false
	self:Send()
end

-- best kills / best score / best squad, real players only
function BiaRound:Collect()
	local s_Kills = nil
	local s_Score = nil
	local s_Squads = {}

	for _, l_Player in pairs(PlayerManager:GetPlayers()) do
		if l_Player.name ~= nil and m_BiaManager:IsRealPlayer(l_Player) then
			local s_KillsN = tonumber(l_Player.kills) or 0
			local s_ScoreN = tonumber(l_Player.score) or 0

			if s_Kills == nil or s_KillsN > s_Kills.n then
				s_Kills = { name = l_Player.name, n = s_KillsN }
			end

			if s_Score == nil or s_ScoreN > s_Score.n then
				s_Score = { name = l_Player.name, n = s_ScoreN }
			end

			local s_Key = tostring(l_Player.teamId) .. '|' .. tostring(l_Player.squadId)
			local s_Squad = s_Squads[s_Key]

			if s_Squad == nil then
				s_Squad = { score = 0, players = {} }
				s_Squads[s_Key] = s_Squad
			end

			s_Squad.score = s_Squad.score + s_ScoreN
			s_Squad.players[#s_Squad.players + 1] = l_Player.name
		end
	end

	local s_Ace = nil

	for _, l_Squad in pairs(s_Squads) do
		if #l_Squad.players > 0 and (s_Ace == nil or l_Squad.score > s_Ace.score) then
			s_Ace = l_Squad
		end
	end

	self.m_Summary = {
		kills = s_Kills,
		score = s_Score,
		ace = s_Ace
	}
end

function BiaRound:Send()
	local s = self.m_Summary

	if s == nil then
		return
	end

	local s_Ok, s_Err = pcall(function()
		NetEvents:Broadcast('BiaRoundSummary', {
			kills = s.kills,
			score = s.score,
			ace = s.ace
		})
	end)

	if not s_Ok then
		m_BiaLog:Error('BIAROUND', 'BIA - ROUND - summary broadcast failed: ' .. tostring(s_Err))
	end
end

-- ============================================================================
-- WebUI API (admin only)
-- ============================================================================

function BiaRound:Allowed(p_Player)
	if p_Player == nil or p_Player.name == nil then
		return false
	end

	return m_BiaManager:IsAllowed(p_Player.name, 'map')
end

function BiaRound:OnGetRoundSettings(p_Player)
	if not self:Allowed(p_Player) then
		return
	end

	NetEvents:SendTo('BiaRoundSettings', p_Player, self:Payload())
end

function BiaRound:OnSetRoundEnabled(p_Player, p_Payload)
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
	m_BiaManager:SetSetting('round_enabled', s_On and '1' or '0')
	local s_By = p_Player.name
	m_BiaManager:LogLater('round_enabled', s_By, function()
		return s_By .. (self:Enabled() and ' enabled' or ' disabled') .. ' the round summary'
	end)

	NetEvents:SendTo('BiaRoundSettings', p_Player, self:Payload())
end

return BiaRound()