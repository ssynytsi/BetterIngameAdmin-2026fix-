/* Region RightClick on Scoreboard */
function closeSmart() {
  WebUI.Call("DispatchEvent", "WebUI:ActiveFalse");
  clearScoreboardBody();
}
function showTabsAndEnableMouse() {
  WebUI.Call("EnableMouse");
  var ht = biaById("headertabs");
  // called on EVERY right-click while the menu is open: full setup only when opening  cc:menu-open
  if (ht && ht.style.display === "flex") {
    return;
  }
  biaEnsureUiTree();
  biaEnsureZoomBar();
  biaApplyUiZoom(biaUiZoom, true);
  if (ht) ht.style.display = "flex";
  biaById("overlay").style.backgroundColor = "rgba(11, 35, 51, 0.28)";
  biaRefreshAdminUi();
  /* load the real bot list once per menu open, before any Ban/TBan click */
  try {
    WebUI.Call("DispatchEvent", "WebUI:BiaGetBotList");
  } catch (e) {}
  /* recompute the control positions once the menu layout settles: right after opening the table rect is still stale, which pushed the controls onto the tab bar */
  setTimeout(function () {
    try {
      if (typeof biaPlaceSbControls === "function") biaPlaceSbControls();
    } catch (e) {}
  }, 150);
  biaLogInfo("VERIFY", "menu=open");
}
/* Endregion */

/* deploy screen: how to hide / bring back BF3's deploy menu  cc:deploy-menu */
function biaDeployHint(mode) {
  var el = biaById("biaDeployHint");
  if (!mode) {
    if (el) el.style.display = "none";
    return;
  }
  if (!el) {
    el = document.createElement("div");
    el.id = "biaDeployHint";
    el.className = "biaNoI18n";
    el.appendChild(document.createElement("span"));
    document.body.appendChild(el);
  }
  el.firstChild.textContent = biaT(mode === 2 ? "Esc: back to the deploy menu" : "Esc: hide the deploy menu").toUpperCase();
  el.style.display = "flex";
  biaDeployHintPlace(el);
}

/* top-center of the screen, ~2x the tab-bar text, whatever the UI zoom (same
   math as the welcome feed: the body is scaled) */
function biaDeployHintPlace(el) {
  var body = document.body;
  var br = body.getBoundingClientRect();
  var s = br.width / (body.offsetWidth || 1074);
  if (!s || s < 0.05) s = 1;
  var vw = window.innerWidth || 1920;
  var vh = window.innerHeight || 1080;
  el.style.left = (0 - br.left) / s + "px";
  el.style.width = vw / s + "px";
  el.style.top = (vh * 0.02 - br.top) / s + "px";
  el.style.fontSize = (vh * 0.0294) / s + "px";
  el.style.lineHeight = (vh * 0.0294 * 1.25) / s + "px";
}

/* Region Click on Topbar */
/* Show/ Hide ServerInfo, Scoreboard, Settings, (Map Rotation, Server Setup) */
function showServerInfo() {
  biaSetActiveTab("serverInfoTab");
  document.getElementById("mapRotationSettings").style.display = "none";
  document.getElementById("serverSetupSettings").style.display = "none";
  document.getElementById("managePresetsSettings").style.display = "none";
  document.getElementById("manageModSettings").style.display = "none";
  biaKbRelease();
  WebUI.Call("DispatchEvent", "WebUI:GetPlayerCount");
  if (document.getElementById("scoreboardTab").classList.contains("active")) {
    document.getElementById("scoreboardTab").classList.remove("active");
  }
  if (document.getElementById("settingsTab").classList.contains("active")) {
    document.getElementById("settingsTab").classList.remove("active");
  }
  if (
    document.getElementById("serverInfoTab").classList.contains("active") ==
    false
  ) {
    document.getElementById("serverInfoTab").classList.add("active");
  }
  document.getElementById("serverInfo").style.display = "flex";
  document.getElementById("tables").style.display = "none";
  document.getElementById("clientSettings").style.display = "none";
  document.getElementById("mapRotationSettings").style.display = null;
  document.getElementById("serverSetupSettings").style.display = null;
  document.getElementById("managePresetsSettings").style.display = "none";
  document.getElementById("manageModSettings").style.display = "none";
  document.getElementById("serverInfoPlayerPingBody").innerHTML =
    localPing + " ms";
  width = document.getElementById("serverInfoMapRotationBody").clientWidth;
  if (document.getElementById("checkModeName").clientWidth >= width - 28) {
    if (
      document
        .getElementById("serverInfoMapRotationBody")
        .classList.contains("slide-left") == false
    ) {
      document
        .getElementById("serverInfoMapRotationBody")
        .classList.add("slide-left");
      document.getElementById("checkModeName").style.width = "inherit";
    }
  } else {
    if (
      document
        .getElementById("serverInfoMapRotationBody")
        .classList.contains("slide-left") == true
    ) {
      document
        .getElementById("serverInfoMapRotationBody")
        .classList.remove("slide-left");
    }
  }
  if (document.getElementById("mapRotationTab").classList.contains("active")) {
    document.getElementById("mapRotationTab").classList.remove("active");
  }
  if (document.getElementById("serverSetupTab").classList.contains("active")) {
    document.getElementById("serverSetupTab").classList.remove("active");
  }
  showServerInfoConfiguration();
}

function getPlayerCount(count) {
  document.getElementById("playerCount").innerHTML = count[0];
  document.getElementById("spectatorCount").innerHTML = count[1];
}

function showScoreboard() {
  biaSetActiveTab("scoreboardTab");
  document.getElementById("mapRotationSettings").style.display = "none";
  document.getElementById("serverSetupSettings").style.display = "none";
  document.getElementById("managePresetsSettings").style.display = "none";
  document.getElementById("manageModSettings").style.display = "none";
  biaKbRelease();
  if (document.getElementById("serverInfoTab").classList.contains("active")) {
    document.getElementById("serverInfoTab").classList.remove("active");
  }
  if (document.getElementById("settingsTab").classList.contains("active")) {
    document.getElementById("settingsTab").classList.remove("active");
  }
  if (
    document.getElementById("scoreboardTab").classList.contains("active") ==
    false
  ) {
    document.getElementById("scoreboardTab").classList.add("active");
  }
  if (document.getElementById("mapRotationTab").classList.contains("active")) {
    document.getElementById("mapRotationTab").classList.remove("active");
  }
  if (document.getElementById("serverSetupTab").classList.contains("active")) {
    document.getElementById("serverSetupTab").classList.remove("active");
  }
  document.getElementById("serverInfo").style.display = "none";
  document.getElementById("tables").style.display = "flex";
  document.getElementById("clientSettings").style.display = "none";
  document.getElementById("mapRotationSettings").style.display = null;
  document.getElementById("serverSetupSettings").style.display = null;
  document.getElementById("managePresetsSettings").style.display = "none";
  document.getElementById("manageModSettings").style.display = "none";
}
function showClientSettings() {
  biaSetActiveTab("settingsTab");
  document.getElementById("mapRotationSettings").style.display = "none";
  document.getElementById("serverSetupSettings").style.display = "none";
  document.getElementById("managePresetsSettings").style.display = "none";
  document.getElementById("manageModSettings").style.display = "none";
  if (document.getElementById("serverInfoTab").classList.contains("active")) {
    document.getElementById("serverInfoTab").classList.remove("active");
  }
  if (
    document.getElementById("settingsTab").classList.contains("active") == false
  ) {
    document.getElementById("settingsTab").classList.add("active");
  }
  if (document.getElementById("scoreboardTab").classList.contains("active")) {
    document.getElementById("scoreboardTab").classList.remove("active");
  }
  if (document.getElementById("mapRotationTab").classList.contains("active")) {
    document.getElementById("mapRotationTab").classList.remove("active");
  }
  if (document.getElementById("serverSetupTab").classList.contains("active")) {
    document.getElementById("serverSetupTab").classList.remove("active");
  }
  document.getElementById("serverInfo").style.display = "none";
  document.getElementById("tables").style.display = "none";
  document.getElementById("clientSettings").style.display = "flex";
  document.getElementById("mapRotationSettings").style.display = null;
  document.getElementById("settingsTab").style.display = null;
  /* tab visibility is owned by biaEnforceTabs() */
  document.getElementById("serverSetupSettings").style.display = null;
  document.getElementById("managePresetsSettings").style.display = "none";
  document.getElementById("manageModSettings").style.display = "none";
  showGeneralClientSettings();
}
