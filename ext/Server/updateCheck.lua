-- Code from https://gitlab.com/n4gi0s/vu-mapvote by N4gi0s
-- Modified for general use by GreatApo


-- Add current mod version
local s_LocalModVersion = "0.4.2" -- keep in step with mod.json

-- Project URL
local s_ProjectURL = "https://community.veniceunleashed.net/t/betteringameadmin-alpha/658"

-- Add check URL
local s_CheckURL = "https://raw.githubusercontent.com/ssynytsi/BetterIngameAdmin-2026fix-/main/mod.json"
-- Check URL examples:
-- GitLab link to mod.json: https://gitlab.com/n4gi0s/vu-mapvote/-/raw/master/mod.json
-- GitHub link to mod.json: https://raw.githubusercontent.com/GramThanos/bf3-vu-day-night/main/day-night/mod.json
-- GitHub link to last release: https://api.github.com/repos/GramThanos/bf3-vu-day-night/releases/latest (release tag name should be formated as VERSION_NUMBER or vVERSION_NUMBER, eg. 0.2 or v0.2)

-- Show up-to-date message
local s_ShowUptodateMsg = true

-- Check last version code
local function GetCurrentVersion()
	local s_Options = HttpOptions({}, 10)
	s_Options.verifyCertificate = false; --ignore cert for wine users
	local s_Res = Net:GetHTTP(s_CheckURL, s_Options)

	if s_Res.status ~= 200 then
		return nil
	end

	local s_Json = json.decode(s_Res.body)

	if s_Json.Version ~= nil then
		return s_Json.Version
	elseif s_Json.tag_name ~= nil then
		return s_Json.tag_name:gsub(" ", ""):gsub("^v", "")
	else
		return nil
	end
end

-- "0.4.1" > "0.3.3": compare number by number
local function CompareVersions(p_A, p_B)
	local s_A, s_B = {}, {}

	for l_N in tostring(p_A):gmatch('%d+') do s_A[#s_A + 1] = tonumber(l_N) end
	for l_N in tostring(p_B):gmatch('%d+') do s_B[#s_B + 1] = tonumber(l_N) end

	for i = 1, math.max(#s_A, #s_B) do
		local s_X, s_Y = s_A[i] or 0, s_B[i] or 0

		if s_X ~= s_Y then
			return s_X < s_Y and -1 or 1
		end
	end

	return 0
end

-- results print at every log level; outdated = warning, not error()  cc:update-check
local function CheckVersion()
	local s_Log = require('BiaLog')
	local s_Ok, s_CurrentVersion = pcall(GetCurrentVersion)

	if not s_Ok or s_CurrentVersion == nil then
		s_Log:Always("[BIA] Could not verify if this mod is out of date. You can check manually at " .. s_ProjectURL)
		return true
	end

	local s_Cmp = CompareVersions(s_LocalModVersion, s_CurrentVersion)

	if s_Cmp < 0 then
		s_Log:Always("[BIA] WARNING: this mod is out of date (" .. s_LocalModVersion .. ", latest " .. s_CurrentVersion .. "). Please visit " .. s_ProjectURL)
		return false
	elseif s_Cmp > 0 then
		s_Log:Always("[BIA] This mod (" .. s_LocalModVersion .. ") is newer than the published version " .. s_CurrentVersion)
		return true
	elseif s_ShowUptodateMsg then
		s_Log:Always("[BIA] This mod is up-to-date (version " .. s_CurrentVersion .. ")")
	end

	return true
end

return CheckVersion()
