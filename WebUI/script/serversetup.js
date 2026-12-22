/* Region admin server setup (work in progress) */
function serverSetup() {
  biaSetActiveTab("serverSetupTab");
  document.getElementById("mapRotationSettings").style.display = "none";
  document.getElementById("managePresetsSettings").style.display = "none";
  document.getElementById("manageModSettings").style.display = "none";
  if (document.getElementById("serverInfoTab").classList.contains("active")) {
    document.getElementById("serverInfoTab").classList.remove("active");
  }
  if (document.getElementById("scoreboardTab").classList.contains("active")) {
    document.getElementById("scoreboardTab").classList.remove("active");
  }
  if (document.getElementById("settingsTab").classList.contains("active")) {
    document.getElementById("settingsTab").classList.remove("active");
  }
  if (
    document.getElementById("serverSetupTab").classList.contains("active") ==
    false
  ) {
    document.getElementById("serverSetupTab").classList.add("active");
  }
  document.getElementById("serverSetupTab").style.display = "flex";
  document.getElementById("serverInfo").style.display = "none";
  document.getElementById("tables").style.display = "none";
  document.getElementById("clientSettings").style.display = "none";
  document.getElementById("serverSetupSettings").style.display = "flex";
  document.getElementById("managePresetsSettings").style.display = "none";
  document.getElementById("manageModSettings").style.display = "none";
  WebUI.Call("DispatchEvent", "WebUI:GetServerSetupSettings");
}
function getServerSetupSettings(args) {
  document.getElementById("serverSetupServerName").value = args[0];
  document.getElementById("serverSetupServerDescription").value = args[1];
  document.getElementById("serverSetupServerMessage").value = args[2];
  document.getElementById("serverSetupServerPassword").value = args[3];
  biaI18nSoon(document.getElementById("serverSetupSettings"));
}
function saveServerSetup() {
  serverSetupArray = [];
  serverSetupArray.push(document.getElementById("serverSetupServerName").value);
  serverSetupArray.push(
    document.getElementById("serverSetupServerDescription").value
  );
  serverSetupArray.push(
    document.getElementById("serverSetupServerMessage").value
  );
  serverSetupArray.push(
    document.getElementById("serverSetupServerPassword").value
  );
  WebUI.Call(
    "DispatchEvent",
    "WebUI:SaveServerSetupSettings",
    JSON.stringify(serverSetupArray)
  );
  applyManagePresets();
  closeSmart();
}
/* Endregion*/
/* Region Manage Presets*/
function managePresets() {
  biaKbRelease();
  /* if (document.getElementById("serverInfoTab").classList.contains('active')) {
    document.getElementById("serverInfoTab").classList.remove('active');
  }
  if (document.getElementById("scoreboardTab").classList.contains('active')) {
    document.getElementById("scoreboardTab").classList.remove('active');
  }
  if (document.getElementById("settingsTab").classList.contains('active')) {
    document.getElementById("settingsTab").classList.remove('active');
  }
  if (document.getElementById("serverSetupTab").classList.contains('active')) {
    document.getElementById("serverSetupTab").classList.remove('active');
  }
  if (document.getElementById("managePresetsTab").classList.contains('active') == false) {
    document.getElementById("managePresetsTab").classList.add('active');
  }
  document.getElementById("settingsTab").style.display = "none";
  document.getElementById("serverSetupTab").style.display = "flex"; */
  document.getElementById("serverInfo").style.display = "none";
  document.getElementById("tables").style.display = "none";
  document.getElementById("clientSettings").style.display = "none";
  document.getElementById("serverSetupSettings").style.display = "none";
  document.getElementById("manageModSettings").style.display = "none";
  document.getElementById("managePresetsSettings").style.display = "flex";
  WebUI.Call("DispatchEvent", "WebUI:GetPresetsSettings");
}
function getPresetsSettings(args) {
  /* document.getElementById("serverSetupServerName").value = args[0];
  document.getElementById("serverSetupServerDescription").value = args[1];
  document.getElementById("serverSetupServerMessage").value = args[2];
  document.getElementById("serverSetupServerPassword").value = args[3]; */
}

function applyManagePresets() {
  applyManagePresetsArray = [];
  if (biaGetVal("currentPresetInManagePresets") == "Normal") {
    applyManagePresetsArray.push("normal");
  } else if (biaGetVal("currentPresetInManagePresets") == "Hardcore") {
    applyManagePresetsArray.push("hardcore");
  } else if (biaGetVal("currentPresetInManagePresets") == "Infantry") {
    applyManagePresetsArray.push("infantry");
  } else if (biaGetVal("currentPresetInManagePresets") == "Hardcore No Map") {
    applyManagePresetsArray.push("hardcoreNoMap");
  } else if (biaGetVal("currentPresetInManagePresets") == "Custom") {
    applyManagePresetsArray.push("custom");
    if (biaGetVal("customPresetFriendlyFire") == "Yes") {
      applyManagePresetsArray.push("true");
    } else {
      applyManagePresetsArray.push("false");
    }
    applyManagePresetsArray.push(biaGetVal("customPresetIdleTimeout"));
    if (biaGetVal("customPresetAutobalance") == "Yes") {
      applyManagePresetsArray.push("true");
    } else {
      applyManagePresetsArray.push("false");
    }
    applyManagePresetsArray.push(
      biaGetVal("customPresetTeamKillCountForKick")
    );
    applyManagePresetsArray.push(
      biaGetVal("customPresetTeamKillKicksForBan")
    );
    if (biaGetVal("customPresetVehicleSpawn") == "Yes") {
      applyManagePresetsArray.push("true");
    } else {
      applyManagePresetsArray.push("false");
    }
    if (biaGetVal("customPresetRegenerateHealth") == "Yes") {
      applyManagePresetsArray.push("true");
    } else {
      applyManagePresetsArray.push("false");
    }
    if (biaGetVal("customPresetOnlySquadLeaderSpawn") == "Yes") {
      applyManagePresetsArray.push("true");
    } else {
      applyManagePresetsArray.push("false");
    }
    if (biaGetVal("customPresetMiniMap") == "Yes") {
      applyManagePresetsArray.push("true");
    } else {
      applyManagePresetsArray.push("false");
    }
    if (biaGetVal("customPresetHUD") == "Yes") {
      applyManagePresetsArray.push("true");
    } else {
      applyManagePresetsArray.push("false");
    }
    if (biaGetVal("customPresetMinimapSpotting") == "Yes") {
      applyManagePresetsArray.push("true");
    } else {
      applyManagePresetsArray.push("false");
    }
    if (biaGetVal("customPreset3dSpotting") == "Yes") {
      applyManagePresetsArray.push("true");
    } else {
      applyManagePresetsArray.push("false");
    }
    if (biaGetVal("customPresetKillCam") == "Yes") {
      applyManagePresetsArray.push("true");
    } else {
      applyManagePresetsArray.push("false");
    }
    if (biaGetVal("customPreset3rdPersonCam") == "Yes") {
      applyManagePresetsArray.push("true");
    } else {
      applyManagePresetsArray.push("false");
    }
    if (biaGetVal("customPresetNameTag") == "Yes") {
      applyManagePresetsArray.push("true");
    } else {
      applyManagePresetsArray.push("false");
    }
    if (biaGetVal("customPresetGunmasterWeaponsPreset") == "Normal") {
      applyManagePresetsArray.push("0");
    } else if (
      biaGetVal("customPresetGunmasterWeaponsPreset") == "EU Arms Race"
    ) {
      applyManagePresetsArray.push("8");
    } else if (
      biaGetVal("customPresetGunmasterWeaponsPreset") == "RU Arms Race"
    ) {
      applyManagePresetsArray.push("7");
    } else if (
      biaGetVal("customPresetGunmasterWeaponsPreset") == "US Arms Race"
    ) {
      applyManagePresetsArray.push("6");
    } else if (
      biaGetVal("customPresetGunmasterWeaponsPreset") == "Snipers Heaven"
    ) {
      applyManagePresetsArray.push("5");
    } else if (
      biaGetVal("customPresetGunmasterWeaponsPreset") == "Pistols Only"
    ) {
      applyManagePresetsArray.push("4");
    } else if (
      biaGetVal("customPresetGunmasterWeaponsPreset") == "Heavy Gear"
    ) {
      applyManagePresetsArray.push("3");
    } else if (
      biaGetVal("customPresetGunmasterWeaponsPreset") == "Light Weight"
    ) {
      applyManagePresetsArray.push("2");
    } else if (
      biaGetVal("customPresetGunmasterWeaponsPreset") == "Normal Reversed"
    ) {
      applyManagePresetsArray.push("1");
    }
    applyManagePresetsArray.push(
      biaGetVal("customPresetCtfRoundTimeModifier")
    );
    applyManagePresetsArray.push(
      biaGetVal("customPresetPlayerRespawnTime")
    );
    applyManagePresetsArray.push(
      biaGetVal("customPresetPlayerManDownTime")
    );
    applyManagePresetsArray.push(biaGetVal("customPresetPlayerHealth"));
    applyManagePresetsArray.push(biaGetVal("customPresetBulletDamage"));
    if (biaGetVal("customPresetBluetint") == "Yes") {
      applyManagePresetsArray.push("true");
    } else {
      applyManagePresetsArray.push("false");
    }
    if (biaGetVal("customPresetSunFlare") == "Yes") {
      applyManagePresetsArray.push("true");
    } else {
      applyManagePresetsArray.push("false");
    }
    applyManagePresetsArray.push(
      biaGetVal("customPresetSuppressionMultiplier")
    );
    /* vu.TimeScale takes a factor (100% -> "1"). It was pushed as a NUMBER,
       and RCON only accepts strings, so the command never applied. */
    let timeScaling = Number(biaGetVal("customPresetTimeScale")) / 100;
    applyManagePresetsArray.push(String(isNaN(timeScaling) ? 1 : timeScaling));
    if (biaGetVal("customPresetAllowDeserting") == "Yes") {
      applyManagePresetsArray.push("true");
    } else {
      applyManagePresetsArray.push("false");
    }
    if (biaGetVal("customPresetDestructionEnabled") == "Yes") {
      applyManagePresetsArray.push("true");
    } else {
      applyManagePresetsArray.push("false");
    }
    if (biaGetVal("customPresetVehicleDisabling") == "Yes") {
      applyManagePresetsArray.push("true");
    } else {
      applyManagePresetsArray.push("false");
    }
    applyManagePresetsArray.push(biaGetVal("customPresetSquadSize"));
  }
  WebUI.Call(
    "DispatchEvent",
    "WebUI:ApplyManagePresets",
    JSON.stringify(applyManagePresetsArray)
  );
  closeSmart();
}
function minusPreset() {
  if (biaGetVal("currentPresetInManagePresets") == "Normal") {
    biaSetT("serverSetupCurrentPreset", "Custom");
    biaSetT("currentPresetInManagePresets", "Custom");
    document.getElementById("presetNormal").style.display = "none";
    document.getElementById("presetHardcore").style.display = "none";
    document.getElementById("presetInfantry").style.display = "none";
    document.getElementById("presetHardcoreNoMap").style.display = "none";
    document.getElementById("presetCustom").style.display = "flex";
  } else if (biaGetVal("currentPresetInManagePresets") == "Custom") {
    biaSetT("serverSetupCurrentPreset", "Hardcore No Map");
    biaSetT("currentPresetInManagePresets", "Hardcore No Map");
    document.getElementById("presetNormal").style.display = "none";
    document.getElementById("presetHardcore").style.display = "none";
    document.getElementById("presetInfantry").style.display = "none";
    document.getElementById("presetHardcoreNoMap").style.display = "flex";
    document.getElementById("presetCustom").style.display = "none";
  } else if (biaGetVal("currentPresetInManagePresets") == "Hardcore No Map") {
    biaSetT("serverSetupCurrentPreset", "Infantry");
    biaSetT("currentPresetInManagePresets", "Infantry");
    document.getElementById("presetNormal").style.display = "none";
    document.getElementById("presetHardcore").style.display = "none";
    document.getElementById("presetInfantry").style.display = "flex";
    document.getElementById("presetHardcoreNoMap").style.display = "none";
    document.getElementById("presetCustom").style.display = "none";
  } else if (biaGetVal("currentPresetInManagePresets") == "Infantry") {
    biaSetT("serverSetupCurrentPreset", "Hardcore");
    biaSetT("currentPresetInManagePresets", "Hardcore");
    document.getElementById("presetNormal").style.display = "none";
    document.getElementById("presetHardcore").style.display = "flex";
    document.getElementById("presetInfantry").style.display = "none";
    document.getElementById("presetHardcoreNoMap").style.display = "none";
    document.getElementById("presetCustom").style.display = "none";
  } else if (biaGetVal("currentPresetInManagePresets") == "Hardcore") {
    biaSetT("serverSetupCurrentPreset", "Normal");
    biaSetT("currentPresetInManagePresets", "Normal");
    document.getElementById("presetNormal").style.display = "flex";
    document.getElementById("presetHardcore").style.display = "none";
    document.getElementById("presetInfantry").style.display = "none";
    document.getElementById("presetHardcoreNoMap").style.display = "none";
    document.getElementById("presetCustom").style.display = "none";
  }
  biaI18nSoon(document.getElementById("managePresetsSettings"));
}
function plusPreset() {
  if (biaGetVal("currentPresetInManagePresets") == "Normal") {
    biaSetT("serverSetupCurrentPreset", "Hardcore");
    biaSetT("currentPresetInManagePresets", "Hardcore");
    document.getElementById("presetNormal").style.display = "none";
    document.getElementById("presetHardcore").style.display = "flex";
    document.getElementById("presetInfantry").style.display = "none";
    document.getElementById("presetHardcoreNoMap").style.display = "none";
    document.getElementById("presetCustom").style.display = "none";
  } else if (biaGetVal("currentPresetInManagePresets") == "Hardcore") {
    biaSetT("serverSetupCurrentPreset", "Infantry");
    biaSetT("currentPresetInManagePresets", "Infantry");
    document.getElementById("presetNormal").style.display = "none";
    document.getElementById("presetHardcore").style.display = "none";
    document.getElementById("presetInfantry").style.display = "flex";
    document.getElementById("presetHardcoreNoMap").style.display = "none";
    document.getElementById("presetCustom").style.display = "none";
  } else if (biaGetVal("currentPresetInManagePresets") == "Infantry") {
    biaSetT("serverSetupCurrentPreset", "Hardcore No Map");
    biaSetT("currentPresetInManagePresets", "Hardcore No Map");
    document.getElementById("presetNormal").style.display = "none";
    document.getElementById("presetHardcore").style.display = "none";
    document.getElementById("presetInfantry").style.display = "none";
    document.getElementById("presetHardcoreNoMap").style.display = "flex";
    document.getElementById("presetCustom").style.display = "none";
  } else if (biaGetVal("currentPresetInManagePresets") == "Hardcore No Map") {
    biaSetT("serverSetupCurrentPreset", "Custom");
    biaSetT("currentPresetInManagePresets", "Custom");
    document.getElementById("presetNormal").style.display = "none";
    document.getElementById("presetHardcore").style.display = "none";
    document.getElementById("presetInfantry").style.display = "none";
    document.getElementById("presetHardcoreNoMap").style.display = "none";
    document.getElementById("presetCustom").style.display = "flex";
  } else if (biaGetVal("currentPresetInManagePresets") == "Custom") {
    biaSetT("serverSetupCurrentPreset", "Normal");
    biaSetT("currentPresetInManagePresets", "Normal");
    document.getElementById("presetNormal").style.display = "flex";
    document.getElementById("presetHardcore").style.display = "none";
    document.getElementById("presetInfantry").style.display = "none";
    document.getElementById("presetHardcoreNoMap").style.display = "none";
    document.getElementById("presetCustom").style.display = "none";
  }
  biaI18nSoon(document.getElementById("managePresetsSettings"));
}
function yesNoPreset(arg) {
  if (biaGetVal(arg) == "No") {
    document.getElementById(arg).innerHTML = "Yes";
  } else {
    document.getElementById(arg).innerHTML = "No";
  }
  biaI18nSoon(document.getElementById("managePresetsSettings"));
}
function valuePresetMinus(arg) {
  if (arg == "customPresetIdleTimeout") {
    if (document.getElementById(arg).innerHTML == "300") {
      document.getElementById(arg).innerHTML = "200";
    } else if (document.getElementById(arg).innerHTML == "200") {
      document.getElementById(arg).innerHTML = "120";
    } else if (document.getElementById(arg).innerHTML == "120") {
      document.getElementById(arg).innerHTML = "900";
    } else if (document.getElementById(arg).innerHTML == "900") {
      document.getElementById(arg).innerHTML = "800";
    } else if (document.getElementById(arg).innerHTML == "800") {
      document.getElementById(arg).innerHTML = "700";
    } else if (document.getElementById(arg).innerHTML == "700") {
      document.getElementById(arg).innerHTML = "600";
    } else if (document.getElementById(arg).innerHTML == "600") {
      document.getElementById(arg).innerHTML = "500";
    } else if (document.getElementById(arg).innerHTML == "500") {
      document.getElementById(arg).innerHTML = "400";
    } else {
      document.getElementById(arg).innerHTML = "300";
    }
  } else if (
    arg == "customPresetCtfRoundTimeModifier" ||
    arg == "customPresetPlayerHealth" ||
    arg == "customPresetBulletDamage"
  ) {
    if (document.getElementById(arg).innerHTML == "100") {
      document.getElementById(arg).innerHTML = "90";
    } else if (document.getElementById(arg).innerHTML == "90") {
      document.getElementById(arg).innerHTML = "80";
    } else if (document.getElementById(arg).innerHTML == "80") {
      document.getElementById(arg).innerHTML = "70";
    } else if (document.getElementById(arg).innerHTML == "70") {
      document.getElementById(arg).innerHTML = "60";
    } else if (document.getElementById(arg).innerHTML == "60") {
      document.getElementById(arg).innerHTML = "50";
    } else if (document.getElementById(arg).innerHTML == "50") {
      document.getElementById(arg).innerHTML = "40";
    } else if (document.getElementById(arg).innerHTML == "40") {
      document.getElementById(arg).innerHTML = "30";
    } else if (document.getElementById(arg).innerHTML == "30") {
      document.getElementById(arg).innerHTML = "20";
    } else if (document.getElementById(arg).innerHTML == "20") {
      document.getElementById(arg).innerHTML = "10";
    } else if (document.getElementById(arg).innerHTML == "10") {
      document.getElementById(arg).innerHTML = "9";
    } else if (document.getElementById(arg).innerHTML == "9") {
      document.getElementById(arg).innerHTML = "8";
    } else if (document.getElementById(arg).innerHTML == "8") {
      document.getElementById(arg).innerHTML = "7";
    } else if (document.getElementById(arg).innerHTML == "7") {
      document.getElementById(arg).innerHTML = "6";
    } else if (document.getElementById(arg).innerHTML == "6") {
      document.getElementById(arg).innerHTML = "5";
    } else if (document.getElementById(arg).innerHTML == "5") {
      document.getElementById(arg).innerHTML = "4";
    } else if (document.getElementById(arg).innerHTML == "4") {
      document.getElementById(arg).innerHTML = "3";
    } else if (document.getElementById(arg).innerHTML == "3") {
      document.getElementById(arg).innerHTML = "2";
    } else if (document.getElementById(arg).innerHTML == "2") {
      document.getElementById(arg).innerHTML = "1";
    } else if (document.getElementById(arg).innerHTML == "1") {
      document.getElementById(arg).innerHTML = "500";
    } else if (document.getElementById(arg).innerHTML == "500") {
      document.getElementById(arg).innerHTML = "400";
    } else if (document.getElementById(arg).innerHTML == "400") {
      document.getElementById(arg).innerHTML = "300";
    } else if (document.getElementById(arg).innerHTML == "300") {
      document.getElementById(arg).innerHTML = "200";
    } else {
      document.getElementById(arg).innerHTML = "100";
    }
  } else if (arg == "customPresetPlayerRespawnTime") {
    if (document.getElementById(arg).innerHTML == "100") {
      document.getElementById(arg).innerHTML = "90";
    } else if (document.getElementById(arg).innerHTML == "90") {
      document.getElementById(arg).innerHTML = "80";
    } else if (document.getElementById(arg).innerHTML == "80") {
      document.getElementById(arg).innerHTML = "70";
    } else if (document.getElementById(arg).innerHTML == "70") {
      document.getElementById(arg).innerHTML = "60";
    } else if (document.getElementById(arg).innerHTML == "60") {
      document.getElementById(arg).innerHTML = "50";
    } else if (document.getElementById(arg).innerHTML == "50") {
      document.getElementById(arg).innerHTML = "40";
    } else if (document.getElementById(arg).innerHTML == "40") {
      document.getElementById(arg).innerHTML = "30";
    } else if (document.getElementById(arg).innerHTML == "30") {
      document.getElementById(arg).innerHTML = "20";
    } else if (document.getElementById(arg).innerHTML == "20") {
      document.getElementById(arg).innerHTML = "10";
    } else if (document.getElementById(arg).innerHTML == "10") {
      document.getElementById(arg).innerHTML = "300";
    } else if (document.getElementById(arg).innerHTML == "300") {
      document.getElementById(arg).innerHTML = "200";
    } else {
      document.getElementById(arg).innerHTML = "100";
    }
  } else if (
    arg == "customPresetPlayerManDownTime" ||
    arg == "customPresetSuppressionMultiplier"
  ) {
    if (document.getElementById(arg).innerHTML == "100") {
      document.getElementById(arg).innerHTML = "90";
    } else if (document.getElementById(arg).innerHTML == "90") {
      document.getElementById(arg).innerHTML = "80";
    } else if (document.getElementById(arg).innerHTML == "80") {
      document.getElementById(arg).innerHTML = "70";
    } else if (document.getElementById(arg).innerHTML == "70") {
      document.getElementById(arg).innerHTML = "60";
    } else if (document.getElementById(arg).innerHTML == "60") {
      document.getElementById(arg).innerHTML = "50";
    } else if (document.getElementById(arg).innerHTML == "50") {
      document.getElementById(arg).innerHTML = "40";
    } else if (document.getElementById(arg).innerHTML == "40") {
      document.getElementById(arg).innerHTML = "30";
    } else if (document.getElementById(arg).innerHTML == "30") {
      document.getElementById(arg).innerHTML = "20";
    } else if (document.getElementById(arg).innerHTML == "20") {
      document.getElementById(arg).innerHTML = "10";
    } else if (document.getElementById(arg).innerHTML == "10") {
      document.getElementById(arg).innerHTML = "9";
    } else if (document.getElementById(arg).innerHTML == "9") {
      document.getElementById(arg).innerHTML = "8";
    } else if (document.getElementById(arg).innerHTML == "8") {
      document.getElementById(arg).innerHTML = "7";
    } else if (document.getElementById(arg).innerHTML == "7") {
      document.getElementById(arg).innerHTML = "6";
    } else if (document.getElementById(arg).innerHTML == "6") {
      document.getElementById(arg).innerHTML = "5";
    } else if (document.getElementById(arg).innerHTML == "5") {
      document.getElementById(arg).innerHTML = "4";
    } else if (document.getElementById(arg).innerHTML == "4") {
      document.getElementById(arg).innerHTML = "3";
    } else if (document.getElementById(arg).innerHTML == "3") {
      document.getElementById(arg).innerHTML = "2";
    } else if (document.getElementById(arg).innerHTML == "2") {
      document.getElementById(arg).innerHTML = "1";
    } else if (document.getElementById(arg).innerHTML == "1") {
      document.getElementById(arg).innerHTML = "300";
    } else if (document.getElementById(arg).innerHTML == "300") {
      document.getElementById(arg).innerHTML = "200";
    } else {
      document.getElementById(arg).innerHTML = "100";
    }
  } else if (arg == "customPresetTimeScale") {
    if (document.getElementById(arg).innerHTML == "100") {
      document.getElementById(arg).innerHTML = "90";
    } else if (document.getElementById(arg).innerHTML == "90") {
      document.getElementById(arg).innerHTML = "80";
    } else if (document.getElementById(arg).innerHTML == "80") {
      document.getElementById(arg).innerHTML = "70";
    } else if (document.getElementById(arg).innerHTML == "70") {
      document.getElementById(arg).innerHTML = "60";
    } else if (document.getElementById(arg).innerHTML == "60") {
      document.getElementById(arg).innerHTML = "50";
    } else if (document.getElementById(arg).innerHTML == "50") {
      document.getElementById(arg).innerHTML = "40";
    } else if (document.getElementById(arg).innerHTML == "40") {
      document.getElementById(arg).innerHTML = "30";
    } else if (document.getElementById(arg).innerHTML == "30") {
      document.getElementById(arg).innerHTML = "20";
    } else if (document.getElementById(arg).innerHTML == "20") {
      document.getElementById(arg).innerHTML = "10";
    } else if (document.getElementById(arg).innerHTML == "10") {
      document.getElementById(arg).innerHTML = "9";
    } else if (document.getElementById(arg).innerHTML == "9") {
      document.getElementById(arg).innerHTML = "8";
    } else if (document.getElementById(arg).innerHTML == "8") {
      document.getElementById(arg).innerHTML = "7";
    } else if (document.getElementById(arg).innerHTML == "7") {
      document.getElementById(arg).innerHTML = "6";
    } else if (document.getElementById(arg).innerHTML == "6") {
      document.getElementById(arg).innerHTML = "5";
    } else if (document.getElementById(arg).innerHTML == "5") {
      document.getElementById(arg).innerHTML = "4";
    } else if (document.getElementById(arg).innerHTML == "4") {
      document.getElementById(arg).innerHTML = "3";
    } else if (document.getElementById(arg).innerHTML == "3") {
      document.getElementById(arg).innerHTML = "2";
    } else if (document.getElementById(arg).innerHTML == "2") {
      document.getElementById(arg).innerHTML = "1";
    } else if (document.getElementById(arg).innerHTML == "1") {
      document.getElementById(arg).innerHTML = "200";
    } else {
      document.getElementById(arg).innerHTML = "100";
    }
  }
  biaI18nSoon(document.getElementById("managePresetsSettings"));
}
function valuePresetPlus(arg) {
  if (arg == "customPresetIdleTimeout") {
    if (document.getElementById(arg).innerHTML == "300") {
      document.getElementById(arg).innerHTML = "400";
    } else if (document.getElementById(arg).innerHTML == "400") {
      document.getElementById(arg).innerHTML = "500";
    } else if (document.getElementById(arg).innerHTML == "500") {
      document.getElementById(arg).innerHTML = "600";
    } else if (document.getElementById(arg).innerHTML == "600") {
      document.getElementById(arg).innerHTML = "700";
    } else if (document.getElementById(arg).innerHTML == "700") {
      document.getElementById(arg).innerHTML = "800";
    } else if (document.getElementById(arg).innerHTML == "800") {
      document.getElementById(arg).innerHTML = "900";
    } else if (document.getElementById(arg).innerHTML == "900") {
      document.getElementById(arg).innerHTML = "120";
    } else if (document.getElementById(arg).innerHTML == "120") {
      document.getElementById(arg).innerHTML = "200";
    } else {
      document.getElementById(arg).innerHTML = "300";
    }
  } else if (
    arg == "customPresetCtfRoundTimeModifier" ||
    arg == "customPresetPlayerHealth" ||
    arg == "customPresetBulletDamage"
  ) {
    if (document.getElementById(arg).innerHTML == "100") {
      document.getElementById(arg).innerHTML = "200";
    } else if (document.getElementById(arg).innerHTML == "200") {
      document.getElementById(arg).innerHTML = "300";
    } else if (document.getElementById(arg).innerHTML == "300") {
      document.getElementById(arg).innerHTML = "400";
    } else if (document.getElementById(arg).innerHTML == "400") {
      document.getElementById(arg).innerHTML = "500";
    } else if (document.getElementById(arg).innerHTML == "500") {
      document.getElementById(arg).innerHTML = "1";
    } else if (document.getElementById(arg).innerHTML == "1") {
      document.getElementById(arg).innerHTML = "2";
    } else if (document.getElementById(arg).innerHTML == "2") {
      document.getElementById(arg).innerHTML = "3";
    } else if (document.getElementById(arg).innerHTML == "3") {
      document.getElementById(arg).innerHTML = "4";
    } else if (document.getElementById(arg).innerHTML == "4") {
      document.getElementById(arg).innerHTML = "5";
    } else if (document.getElementById(arg).innerHTML == "5") {
      document.getElementById(arg).innerHTML = "6";
    } else if (document.getElementById(arg).innerHTML == "6") {
      document.getElementById(arg).innerHTML = "7";
    } else if (document.getElementById(arg).innerHTML == "7") {
      document.getElementById(arg).innerHTML = "8";
    } else if (document.getElementById(arg).innerHTML == "8") {
      document.getElementById(arg).innerHTML = "9";
    } else if (document.getElementById(arg).innerHTML == "9") {
      document.getElementById(arg).innerHTML = "10";
    } else if (document.getElementById(arg).innerHTML == "10") {
      document.getElementById(arg).innerHTML = "20";
    } else if (document.getElementById(arg).innerHTML == "20") {
      document.getElementById(arg).innerHTML = "30";
    } else if (document.getElementById(arg).innerHTML == "30") {
      document.getElementById(arg).innerHTML = "40";
    } else if (document.getElementById(arg).innerHTML == "40") {
      document.getElementById(arg).innerHTML = "50";
    } else if (document.getElementById(arg).innerHTML == "50") {
      document.getElementById(arg).innerHTML = "60";
    } else if (document.getElementById(arg).innerHTML == "60") {
      document.getElementById(arg).innerHTML = "70";
    } else if (document.getElementById(arg).innerHTML == "70") {
      document.getElementById(arg).innerHTML = "80";
    } else if (document.getElementById(arg).innerHTML == "80") {
      document.getElementById(arg).innerHTML = "90";
    } else {
      document.getElementById(arg).innerHTML = "100";
    }
  } else if (arg == "customPresetPlayerRespawnTime") {
    if (document.getElementById(arg).innerHTML == "100") {
      document.getElementById(arg).innerHTML = "200";
    } else if (document.getElementById(arg).innerHTML == "200") {
      document.getElementById(arg).innerHTML = "300";
    } else if (document.getElementById(arg).innerHTML == "300") {
      document.getElementById(arg).innerHTML = "10";
    } else if (document.getElementById(arg).innerHTML == "10") {
      document.getElementById(arg).innerHTML = "20";
    } else if (document.getElementById(arg).innerHTML == "20") {
      document.getElementById(arg).innerHTML = "30";
    } else if (document.getElementById(arg).innerHTML == "30") {
      document.getElementById(arg).innerHTML = "40";
    } else if (document.getElementById(arg).innerHTML == "40") {
      document.getElementById(arg).innerHTML = "50";
    } else if (document.getElementById(arg).innerHTML == "50") {
      document.getElementById(arg).innerHTML = "60";
    } else if (document.getElementById(arg).innerHTML == "60") {
      document.getElementById(arg).innerHTML = "70";
    } else if (document.getElementById(arg).innerHTML == "70") {
      document.getElementById(arg).innerHTML = "80";
    } else if (document.getElementById(arg).innerHTML == "80") {
      document.getElementById(arg).innerHTML = "90";
    } else {
      document.getElementById(arg).innerHTML = "100";
    }
  } else if (
    arg == "customPresetPlayerManDownTime" ||
    arg == "customPresetSuppressionMultiplier"
  ) {
    if (document.getElementById(arg).innerHTML == "100") {
      document.getElementById(arg).innerHTML = "200";
    } else if (document.getElementById(arg).innerHTML == "200") {
      document.getElementById(arg).innerHTML = "300";
    } else if (document.getElementById(arg).innerHTML == "300") {
      document.getElementById(arg).innerHTML = "1";
    } else if (document.getElementById(arg).innerHTML == "1") {
      document.getElementById(arg).innerHTML = "2";
    } else if (document.getElementById(arg).innerHTML == "2") {
      document.getElementById(arg).innerHTML = "3";
    } else if (document.getElementById(arg).innerHTML == "3") {
      document.getElementById(arg).innerHTML = "4";
    } else if (document.getElementById(arg).innerHTML == "4") {
      document.getElementById(arg).innerHTML = "5";
    } else if (document.getElementById(arg).innerHTML == "5") {
      document.getElementById(arg).innerHTML = "6";
    } else if (document.getElementById(arg).innerHTML == "6") {
      document.getElementById(arg).innerHTML = "7";
    } else if (document.getElementById(arg).innerHTML == "7") {
      document.getElementById(arg).innerHTML = "8";
    } else if (document.getElementById(arg).innerHTML == "8") {
      document.getElementById(arg).innerHTML = "9";
    } else if (document.getElementById(arg).innerHTML == "9") {
      document.getElementById(arg).innerHTML = "10";
    } else if (document.getElementById(arg).innerHTML == "10") {
      document.getElementById(arg).innerHTML = "20";
    } else if (document.getElementById(arg).innerHTML == "20") {
      document.getElementById(arg).innerHTML = "30";
    } else if (document.getElementById(arg).innerHTML == "30") {
      document.getElementById(arg).innerHTML = "40";
    } else if (document.getElementById(arg).innerHTML == "40") {
      document.getElementById(arg).innerHTML = "50";
    } else if (document.getElementById(arg).innerHTML == "50") {
      document.getElementById(arg).innerHTML = "60";
    } else if (document.getElementById(arg).innerHTML == "60") {
      document.getElementById(arg).innerHTML = "70";
    } else if (document.getElementById(arg).innerHTML == "70") {
      document.getElementById(arg).innerHTML = "80";
    } else if (document.getElementById(arg).innerHTML == "80") {
      document.getElementById(arg).innerHTML = "90";
    } else {
      document.getElementById(arg).innerHTML = "100";
    }
  } else if (arg == "customPresetTimeScale") {
    if (document.getElementById(arg).innerHTML == "100") {
      document.getElementById(arg).innerHTML = "200";
    } else if (document.getElementById(arg).innerHTML == "200") {
      document.getElementById(arg).innerHTML = "1";
    } else if (document.getElementById(arg).innerHTML == "1") {
      document.getElementById(arg).innerHTML = "2";
    } else if (document.getElementById(arg).innerHTML == "2") {
      document.getElementById(arg).innerHTML = "3";
    } else if (document.getElementById(arg).innerHTML == "3") {
      document.getElementById(arg).innerHTML = "4";
    } else if (document.getElementById(arg).innerHTML == "4") {
      document.getElementById(arg).innerHTML = "5";
    } else if (document.getElementById(arg).innerHTML == "5") {
      document.getElementById(arg).innerHTML = "6";
    } else if (document.getElementById(arg).innerHTML == "6") {
      document.getElementById(arg).innerHTML = "7";
    } else if (document.getElementById(arg).innerHTML == "7") {
      document.getElementById(arg).innerHTML = "8";
    } else if (document.getElementById(arg).innerHTML == "8") {
      document.getElementById(arg).innerHTML = "9";
    } else if (document.getElementById(arg).innerHTML == "9") {
      document.getElementById(arg).innerHTML = "10";
    } else if (document.getElementById(arg).innerHTML == "10") {
      document.getElementById(arg).innerHTML = "20";
    } else if (document.getElementById(arg).innerHTML == "20") {
      document.getElementById(arg).innerHTML = "30";
    } else if (document.getElementById(arg).innerHTML == "30") {
      document.getElementById(arg).innerHTML = "40";
    } else if (document.getElementById(arg).innerHTML == "40") {
      document.getElementById(arg).innerHTML = "50";
    } else if (document.getElementById(arg).innerHTML == "50") {
      document.getElementById(arg).innerHTML = "60";
    } else if (document.getElementById(arg).innerHTML == "60") {
      document.getElementById(arg).innerHTML = "70";
    } else if (document.getElementById(arg).innerHTML == "70") {
      document.getElementById(arg).innerHTML = "80";
    } else if (document.getElementById(arg).innerHTML == "80") {
      document.getElementById(arg).innerHTML = "90";
    } else {
      document.getElementById(arg).innerHTML = "100";
    }
  }
  biaI18nSoon(document.getElementById("managePresetsSettings"));
}
function numberPresetMinus(arg) {
  if (arg == "customPresetTeamKillCountForKick") {
    if (document.getElementById(arg).innerHTML == "2") {
      document.getElementById(arg).innerHTML = "15";
    } else if (document.getElementById(arg).innerHTML == "15") {
      document.getElementById(arg).innerHTML = "14";
    } else if (document.getElementById(arg).innerHTML == "14") {
      document.getElementById(arg).innerHTML = "13";
    } else if (document.getElementById(arg).innerHTML == "13") {
      document.getElementById(arg).innerHTML = "12";
    } else if (document.getElementById(arg).innerHTML == "12") {
      document.getElementById(arg).innerHTML = "11";
    } else if (document.getElementById(arg).innerHTML == "11") {
      document.getElementById(arg).innerHTML = "10";
    } else if (document.getElementById(arg).innerHTML == "10") {
      document.getElementById(arg).innerHTML = "9";
    } else if (document.getElementById(arg).innerHTML == "9") {
      document.getElementById(arg).innerHTML = "8";
    } else if (document.getElementById(arg).innerHTML == "8") {
      document.getElementById(arg).innerHTML = "7";
    } else if (document.getElementById(arg).innerHTML == "7") {
      document.getElementById(arg).innerHTML = "6";
    } else if (document.getElementById(arg).innerHTML == "6") {
      document.getElementById(arg).innerHTML = "5";
    } else if (document.getElementById(arg).innerHTML == "5") {
      document.getElementById(arg).innerHTML = "4";
    } else if (document.getElementById(arg).innerHTML == "4") {
      document.getElementById(arg).innerHTML = "3";
    } else {
      document.getElementById(arg).innerHTML = "2";
    }
  } else if (arg == "customPresetTeamKillKicksForBan") {
    if (document.getElementById(arg).innerHTML == "1") {
      document.getElementById(arg).innerHTML = "99";
    } else if (document.getElementById(arg).innerHTML == "99") {
      document.getElementById(arg).innerHTML = "90";
    } else if (document.getElementById(arg).innerHTML == "90") {
      document.getElementById(arg).innerHTML = "80";
    } else if (document.getElementById(arg).innerHTML == "80") {
      document.getElementById(arg).innerHTML = "70";
    } else if (document.getElementById(arg).innerHTML == "70") {
      document.getElementById(arg).innerHTML = "60";
    } else if (document.getElementById(arg).innerHTML == "60") {
      document.getElementById(arg).innerHTML = "50";
    } else if (document.getElementById(arg).innerHTML == "50") {
      document.getElementById(arg).innerHTML = "40";
    } else if (document.getElementById(arg).innerHTML == "40") {
      document.getElementById(arg).innerHTML = "30";
    } else if (document.getElementById(arg).innerHTML == "30") {
      document.getElementById(arg).innerHTML = "20";
    } else if (document.getElementById(arg).innerHTML == "20") {
      document.getElementById(arg).innerHTML = "10";
    } else if (document.getElementById(arg).innerHTML == "10") {
      document.getElementById(arg).innerHTML = "9";
    } else if (document.getElementById(arg).innerHTML == "9") {
      document.getElementById(arg).innerHTML = "8";
    } else if (document.getElementById(arg).innerHTML == "8") {
      document.getElementById(arg).innerHTML = "7";
    } else if (document.getElementById(arg).innerHTML == "7") {
      document.getElementById(arg).innerHTML = "6";
    } else if (document.getElementById(arg).innerHTML == "6") {
      document.getElementById(arg).innerHTML = "5";
    } else if (document.getElementById(arg).innerHTML == "5") {
      document.getElementById(arg).innerHTML = "4";
    } else if (document.getElementById(arg).innerHTML == "4") {
      document.getElementById(arg).innerHTML = "3";
    } else if (document.getElementById(arg).innerHTML == "3") {
      document.getElementById(arg).innerHTML = "2";
    } else {
      document.getElementById(arg).innerHTML = "1";
    }
  } else if (arg == "customPresetSquadSize") {
    if (document.getElementById(arg).innerHTML == "4") {
      document.getElementById(arg).innerHTML = "3";
    } else if (document.getElementById(arg).innerHTML == "3") {
      document.getElementById(arg).innerHTML = "2";
    } else if (document.getElementById(arg).innerHTML == "2") {
      document.getElementById(arg).innerHTML = "1";
    } else if (document.getElementById(arg).innerHTML == "1") {
      document.getElementById(arg).innerHTML = "16";
    } else if (document.getElementById(arg).innerHTML == "16") {
      document.getElementById(arg).innerHTML = "15";
    } else if (document.getElementById(arg).innerHTML == "15") {
      document.getElementById(arg).innerHTML = "14";
    } else if (document.getElementById(arg).innerHTML == "14") {
      document.getElementById(arg).innerHTML = "13";
    } else if (document.getElementById(arg).innerHTML == "13") {
      document.getElementById(arg).innerHTML = "12";
    } else if (document.getElementById(arg).innerHTML == "12") {
      document.getElementById(arg).innerHTML = "11";
    } else if (document.getElementById(arg).innerHTML == "11") {
      document.getElementById(arg).innerHTML = "10";
    } else if (document.getElementById(arg).innerHTML == "10") {
      document.getElementById(arg).innerHTML = "9";
    } else if (document.getElementById(arg).innerHTML == "9") {
      document.getElementById(arg).innerHTML = "8";
    } else if (document.getElementById(arg).innerHTML == "8") {
      document.getElementById(arg).innerHTML = "7";
    } else if (document.getElementById(arg).innerHTML == "7") {
      document.getElementById(arg).innerHTML = "6";
    } else if (document.getElementById(arg).innerHTML == "6") {
      document.getElementById(arg).innerHTML = "5";
    } else {
      document.getElementById(arg).innerHTML = "4";
    }
  }
}
function numberPresetPlus(arg) {
  if (arg == "customPresetTeamKillCountForKick") {
    if (document.getElementById(arg).innerHTML == "2") {
      document.getElementById(arg).innerHTML = "3";
    } else if (document.getElementById(arg).innerHTML == "3") {
      document.getElementById(arg).innerHTML = "4";
    } else if (document.getElementById(arg).innerHTML == "4") {
      document.getElementById(arg).innerHTML = "5";
    } else if (document.getElementById(arg).innerHTML == "5") {
      document.getElementById(arg).innerHTML = "6";
    } else if (document.getElementById(arg).innerHTML == "6") {
      document.getElementById(arg).innerHTML = "7";
    } else if (document.getElementById(arg).innerHTML == "7") {
      document.getElementById(arg).innerHTML = "8";
    } else if (document.getElementById(arg).innerHTML == "8") {
      document.getElementById(arg).innerHTML = "9";
    } else if (document.getElementById(arg).innerHTML == "9") {
      document.getElementById(arg).innerHTML = "10";
    } else if (document.getElementById(arg).innerHTML == "10") {
      document.getElementById(arg).innerHTML = "11";
    } else if (document.getElementById(arg).innerHTML == "11") {
      document.getElementById(arg).innerHTML = "12";
    } else if (document.getElementById(arg).innerHTML == "12") {
      document.getElementById(arg).innerHTML = "13";
    } else if (document.getElementById(arg).innerHTML == "13") {
      document.getElementById(arg).innerHTML = "14";
    } else if (document.getElementById(arg).innerHTML == "14") {
      document.getElementById(arg).innerHTML = "15";
    } else {
      document.getElementById(arg).innerHTML = "2";
    }
  } else if (arg == "customPresetTeamKillKicksForBan") {
    if (document.getElementById(arg).innerHTML == "1") {
      document.getElementById(arg).innerHTML = "2";
    } else if (document.getElementById(arg).innerHTML == "2") {
      document.getElementById(arg).innerHTML = "3";
    } else if (document.getElementById(arg).innerHTML == "3") {
      document.getElementById(arg).innerHTML = "4";
    } else if (document.getElementById(arg).innerHTML == "4") {
      document.getElementById(arg).innerHTML = "5";
    } else if (document.getElementById(arg).innerHTML == "5") {
      document.getElementById(arg).innerHTML = "6";
    } else if (document.getElementById(arg).innerHTML == "6") {
      document.getElementById(arg).innerHTML = "7";
    } else if (document.getElementById(arg).innerHTML == "7") {
      document.getElementById(arg).innerHTML = "8";
    } else if (document.getElementById(arg).innerHTML == "8") {
      document.getElementById(arg).innerHTML = "9";
    } else if (document.getElementById(arg).innerHTML == "9") {
      document.getElementById(arg).innerHTML = "10";
    } else if (document.getElementById(arg).innerHTML == "10") {
      document.getElementById(arg).innerHTML = "20";
    } else if (document.getElementById(arg).innerHTML == "20") {
      document.getElementById(arg).innerHTML = "30";
    } else if (document.getElementById(arg).innerHTML == "30") {
      document.getElementById(arg).innerHTML = "40";
    } else if (document.getElementById(arg).innerHTML == "40") {
      document.getElementById(arg).innerHTML = "50";
    } else if (document.getElementById(arg).innerHTML == "50") {
      document.getElementById(arg).innerHTML = "60";
    } else if (document.getElementById(arg).innerHTML == "60") {
      document.getElementById(arg).innerHTML = "70";
    } else if (document.getElementById(arg).innerHTML == "70") {
      document.getElementById(arg).innerHTML = "80";
    } else if (document.getElementById(arg).innerHTML == "80") {
      document.getElementById(arg).innerHTML = "90";
    } else if (document.getElementById(arg).innerHTML == "90") {
      document.getElementById(arg).innerHTML = "99";
    } else {
      document.getElementById(arg).innerHTML = "1";
    }
  } else if (arg == "customPresetSquadSize") {
    if (document.getElementById(arg).innerHTML == "4") {
      document.getElementById(arg).innerHTML = "5";
    } else if (document.getElementById(arg).innerHTML == "5") {
      document.getElementById(arg).innerHTML = "6";
    } else if (document.getElementById(arg).innerHTML == "6") {
      document.getElementById(arg).innerHTML = "7";
    } else if (document.getElementById(arg).innerHTML == "7") {
      document.getElementById(arg).innerHTML = "8";
    } else if (document.getElementById(arg).innerHTML == "8") {
      document.getElementById(arg).innerHTML = "9";
    } else if (document.getElementById(arg).innerHTML == "9") {
      document.getElementById(arg).innerHTML = "10";
    } else if (document.getElementById(arg).innerHTML == "10") {
      document.getElementById(arg).innerHTML = "11";
    } else if (document.getElementById(arg).innerHTML == "11") {
      document.getElementById(arg).innerHTML = "12";
    } else if (document.getElementById(arg).innerHTML == "12") {
      document.getElementById(arg).innerHTML = "13";
    } else if (document.getElementById(arg).innerHTML == "13") {
      document.getElementById(arg).innerHTML = "14";
    } else if (document.getElementById(arg).innerHTML == "14") {
      document.getElementById(arg).innerHTML = "15";
    } else if (document.getElementById(arg).innerHTML == "15") {
      document.getElementById(arg).innerHTML = "16";
    } else if (document.getElementById(arg).innerHTML == "16") {
      document.getElementById(arg).innerHTML = "1";
    } else if (document.getElementById(arg).innerHTML == "1") {
      document.getElementById(arg).innerHTML = "2";
    } else if (document.getElementById(arg).innerHTML == "2") {
      document.getElementById(arg).innerHTML = "3";
    } else {
      document.getElementById(arg).innerHTML = "4";
    }
  }
}
function gunmasterWeaponsMinus() {
  if (
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML ==
    "Normal"
  ) {
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML =
      "EU Arms Race";
  } else if (
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML ==
    "EU Arms Race"
  ) {
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML =
      "RU Arms Race";
  } else if (
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML ==
    "RU Arms Race"
  ) {
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML =
      "US Arms Race";
  } else if (
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML ==
    "US Arms Race"
  ) {
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML =
      "Snipers Heaven";
  } else if (
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML ==
    "Snipers Heaven"
  ) {
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML =
      "Pistols Only";
  } else if (
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML ==
    "Pistols Only"
  ) {
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML =
      "Heavy Gear";
  } else if (
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML ==
    "Heavy Gear"
  ) {
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML =
      "Light Weight";
  } else if (
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML ==
    "Light Weight"
  ) {
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML =
      "Normal Reversed";
  } else if (
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML ==
    "Normal Reversed"
  ) {
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML =
      "Normal";
  }
  biaI18nSoon(document.getElementById("managePresetsSettings"));
}
function gunmasterWeaponsPlus() {
  if (
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML ==
    "Normal"
  ) {
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML =
      "Normal Reversed";
  } else if (
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML ==
    "Normal Reversed"
  ) {
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML =
      "Light Weight";
  } else if (
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML ==
    "Light Weight"
  ) {
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML =
      "Heavy Gear";
  } else if (
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML ==
    "Heavy Gear"
  ) {
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML =
      "Pistols Only";
  } else if (
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML ==
    "Pistols Only"
  ) {
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML =
      "Snipers Heaven";
  } else if (
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML ==
    "Snipers Heaven"
  ) {
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML =
      "US Arms Race";
  } else if (
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML ==
    "US Arms Race"
  ) {
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML =
      "RU Arms Race";
  } else if (
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML ==
    "RU Arms Race"
  ) {
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML =
      "EU Arms Race";
  } else if (
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML ==
    "EU Arms Race"
  ) {
    document.getElementById("customPresetGunmasterWeaponsPreset").innerHTML =
      "Normal";
  }
  biaI18nSoon(document.getElementById("managePresetsSettings"));
}
/* Endregion */

function overwritePresetAndMapRotationToggle() {
  var el = document.getElementById("serverSetupOverwritePresetAndMapRotationOnStartup");
  if (!el) return;
  if (biaGetVal("serverSetupOverwritePresetAndMapRotationOnStartup") == "Yes") {
    el.innerHTML = "No";
  } else {
    el.innerHTML = "Yes";
  }
  biaI18nSoon(document.getElementById("serverSetupSettings"));
}