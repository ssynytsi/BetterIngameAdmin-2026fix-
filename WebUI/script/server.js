/* Region ServerInfo */
function getServerInfo(args) {
  window._biaLastServerInfo = args;
  varsPresetNormal = true;
  varsPresetInfantry = true;
  varsPresetHardcore = true;
  varsPresetHardcoreNoMap = true;

  document.getElementById("serverNameDescrContainerHeader").innerHTML =
    "<p>" + biaEsc(args[0]) + "</p>";
  document.getElementById("serverNameDescrContainerBody").innerHTML =
    "<p>" + biaEsc(args[1]) + "</p>";
  //document.getElementById("serverMessage").innerHTML = args[2];
  //document.getElementById("gamePassword").innerHTML = args[3];
  if (args[4] == "true") {
    biaSetT("autobalance", "Yes", "p");
    biaSetT("customPresetAutobalance", "Yes");
  } else if (args[4] == "false") {
    varsPresetNormal = false;
    varsPresetInfantry = false;
    varsPresetHardcore = false;
    varsPresetHardcoreNoMap = false;
    biaSetT("autobalance", "No", "p");
    biaSetT("customPresetAutobalance", "No");
  }
  if (args[5] == "true") {
    varsPresetNormal = false;
    varsPresetInfantry = false;
    biaSetT("friendlyFire", "Yes", "p");
    biaSetT("customPresetFriendlyFire", "Yes");
  } else if (args[5] == "false") {
    varsPresetHardcore = false;
    varsPresetHardcoreNoMap = false;
    biaSetT("friendlyFire", "No", "p");
    biaSetT("customPresetFriendlyFire", "No");
  }
  if (args[6] == "true") {
    varsPresetHardcore = false;
    varsPresetHardcoreNoMap = false;
    biaSetT("killCam", "Yes", "p");
    biaSetT("customPresetKillCam", "Yes");
  } else if (args[6] == "false") {
    varsPresetNormal = false;
    varsPresetInfantry = false;
    biaSetT("killCam", "No", "p");
    biaSetT("customPresetKillCam", "No");
  }
  if (args[7] == "true") {
    varsPresetHardcoreNoMap = false;
    biaSetT("miniMap", "Yes", "p");
    biaSetT("customPresetMiniMap", "Yes");
  } else if (args[7] == "false") {
    varsPresetNormal = false;
    varsPresetInfantry = false;
    varsPresetHardcore = false;
    biaSetT("miniMap", "No", "p");
    biaSetT("customPresetMiniMap", "No");
  }
  if (args[8] == "true") {
    varsPresetHardcore = false;
    varsPresetHardcoreNoMap = false;
    biaSetT("hud", "Yes", "p");
    biaSetT("customPresetHUD", "Yes");
  } else if (args[8] == "false") {
    varsPresetNormal = false;
    varsPresetInfantry = false;
    biaSetT("hud", "No", "p");
    biaSetT("customPresetHUD", "No");
  }
  if (args[9] == "true") {
    varsPresetHardcore = false;
    varsPresetHardcoreNoMap = false;
    biaSetT("3dSpotting", "Yes", "p");
    biaSetT("customPreset3dSpotting", "Yes");
  } else if (args[9] == "false") {
    varsPresetNormal = false;
    varsPresetInfantry = false;
    biaSetT("3dSpotting", "No", "p");
    biaSetT("customPreset3dSpotting", "No");
  }
  if (args[10] == "true") {
    biaSetT("minimapSpotting", "Yes", "p");
    biaSetT("customPresetMinimapSpotting", "Yes");
  } else if (args[10] == "false") {
    varsPresetHardcoreNoMap = false;
    varsPresetNormal = false;
    varsPresetInfantry = false;
    varsPresetHardcore = false;
    biaSetT("minimapSpotting", "No", "p");
    biaSetT("customPresetMinimapSpotting", "No");
  }
  if (args[11] == "true") {
    varsPresetHardcore = false;
    varsPresetHardcoreNoMap = false;
    biaSetT("nameTag", "Yes", "p");
    biaSetT("customPresetNameTag", "Yes");
  } else if (args[11] == "false") {
    varsPresetNormal = false;
    varsPresetInfantry = false;
    biaSetT("nameTag", "No", "p");
    biaSetT("customPresetNameTag", "No");
  }
  if (args[12] == "true") {
    varsPresetInfantry = false;
    varsPresetHardcore = false;
    varsPresetHardcoreNoMap = false;
    biaSetT("3rdPersonCam", "Yes", "p");
    biaSetT("customPreset3rdPersonCam", "Yes");
  } else if (args[12] == "false") {
    varsPresetNormal = false;
    biaSetT("3rdPersonCam", "No", "p");
    biaSetT("customPreset3rdPersonCam", "No");
  }
  if (args[13] == "true") {
    varsPresetHardcore = false;
    varsPresetHardcoreNoMap = false;
    biaSetT("regenerateHealth", "Yes", "p");
    biaSetT("customPresetRegenerateHealth", "Yes");
  } else if (args[13] == "false") {
    varsPresetNormal = false;
    varsPresetInfantry = false;
    biaSetT("regenerateHealth", "No", "p");
    biaSetT("customPresetRegenerateHealth", "No");
  }
  if (args[14] == "true") {
    varsPresetInfantry = false;
    biaSetT("vehicleSpawn", "Yes", "p");
    biaSetT("customPresetVehicleSpawn", "Yes");
  } else if (args[14] == "false") {
    varsPresetNormal = false;
    varsPresetHardcore = false;
    varsPresetHardcoreNoMap = false;
    biaSetT("vehicleSpawn", "No", "p");
    biaSetT("customPresetVehicleSpawn", "No");
  }
  if (args[15] == "true") {
    varsPresetNormal = false;
    varsPresetInfantry = false;
    biaSetT("onlySquadLeaderSpawn", "Yes", "p");
    biaSetT("customPresetOnlySquadLeaderSpawn", "Yes");
  } else if (args[15] == "false") {
    varsPresetHardcore = false;
    varsPresetHardcoreNoMap = false;
    biaSetT("onlySquadLeaderSpawn", "No", "p");
    biaSetT("customPresetOnlySquadLeaderSpawn", "No");
  }
  /*
	if(args[19] == "true"){
		document.getElementById("highPerfRepl").innerHTML = '<p>Yes</p>';
	}else if(args[19] == "false"){
		document.getElementById("highPerfRepl").innerHTML = '<p>No</p>';
	}*/
  document.getElementById("maxPlayers").innerHTML = args[22];
  document.getElementById("maximumPlayers").innerHTML =
    "<p>" + args[22] + "</p>";
  if (
    args[23] != 5 ||
    args[27] != 3 ||
    args[35] != 100 ||
    args[36] != 100 ||
    args[37] != 100 ||
    args[28] != 300 ||
    args[48] != 100 ||
    args[40] != 100 ||
    args[41] != 1
  ) {
    varsPresetNormal = false;
    varsPresetInfantry = false;
    varsPresetHardcore = false;
    varsPresetHardcoreNoMap = false;
  }
  if (args[34] != 60) {
    varsPresetHardcore = false;
    varsPresetHardcoreNoMap = false;
  } else if (args[34] != 100) {
    varsPresetNormal = false;
    varsPresetInfantry = false;
  }
  document.getElementById("teamKillCountForKick").innerHTML =
    "<p>" + args[23] + "</p>";
  document.getElementById("customPresetTeamKillCountForKick").innerHTML =
    args[23];
  //document.getElementById("teamKillValueForKick").innerHTML = '<p>'+args[24]+'</p>';
  //document.getElementById("teamKillValueIncrease").innerHTML = '<p>'+args[25]+'</p>';
  //document.getElementById("teamKillValueDecrease").innerHTML = '<p>'+args[26]+'</p>';
  document.getElementById("teamKillKicksForBan").innerHTML =
    "<p>" + args[27] + "</p>";
  document.getElementById("customPresetTeamKillKicksForBan").innerHTML =
    args[27];
  document.getElementById("idleTimeout").innerHTML = "<p>" + args[28] + "</p>";
  document.getElementById("customPresetIdleTimeout").innerHTML = args[28];
  //document.getElementById("idleBanRounds").innerHTML = '<p>'+args[29]+'</p>';
  document.getElementById("roundStartPlayerCount").innerHTML =
    "<p>" + args[30] + "</p>";
  //document.getElementById("roundRestartPlayerCount").innerHTML = '<p>'+args[31]+'</p>';
  //document.getElementById("roundLockdownCountdown").innerHTML = '<p>'+args[32]+'</p>';
  //document.getElementById("vehicleSpawnDelay").innerHTML = '<p>'+args[33]+'</p>';
  document.getElementById("soldierHealth").innerHTML =
    "<p>" + args[34] + "</p>";
  document.getElementById("customPresetPlayerHealth").innerHTML = args[34];
  document.getElementById("playerRespawnTime").innerHTML =
    "<p>" + args[35] + "</p>";
  document.getElementById("customPresetPlayerRespawnTime").innerHTML = args[35];
  document.getElementById("playerManDownTime").innerHTML =
    "<p>" + args[36] + "</p>";
  document.getElementById("customPresetPlayerManDownTime").innerHTML = args[36];
  document.getElementById("bulletDamage").innerHTML = "<p>" + args[37] + "</p>";
  document.getElementById("customPresetBulletDamage").innerHTML = args[37];
  document.getElementById("tickets").innerHTML = "<p>" + args[38] + "</p>";
  if (args[39] == "0") {
    biaSetT("gunmasterWeaponsPreset", "Normal", "p");
    biaSetT("customPresetGunmasterWeaponsPreset", "Normal");
  } else if (args[39] != "0") {
    varsPresetNormal = false;
    varsPresetInfantry = false;
    varsPresetHardcore = false;
    varsPresetHardcoreNoMap = false;
  }
  if (args[39] == "1") {
    biaSetT("gunmasterWeaponsPreset", "Normal Reversed", "p");
    biaSetT("customPresetGunmasterWeaponsPreset", "Normal Reversed");
  } else if (args[39] == "2") {
    biaSetT("gunmasterWeaponsPreset", "Light Weight", "p");
    biaSetT("customPresetGunmasterWeaponsPreset", "Light Weight");
  } else if (args[39] == "3") {
    biaSetT("gunmasterWeaponsPreset", "Heavy Gear", "p");
    biaSetT("customPresetGunmasterWeaponsPreset", "Heavy Gear");
  } else if (args[39] == "4") {
    biaSetT("gunmasterWeaponsPreset", "Pistols Only", "p");
    biaSetT("customPresetGunmasterWeaponsPreset", "Pistols Only");
  } else if (args[39] == "5") {
    biaSetT("gunmasterWeaponsPreset", "Snipers Heaven", "p");
    biaSetT("customPresetGunmasterWeaponsPreset", "Snipers Heaven");
  } else if (args[39] == "6") {
    biaSetT("gunmasterWeaponsPreset", "US Arms Race", "p");
    biaSetT("customPresetGunmasterWeaponsPreset", "US Arms Race");
  } else if (args[39] == "7") {
    biaSetT("gunmasterWeaponsPreset", "RU Arms Race", "p");
    biaSetT("customPresetGunmasterWeaponsPreset", "RU Arms Race");
  } else if (args[39] == "8") {
    biaSetT("gunmasterWeaponsPreset", "EU Arms Race", "p");
    biaSetT("customPresetGunmasterWeaponsPreset", "EU Arms Race");
  }
  //document.getElementById("serverBannerURL").innerHTML = '<p>'+args[43]+'</p>';
  biaBuildMapLists(args[44], args[45][0], args[45][1]);
  document.getElementById("rounds").innerHTML = "<p>" + args[46][1] + "</p>";
  biaSetT("region", args[47]);
  document.getElementById("ctfRoundTimeModifier").innerHTML =
    "<p>" + args[48] + "</p>";
  document.getElementById("customPresetCtfRoundTimeModifier").innerHTML =
    args[48];
  if (args[21] == "true") {
    biaSetT("colorCorrectionEnabled", "Yes", "p");
    biaSetT("customPresetBluetint", "Yes");
  } else if (args[21] == "false") {
    varsPresetNormal = false;
    varsPresetInfantry = false;
    varsPresetHardcore = false;
    varsPresetHardcoreNoMap = false;
    biaSetT("colorCorrectionEnabled", "No", "p");
    biaSetT("customPresetBluetint", "No");
  }
  if (args[20] == "true") {
    biaSetT("sunFlare", "Yes", "p");
    biaSetT("customPresetSunFlare", "Yes");
  } else if (args[20] == "false") {
    varsPresetNormal = false;
    varsPresetInfantry = false;
    varsPresetHardcore = false;
    varsPresetHardcoreNoMap = false;
    biaSetT("sunFlare", "No", "p");
    biaSetT("customPresetSunFlare", "No");
  }
  document.getElementById("suppressionMultiplier").innerHTML =
    "<p>" + args[40] + "</p>";
  document.getElementById("customPresetSuppressionMultiplier").innerHTML =
    args[40];
  // "0.3" * 100 = 30.000000000000004, which no stepper step matches: round it
  let timeScaling = Math.round(Number(args[41]) * 100);
  if (isNaN(timeScaling)) timeScaling = 100;
  document.getElementById("timeScale").innerHTML = "<p>" + timeScaling + "</p>";
  document.getElementById("customPresetTimeScale").innerHTML = timeScaling;
  if (args[17] == "true") {
    varsPresetNormal = false;
    varsPresetInfantry = false;
    varsPresetHardcore = false;
    varsPresetHardcoreNoMap = false;
    biaSetT("desertingAllowed", "Yes", "p");
    biaSetT("customPresetAllowDeserting", "Yes");
  } else if (args[17] == "false") {
    biaSetT("desertingAllowed", "No", "p");
    biaSetT("customPresetAllowDeserting", "No");
  }
  if (args[16] == "true") {
    biaSetT("destructionEnabled", "Yes", "p");
    biaSetT("customPresetDestructionEnabled", "Yes");
  } else if (args[16] == "false") {
    varsPresetNormal = false;
    varsPresetInfantry = false;
    varsPresetHardcore = false;
    varsPresetHardcoreNoMap = false;
    biaSetT("destructionEnabled", "No", "p");
    biaSetT("customPresetDestructionEnabled", "No");
  }
  if (args[18] == "true") {
    biaSetT("vehicleDisablingEnabled", "Yes", "p");
    biaSetT("customPresetVehicleDisabling", "Yes");
  } else if (args[18] == "false") {
    varsPresetNormal = false;
    varsPresetInfantry = false;
    varsPresetHardcore = false;
    varsPresetHardcoreNoMap = false;
    biaSetT("vehicleDisablingEnabled", "No", "p");
    biaSetT("customPresetVehicleDisabling", "No");
  }
  if (args[49] == "regular") {
    document.getElementById("frequencyMode").innerHTML = "<p>30 Hz</p>";
  } else if (args[49] == "high60") {
    document.getElementById("frequencyMode").innerHTML = "<p>60 Hz</p>";
  } else if (args[49] == "high120") {
    document.getElementById("frequencyMode").innerHTML = "<p>120 Hz</p>";
  }
  document.getElementById("squadSize").innerHTML = "<p>" + args[42] + "</p>";
  maxSquadSize = args[42];
  document.getElementById("customPresetSquadSize").innerHTML = args[42];
  if (args[42] != 4) {
    varsPresetNormal = false;
    varsPresetInfantry = false;
    varsPresetHardcore = false;
    varsPresetHardcoreNoMap = false;
  }
  document.getElementById("modListConfiguration").innerHTML = "";
  for (let i = 0; i < args[50].length; i++) {
    document.getElementById("modListConfiguration").innerHTML +=
      '<div id="serverInfoConfigurationElement"><p>' +
      args[50][i] +
      "</p></div>";
    let k = i + 1;
    biaSetT("serverInfoPlayersTopBody", "Active: " + k);
  }
  if (varsPresetNormal == true) {
    biaSetT("serverInfoPresetConfigurationBody", "Normal");
    biaSetT("serverInfoPresetBody", "Normal");
    biaSetT("serverSetupCurrentPreset", "Normal");
    biaSetT("currentPresetInManagePresets", "Normal");
    document.getElementById("presetNormal").style.display = "flex";
    document.getElementById("presetHardcore").style.display = "none";
    document.getElementById("presetInfantry").style.display = "none";
    document.getElementById("presetHardcoreNoMap").style.display = "none";
    document.getElementById("presetCustom").style.display = "none";
  } else if (varsPresetInfantry == true) {
    biaSetT("serverInfoPresetConfigurationBody", "Infantry");
    biaSetT("serverInfoPresetBody", "Infantry");
    biaSetT("serverSetupCurrentPreset", "Infantry");
    biaSetT("currentPresetInManagePresets", "Infantry");
    document.getElementById("presetNormal").style.display = "none";
    document.getElementById("presetHardcore").style.display = "none";
    document.getElementById("presetInfantry").style.display = "flex";
    document.getElementById("presetHardcoreNoMap").style.display = "none";
    document.getElementById("presetCustom").style.display = "none";
  } else if (varsPresetHardcore == true) {
    biaSetT("serverInfoPresetConfigurationBody", "Hardcore");
    biaSetT("serverInfoPresetBody", "Hardcore");
    biaSetT("serverSetupCurrentPreset", "Hardcore");
    biaSetT("currentPresetInManagePresets", "Hardcore");
    document.getElementById("presetNormal").style.display = "none";
    document.getElementById("presetHardcore").style.display = "flex";
    document.getElementById("presetInfantry").style.display = "none";
    document.getElementById("presetHardcoreNoMap").style.display = "none";
    document.getElementById("presetCustom").style.display = "none";
  } else if (varsPresetHardcoreNoMap == true) {
    biaSetT("serverInfoPresetConfigurationBody", "Hardcore No Map");
    biaSetT("serverInfoPresetBody", "Hardcore No Map");
    biaSetT("serverSetupCurrentPreset", "Hardcore No Map");
    biaSetT("currentPresetInManagePresets", "Hardcore No Map");
    document.getElementById("presetNormal").style.display = "none";
    document.getElementById("presetHardcore").style.display = "none";
    document.getElementById("presetInfantry").style.display = "none";
    document.getElementById("presetHardcoreNoMap").style.display = "flex";
    document.getElementById("presetCustom").style.display = "none";
  } else {
    biaSetT("serverInfoPresetConfigurationBody", "Custom");
    biaSetT("serverInfoPresetBody", "Custom");
    biaSetT("serverSetupCurrentPreset", "Custom");
    biaSetT("currentPresetInManagePresets", "Custom");
    document.getElementById("presetNormal").style.display = "none";
    document.getElementById("presetHardcore").style.display = "none";
    document.getElementById("presetInfantry").style.display = "none";
    document.getElementById("presetHardcoreNoMap").style.display = "none";
    document.getElementById("presetCustom").style.display = "flex";
  }
  document.getElementById("serverInfoOwnerBody").textContent = args[51] == null ? "" : String(args[51]);
}

function generateModeUrl(mode) {
  if (
    mode == "ConquestLarge0" ||
    mode == "ConquestSmall0" ||
    mode == "ConquestAssaultLarge0" ||
    mode == "ConquestAssaultSmall0" ||
    mode == "ConquestAssaultSmall1"
  ) {
    return "UI/Art/GameMode/gm_cq";
  } else if (mode == "RushLarge0") {
    return "UI/Art/GameMode/gm_Rush";
  } else if (mode == "SquadRush0") {
    return "UI/Art/GameMode/gm_sqRush";
  } else if (mode == "SquadDeathMatch0") {
    return "UI/Art/GameMode/gm_sdm";
  } else if (mode == "TeamDeathMatch0") {
    return "UI/Art/GameMode/gm_tdm";
  } else if (mode == "TeamDeathMatchC0") {
    return "UI/Art/GameMode/gm_tdmcq";
  } else if (mode == "Domination0") {
    return "UI/Art/GameMode/gm_dom";
  } else if (mode == "GunMaster0") {
    return "UI/Art/GameMode/gm_gm";
  } else if (mode == "TankSuperiority0") {
    return "UI/Art/GameMode/gm_ts";
  } else if (mode == "Scavenger0") {
    return "UI/Art/GameMode/gm_scv";
  } else if (mode == "CaptureTheFlag0") {
    return "UI/Art/GameMode/gm_ctf";
  } else if (mode == "AirSuperiority0") {
    return "UI/Art/GameMode/gm_as";
  } else {
    return "UI/Art/GameMode/gm_cq";
  }
}
function generateMapUrl(map) {
  if (map == "MP_001") {
    return "UI/Art/Menu/LevelThumbs/MP01_thumb";
  } else if (map == "MP_003") {
    return "UI/Art/Menu/LevelThumbs/MP03_thumb";
  } else if (map == "MP_007") {
    return "UI/Art/Menu/LevelThumbs/MP07_thumb";
  } else if (map == "MP_011") {
    return "UI/Art/Menu/LevelThumbs/MP11_thumb";
  } else if (map == "MP_012") {
    return "UI/Art/Menu/LevelThumbs/MP12_thumb";
  } else if (map == "MP_013") {
    return "UI/Art/Menu/LevelThumbs/MP13_thumb";
  } else if (map == "MP_017") {
    return "UI/Art/Menu/LevelThumbs/MP17_thumb";
  } else if (map == "MP_018") {
    return "UI/Art/Menu/LevelThumbs/MP18_thumb";
  } else if (map == "MP_Subway") {
    return "UI/Art/Menu/LevelThumbs/MP15_thumb";
  } else if (map == "XP1_001") {
    return "UI/Art/Menu/LevelThumbs/XP01_thumb";
  } else if (map == "XP1_002") {
    return "UI/Art/Menu/LevelThumbs/XP02_thumb";
  } else if (map == "XP1_003") {
    return "UI/Art/Menu/LevelThumbs/XP03_thumb";
  } else if (map == "XP1_004") {
    return "UI/Art/Menu/LevelThumbs/XP04_thumb";
  } else if (map == "XP2_Factory") {
    return "UI/Art/Menu/LevelThumbs/Xp2_Factory_thumb";
  } else if (map == "XP2_Office") {
    return "UI/Art/Menu/LevelThumbs/Xp2_Office_thumb";
  } else if (map == "XP2_Palace") {
    return "UI/Art/Menu/LevelThumbs/Xp2_Palace_thumb";
  } else if (map == "XP2_Skybar") {
    return "UI/Art/Menu/LevelThumbs/Xp2_Skybar_thumb";
  } else if (map == "XP3_Desert") {
    return "UI/Art/Menu/LevelThumbs/Xp3_Desert_thumb";
  } else if (map == "XP3_Alborz") {
    return "UI/Art/Menu/LevelThumbs/Xp3_Alborz_thumb";
  } else if (map == "XP3_Shield") {
    return "UI/Art/Menu/LevelThumbs/Xp3_Shield_thumb";
  } else if (map == "XP3_Valley") {
    return "UI/Art/Menu/LevelThumbs/Xp3_Valley_thumb";
  } else if (map == "XP4_Quake") {
    return "UI/Art/Menu/LevelThumbs/XP4_Quake_thumb";
  } else if (map == "XP4_FD") {
    return "UI/Art/Menu/LevelThumbs/XP4_FD_thumb";
  } else if (map == "XP4_Parl") {
    return "UI/Art/Menu/LevelThumbs/XP4_Parl_thumb";
  } else if (map == "XP4_Rubble") {
    return "UI/Art/Menu/LevelThumbs/XP4_Rubble_thumb";
  } else if (map == "XP5_001") {
    return "UI/Art/Menu/LevelThumbs/Xp5_001_thumb";
  } else if (map == "XP5_002") {
    return "UI/Art/Menu/LevelThumbs/Xp5_002_thumb";
  } else if (map == "XP5_003") {
    return "UI/Art/Menu/LevelThumbs/Xp5_003_thumb";
  } else if (map == "XP5_004") {
    return "UI/Art/Menu/LevelThumbs/Xp5_004_thumb";
  } else {
    return "UI/Art/Menu/LevelThumbs/empty_thumb";
  }
}

function showMapRotation() {
  document.getElementById("serverInfoConfiguration").style.display = "none";
  document.getElementById("mapListConfiguration").style.display = "flex";
  document.getElementById("modListConfiguration").style.display = "none";
  document.getElementById("serverInfoMapRotationBody").style.color = "#000";
  document.getElementById("serverInfoMapRotationBody").style.fontWeight = "900";
  document.getElementById("serverInfoMapRotationBody").style.background =
    "linear-gradient(#ffffff, #909090d1)";
  document.getElementById("serverInfoPresetConfigurationBody").style.color =
    null;
  document.getElementById(
    "serverInfoPresetConfigurationBody"
  ).style.fontWeight = null;
  document.getElementById(
    "serverInfoPresetConfigurationBody"
  ).style.background = null;
  document.getElementById("serverInfoPlayersTopBody").style.color = null;
  document.getElementById("serverInfoPlayersTopBody").style.background = null;
  document.getElementById("serverInfoPlayersTopBody").style.fontWeight = null;
  document.getElementById("currentMap").src =
    "fb://UI/Art/Menu/Icons/map_current";
  document.getElementById("nextMap").src = "fb://UI/Art/Menu/Icons/map_next";
}
function showServerInfoConfiguration() {
  document.getElementById("serverInfoConfiguration").style.display = "flex";
  document.getElementById("mapListConfiguration").style.display = "none";
  document.getElementById("modListConfiguration").style.display = "none";
  document.getElementById("serverInfoPresetConfigurationBody").style.color =
    "#000";
  document.getElementById(
    "serverInfoPresetConfigurationBody"
  ).style.background = "linear-gradient(#ffffff, #909090d1)";
  document.getElementById(
    "serverInfoPresetConfigurationBody"
  ).style.fontWeight = "900";
  document.getElementById("serverInfoMapRotationBody").style.color = null;
  document.getElementById("serverInfoMapRotationBody").style.background = null;
  document.getElementById("serverInfoMapRotationBody").style.fontWeight = null;
  document.getElementById("serverInfoPlayersTopBody").style.color = null;
  document.getElementById("serverInfoPlayersTopBody").style.background = null;
  document.getElementById("serverInfoPlayersTopBody").style.fontWeight = null;
}
function showModList() {
  document.getElementById("serverInfoConfiguration").style.display = "none";
  document.getElementById("mapListConfiguration").style.display = "none";
  document.getElementById("modListConfiguration").style.display = "flex";
  document.getElementById("serverInfoPresetConfigurationBody").style.color =
    null;
  document.getElementById(
    "serverInfoPresetConfigurationBody"
  ).style.fontWeight = null;
  document.getElementById(
    "serverInfoPresetConfigurationBody"
  ).style.background = null;
  document.getElementById("serverInfoMapRotationBody").style.color = null;
  document.getElementById("serverInfoMapRotationBody").style.fontWeight = null;
  document.getElementById("serverInfoMapRotationBody").style.background = null;
  document.getElementById("serverInfoPlayersTopBody").style.color = "#000";
  document.getElementById("serverInfoPlayersTopBody").style.background =
    "linear-gradient(#ffffff, #909090d1)";
  document.getElementById("serverInfoPlayersTopBody").style.fontWeight = "900";
}
/* Endregion */