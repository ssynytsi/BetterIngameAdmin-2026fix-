/* Region Scoreboard */
function updateScoreboardHeader(scoreboardHeader) {
  // squad mode is re-enabled by updateScoreboardHeader2 in the same update
  if (biaSquadMode) biaSquadLayoutOff();
  squadCount.length = 0;
  place1 = 0;
  place2 = 0;
  biaSbReset(1, scoreboardHeader[0], scoreboardHeader[1]);
  biaSbReset(2, scoreboardHeader[2], scoreboardHeader[3]);
  localPlayer = scoreboardHeader[4].replace(/\&/g, "&amp;");
  localPlayer = localPlayer.replace(/\</g, "&lt;");
  localPlayer = localPlayer.replace(/\>/g, "&gt;");
  localPlayer = localPlayer.replace(/\"/g, "&quot;");
  localPlayer = localPlayer.replace(/\'/g, "&#39;");
  localPlayer = localPlayer.replace(/\\/g, "&#92;");
  localPlayerSquad = scoreboardHeader[5];
  localPlayerIsSquadLeader = scoreboardHeader[6];
  localPlayerIsSquadPrivate = scoreboardHeader[7];
  biaI18nSoon(document.getElementById("tables"));
  biaI18nSoon(document.getElementById("serverSetupSettings"));
}

function updateScoreboardHeader2(scoreboardHeader) {
  biaSquadMode = true;
  place3 = 0;
  place4 = 0;
  biaById("table3").style.display = "flex";
  biaById("table4").style.display = "flex";
  biaSbReset(3, scoreboardHeader[0], scoreboardHeader[1]);
  biaSbReset(4, scoreboardHeader[2], scoreboardHeader[3]);
  biaI18nSoon(document.getElementById("tables"));
  biaI18nSoon(document.getElementById("serverSetupSettings"));

  
}

function updateScoreboardBody1(sendThis1) {
  let playerNameArg = sendThis1[1];
  sendThis1[1] = escapestring(sendThis1[1], false);

  if (squadCount[sendThis1[5]] == null) {
    squadCount[sendThis1[5]] = 1;
  } else {
    squadCount[sendThis1[5]] += 1;
  }
  place1 += 1;
  if (localPlayer == sendThis1[1]) {
    localPing = sendThis1[8];
    document.getElementById("showLocalPing").innerHTML =
      "<p>Ping: <span>" + localPing + " ms</span></p>";
    if (sendThis1[6] == true) {
      biaSbAppend("table1tbody", '<div onmousedown="action(biaArg(' + biaArgRef(playerNameArg) + "), " +
        sendThis1[5] +
        ", " +
        sendThis1[9] +
        ')" id="localPlayerScoreboard" class="sbRow ' +
        sendThis1[7] +
        '"><div class="sbCell" id="place1">' +
        place1 +
        '</div><div class="sbCell" id="name1">' +
        sendThis1[1] +
        '</div><div class="sbCell" id="kills1">' +
        sendThis1[2] +
        '</div><div class="sbCell" id="deaths1">' +
        sendThis1[3] +
        '</div><div class="sbCell" id="points1">' +
        sendThis1[4] +
        '</div><div class="sbCell" id="ping1">' +
        sendThis1[8] +
        "</div></div>");
    } else {
      biaSbAppend("table1tbody", '<div onmousedown="action(biaArg(' + biaArgRef(playerNameArg) + "), " +
        sendThis1[5] +
        ", " +
        sendThis1[9] +
        ')" id="localPlayerScoreboard" class="sbRow ' +
        sendThis1[7] +
        ' isDead"><div class="sbCell" id="place1">' +
        place1 +
        '</div><div class="sbCell" id="name1">' +
        sendThis1[1] +
        '</div><div class="sbCell" id="kills1">' +
        sendThis1[2] +
        '</div><div class="sbCell" id="deaths1">' +
        sendThis1[3] +
        '</div><div class="sbCell" id="points1">' +
        sendThis1[4] +
        '</div><div class="sbCell" id="ping1">' +
        sendThis1[8] +
        "</div></div>");
    }
  } else if (localPlayerSquad == sendThis1[5] && localPlayerSquad != 0) {
    if (sendThis1[6] == true) {
      biaSbAppend("table1tbody", '<div onmousedown="action(biaArg(' + biaArgRef(playerNameArg) + "), " +
        sendThis1[5] +
        ", " +
        sendThis1[9] +
        ')" id="squadMates" class="sbRow ' +
        sendThis1[7] +
        '"><div class="sbCell" id="place1">' +
        place1 +
        '</div><div class="sbCell" id="name1">' +
        sendThis1[1] +
        '</div><div class="sbCell" id="kills1">' +
        sendThis1[2] +
        '</div><div class="sbCell" id="deaths1">' +
        sendThis1[3] +
        '</div><div class="sbCell" id="points1">' +
        sendThis1[4] +
        '</div><div class="sbCell" id="ping1">' +
        sendThis1[8] +
        "</div></div>");
    } else {
      biaSbAppend("table1tbody", '<div onmousedown="action(biaArg(' + biaArgRef(playerNameArg) + "), " +
        sendThis1[5] +
        ", " +
        sendThis1[9] +
        ')" id="squadMates" class="sbRow ' +
        sendThis1[7] +
        ' isDead"><div class="sbCell" id="place1">' +
        place1 +
        '</div><div class="sbCell" id="name1">' +
        sendThis1[1] +
        '</div><div class="sbCell" id="kills1">' +
        sendThis1[2] +
        '</div><div class="sbCell" id="deaths1">' +
        sendThis1[3] +
        '</div><div class="sbCell" id="points1">' +
        sendThis1[4] +
        '</div><div class="sbCell" id="ping1">' +
        sendThis1[8] +
        "</div></div>");
    }
  } else {
    if (sendThis1[6] == true) {
      biaSbAppend("table1tbody", '<div onmousedown="action(biaArg(' + biaArgRef(playerNameArg) + "), " +
        sendThis1[5] +
        ", " +
        sendThis1[9] +
        ')" class="sbRow squad' +
        sendThis1[5] +
        " " +
        sendThis1[7] +
        '" onmouseover="showWholeSquad(&grave;squad' +
        sendThis1[5] +
        '&grave;)" onmouseout="hideWholeSquad(&grave;squad' +
        sendThis1[5] +
        '&grave;)"><div class="sbCell" id="place1">' +
        place1 +
        '</div><div class="sbCell" id="name1">' +
        sendThis1[1] +
        '</div><div class="sbCell" id="kills1">' +
        sendThis1[2] +
        '</div><div class="sbCell" id="deaths1">' +
        sendThis1[3] +
        '</div><div class="sbCell" id="points1">' +
        sendThis1[4] +
        '</div><div class="sbCell" id="ping1">' +
        sendThis1[8] +
        "</div></div>");
    } else {
      biaSbAppend("table1tbody", '<div onmousedown="action(biaArg(' + biaArgRef(playerNameArg) + "), " +
        sendThis1[5] +
        ", " +
        sendThis1[9] +
        ')" class="sbRow squad' +
        sendThis1[5] +
        " " +
        sendThis1[7] +
        ' isDead" onmouseover="showWholeSquad(&grave;squad' +
        sendThis1[5] +
        '&grave;)" onmouseout="hideWholeSquad(&grave;squad' +
        sendThis1[5] +
        '&grave;)"><div class="sbCell" id="place1">' +
        place1 +
        '</div><div class="sbCell" id="name1">' +
        sendThis1[1] +
        '</div><div class="sbCell" id="kills1">' +
        sendThis1[2] +
        '</div><div class="sbCell" id="deaths1">' +
        sendThis1[3] +
        '</div><div class="sbCell" id="points1">' +
        sendThis1[4] +
        '</div><div class="sbCell" id="ping1">' +
        sendThis1[8] +
        "</div></div>");
    }
  }
}
function updateScoreboardBody2(sendThis2) {
  let playerNameArg = sendThis2[1];
  sendThis2[1] = escapestring(sendThis2[1], false);

  place2 += 1;
  // sendThis2[5] = Alive status, sendThis2[7] = Kit Class string (e.g., 'ID_M_ASSAULT')
  if (sendThis2[5] == true) {
    biaSbAppend("table2tbody", '<div onmousedown="action(biaArg(' + biaArgRef(playerNameArg) + "), " +
      0 +
      ", " +
      true +
      ')" class="sbRow esquad' +
      sendThis2[8] +
      " " +
      sendThis2[7] +
      '" onmouseover="showWholeSquad(&grave;esquad' +
      sendThis2[8] +
      '&grave;)" onmouseout="hideWholeSquad(&grave;esquad' +
      sendThis2[8] +
      '&grave;)"><div class="sbCell" id="place2">' +
      place2 +
      '</div><div class="sbCell" id="name2">' +
      sendThis2[1] +
      '</div><div class="sbCell" id="kills2">' +
      sendThis2[2] +
      '</div><div class="sbCell" id="deaths2">' +
      sendThis2[3] +
      '</div><div class="sbCell" id="points2">' +
      sendThis2[4] +
      '</div><div class="sbCell" id="ping2">' +
      sendThis2[6] +
      "</div></div>");
  } else {
    biaSbAppend("table2tbody", '<div onmousedown="action(biaArg(' + biaArgRef(playerNameArg) + "), " +
      0 +
      ", " +
      true +
      ')" class="sbRow esquad' +
      sendThis2[8] +
      " " +
      sendThis2[7] +
      ' isDead" onmouseover="showWholeSquad(&grave;esquad' +
      sendThis2[8] +
      '&grave;)" onmouseout="hideWholeSquad(&grave;esquad' +
      sendThis2[8] +
      '&grave;)"><div class="sbCell" id="place2">' +
      place2 +
      '</div><div class="sbCell" id="name2">' +
      sendThis2[1] +
      '</div><div class="sbCell" id="kills2">' +
      sendThis2[2] +
      '</div><div class="sbCell" id="deaths2">' +
      sendThis2[3] +
      '</div><div class="sbCell" id="points2">' +
      sendThis2[4] +
      '</div><div class="sbCell" id="ping2">' +
      sendThis2[6] +
      "</div></div>");
  }
}
function updateScoreboardBody3(size) {
  biaSbFlush(["table1tbody", "table2tbody"]);
  size = parseInt(size, 10) || 0;
  var t1b = biaById("table1tbody");
  var t2b = biaById("table2tbody");
  // squad deathmatch: top squads show 6 rows (rest scrolls), no long padding
  if (biaSquadMode) size = BIA_SQUAD_TOP_ROWS;
  if (t1b && size > place1) {
    t1b.innerHTML += biaSbEmptyRows(1, size - place1);
    place1 = size;
  }
  if (t2b && size > place2) {
    t2b.innerHTML += biaSbEmptyRows(2, size - place2);
    place2 = size;
  }
  var sb = biaById("scoreboard");
  var tables = biaById("tables");
  // Live refresh while the menu is open: if another tab (Settings, Map
  // Rotation...) or the rotation totals are showing, update the rows but
  // don't pop the tables over it.
  var ht = biaById("headertabs");
  var menuOpen = ht && ht.style.display === "flex";
  var sbTab = biaById("scoreboardTab");
  var onOtherTab = (menuOpen && sbTab && !sbTab.classList.contains("active")) || biaStatsView === "rotation";
  if (sb) {
    sb.style.display = "flex";
    sb.style.visibility = "visible";
    sb.style.opacity = "1";
  }
  if (tables && !onOtherTab) {
    tables.style.display = "flex";
    tables.style.visibility = "visible";
  }
  var t1 = biaById("table1");
  var t2 = biaById("table2");
  if (t1) {
    t1.style.height = null;
    t1.style.display = "flex";
  }
  if (t2) {
    t2.style.height = null;
    t2.style.display = "flex";
  }
  biaSbAfterRender(false);
  setTimeout(function () {
    biaSbAfterRender(true);
  }, 30);
  try {
    biaEnsureKitToggle();
    biaApplyStatsView();
  } catch (e) {}
}
function updateScoreboardBody4(sendThis3) {
  let playerNameArg = sendThis3[1];
  sendThis3[1] = escapestring(sendThis3[1], false);

  place3 += 1;
  if (sendThis3[5] == true) {
    biaSbAppend("table3tbody", '<div onmousedown="action(biaArg(' + biaArgRef(playerNameArg) + "), " +
      0 +
      ')" class="sbRow ' + (sendThis3[7] || "") + '"><div class="sbCell" id="place3">' +
      place3 +
      '</div><div class="sbCell" id="name3">' +
      sendThis3[1] +
      '</div><div class="sbCell" id="kills3">' +
      sendThis3[2] +
      '</div><div class="sbCell" id="deaths3">' +
      sendThis3[3] +
      '</div><div class="sbCell" id="points3">' +
      sendThis3[4] +
      '</div><div class="sbCell" id="ping3">' +
      sendThis3[6] +
      "</div></div>");
  } else {
    biaSbAppend("table3tbody", '<div onmousedown="action(biaArg(' + biaArgRef(playerNameArg) + "), " +
      0 +
      ')" class="sbRow isDead"><div class="sbCell" id="place3">' +
      place3 +
      '</div><div class="sbCell" id="name3">' +
      sendThis3[1] +
      '</div><div class="sbCell" id="kills3">' +
      sendThis3[2] +
      '</div><div class="sbCell" id="deaths3">' +
      sendThis3[3] +
      '</div><div class="sbCell" id="points3">' +
      sendThis3[4] +
      '</div><div class="sbCell" id="ping3">' +
      sendThis3[6] +
      "</div></div>");
  }
}
function updateScoreboardBody5(sendThis4) {
  let playerNameArg = sendThis4[1];
  sendThis4[1] = escapestring(sendThis4[1], false);

  place4 += 1;
  if (sendThis4[5] == true) {
    biaSbAppend("table4tbody", '<div onmousedown="action(biaArg(' + biaArgRef(playerNameArg) + "), " +
      0 +
      ')" class="sbRow ' + (sendThis4[7] || "") + '"><div class="sbCell" id="place4">' +
      place4 +
      '</div><div class="sbCell" id="name4">' +
      sendThis4[1] +
      '</div><div class="sbCell" id="kills4">' +
      sendThis4[2] +
      '</div><div class="sbCell" id="deaths4">' +
      sendThis4[3] +
      '</div><div class="sbCell" id="points4">' +
      sendThis4[4] +
      '</div><div class="sbCell" id="ping4">' +
      sendThis4[6] +
      "</div></div>");
  } else {
    biaSbAppend("table4tbody", '<div onmousedown="action(biaArg(' + biaArgRef(playerNameArg) + "), " +
      0 +
      ')" class="sbRow isDead"><div class="sbCell" id="place4">' +
      place4 +
      '</div><div class="sbCell" id="name4">' +
      sendThis4[1] +
      '</div><div class="sbCell" id="kills4">' +
      sendThis4[2] +
      '</div><div class="sbCell" id="deaths4">' +
      sendThis4[3] +
      '</div><div class="sbCell" id="points4">' +
      sendThis4[4] +
      '</div><div class="sbCell" id="ping4">' +
      sendThis4[6] +
      "</div></div>");
  }
}
function updateScoreboardBody6() {
  biaSbFlush(["table3tbody", "table4tbody"]);
  var t3b = biaById("table3tbody");
  var t4b = biaById("table4tbody");
  if (t3b && place3 < BIA_SQUAD_BOTTOM_ROWS) {
    t3b.innerHTML += biaSbEmptyRows(3, BIA_SQUAD_BOTTOM_ROWS - place3);
    place3 = BIA_SQUAD_BOTTOM_ROWS;
  }
  if (t4b && place4 < BIA_SQUAD_BOTTOM_ROWS) {
    t4b.innerHTML += biaSbEmptyRows(4, BIA_SQUAD_BOTTOM_ROWS - place4);
    place4 = BIA_SQUAD_BOTTOM_ROWS;
  }
  biaById("table3").style.display = "flex";
  biaById("table4").style.display = "flex";
  biaSbAfterRender(false);
  setTimeout(function () {
    biaSbAfterRender(true);
  }, 30);
  try {
    biaEnsureKitToggle();
    biaApplyStatsView();
  } catch (e) {}
}
function clearScoreboardBody() {
  // mouseleave never fires once the GUI is hidden: drop tooltips/plugin page here
  try {
    biaKillTip();
    biaHideTicketPage();
    biaSbDropHover();
    biaDeployHint(0);
  } catch (e) {}
  biaHideZoomBar();
  document.getElementById("mapRotationTab").style.display = null;
  document.getElementById("mapRotationSettings").style.display = null;
  /* serverSetupTab visibility owned by biaRefreshAdminUi */
  document.getElementById("serverSetupSettings").style.display = null;
  document.getElementById("settingsTab").style.display = null;
  closepopup();
  WebUI.Call("ResetMouse");
  biaKbRelease();
  document.getElementById("scoreboard").style.display = "none";
  var ht = document.getElementById("headertabs");
  if (ht) ht.style.display = "none";
  biaHideZoomBar();
  showServerInfoConfiguration();
  showGeneralClientSettings();
  document.getElementById("tables").style.display = "none";
  document.getElementById("table1").style.display = "none";
  document.getElementById("table2").style.display = "none";
  document.getElementById("table3").style.display = "none";
  document.getElementById("table4").style.display = "none";
  document.getElementById("headertabs").style.display = "none";
  document.getElementById("overlay").style.backgroundColor = null;
  document.getElementById("serverInfo").style.display = "none";
  document.getElementById("clientSettings").style.display = "none";
  document.getElementById("managePresetsSettings").style.display = "none";
  document.getElementById("manageModSettings").style.display = "none";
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
  /* rows kept for fast Tab reopening (biaShowScoreboardFast); a level change clears them  cc:fast-tab */
  biaSbBuf = {};
  biaSbReplace = {};
  /* the rotation stats panel (1074x400 dark block) must not stay in the Tab view after the menu closes */
  var rotPanel = biaById("biaRotPanel");
  if (rotPanel) rotPanel.style.display = "none";
  biaLogInfo("VERIFY", "menu=closed");
}

function showWholeSquad(squad) {
  if (squad != "squad0" && squad != "esquad0") {
    Array.prototype.forEach.call(
      document.getElementsByClassName(squad),
      function (element) {
        element.style.background =
          "linear-gradient(#327795, rgba(50, 119, 149, 0.63))";
      }
    );
  }
}
function hideWholeSquad(squad) {
  Array.prototype.forEach.call(
    document.getElementsByClassName(squad),
    function (element) {
      element.style.background = null;
    }
  );
}
/* Endregion */


var biaSbKitLogState = "";

function biaSbLogKitState(strip) {
  var state = (strip ? "stripped" : "shown") + " menu=" + (biaSbMenuOpen() ? "1" : "0");
  if (state === biaSbKitLogState) return;
  biaSbKitLogState = state;
  biaLogInfo("VERIFY", "kit icons=" + state);
}

/* Region menu state helpers (the wrappers that call these live in boot.js) */
function biaSbMenuOpen() {
  var ht = biaById("headertabs");
  return !!(ht && ht.style.display === "flex");
}

/* grouped admin log: same data as the flat rows, grouped by category */
function biaRenderLogList() {
  var body = biaById("biaListBody");
  if (!body) return;
  if (!biaAdminLog || biaAdminLog.length === 0) {
    body.innerHTML = '<div class="biaListEmpty">No admin actions logged yet.</div>';
  } else {
    body.innerHTML = biaLogHtml(biaAdminLog);
  }
  biaMountLogTools();
  try {
    biaBindTooltips(body);
  } catch (e) {}
  var tools = biaById("biaLogTools");
  if (tools) tools.style.display = "flex";
  biaI18nSoon(body);
}

/* The Round/Rotation panel is a child of #scoreboard, so it has to be taken
   down whenever another tab is shown. boot.js calls this after every tab
   entry point, plus a 400 ms safety tick. */
var biaMenuWasOpen = false;
var biaSyncState = "";
function biaSyncStatsView() {
  try {
    var ht = biaById("headertabs");
    var open = !!(ht && ht.style.display === "flex");
    if (open && !biaMenuWasOpen) {
      // every fresh open starts on the normal scoreboard list
      biaSetStatsView("round", true);
    }
    biaMenuWasOpen = open;
    // biaApplyStatsView() forces a layout (getBoundingClientRect on the tables),
    // so only run it when menu / tab / view actually changed, not every tick
    var tab = biaById("scoreboardTab");
    var onSb = !!(open && tab && tab.classList.contains("active"));
    var state = (open ? "O" : "c") + (onSb ? "S" : "x") + biaStatsView;
    if (state === biaSyncState) return;
    biaSyncState = state;
    biaApplyStatsView();
    biaReportSbVisible();
  } catch (e) {}
}
/* Endregion */
