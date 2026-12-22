/* Region Client Settings */
function showOrHidePing() {
  if (biaGetVal("showPing") == "Yes") {
    document.getElementById("showPing").innerHTML = "No";
  } else {
    document.getElementById("showPing").innerHTML = "Yes";
  }
  biaI18nSoon(document.getElementById("clientSettings"));
}
function showOrHideVotings() {
  if (biaGetVal("hideVotings") == "No") {
    document.getElementById("hideVotings").innerHTML = "Yes";
  } else {
    document.getElementById("hideVotings").innerHTML = "No";
  }
  biaI18nSoon(document.getElementById("clientSettings"));
}
function toggleMinimapSize(text) {
  if (text != null) {
    document.getElementById("defaultMinimapSize").innerHTML = text;
  } else {
    if (biaGetVal("defaultMinimapSize") == "Small") {
      document.getElementById("defaultMinimapSize").innerHTML = "Large";
    } else {
      document.getElementById("defaultMinimapSize").innerHTML = "Small";
    }
  }
  biaI18nSoon(document.getElementById("clientSettings"));
}
function toggleHoldScoreboard() {
  if (biaGetVal("scoreboardMethod") == "Click Tab") {
    document.getElementById("scoreboardMethod").innerHTML = "Hold Tab";
  } else {
    document.getElementById("scoreboardMethod").innerHTML = "Click Tab";
  }
  biaI18nSoon(document.getElementById("clientSettings"));
}
function getMouseSensitivity(mouseSensitivity) {
  document.getElementById("actualMouseSensitivity").value = Number(
    mouseSensitivity.toFixed(7)
  );
  /* keyboard is taken when a field is clicked (biaKb) */
}

function getMouseSensitivityMultipliers(args) {
  document.getElementById("ironSightsMultiplier").value = Number(
    args[0].toFixed(4)
  );
  document.getElementById("holoMultiplier").value = Number(args[1].toFixed(4));
  document.getElementById("3xMultiplier").value = Number(args[2].toFixed(4));
  document.getElementById("4xMultiplier").value = Number(args[3].toFixed(4));
  document.getElementById("6xMultiplier").value = Number(args[4].toFixed(4));
  document.getElementById("7xMultiplier").value = Number(args[5].toFixed(4));
  document.getElementById("8xMultiplier").value = Number(args[6].toFixed(4));
  document.getElementById("10xMultiplier").value = Number(args[7].toFixed(4));
  document.getElementById("12xMultiplier").value = Number(args[8].toFixed(4));
  document.getElementById("20xMultiplier").value = Number(args[9].toFixed(4));
  /* keyboard is taken when a field is clicked (biaKb) */
}

function resetMouseSensitivityMultipliers() {
  WebUI.Call("DispatchEvent", "WebUI:ResetMouseSensitivityMultipliers");
}

function saveMouseSensitivityMultipliers() {
  biaKbRelease();
  const args = [];
  args.push(document.getElementById("ironSightsMultiplier").value);
  args.push(document.getElementById("holoMultiplier").value);
  args.push(document.getElementById("3xMultiplier").value);
  args.push(document.getElementById("4xMultiplier").value);
  args.push(document.getElementById("6xMultiplier").value);
  args.push(document.getElementById("7xMultiplier").value);
  args.push(document.getElementById("8xMultiplier").value);
  args.push(document.getElementById("10xMultiplier").value);
  args.push(document.getElementById("12xMultiplier").value);
  args.push(document.getElementById("20xMultiplier").value);
  WebUI.Call(
    "DispatchEvent",
    "WebUI:SetMouseSensitivityMultipliers",
    JSON.stringify(args)
  );
  var sensBase = document.getElementById("actualMouseSensitivity").value;
  WebUI.Call("DispatchEvent", "WebUI:SetMouseSensitivity", sensBase);
  biaSaveLookLocal({ sens: args, sensBase: sensBase });
  closeSmart();
}

function getFieldOfView(args) {
  document.getElementById("actualFov").value = Number(args[0].toFixed(4));
  document.getElementById("ironSightsFov").value = Number(args[1].toFixed(4));
  document.getElementById("holoFov").value = Number(args[2].toFixed(4));
  document.getElementById("3xFov").value = Number(args[3].toFixed(4));
  document.getElementById("4xFov").value = Number(args[4].toFixed(4));
  document.getElementById("6xFov").value = Number(args[5].toFixed(4));
  document.getElementById("7xFov").value = Number(args[6].toFixed(4));
  document.getElementById("8xFov").value = Number(args[7].toFixed(4));
  document.getElementById("10xFov").value = Number(args[8].toFixed(4));
  document.getElementById("12xFov").value = Number(args[9].toFixed(4));
  document.getElementById("20xFov").value = Number(args[10].toFixed(4));
  /* keyboard is taken when a field is clicked (biaKb) */
}

function resetFieldOfView() {
  WebUI.Call("DispatchEvent", "WebUI:ResetFieldOfView");
}

function saveFieldOfView() {
  biaKbRelease();
  const args = [];
  if (document.getElementById("actualFov").value > 160) {
    args.push(160);
  } else if (document.getElementById("actualFov").value < 60) {
    args.push(60);
  } else {
    args.push(document.getElementById("actualFov").value);
  }
  if (document.getElementById("ironSightsFov").value > 160) {
    args.push(160);
  } else if (document.getElementById("ironSightsFov").value < 51.774) {
    args.push(51.774);
  } else {
    args.push(document.getElementById("ironSightsFov").value);
  }
  if (document.getElementById("holoFov").value > 51.774) {
    args.push(51.774);
  } else if (document.getElementById("holoFov").value < 41.846) {
    args.push(41.846);
  } else {
    args.push(document.getElementById("holoFov").value);
  }
  if (document.getElementById("3xFov").value > 41.846) {
    args.push(41.846);
  } else if (document.getElementById("3xFov").value < 26.46) {
    args.push(26.46);
  } else {
    args.push(document.getElementById("3xFov").value);
  }
  if (document.getElementById("4xFov").value > 26.46) {
    args.push(26.46);
  } else if (document.getElementById("4xFov").value < 22.801) {
    args.push(22.801);
  } else {
    args.push(document.getElementById("4xFov").value);
  }
  if (document.getElementById("6xFov").value > 22.801) {
    args.push(22.801);
  } else if (document.getElementById("6xFov").value < 15.425) {
    args.push(15.425);
  } else {
    args.push(document.getElementById("6xFov").value);
  }
  if (document.getElementById("7xFov").value > 15.425) {
    args.push(15.425);
  } else if (document.getElementById("7xFov").value < 13.174) {
    args.push(13.174);
  } else {
    args.push(document.getElementById("7xFov").value);
  }
  if (document.getElementById("8xFov").value > 13.174) {
    args.push(13.174);
  } else if (document.getElementById("8xFov").value < 11.582) {
    args.push(11.582);
  } else {
    args.push(document.getElementById("8xFov").value);
  }
  if (document.getElementById("10xFov").value > 11.582) {
    args.push(11.582);
  } else if (document.getElementById("10xFov").value < 9.324) {
    args.push(9.324);
  } else {
    args.push(document.getElementById("10xFov").value);
  }
  if (document.getElementById("12xFov").value > 9.324) {
    args.push(9.324);
  } else if (document.getElementById("12xFov").value < 7.728) {
    args.push(7.728);
  } else {
    args.push(document.getElementById("12xFov").value);
  }
  if (document.getElementById("20xFov").value > 7.728) {
    args.push(7.728);
  } else if (document.getElementById("20xFov").value < 4.665) {
    args.push(4.665);
  } else {
    args.push(document.getElementById("20xFov").value);
  }
  WebUI.Call("DispatchEvent", "WebUI:SetFieldOfView", JSON.stringify(args));
  biaSaveLookLocal({ fov: args });
  closeSmart();
}
/* Endregion */

/* Region Client Settings */
function showGeneralClientSettings() {
  biaShowLookHint(false);
  biaKbRelease();
  if (
    document
      .getElementById("generalClientSettingsTab")
      .classList.contains("active") == false
  ) {
    document.getElementById("generalClientSettingsTab").classList.add("active");
  }
  if (
    document
      .getElementById("mouseSensitivtyClientSettingsTab")
      .classList.contains("active")
  ) {
    document
      .getElementById("mouseSensitivtyClientSettingsTab")
      .classList.remove("active");
  }
  if (
    document.getElementById("fovClientSettingsTab").classList.contains("active")
  ) {
    document.getElementById("fovClientSettingsTab").classList.remove("active");
  }
  if (
    canAlterServerSettings == true ||
    canEditMapList == true ||
    isOwner == true
  ) {
    document.getElementById("serverSetup").style.display = "flex";
  } else {
    document.getElementById("serverSetup").style.display = null;
  }
  if (canUseMapFunctions == true || isOwner == true) {
    document.getElementById("mapRotationSetup").style.display = "flex";
  } else {
    document.getElementById("mapRotationSetup").style.display = null;
  }
  document.getElementById("generalClientSettings").style.display = "flex";
  document.getElementById("mouseSensitivtyClientSettings").style.display =
    "none";
  document.getElementById("fovClientSettings").style.display = "none";
  biaSyncTipsSwitch();
  biaI18nSoon(document.getElementById("clientSettings"));
}

/* Feature Tips: stored with the UI prefs on this PC (biaPrefs.tips), default On */
function biaSyncTipsSwitch() {
  var el = document.getElementById("featureTips");
  if (el) el.innerHTML = biaTipsOn() ? "On" : "Off";
}

function showMouseSensitivtyClientSettings() {
  biaShowLookHint(true);
  biaEnsureLookLocalApplied();
  WebUI.Call("DispatchEvent", "WebUI:GetMouseSensitivity");
  WebUI.Call("DispatchEvent", "WebUI:GetMouseSensitivityMultipliers");
  /* keyboard is taken when a field is clicked (biaKb) */
  if (
    document
      .getElementById("generalClientSettingsTab")
      .classList.contains("active")
  ) {
    document
      .getElementById("generalClientSettingsTab")
      .classList.remove("active");
  }
  if (
    document
      .getElementById("mouseSensitivtyClientSettingsTab")
      .classList.contains("active") == false
  ) {
    document
      .getElementById("mouseSensitivtyClientSettingsTab")
      .classList.add("active");
  }
  if (
    document.getElementById("fovClientSettingsTab").classList.contains("active")
  ) {
    document.getElementById("fovClientSettingsTab").classList.remove("active");
  }
  document.getElementById("generalClientSettings").style.display = "none";
  document.getElementById("mouseSensitivtyClientSettings").style.display =
    "block";
  document.getElementById("fovClientSettings").style.display = "none";
  biaI18nSoon(document.getElementById("clientSettings"));
}
function showFovClientSettings() {
  biaShowLookHint(true);
  biaEnsureLookLocalApplied();
  WebUI.Call("DispatchEvent", "WebUI:GetFieldOfView");
  /* keyboard is taken when a field is clicked (biaKb) */
  if (
    document
      .getElementById("generalClientSettingsTab")
      .classList.contains("active")
  ) {
    document
      .getElementById("generalClientSettingsTab")
      .classList.remove("active");
  }
  if (
    document
      .getElementById("mouseSensitivtyClientSettingsTab")
      .classList.contains("active")
  ) {
    document
      .getElementById("mouseSensitivtyClientSettingsTab")
      .classList.remove("active");
  }
  if (
    document
      .getElementById("fovClientSettingsTab")
      .classList.contains("active") == false
  ) {
    document.getElementById("fovClientSettingsTab").classList.add("active");
  }
  document.getElementById("generalClientSettings").style.display = "none";
  document.getElementById("mouseSensitivtyClientSettings").style.display =
    "none";
  document.getElementById("fovClientSettings").style.display = "flex";
  biaI18nSoon(document.getElementById("clientSettings"));
}
function minusMouseSens(multiplier, min, step) {
  var x = parseFloat(document.getElementById(multiplier).value) - step;
  x = Number(x.toFixed(4));
  if (x >= min) {
    document.getElementById(multiplier).value = x;
  } else {
    document.getElementById(multiplier).value = min;
  }
}
function plusMouseSens(multiplier, max, step) {
  var x = parseFloat(document.getElementById(multiplier).value) + step;
  x = Number(x.toFixed(6));
  if (x <= max) {
    document.getElementById(multiplier).value = x;
  } else {
    document.getElementById(multiplier).value = max;
  }
}
function minus(multiplier, min, step) {
  var x = parseFloat(document.getElementById(multiplier).value) - step;
  x = Number(x.toFixed(4));
  if (x >= min) {
    document.getElementById(multiplier).value = x;
  } else {
    document.getElementById(multiplier).value = min;
  }
}
function plus(multiplier, max, step) {
  var x = parseFloat(document.getElementById(multiplier).value) + step;
  x = Number(x.toFixed(4));
  if (x <= max) {
    document.getElementById(multiplier).value = x;
  } else {
    document.getElementById(multiplier).value = max;
  }
}
function onOff(id) {
  if (biaGetVal(id) == "On") {
    document.getElementById(id).innerHTML = "Off";
  } else {
    document.getElementById(id).innerHTML = "On";
  }
  biaI18nSoon(document.getElementById("clientSettings"));
}
function setDefaultVoipVolume(volume) {
  document.getElementById("defaultVoipVolumeSettingsElement").style.display =
    "block";
  document.getElementById("defaultVoipVolume").value = volume;
}
function setPlayerVoipLevel(level) {
  document.getElementById("playerVoipLevelSettingsElement").style.display =
    "block";
  document.getElementById("playerVoipLevel").innerHTML = level;
}
function plusPlayerVoipLevel() {
  var v = biaGetVal("playerVoipLevel");
  if (v == "Squad") {
    document.getElementById("playerVoipLevel").innerHTML = "Team";
  } else if (v == "Team") {
    document.getElementById("playerVoipLevel").innerHTML = "Disabled";
  } else {
    document.getElementById("playerVoipLevel").innerHTML = "Squad";
  }
  biaI18nSoon(document.getElementById("clientSettings"));
}
function minusPlayerVoipLevel() {
  var v = biaGetVal("playerVoipLevel");
  if (v == "Squad") {
    document.getElementById("playerVoipLevel").innerHTML = "Disabled";
  } else if (v == "Disabled") {
    document.getElementById("playerVoipLevel").innerHTML = "Team";
  } else {
    document.getElementById("playerVoipLevel").innerHTML = "Squad";
  }
  biaI18nSoon(document.getElementById("clientSettings"));
}
function applyGeneralClientSettings() {
  if (document.getElementById("featureTips")) {
    biaPrefs.tips = biaGetVal("featureTips") != "Off";
    biaPrefsSave();
  }
  if (biaGetVal("scoreboardMethod") == "Hold Tab") {
    WebUI.Call("DispatchEvent", "WebUI:HoldScoreboard");
  } else {
    WebUI.Call("DispatchEvent", "WebUI:ClickScoreboard");
  }
  if (biaGetVal("showPing") == "No") {
    document.getElementById("showLocalPing").style.display = "none";
    WebUI.Call("DispatchEvent", "WebUI:HidePing");
  } else {
    document.getElementById("showLocalPing").style.display = "flex";
    WebUI.Call("DispatchEvent", "WebUI:ShowPing");
  }
  if (biaGetVal("hideVotings") == "No") {
    showHideVotings = true;
    if (isVoteInProgress == true) {
      document.getElementById("votepopup").classList.add("shown"); biaPinVotePopup();
    }
  } else {
    showHideVotings = false;
    document.getElementById("votepopup").classList.remove("shown");
  }
  if (biaGetVal("defaultMinimapSize") == "Small") {
    WebUI.Call("DispatchEvent", "WebUI:SmallMiniMapSize");
  } else {
    WebUI.Call("DispatchEvent", "WebUI:LargeMiniMapSize");
  }
  channelsMuted = [];
  if (biaGetVal("adminChannel") == "Off") {
    channelsMuted.push("4");
  }
  if (biaGetVal("allChannel") == "Off") {
    channelsMuted.push("0");
  }
  if (biaGetVal("teamChannel") == "Off") {
    channelsMuted.push("1");
  }
  if (biaGetVal("squadChannel") == "Off") {
    channelsMuted.push("2");
  }
  WebUI.Call(
    "DispatchEvent",
    "WebUI:ChatChannels",
    JSON.stringify(channelsMuted)
  );
  WebUI.Call(
    "DispatchEvent",
    "VoipMod:SetDefaultVolume",
    document.getElementById("defaultVoipVolume").value
  );
  WebUI.Call(
    "DispatchEvent",
    "VoipMod:PlayerVoipLevel",
    biaGetVal("playerVoipLevel")
  );
  closeSmart();
}

function resetGeneralClientSettings() {
  document.getElementById("scoreboardMethod").innerHTML = "Hold Tab";
  WebUI.Call("DispatchEvent", "WebUI:HoldScoreboard");

  /* defaults: ping on, minimap large */
  document.getElementById("showPing").innerHTML = "Yes";
  document.getElementById("showLocalPing").style.display = "flex";
  WebUI.Call("DispatchEvent", "WebUI:ShowPing");
  document.getElementById("defaultMinimapSize").innerHTML = "Large";
  WebUI.Call("DispatchEvent", "WebUI:LargeMiniMapSize");
  document.getElementById("hideVotings").innerHTML = "No";
  showHideVotings = true;
  if (isVoteInProgress == true) {
    document.getElementById("votepopup").classList.add("shown"); biaPinVotePopup();
  }

  biaPrefs.tips = true;
  biaPrefsSave();
  biaSyncTipsSwitch();

  channelsMuted = [];
  document.getElementById("adminChannel").innerHTML = "On";
  document.getElementById("allChannel").innerHTML = "On";
  document.getElementById("teamChannel").innerHTML = "On";
  document.getElementById("squadChannel").innerHTML = "On";
  WebUI.Call(
    "DispatchEvent",
    "WebUI:ChatChannels",
    JSON.stringify(channelsMuted)
  );
  /* (a leftover "WebUI:SmallMinimapSize" call was here: wrong event name, so it
     did nothing; the reset default is the LARGE minimap, set above) */

  closeSmart();
}
/* Endregion */
