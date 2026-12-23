/* Region admin map rotation */
function mapRotationSetup() {
  biaSetActiveTab("mapRotationTab");
  document.getElementById("serverSetupSettings").style.display = "none";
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
    document.getElementById("mapRotationTab").classList.contains("active") ==
    false
  ) {
    document.getElementById("mapRotationTab").classList.add("active");
  }
  document.getElementById("mapRotationTab").style.display = "flex";
  document.getElementById("serverInfo").style.display = "none";
  document.getElementById("tables").style.display = "none";
  document.getElementById("clientSettings").style.display = "none";
  document.getElementById("mapRotationSettings").style.display = "flex";
  document.getElementById("managePresetsSettings").style.display = "none";
  document.getElementById("manageModSettings").style.display = "none";

  /* markers are CSS triangles; fb:// srcs removed (threw when the div was absent) */

  biaEnsureQueuePanel();
  WebUI.Call("DispatchEvent", "WebUI:GetMapQueue");
}

function getCurrentMapRotation(args) {
  if (!args || !args[0]) return;
  var idx = args[1] || [];
  biaAdvanceQueue(idx[0]);
  biaBuildMapLists(args[0], idx[0], idx[1]);
}
function setNextMap(mapIndex) {
  WebUI.Call("DispatchEvent", "WebUI:SetNextMap", JSON.stringify(mapIndex));
}
function nextRound() {
  biaFlushQueueSave();
  WebUI.Call("DispatchEvent", "WebUI:RunNextRound");
}
function restart() {
  biaFlushQueueSave();
  WebUI.Call("DispatchEvent", "WebUI:RestartRound");
}
/* Endregion */

/* ==========================================================================
   Map rotation queue + Manage Map Rotation + Ban/Admin lists + map vote
   Server owns the queue; silent autosave 10s after last edit.
   ========================================================================== */
var biaMapQueue = [];
var biaQueueRandom = false;
var biaLastCurrentMap = null;
var biaSaveTimer = null;
var biaRotationMode = "Startup";
var biaListMode = "bans";
var biaBanList = [];
var biaAdminList = [];
var biaTipTimer = null;
var biaMapVoteActive = false;
var biaSuppressRestoreUntil = 0;
var biaLocalDirty = false;

function biaQueueHeaderHtml() {
  if (biaIsMapAdmin()) {
    return (
      '<div id="mapQueueHeader">Next Map Queue' +
      '<div id="mapQueueRandom" class="mapQueueToggle biaFit" onclick="biaToggleRandom()">' +
      '<div class="mapQueueToggleBox"></div>Random</div>' +
      '<div class="mapQueueBtn biaTipBtn biaFit biaNoI18n" data-tip="Add every map from the list (respects the mode filter)" onclick="biaQueueAllMaps()">+All</div>' +
      '<div class="mapQueueBtn biaTipBtn biaFit biaNoI18n" data-tip="Shuffle the queue once" onclick="biaShuffleQueue()">Mix</div>' +
      '<div class="mapQueueBtn biaTipBtn biaKeepFont biaFit biaNoI18n" data-tip="Announce the next maps in chat to all players" onclick="biaAnnounceQueue()">!</div>' +
      '<div class="mapQueueBtn biaTipBtn biaKeepFont biaFit biaNoI18n" data-tip="Clear the entire map queue" onclick="biaClearQueue()">X</div>' +
      "</div>"
    );
  }
  return (
    '<div id="mapQueueHeader">Next Map Queue' +
    '<div id="mapQueueRandom" class="mapQueueToggle mapQueueToggleDisabled biaFit">' +
    '<div class="mapQueueToggleBox"></div>Random</div></div>'
  );
}

function biaEnsureQueuePanel() {
  var panel = biaById("mapQueuePanel");
  if (!panel) {
    var anchor = biaById("mapRotationNextMap");
    var host = null;
    var after = null;
    if (anchor && anchor.parentNode && anchor.parentNode.parentNode) {
      after = anchor.parentNode;
      host = after.parentNode;
    } else {
      host = biaById("mapRotationSettings");
    }
    if (!host) {
      return;
    }
    panel = document.createElement("div");
    panel.id = "mapQueuePanel";
    panel.innerHTML = biaQueueHeaderHtml() + '<div id="mapQueueList"></div>';
    if (after && after.nextSibling) {
      host.insertBefore(panel, after.nextSibling);
    } else {
      host.appendChild(panel);
    }
  } else {
    // Only rebuild the header when the admin state actually changed
    var wantAdmin = biaIsMapAdmin() ? "1" : "0";
    if (panel.getAttribute("data-admin") !== wantAdmin) {
      var head = biaById("mapQueueHeader");
      var tmp = document.createElement("div");
      tmp.innerHTML = biaQueueHeaderHtml();
      if (head && tmp.firstChild) panel.replaceChild(tmp.firstChild, head);
    }
  }
  panel.setAttribute("data-admin", biaIsMapAdmin() ? "1" : "0");
  biaEnsureFavRow();
  biaEnsureAdminTools();
  biaI18nSoon(panel);
}


/* biaPinVotePopup: moved to BIA core (v3) */

function biaBindTooltips(root) {

  var btns = root.querySelectorAll(".biaTipBtn");
  for (var i = 0; i < btns.length; i++) {
    // once per element: several places bind the same static markup
    if (btns[i]._biaTipBound) continue;
    btns[i]._biaTipBound = true;
    (function (btn) {
      btn.addEventListener("mousemove", function (e) {
        biaTipMouseX = e.clientX;
        biaTipMouseY = e.clientY;
        var tip = document.getElementById("biaFloatTip");
        if (tip) {
          biaPlaceTip(tip, biaTipMouseX, biaTipMouseY);
        }
      });
      btn.addEventListener("mouseenter", function (e) {
        biaTipMouseX = e.clientX;
        biaTipMouseY = e.clientY;
        if (biaTipTimer) {
          clearTimeout(biaTipTimer);
        }
        biaTipTimer = setTimeout(function () {
          biaTipTimer = null;
          biaShowTip(btn, biaTipMouseX, biaTipMouseY);
        }, 1500);
      });
      btn.addEventListener("mouseleave", function () {
        if (biaTipTimer) {
          clearTimeout(biaTipTimer);
          biaTipTimer = null;
        }
        biaHideTip();
      });
    })(btns[i]);
  }
}

function biaPlaceTip(tip, clientX, clientY) {
  // body { transform: scale(1.3) } makes position:fixed resolve against body,
  // not the viewport. Convert client (viewport) coords into body's local space.
  var body = document.body;
  var br = body.getBoundingClientRect();
  var bw = body.offsetWidth || 1074;
  var bh = body.offsetHeight || 473;
  var scaleX = br.width / bw;
  var scaleY = br.height / bh;
  if (!scaleX || scaleX < 0.01) scaleX = 1;
  if (!scaleY || scaleY < 0.01) scaleY = 1;

  var pad = 12;
  var localX = (clientX - br.left) / scaleX + pad;
  var localY = (clientY - br.top) / scaleY + pad;

  tip.style.position = "absolute";
  tip.style.left = localX + "px";
  tip.style.top = localY + "px";
  // the menu is scaled by the UI zoom (#scoreboard transform); the tooltip
  // lives in <body>, so it gets the same scale itself
  var z = typeof biaUiZoom === "number" && biaUiZoom > 0 ? biaUiZoom : 1;
  tip.style.transformOrigin = "0 0";
  tip.style.transform = z !== 1 ? "scale(" + z + ")" : "none";

  var w = (tip.offsetWidth || 160) * z;
  var h = (tip.offsetHeight || 40) * z;
  if (localX + w > bw - 4) {
    tip.style.left = Math.max(4, (clientX - br.left) / scaleX - w - pad) + "px";
  }
  if (localY + h > bh - 4) {
    tip.style.top = Math.max(4, (clientY - br.top) / scaleY - h - pad) + "px";
  }
}

function biaShowTip(btn, x, y) {
  biaHideTip();
  var tip = document.createElement("div");
  tip.id = "biaFloatTip";
  tip.textContent = btn.getAttribute("data-tip") || "";
  // must be inside body (transformed containing block)
  document.body.appendChild(tip);
  biaPlaceTip(tip, x || biaTipMouseX, y || biaTipMouseY);
}

function biaHideTip() {
  var tip = document.getElementById("biaFloatTip");
  if (tip && tip.parentNode) {
    tip.parentNode.removeChild(tip);
  }
}

function biaToggleRandom() {
  biaQueueRandom = !biaQueueRandom;
  biaRenderQueue();
  biaQueueSaveSoon();
}

function biaQueueMap(mapIndex, mapName, mapMode) {
  for (var i = 0; i < biaMapQueue.length; i++) {
    if (
      biaMapQueue[i].index === mapIndex &&
      biaMapQueue[i].name === mapName &&
      biaMapQueue[i].mode === mapMode
    ) {
      var existing = biaMapQueue.splice(i, 1)[0];
      biaMapQueue.push(existing);
      biaEnsureQueuePanel();
      biaSetRotationMode("Queue");
      biaRenderQueue();
      biaQueueSaveSoon();
      return;
    }
  }
  biaMapQueue.push({ index: mapIndex, name: mapName, mode: mapMode });
  biaEnsureQueuePanel();
  biaSetRotationMode("Queue");
  biaRenderQueue();
  biaQueueSaveSoon();
}

function biaRemoveFromQueue(i) {
  biaMapQueue.splice(i, 1);
  biaRenderQueue();
  if (biaMapQueue.length === 0) {
    biaSetRotationMode("Startup");
  }
  biaQueueSaveSoon();
}

var biaMoveClick = { i: -1, dir: 0, t: 0, timer: null };
function biaMoveInQueueClick(i, dir) {
  if (!biaIsMapAdmin()) return;
  var now = Date.now();
  // Second click within 700ms on same arrow = jump top/bottom
  if (biaMoveClick.i === i && biaMoveClick.dir === dir && now - biaMoveClick.t < 700) {
    if (biaMoveClick.timer) {
      clearTimeout(biaMoveClick.timer);
      biaMoveClick.timer = null;
    }
    biaMoveClick = { i: -1, dir: 0, t: 0, timer: null };
    biaMoveInQueue(i, dir < 0 ? -999 : 999);
    return;
  }
  // Defer single-step so a double-click does not also move by 1
  if (biaMoveClick.timer) clearTimeout(biaMoveClick.timer);
  biaMoveClick = {
    i: i,
    dir: dir,
    t: now,
    timer: setTimeout(function () {
      biaMoveClick.timer = null;
      biaMoveInQueue(i, dir);
    }, 280)
  };
}
function biaMoveInQueue(i, dir) {
  if (!biaIsMapAdmin()) return;
  if (!biaMapQueue || i < 0 || i >= biaMapQueue.length) return;
  var j;
  if (dir <= -999) {
    j = 0;
  } else if (dir >= 999) {
    j = biaMapQueue.length - 1;
  } else {
    j = i + dir;
  }
  if (j < 0 || j >= biaMapQueue.length || j === i) return;
  var tmp = biaMapQueue[i];
  biaMapQueue.splice(i, 1);
  biaMapQueue.splice(j, 0, tmp);
  biaLocalDirty = true;
  biaRenderQueue();
  biaQueueSaveSoon();
}


function biaClearQueue() {
  biaMapQueue = [];
  biaLocalDirty = true;
  biaSuppressRestoreUntil = Date.now() + 8000;
  biaRenderQueue();
  biaSetRotationMode("Startup");
  biaFlushQueueSave();
}

function biaLookupModeForIndex(k) {
  var modeEl =
    document.getElementById("mapRotationFieldElement" + k + "gameMode") ||
    document.getElementById("mapListFieldElement" + k + "gameMode");
  if (!modeEl) {
    return "";
  }
  var mode = modeEl.innerText || modeEl.textContent || "";
  return mode.replace(/\s+/g, " ").trim();
}

function biaRenderQueue() {
  var toggle = biaById("mapQueueRandom");
  if (toggle) {
    if (biaQueueRandom) {
      toggle.classList.add("checked");
    } else {
      toggle.classList.remove("checked");
    }
  }
  var list = biaById("mapQueueList");
  if (!list) {
    return;
  }
  if (biaMapQueue.length === 0) {
    /* an empty queue means the server plays maplist.txt in order: say so here
       (this replaced the read-only "Map Rotation" row in Server Setup) */
    list.innerHTML =
      '<div id="mapQueueEmpty">' +
      '<div class="biaQueueEmptyNote">Rotation now follows maplist.txt</div>' +
      "<div>" + (biaIsMapAdmin() ? "Click maps in the list to queue them." : "No maps queued. Use Vote to pick the next map.") + "</div>" +
      "</div>";
  } else {
    var admin = biaIsMapAdmin();
    var html = "";
    for (var i = 0; i < biaMapQueue.length; i++) {
      var entry = biaMapQueue[i];
      if (!entry.mode && entry.index != null) {
        entry.mode = biaLookupModeForIndex(entry.index);
      }
      var codes = biaCodesForIndex(entry.index);
      var mapDisplay = codes.map ? generateMapName(codes.map) : entry.name;
      var modeDisplay = codes.mode ? generateModeName(codes.mode) : (entry.mode || "");
      html +=
        '<div class="mapQueueRow' + (i === 0 ? " mapQueueUpNext" : "") + '">' +
        '<div class="mapQueuePos">' + (i + 1) + "</div>" +
        '<div class="mapQueueName">' + biaEsc(mapDisplay) + "</div>" +
        '<div class="mapQueueMode">' + biaEsc(modeDisplay) + "</div>" +
        (admin
          ? '<div class="mapQueueBtn biaTipBtn biaKeepFont biaFit biaNoI18n" data-tip="Move up (double-click: top)" onclick="biaMoveInQueueClick(' + i + ', -1)">&#8593;</div>' +
            '<div class="mapQueueBtn biaTipBtn biaKeepFont biaFit biaNoI18n" data-tip="Move down (double-click: bottom)" onclick="biaMoveInQueueClick(' + i + ', 1)">&#8595;</div>' +
            '<div class="mapQueueBtn biaKeepFont" onclick="biaRemoveFromQueue(' + i + ')">X</div>'
          : '<div class="mapQueueBtn biaTipBtn biaFit biaNoI18n" data-tip="Start a public vote for this map to load next" onclick="biaStartMapVote(' + i + ')">Vote</div>') +
        "</div>";
    }
    list.innerHTML = html;
  }
  
  var panel = biaById("mapQueuePanel");
  biaBindTooltips(panel || list);
  biaAttachHints("mapQueueList", "mapQueuePanel", "right");
  biaRefreshQueueBadges();
  biaI18nSoon(biaById("mapQueuePanel"));
  setTimeout(biaFitScrollLists, 30);
}

function biaEnNames(k) {
  var c = biaCodesForIndex(k);
  var en = (window.BIA_LANG_MAP && BIA_LANG_MAP["en"]) || {};
  return {
    map: (en.maps && en.maps[c.map]) || "",
    mode: (en.modes && en.modes[c.mode]) || ""
  };
}

function biaAdvanceQueue(currentMapIndex) {
  biaEnsureQueuePanel();
  biaLastCurrentMap = currentMapIndex;
}

function biaQueueMapByIndex(k) {
  var name = "MAP " + k;
  var mode = "";
  var nameEl =
    document.getElementById("mapRotationFieldElement" + k + "map") ||
    document.getElementById("mapListFieldElement" + k + "map");
  // ids are ...gameMode (camelCase g lower) — GameMode never matched, mode was always empty
  var modeEl =
    document.getElementById("mapRotationFieldElement" + k + "gameMode") ||
    document.getElementById("mapListFieldElement" + k + "gameMode");
  if (nameEl) {
    name = nameEl.innerHTML.replace(/<[^>]+>/g, "").trim();
  }
  if (modeEl) {
    // strip markers/spans, keep mode text only
    mode = modeEl.innerText || modeEl.textContent || "";
    mode = mode.replace(/\s+/g, " ").trim();
  }
  biaQueueMap(k, name, mode);
}

function biaSetActiveTab(id) {
  var tabs = [
    "serverInfoTab",
    "scoreboardTab",
    "settingsTab",
    "mapRotationTab",
    "serverSetupTab"
  ];
  for (var i = 0; i < tabs.length; i++) {
    var el = document.getElementById(tabs[i]);
    if (!el) {
      continue;
    }
    if (tabs[i] === id) {
      if (!el.classList.contains("active")) {
        el.classList.add("active");
      }
    } else if (el.classList.contains("active")) {
      el.classList.remove("active");
    }
  }
}

function biaSetRotationMode(mode) {
  biaRotationMode = mode;
  var el = document.getElementById("serverSetupCurrentMapRotation");
  if (el) {
    el.innerHTML = mode;
    biaI18nSoon(document.getElementById("serverSetupSettings"));
  }
}


function manageMapRotations() {
  biaEnsureQueuePanel();
  WebUI.Call("DispatchEvent", "WebUI:GetMapQueue");
}

function biaSaveQueueNow() {
  var payload = [];
  for (var i = 0; i < biaMapQueue.length; i++) {
    payload.push({
      index: biaMapQueue[i].index,
      name: biaMapQueue[i].name,
      mode: biaMapQueue[i].mode
    });
  }
  biaLocalDirty = false;
  // suppress server MapQueue echo so it cannot clobber in-flight UI edits
  biaSuppressRestoreUntil = Date.now() + 8000;
  WebUI.Call(
    "DispatchEvent",
    "WebUI:SaveMapQueue",
    JSON.stringify({ random: biaQueueRandom, maps: payload })
  );
}

function restoreMapQueue(args) {
    if (args == null || (Array.isArray(args) && args.length === 0 && biaMapQueue && biaMapQueue.length > 0 && (Date.now() < biaSuppressRestoreUntil || biaLocalDirty))) {
        return;
    }
    if (!args) {
        return;
    }
    if (Date.now() < biaSuppressRestoreUntil || biaLocalDirty) {
        return;
    }
    biaQueueRandom = args.random === true;
    var maps = args.maps || [];
    if (!Array.isArray(maps)) {
        var arr = [];
        if (typeof maps === 'object' && maps !== null) {
            for (var k in maps) {
                if (maps.hasOwnProperty(k)) {
                    arr.push(maps[k]);
                }
            }
        }
        maps = arr;
    }
    biaMapQueue = maps;
    biaEnsureQueuePanel();
    if (biaMapQueue.length > 0) {
        biaSetRotationMode("Queue");
    } else {
        biaSetRotationMode("Startup");
    }
    biaRenderQueue();
}

function biaQueueSaveSoon() {
  biaLocalDirty = true;
  biaSuppressRestoreUntil = Date.now() + 8000;
  if (biaSaveTimer !== null) {
    clearTimeout(biaSaveTimer);
  }
  // 10s after last change — resets if another edit comes in first
  biaSaveTimer = setTimeout(function () {
    biaSaveTimer = null;
    biaSaveQueueNow();
  }, 4000);
}

function biaFlushQueueSave() {
  if (biaSaveTimer !== null) {
    clearTimeout(biaSaveTimer);
    biaSaveTimer = null;
  }
  biaSaveQueueNow();
}

function biaAnnounceQueue() {
  WebUI.Call("DispatchEvent", "WebUI:AnnounceQueue");
}

/* --- vote for next map from queue -------------------------------------- */

function biaStartMapVoteFromList(k) {
  // k is the 1-based map list index (the server subtracts 1 for RCON)  cc:vote-index
  var mapEl = biaById("mapRotationFieldElement" + k + "map");
  var name = mapEl ? (mapEl.textContent || "").trim() : "Map";
  var mode = biaLookupModeForIndex(k);
  if (biaMapVoteActive || isVoteInProgress) {
    showPopupResponse(["Vote in progress.", "Finish the current vote before starting another."]);
    return;
  }
  // only the list index goes to the server; it reads map + mode itself  cc:vote-index
  WebUI.Call("DispatchEvent", "WebUI:StartMapVote", JSON.stringify({ index: k }));
}

function biaInstaVoteFromList(k) {
    if (!biaIsMapAdmin() && biaInstaOpen !== true) {
        showPopupResponse(["Error.", "Sorry, you are no admin or at least don't have the required abilities to do this action."]);
        return;
    }
    if (biaMapVoteActive || isVoteInProgress) {
        showPopupResponse(["Vote in progress.", "Finish the current vote before starting another."]);
        return;
    }
    if (biaIsMapAdmin()) biaFlushQueueSave();
    WebUI.Call("DispatchEvent", "WebUI:BiaInstaMap", JSON.stringify({ index: k }));
}
function biaStartMapVote(i) {
  if (i < 0 || i >= biaMapQueue.length) {
    return;
  }
  if (biaMapVoteActive || isVoteInProgress) {
    showPopupResponse([
      "Vote in progress.",
      "Finish the current vote before starting another."
    ]);
    return;
  }
  var entry = biaMapQueue[i];
  WebUI.Call("DispatchEvent", "WebUI:StartMapVote", JSON.stringify({ index: Number(entry.index) }));
}

var biaMapVoteTimer = null;


var biaMarqueeTimer = null;

function biaStopVoteMarquee() {
  if (biaMarqueeTimer !== null) {
    clearInterval(biaMarqueeTimer);
    biaMarqueeTimer = null;
  }
}

function biaStartVoteMarquee() {
  biaStopVoteMarquee();
  var wrap = document.getElementById("votetitleleft");
  if (!wrap) return;
  var inner = wrap.querySelector(".biaMarqueeInner");
  if (!inner) return;
  inner.style.marginLeft = "0px";
  // Gameface often ignores CSS @keyframes — scroll with JS instead
  var need = inner.scrollWidth - wrap.clientWidth;
  if (need <= 8) {
    return;
  }
  var pos = 0;
  var pause = 40; // frames to wait at start/end (~2s at 50ms)
  var phase = "pauseStart"; // pauseStart -> scroll -> pauseEnd -> reset
  biaMarqueeTimer = setInterval(function () {
    if (!biaMapVoteActive) {
      biaStopVoteMarquee();
      return;
    }
    if (phase === "pauseStart" || phase === "pauseEnd") {
      pause -= 1;
      if (pause <= 0) {
        if (phase === "pauseStart") {
          phase = "scroll";
        } else {
          pos = 0;
          inner.style.marginLeft = "0px";
          phase = "pauseStart";
          pause = 40;
        }
      }
      return;
    }
    pos -= 1;
    if (pos <= -need) {
      pos = -need;
      inner.style.marginLeft = pos + "px";
      phase = "pauseEnd";
      pause = 50;
      return;
    }
    inner.style.marginLeft = pos + "px";
  }, 40);
}

/* map vote label: the server sends engine codes (map, gm) plus English names;
   the codes are shown in this player's language (or English, see the
   "translate map names" switch in the language menu) */
function biaVoteLabel(args) {
  var name = args.map ? generateMapName(args.map) : args.name || "Map";
  var mode = args.gm ? generateModeName(args.gm) : args.mode || "";
  return mode ? name + " (" + mode + ")" : name;
}
function startMapVote(args) {
  if (!args) {
    return;
  }
  if (biaPreviewTimer) {
    clearTimeout(biaPreviewTimer);
    biaPreviewTimer = null;
  }
  if (biaVoteResultTimer) {
    clearTimeout(biaVoteResultTimer);
    biaVoteResultTimer = null;
  }
  biaMapVoteActive = true;
  isVoteInProgress = true;
  secondsLeft = args.seconds || 30;
  yesvotes = args.yes || 1;
  novotes = args.no || 0;
  biaVoteNeeded = args.needed || 0;
  showHideVotings = true;
  var label = biaVoteLabel(args);
  biaById("votepopup").classList.add("shown");
  // Insta button: same vote, the map loads as soon as it passes  cc:instavote
  biaById("votetitleleft").innerHTML =
    '<p class="biaMarquee"><span class="biaMarqueeInner">' +
    (args.insta ? "Instavote: " : "Next map: ") +
    biaEsc(label) +
    "</span></p>";
  biaById("votetitleleft").style.width = "80%";
  biaSetT("votetitleright", secondsLeft + " sec", "p");
  setTimeout(biaStartVoteMarquee, 50);
  biaSetT("countyesvotes", yesvotes + " Y");
  biaSetT("countnovotes", novotes + " N");
  biaById("voteyes").style.fontWeight = "900";
  biaById("voteno").style.fontWeight = null;
  biaById("voteyes").onclick = function () {
    if (biaMapVoteActive) biaMapVoteYes();
  };
  biaById("voteno").onclick = function () {
    if (biaMapVoteActive) biaMapVoteNo();
  };
  biaUpdateVoteBar();
  biaPositionVotePopup();
  biaEnforceTabs();
  if (biaMapVoteTimer !== null) {
    clearInterval(biaMapVoteTimer);
  }
  biaMapVoteTimer = setInterval(function () {
    if (!biaMapVoteActive) {
      clearInterval(biaMapVoteTimer);
      biaMapVoteTimer = null;
      return;
    }
    secondsLeft = Math.max(0, secondsLeft - 1);
    biaSetT("votetitleright", secondsLeft + " sec", "p");
    if (secondsLeft <= 0) {
      clearInterval(biaMapVoteTimer);
      biaMapVoteTimer = null;
      setTimeout(function () {
        if (biaMapVoteActive) {
          endMapVote({ success: false, cancelled: true });
        }
      }, 1500);
    }
  }, 1000);
}

function updateMapVote(args) {
  if (!args) {
    return;
  }
  yesvotes = args.yes || 0;
  novotes = args.no || 0;
  if (args.needed) biaVoteNeeded = args.needed;
  if (showHideVotings == true) {
    biaSetT("countyesvotes", yesvotes + " Y");
    biaSetT("countnovotes", novotes + " N");
  }
  biaUpdateVoteBar();
}

function endMapVote(args) {
  args = args || {};
  biaMapVoteActive = false;
  isVoteInProgress = false;
  biaStopVoteMarquee();
  if (biaMapVoteTimer !== null) {
    clearInterval(biaMapVoteTimer);
    biaMapVoteTimer = null;
  }
  var popup = biaById("votepopup");
  var yes = biaById("voteyes");
  var no = biaById("voteno");
  var left = biaById("votetitleleft");
  if (yes) {
    yes.style.fontWeight = null;
    yes.onclick = null;
  }
  if (no) {
    no.style.fontWeight = null;
    no.onclick = null;
  }
  biaVoteNeeded = 0;
  biaUpdateVoteBar();
  biaEnforceTabs();
  // show the result for a few seconds (an instant pass would only flash)
  var verdict = args.cancelled
    ? "Vote cancelled"
    : args.insta
      ? args.success
        ? "Instavote passed"
        : "Instavote failed"
      : args.success
        ? "Vote passed"
        : "Vote failed";
  if (popup && left && popup.classList.contains("shown")) {
    var what = args.map || args.name ? biaVoteLabel(args) : "";
    left.innerHTML = "<p>" + biaEsc(biaT(verdict) + (what ? ": " + what : "")) + "</p>";
    biaI18nSoon(left);
    biaById("votetitleright").innerHTML = "<p></p>";
    if (biaVoteResultTimer) clearTimeout(biaVoteResultTimer);
    biaVoteResultTimer = setTimeout(function () {
      biaVoteResultTimer = null;
      if (!isVoteInProgress && !biaMapVoteActive) {
        popup.classList.remove("shown");
        left.style.width = null;
      }
    }, 3000);
  } else if (popup) {
    popup.classList.remove("shown");
    if (left) left.style.width = null;
  }
}

/* Hook existing F8/F9 vote handlers when a map vote is active.
   The original client already binds keys to WebUI events; we also expose
   these for the yes/no rows if clicked. */
function biaMapVoteYes() {
  if (!biaMapVoteActive) {
    return;
  }
  WebUI.Call("DispatchEvent", "WebUI:MapVoteYes");
  document.getElementById("voteyes").style.fontWeight = "900";
  document.getElementById("voteno").style.fontWeight = null;
}

function biaMapVoteNo() {
  if (!biaMapVoteActive) {
    return;
  }
  WebUI.Call("DispatchEvent", "WebUI:MapVoteNo");
  document.getElementById("voteno").style.fontWeight = "900";
  document.getElementById("voteyes").style.fontWeight = null;
}

/* Patch voteYes/voteNo only for map votes — keep original counter for kick/ban.
   Original voteYes just increments local UI; server drives map vote counts. */
var _biaOrigVoteYes = typeof voteYes === "function" ? voteYes : null;
var _biaOrigVoteNo = typeof voteNo === "function" ? voteNo : null;

voteYes = function () {
  if (biaMapVoteActive) {
    biaMapVoteYes();
    return;
  }
  if (_biaOrigVoteYes) {
    _biaOrigVoteYes();
  }
};

voteNo = function () {
  if (biaMapVoteActive) {
    biaMapVoteNo();
    return;
  }
  if (_biaOrigVoteNo) {
    _biaOrigVoteNo();
  }
};

/* --- ban / admin manager ------------------------------------------------ */
function biaEnsureListPanel() {
  if (biaById("biaListPanel")) {
    return;
  }
  var panel = document.createElement("div");
  panel.id = "biaListPanel";
  panel.innerHTML =
    '<div id="biaListHeader">' +
    '<div id="biaListBack" onclick="biaCloseLists()"></div>' +
    "<span>Manage Lists</span>" +
    '<div class="biaListBtn" style="margin-left:auto" onclick="biaCloseLists()">X</div>' +
    "</div>" +
    '<div id="biaListTabs">' +
    '<div class="biaListTab active" id="biaTabBans" onclick="biaShowLists(\'bans\')">Ban List</div>' +
    '<div class="biaListTab" id="biaTabAdmins" onclick="biaShowLists(\'admins\')">Admin List</div>' +
    '<div class="biaListTab" id="biaTabLog" onclick="biaShowLists(\'log\')">Admin Log</div>' +
    "</div>" +
    '<div id="biaListBody"></div>';
  document.body.appendChild(panel);
  biaI18nSoon(panel);
}

function biaShowLists(mode) {
  biaEnsureListPanel();
  /* refresh the real bot list while an admin page is open */
  try {
    WebUI.Call("DispatchEvent", "WebUI:BiaGetBotList");
  } catch (e) {}
  biaListMode = mode || biaListMode;
  biaById("biaListPanel").classList.add("open");
  var tabs = { bans: "biaTabBans", admins: "biaTabAdmins", log: "biaTabLog" };
  for (var key in tabs) {
    var el = biaById(tabs[key]);
    if (!el) continue;
    if (key === biaListMode) el.classList.add("active");
    else el.classList.remove("active");
  }
  if (biaListMode === "bans") {
    WebUI.Call("DispatchEvent", "WebUI:GetBanList");
  } else if (biaListMode === "admins") {
    WebUI.Call("DispatchEvent", "WebUI:GetAdminList");
  } else {
    WebUI.Call("DispatchEvent", "WebUI:BiaGetAdminLog");
  }
  biaRenderList();
}

function biaCloseLists() {
  var panel = document.getElementById("biaListPanel");
  if (panel) {
    panel.classList.remove("open");
  }
}

function getBanList(args) {
  biaBanList = args || [];
  if (biaListMode === "bans") {
    biaRenderList();
  }
}

function getAdminList(args) {
  biaAdminList = args || [];
  if (biaListMode === "admins") {
    biaRenderList();
  }
}

function biaUnban(name) {
  WebUI.Call("DispatchEvent", "WebUI:UnbanPlayer", name);
  if (Array.isArray(biaBanList)) {
    biaBanList = biaBanList.filter(function (a) {
      var n = typeof a === "string" ? a : a && (a.name || a[0]);
      return n !== name;
    });
    biaRenderList();
  }
  setTimeout(function () { WebUI.Call("DispatchEvent", "WebUI:GetBanList"); }, 400);
  setTimeout(function () { WebUI.Call("DispatchEvent", "WebUI:GetBanList"); }, 1600);
}

function biaRemoveAdmin(name) {
  WebUI.Call("DispatchEvent", "WebUI:RemoveAdmin", name);
  if (Array.isArray(biaAdminList)) {
    biaAdminList = biaAdminList.filter(function (a) {
      var n = typeof a === "string" ? a : a && (a.name || a[0]);
      return n !== name;
    });
    biaRenderList();
  }
  setTimeout(function () { WebUI.Call("DispatchEvent", "WebUI:GetAdminList"); }, 400);
  setTimeout(function () { WebUI.Call("DispatchEvent", "WebUI:GetAdminList"); }, 1600);
}

function promoteToAdmin(name) {
  if (biaIsBot(name)) {
    showPopupResponse([
      "That is a bot.",
      name + " is an AI player and cannot be promoted to admin."
    ]);
    return;
  }
  biaAddAdminFromScoreboard(name);
}

function biaAddAdminFromScoreboard(name) {
  WebUI.Call("DispatchEvent", "WebUI:AddAdmin", name);
}

function biaRenderList() {
  var body = biaById("biaListBody");
  if (!body) {
    return;
  }
  var logTools = biaById("biaLogTools");
  if (logTools) logTools.style.display = biaListMode === "log" ? "flex" : "none";
  if (biaListMode === "log") {
    biaRenderLogList();
    return;
  }
  var rows = biaListMode === "bans" ? biaBanList : biaAdminList;
  if (!rows || rows.length === 0) {
    body.innerHTML =
      '<div class="biaListEmpty">' +
      (biaListMode === "bans" ? "No banned players." : "No admins set.") +
      "</div>";
    biaI18nSoon(body);
    return;
  }
  var html = "";
  for (var i = 0; i < rows.length; i++) {
    var entry = rows[i];
    var name = entry.name || entry;
    var meta = entry.reason || entry.rights || "";
    var ref = biaArgRef(name);
    var action =
      biaListMode === "bans"
        ? '<div class="biaListBtn" onclick="biaUnban(biaArg(' + ref + '))">Unban</div>'
        : '<div class="biaListBtn" onclick="biaRemoveAdmin(biaArg(' + ref + '))">Remove</div>';
    html +=
      '<div class="biaListRow">' +
      '<div class="biaListName">' + biaEsc(name) + "</div>" +
      '<div class="biaListMeta">' + biaEsc(meta) + "</div>" +
      action +
      "</div>";
  }
  body.innerHTML = html;
  biaI18nSoon(body);
}

/* Bot detection: the server knows which players really authenticated (a bot
   never does) and sends the list. No name-prefix guessing any more. */
var biaBotNames = {};

function biaSetBotList(p) {
  if (typeof p === "string") {
    try {
      p = JSON.parse(p);
    } catch (e) {
      return;
    }
  }
  var names = (p && p.names) || [];
  biaBotNames = {};
  for (var i = 0; i < names.length; i++) {
    biaBotNames[String(names[i])] = true;
  }
  /* players the server could not identify yet (mod hot reload): neither bot
     nor human until it knows; they are never blocked as bots here */
  var unknown = (p && p.unknown) || [];
  biaUnknownNames = {};
  for (var u = 0; u < unknown.length; u++) {
    biaUnknownNames[String(unknown[u])] = true;
  }
}
var biaUnknownNames = {};

/* --- map vote turnout (Select Next Map header, right side, map admins) -------
   Share of the real players that must vote (yes + no) for a map vote to
   count; yes must still outnumber no. Stored on the server (mod.db). */
var biaVoteSharePct = 30;
var biaVoteShareTimer = null;
function biaSetVoteShare(p) {
  if (typeof p === "string") {
    try {
      p = JSON.parse(p);
    } catch (e) {
      return;
    }
  }
  if (p && p.pct != null && !isNaN(+p.pct)) biaVoteSharePct = biaClamp(+p.pct, 10, 100);
  biaRenderVoteShare();
}
function biaEnsureVoteShareCtl() {
  if (biaById("biaVoteShareCtl")) {
    biaRenderVoteShare();
    return;
  }
  var left = document.querySelector("#mapRotationSettings .mapRotationLeft .mapRotationHeader");
  if (!left) return;
  var tip = "Map vote turnout: this share of the real players has to vote (yes + no), and yes has to outnumber no.";
  var ctl = document.createElement("div");
  ctl.id = "biaVoteShareCtl";
  ctl.className = "biaAdminOnly";
  ctl.innerHTML =
    '<span class="biaVsLbl biaTipBtn" data-tip="' + tip + '">Vote turnout</span>' +
    '<div class="mapQueueBtn biaTipBtn biaKeepFont biaNoI18n" data-tip="' + tip + '" onmousedown="biaHold(event, biaVoteShareStep, -1)">-</div>' +
    '<div id="biaVoteShareVal" class="biaKeepFont">' + biaVoteSharePct + "%</div>" +
    '<div class="mapQueueBtn biaTipBtn biaKeepFont biaNoI18n" data-tip="' + tip + '" onmousedown="biaHold(event, biaVoteShareStep, 1)">+</div>';
  left.appendChild(ctl);
  try {
    biaBindTooltips(ctl);
  } catch (e) {}
  biaI18nSoon(ctl);
  biaEnforceTabs();
}
function biaRenderVoteShare() {
  var v = biaById("biaVoteShareVal");
  if (v) v.textContent = biaVoteSharePct + "%";
}
function biaVoteShareStep(dir) {
  if (!biaIsMapAdmin()) return;
  biaVoteSharePct = biaClamp(biaVoteSharePct + dir * 5, 10, 100);
  biaRenderVoteShare();
  if (biaVoteShareTimer) clearTimeout(biaVoteShareTimer);
  biaVoteShareTimer = setTimeout(function () {
    biaVoteShareTimer = null;
    WebUI.Call("DispatchEvent", "WebUI:BiaSetVoteShare", JSON.stringify(biaVoteSharePct));
  }, 400);
}

function biaIsBot(name) {
  if (typeof name !== "string") return false;
  return biaBotNames[name] === true;
}

function biaRefuseBot(name) {
  showPopupResponse([
    "That is a bot.",
    name + " is an AI player and cannot be banned or kicked from the ban list."
  ]);
}

/* Map lists (v3) - ONE builder for Server Info + Map Rotation. */
var biaMapListCache = null;
var biaModeFilter = "";
var BIA_ROTATION_TAB_FOR_ALL = true; // everyone can open Map Rotation to vote; admin bits stay admin-only

function biaQueuePosOf(k) {
  for (var i = 0; i < biaMapQueue.length; i++) {
    if (Number(biaMapQueue[i].index) === k) return i + 1;
  }
  return 0;
}
function biaMarkers(isCur, isNext, suffix) {
  return (
    (isCur ? '<div class="mapMarker current" id="currentMap' + suffix + '"></div>' : "") +
    (isNext ? '<div class="mapMarker next" id="nextMap' + suffix + '"></div>' : "")
  );
}
function biaBuildMapLists(list, currentMapIndex, nextMapIndex) {
    if (!list || typeof list === "string" || list.length < 2) {
        return;
    }
    biaMapListCache = { list: list, cur: currentMapIndex, next: nextMapIndex };
    var count = parseInt(list[0], 10) || 0;
    var wpm = parseInt(list[1], 10) || 3;
    var cur = parseInt(currentMapIndex, 10);
    var nxt = parseInt(nextMapIndex, 10);
    var admin = biaIsMapAdmin();
    var canInsta = admin || biaInstaOpen === true; // instavote_open=1: regular players can also start instavotes
    var rot = [];
    var info = [];
    var modeOrder = [];
    for (var m = 0; m < count; m++) {
        var base = 2 + m * wpm;
        var rawMap = list[base];
        var rawMode = list[base + 1];
        if (rawMap == null) break;
        var k = m + 1;
        var map = generateMapName(rawMap);
        var mode = generateModeName(rawMode);
        var isCur = m === cur;
        var isNext = m === nxt;
        if (modeOrder.indexOf(mode) === -1) {
            modeOrder.push(mode);
        }
        if (isCur) {
            biaById("mapRotationCurrentMap").textContent = map + ", " + mode;
            biaById("serverInfoMapBody").textContent = map;
            biaById("serverInfoMapImg").style.backgroundImage = "url(fb://" + generateMapUrl(rawMap) + ")";
            biaById("serverInfoMapRotationBody").innerHTML = '<p id="checkModeName"><span class="textMove">' + biaEsc(mode) + '</span></p>';
            biaById("serverInfoModeBody").textContent = mode;
            biaById("serverInfoModeImg").style.backgroundImage = "url(fb://" + generateModeUrl(rawMode) + ")";
        }
        if (isNext) {
            biaById("mapRotationNextMap").textContent = map + ", " + mode;
        }
        var qpos = biaQueuePosOf(k);
        var hidden = biaModeFilter && biaModeFilter !== mode;
        rot.push(
            '<div onclick="biaMapRowClick(' + k + ')" class="mapRotationFieldElement' +
            (admin ? " biaRowAdmin" : "") + (qpos ? " biaRowQueued" : "") + '" id="mapRotationFieldElement' + k +
            '" data-mode="' + biaEsc(mode) + '"' + (hidden ? ' style="display:none"' : "") + '>' +
            '<div class="mapRotationFieldElementMap" id="mapRotationFieldElement' + k + 'map">' + biaEsc(map) + '</div>' +
            '<div class="biaQBadge" id="biaQBadge' + k + '">' + (qpos ? "Q" + qpos : "") + '</div>' +
            '<div class="mapRotationFieldElementGameMode" id="mapRotationFieldElement' + k + 'gameMode"><span>' + biaEsc(mode) + '</span>' +
            biaMarkers(isCur, isNext, "2") + '</div>' +
            '<div class="mapRotVoteBtns">' +
            '<div class="mapQueueBtn biaTipBtn mapVoteBtn" data-tip="Start a public vote for this map to load next" onclick="event.stopPropagation();biaStartMapVoteFromList(' + k + ')">Vote</div>' +
            (canInsta ? '<div class="mapQueueBtn biaTipBtn mapInstaVoteBtn" data-tip="Start a public vote for this map to load right away" onclick="event.stopPropagation();biaInstaVoteFromList(' + k + ')">Insta</div>' : '') +
            '</div></div>'
        );
        info.push(
            '<div class="mapListFieldElement" id="mapListFieldElement' + k + '">' +
            '<div class="mapListFieldElementMap" id="mapListFieldElement' + k + 'map">' + biaEsc(map) + '</div>' +
            '<div class="mapListFieldElementGameMode" id="mapListFieldElement' + k + 'gameMode"><span>' + biaEsc(mode) + '</span>' +
            biaMarkers(isCur, isNext, "") + '</div></div>'
        );
    }
    var rc = biaById("mapRotationConfiguration");
    var lc = biaById("mapListConfiguration");
    if (rc) {
        var st = rc.scrollTop;
        rc.innerHTML = rot.join("");
        rc.scrollTop = st;
    }
    if (lc) lc.innerHTML = info.join("");
    biaI18nSoon(document.getElementById("serverInfoColumn2"));
    biaI18nSoon(document.getElementById("mapRotationSettings"));
    biaRenderModeFilter(modeOrder);
    biaEnsureRotationChrome();
    setTimeout(function () {
        var el = biaById("mapRotationConfiguration");
        if (el) biaBindTooltips(el);
        biaAttachHints("mapRotationConfiguration", "biaRotLeftHost", "left");
        biaAttachHints("mapListConfiguration", "biaMapListHost", "right");
        biaFitScrollLists();
    }, 40);
}
function biaRebuildMapListsFromCache() {
  if (biaMapListCache) {
    biaBuildMapLists(biaMapListCache.list, biaMapListCache.cur, biaMapListCache.next);
  }
}
/* queue badges only - cheap, no rebuild */
function biaRefreshQueueBadges() {
  if (!biaMapListCache) return;
  var count = parseInt(biaMapListCache.list[0], 10) || 0;
  for (var k = 1; k <= count; k++) {
    var b = biaById("biaQBadge" + k);
    var row = biaById("mapRotationFieldElement" + k);
    if (!b || !row) continue;
    var q = biaQueuePosOf(k);
    b.innerHTML = q ? "Q" + q : "";
    if (q) row.classList.add("biaRowQueued");
    else row.classList.remove("biaRowQueued");
  }
}
function biaMapRowClick(k) {
  if (!biaIsMapAdmin()) {
    return; // players use the Vote button
  }
  biaQueueMapByIndex(k);
}

/* hosts for scroll arrows (positioned wrappers around the scrolling lists) */
function biaEnsureRotationChrome() {
  var rc = biaById("mapRotationConfiguration");
  if (rc && rc.parentNode && rc.parentNode.id !== "biaRotLeftHost") {
    var host = document.createElement("div");
    host.id = "biaRotLeftHost";
    host.className = "biaHintHost";
    rc.parentNode.insertBefore(host, rc);
    host.appendChild(rc);
  }
  var lc = biaById("mapListConfiguration");
  if (lc && lc.parentNode && lc.parentNode.id !== "biaMapListHost") {
    var host2 = document.createElement("div");
    host2.id = "biaMapListHost";
    host2.className = "biaHintHost";
    lc.parentNode.insertBefore(host2, lc);
    host2.appendChild(lc);
  }
  biaEnsureAdminTools();
  biaEnsureVoteShareCtl();
  var rb = biaById("biaRotBtns");
  if (rb && !rb._biaTipsBound) {
    rb._biaTipsBound = true;
    biaBindTooltips(rb);
  }
}

/* --- mode filter chips ----------------------------------------------------- */
function biaRenderModeFilter(modeOrder) {
  var bar = biaById("biaModeFilter");
  if (!bar) {
    var rc = biaById("mapRotationConfiguration");
    var anchor = biaById("biaRotLeftHost") || rc;
    if (!anchor || !anchor.parentNode) return;
    bar = document.createElement("div");
    bar.id = "biaModeFilter";
    anchor.parentNode.insertBefore(bar, anchor);
  }
  if (!modeOrder || modeOrder.length < 2) {
    bar.style.display = "none";
    biaModeFilter = "";
    return;
  }
  var found = false;
  for (var i = 0; i < modeOrder.length; i++) if (modeOrder[i] === biaModeFilter) found = true;
  if (!found) biaModeFilter = "";
  var html =
    '<div class="biaChip' + (biaModeFilter === "" ? " active" : "") + '" onclick="biaSetModeFilter(\'\')">All</div>';
  for (var j = 0; j < modeOrder.length; j++) {
    var m = modeOrder[j];
    html +=
      '<div class="biaChip' + (biaModeFilter === m ? " active" : "") + '" data-mode="' + biaEsc(m) +
      '" onclick="biaSetModeFilter(this.getAttribute(\'data-mode\'))">' + m + "</div>";
  }      
  
  bar.innerHTML = html;
  bar.style.display = "flex";
  biaI18nSoon(bar);
}
function biaSetModeFilter(mode) {
  biaModeFilter = mode || "";
  var rc = biaById("mapRotationConfiguration");
  if (rc) {
    var rows = rc.children;
    for (var i = 0; i < rows.length; i++) {
      var m = rows[i].getAttribute("data-mode") || "";
      rows[i].style.display = !biaModeFilter || m === biaModeFilter ? "flex" : "none";
    }
    rc.scrollTop = 0;
  }
  var chips = document.getElementsByClassName("biaChip");
  for (var c = 0; c < chips.length; c++) {
    var cm = chips[c].getAttribute("data-mode") || "";
    if (cm === biaModeFilter) chips[c].classList.add("active");
    else chips[c].classList.remove("active");
  }
  biaRefreshAllHints();
}

/* --- queue extras ---------------------------------------------------------- */
function biaQueueAllMaps() {
    if (!biaIsMapAdmin() || !biaMapListCache) return;
    var count = parseInt(biaMapListCache.list[0], 10) || 0;
    for (var k = 1; k <= count; k++) {
        if (biaQueuePosOf(k) > 0) continue;
        var row = biaById("mapRotationFieldElement" + k);
        if (biaModeFilter && row && row.getAttribute("data-mode") !== biaModeFilter) continue;
        var nameEl = biaById("mapRotationFieldElement" + k + "map");
        var name = nameEl ? (nameEl.textContent || "").trim() : "MAP " + k;
        biaMapQueue.push({ index: k, name: name, mode: biaLookupModeForIndex(k) });
    }
    biaSetRotationMode(biaMapQueue.length ? "Queue" : "Startup");
    biaRenderQueue();
    biaQueueSaveSoon();
}
function biaShuffleQueue() {
  if (!biaIsMapAdmin() || biaMapQueue.length < 2) return;
  for (var i = biaMapQueue.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = biaMapQueue[i];
    biaMapQueue[i] = biaMapQueue[j];
    biaMapQueue[j] = t;
  }
  biaRenderQueue();
  biaQueueSaveSoon();
}

/* --- admin tools row (map rotation, right column) ------------------------- */
function biaEnsureAdminTools() {
  if (biaById("biaAdminTools")) {
    biaEnforceTabs();
    return;
  }
  var panel = biaById("mapQueuePanel");
  if (!panel || !panel.parentNode) return; // placed right under the queue once it exists
  var host = panel.parentNode;
  var tools = document.createElement("div");
  tools.id = "biaAdminTools";
  tools.className = "biaAdminOnly";
  tools.innerHTML =
    '<div class="biaToolRow">' +
    '<input id="biaSayInput" type="text" maxlength="120" placeholder="Message to all players..." data-bia-enter="biaSaySend" />' +
    '<div class="mapQueueBtn wide biaTipBtn" data-tip="Chat message to everyone (Enter also sends)" onclick="biaSaySend()">Say</div>' +
    '<div class="mapQueueBtn wide biaTipBtn" data-tip="Big yell message on everyone\'s screen (8 s)" onclick="biaSaySend(true)">Yell</div>' +
    '<div class="mapQueueBtn wide biaTipBtn" data-tip="Huge flashing message on everyone\'s screen (6 s)" onclick="biaSaySend(\'big\')">BIG</div>' +
  
    "</div>" +
    '<div class="biaToolRow">' +
    '<div class="mapQueueBtn wide biaTipBtn" data-tip="Re-read Admin/maplist.txt on the server (use after editing the file)" onclick="biaReloadMapList()">Reload maplist.txt</div>' +
    '<div class="mapQueueBtn wide biaTipBtn" data-tip="Refresh the map list from the server" onclick="biaRequestMapRotation(true)">Refresh</div>' +
    '<div id="biaCancelVoteBtn" class="mapQueueBtn wide biaTipBtn" data-tip="Cancel the running map vote" onclick="biaCancelMapVote()">Cancel vote</div>' +
    "</div>" +
    '<div class="biaToolRow" id="biaRoundEndRow">' +
    '<div class="biaToolLabel biaTipBtn" data-tip="Regular row total (menu + msg + board); +/- changes its Menu time">Round end wait</div>' +
    '<div class="mapQueueBtn biaTipBtn biaFit biaNoI18n" data-tip="Shorter" onmousedown="biaHold(event, biaRoundEndStep, -1)">-</div>' +
    '<div id="biaRoundEndVal">' + (typeof biaEorTotal === "function" ? biaEorTotal("regular") + "s" : "Off") + '</div>' +
    '<div class="mapQueueBtn biaTipBtn biaFit biaNoI18n" data-tip="Longer" onmousedown="biaHold(event, biaRoundEndStep, 1)">+</div>' +
    "</div>";
  if (panel && panel.nextSibling) host.insertBefore(tools, panel.nextSibling);
  else host.appendChild(tools);
  biaBindTooltips(tools);
  biaEnforceTabs();
  try {
    biaMountEorRows();
  } catch (e) {}
  try {
    WebUI.Call("DispatchEvent", "WebUI:BiaGetRoundEnd");
  } catch (e) {}
}
function biaSaySend(yell) {
  var inp = biaById("biaSayInput");
  if (!inp) return;
  var text = (inp.value || "").replace(/\s+/g, " ").trim();
  if (!text) return;
  WebUI.Call("DispatchEvent", "WebUI:BiaSay", JSON.stringify({ text: text, yell: yell === "big" ? "big" : yell === true }));
  inp.value = "";
}
function biaReloadMapList() {
  WebUI.Call("DispatchEvent", "WebUI:BiaReloadMapList");
}
function biaCancelMapVote() {
  WebUI.Call("DispatchEvent", "WebUI:BiaCancelMapVote");
}
var biaLastRotationRequest = 0;
function biaRequestMapRotation(force) {
  var now = Date.now();
  if (!force && now - biaLastRotationRequest < 5000) return;
  biaLastRotationRequest = now;
  try {
    WebUI.Call("DispatchEvent", "WebUI:BiaGetMapRotation");
  } catch (e) {}
}

/* --- tab / admin-only visibility (single owner of these display values) --- */
function biaCanSeeSetup() {
  return isOwner === true || canAlterServerSettings === true || canEditMapList === true;
}
function biaEnforceTabs() {
  var setup = biaCanSeeSetup();
  var mapAdmin = biaIsMapAdmin();
  var ssTab = biaById("serverSetupTab");
  if (ssTab) ssTab.style.display = setup ? "flex" : "none";
  var ssBtn = biaById("serverSetup");
  if (ssBtn) ssBtn.style.display = setup ? "flex" : "none";
  var ssPanel = biaById("serverSetupSettings");
  if (!setup && ssPanel && ssPanel.style.display === "flex") ssPanel.style.display = "none";
  var rotAllowed = BIA_ROTATION_TAB_FOR_ALL || mapAdmin;
  var mrTab = biaById("mapRotationTab");
  if (mrTab) mrTab.style.display = rotAllowed ? "flex" : "none";
  var mrBtn = biaById("mapRotationSetup");
  if (mrBtn) mrBtn.style.display = rotAllowed ? "flex" : "none";
  var only = document.getElementsByClassName("biaAdminOnly");
  for (var i = 0; i < only.length; i++) {
    only[i].style.display = mapAdmin ? "flex" : "none";
  }
  var cv = biaById("biaCancelVoteBtn");
  if (cv) cv.style.display = biaMapVoteActive ? "flex" : "none";
  try {
    biaApplyStatsView();
    biaEnsureKitToggle();
  } catch (e) {}
  biaI18nSoon();
}
/* Pages, popups and lists call this after writing English text. When a root is
   passed the subtree is translated immediately (same task, before the engine
   paints), so nothing is ever shown in English. The no-root callers are the
   scoreboard refresh path: those are coalesced into one 60ms pass over the
   whole document instead of a full tree walk per refresh. */
/* Scoreboard updates are frequent (join/leave/refresh, several a second on a
   full server) and their cells are names and numbers: keep those coalesced. */
function biaI18nIsScoreboard(root) {
  var n = root;
  while (n) {
    if (n.id === "tables") return true;
    n = n.parentNode;
  }
  return false;
}
var biaI18nTimer = null;
function biaI18nSoon(root) {
  if (!biaPrefs.lang || biaPrefs.lang === "en") return;
  /* A root was passed: translate that subtree right now, in the same task, so
     it is never painted in English. The 60ms delay below is only for the
     scoreboard refresh path, which has no single root. */
  if (root) {
    /* The scoreboard only holds player names and numbers: translating it was a
       full tree walk every refresh for nothing. Skip it. */
    if (biaI18nIsScoreboard(root)) return;
    try {
      biaI18nApply(root);
    } catch (e) {}
    return;
  }
  if (biaI18nTimer) return;
  biaI18nTimer = setTimeout(function () {
    biaI18nTimer = null;
    try {
      biaI18nApply(document.body);
    } catch (e) {}
  }, 60);
}


/* --- admin log (Manage Lists -> Admin Log) -------------------------------- */
var biaAdminLog = [];
function getAdminLog(args) {
  if (typeof args === "string") {
    try {
      args = JSON.parse(args);
    } catch (e) {
      args = [];
    }
  }
  biaAdminLog = args || [];
  if (biaListMode === "log") biaRenderList();
}

/* --- boot: ask client Lua for saved prefs + fresh rotation ------------------ */
(function biaBoot() {
  function run() {
    try {
      WebUI.Call("DispatchEvent", "WebUI:BiaGetUiPrefs");
    } catch (e) {}
    try {
      WebUI.Call("DispatchEvent", "WebUI:BiaKeyboard", "0");
    } catch (e) {}
    biaRequestMapRotation(true);
  }
  if (document.readyState === "complete" || document.readyState === "interactive") {
    setTimeout(run, 800);
  } else {
    document.addEventListener("DOMContentLoaded", function () {
      setTimeout(run, 800);
    });
  }
})();

/* --- size the scrolling lists to the screen --------------------------------
   Shows as many rows as fit (up to 20 map rows / 20 queue rows) at the
   current resolution + UI zoom, instead of a fixed 252px (= 9 rows) box. */
function biaFitOne(el, maxPx, reservePx) {
  if (!el || el.offsetParent === null || !el.offsetHeight) return;
  var r = el.getBoundingClientRect();
  var s = r.height / el.offsetHeight;
  if (!s || s < 0.05) s = 1;
  var vh = window.innerHeight || 1080;
  var avail = (vh - r.top - vh * 0.03) / s - (reservePx || 0);
  el.style.maxHeight = Math.round(biaClamp(avail, 112, maxPx)) + "px";
}
function biaFitScrollLists() {
  var rs = biaById("mapRotationSettings");
  if (!rs || rs.style.display !== "flex") return;
  biaFitOne(biaById("mapRotationConfiguration"), 560, 0);
  var panel = biaById("mapQueuePanel");
  var reserve = 0;
  if (panel && panel.parentNode) {
    var sib = panel.nextSibling;
    while (sib) {
      if (sib.nodeType === 1 && sib.offsetHeight) reserve += sib.offsetHeight + 4;
      sib = sib.nextSibling;
    }
  }
  biaFitOne(biaById("mapQueueList"), 600, reserve);
  biaRefreshAllHints();
}


function biaKillTip() {
  biaHoldStop();
  if (biaTipTimer) {
    clearTimeout(biaTipTimer);
    biaTipTimer = null;
  }
  biaHideTip();
}

/* Read a state word ("Yes" / "No" / "On" / "Off" / "Normal" / ...) from an
   element whose visible text has been translated. biaI18nNode records the
   English source on each text node as node._biaEn, so comparisons in the
   Apply / Reset / switch handlers keep working after translation. */

/* Walk the DOM once, translating text + placeholder/data-tip in place.
   Each node remembers its English source, so switching language (or back to
   English) is exact, and text the app rewrites later is picked up again. */

/* Safety net for the small dynamic popups only. */
setInterval(function () {
  if (!biaPrefs || !biaPrefs.lang || biaPrefs.lang === "en") return;
  var vp = biaById("votepopup");
  var pop = biaById("popup");
  if (vp && vp.classList.contains("shown")) biaI18nNode(vp);
  if (pop && pop.style.display && pop.style.display !== "none") biaI18nNode(pop);
  var lists = biaById("biaListPanel");
  if (lists && lists.classList.contains("open")) biaI18nNode(lists);
}, 800);

/* Region v3.3: admin log categories, grouped rendering and the Clear log
   button */

function biaIsAnyAdmin() {
  return isOwner === true || admin === true || biaIsMapAdmin() || canAlterServerSettings === true;
}

function biaClearAdminLog() {
  var b = biaById("biaClearLogBtn");
  if (!biaClearArmed) {
    if (b) b.textContent = biaT("Click again to clear");
    if (b) b.classList.add("biaDanger");
    biaClearArmed = setTimeout(function () {
      biaClearArmed = null;
      var bb = biaById("biaClearLogBtn");
      if (bb) {
        bb.textContent = biaT("Clear log");
        bb.classList.remove("biaDanger");
      }
    }, 3000);
    return;
  }
  clearTimeout(biaClearArmed);
  biaClearArmed = null;
  WebUI.Call("DispatchEvent", "WebUI:BiaClearAdminLog");
}

function biaLogCat(text) {
  for (var i = 0; i < BIA_LOG_CATS.length; i++) {
    if (BIA_LOG_CATS[i].rx.test(text)) return BIA_LOG_CATS[i];
  }
  return { id: "other", label: "Other changes" };
}

/* --- per-category controls on the group row: Clear + On/Off -----------------
   Off = the server stops recording that category (stored in mod.db). */
var biaLogCatOff = {};
var biaLogCatArmed = {};
function biaSetLogCats(p) {
  if (typeof p === "string") {
    try {
      p = JSON.parse(p);
    } catch (e) {
      return;
    }
  }
  biaLogCatOff = (p && p.off) || {};
  if (biaListMode === "log") biaRenderLogList();
}
function biaLogCatCtlHtml(id) {
  var cat = null;
  for (var i = 0; i < BIA_LOG_CATS.length; i++) if (BIA_LOG_CATS[i].id === id) cat = BIA_LOG_CATS[i];
  if (!cat || !cat.ctl) return "";
  var off = biaLogCatOff[id] === true;
  return (
    '<div class="biaLogCatCtl">' +
    '<div class="biaLogCatBtn biaTipBtn' + (biaLogCatArmed[id] ? " biaDanger" : "") + '" data-tip="' +
    biaT("Delete the entries of this category only") + '" onclick="biaLogCatClear(event, \'' + id + '\')">' +
    biaT(biaLogCatArmed[id] ? "Sure?" : "Clear") + "</div>" +
    '<div class="biaLogCatBtn biaTipBtn' + (off ? "" : " active") + '" data-tip="' +
    biaT("Record this category in the admin log") + '" onclick="biaLogCatSet(event, \'' + id + '\', true)">' + biaT("On") + "</div>" +
    '<div class="biaLogCatBtn biaTipBtn' + (off ? " active" : "") + '" data-tip="' +
    biaT("Stop recording this category") + '" onclick="biaLogCatSet(event, \'' + id + '\', false)">' + biaT("Off") + "</div>" +
    "</div>"
  );
}
function biaLogCatClear(ev, id) {
  if (ev && ev.stopPropagation) ev.stopPropagation();
  if (!biaLogCatArmed[id]) {
    biaLogCatArmed[id] = setTimeout(function () {
      biaLogCatArmed[id] = null;
      if (biaListMode === "log") biaRenderLogList();
    }, 3000);
    biaRenderLogList();
    return;
  }
  clearTimeout(biaLogCatArmed[id]);
  biaLogCatArmed[id] = null;
  WebUI.Call("DispatchEvent", "WebUI:BiaClearLogCat", JSON.stringify(id));
}
function biaLogCatSet(ev, id, on) {
  if (ev && ev.stopPropagation) ev.stopPropagation();
  biaLogCatOff[id] = !on;
  biaRenderLogList();
  WebUI.Call("DispatchEvent", "WebUI:BiaSetLogCat", JSON.stringify({ cat: id, on: on === true }));
}

function biaLogRowHtml(e, cls) {
  return (
    '<div class="biaListRow biaLogRow' + (cls ? " " + cls : "") + '">' +
    '<div class="biaLogTime">' + biaEsc(e.t || "") + "</div>" +
    '<div class="biaLogText">' + biaEsc(e.text || "") + "</div>" +
    "</div>"
  );
}

function biaLogHtml(entries) {
  var main = [];
  var groups = {};
  var order = [];
  for (var i = 0; i < entries.length; i++) {
    var e = entries[i] || {};
    var cat = biaLogCat(String(e.text || ""));
    if (cat.main) {
      main.push(biaLogRowHtml(e, cat.id === "danger" ? "biaLogDanger" : ""));
    } else {
      if (!groups[cat.id]) {
        groups[cat.id] = { label: cat.label, rows: [], last: e.t || "" };
        order.push(cat.id);
      }
      groups[cat.id].rows.push(biaLogRowHtml(e, "biaLogSub"));
    }
  }
  // a switched-off category keeps its row (count 0) so it can be switched on again
  for (var c = 0; c < BIA_LOG_CATS.length; c++) {
    var cc = BIA_LOG_CATS[c];
    if (cc.ctl && biaLogCatOff[cc.id] && !groups[cc.id]) {
      groups[cc.id] = { label: cc.label, rows: [], last: "" };
      order.push(cc.id);
    }
  }
  var html = "";
  for (var g = 0; g < order.length; g++) {
    var id = order[g];
    var grp = groups[id];
    var open = biaLogOpen[id] === true;
    html +=
      '<div class="biaLogGroup' + (open ? " open" : "") + '" onclick="biaToggleLogGroup(\'' + id + '\')">' +
      '<div class="biaLogCaret"></div>' +
      '<div class="biaLogGroupName">' + biaT(grp.label) + "</div>" +
      '<div class="biaLogGroupCount">' + grp.rows.length + "</div>" +
      '<div class="biaLogGroupLast">' + biaEsc(grp.last) + "</div>" +
      biaLogCatCtlHtml(id) +
      "</div>" +
      (open ? '<div class="biaLogGroupBody">' + grp.rows.join("") + "</div>" : "");
  }
  if (main.length) {
    html += main.join("");
  } else if (order.length) {
    html += '<div class="biaListEmpty">' + biaT("No kicks, bans or player actions logged.") + "</div>";
  }
  return html;
}

function biaToggleLogGroup(id) {
  biaLogOpen[id] = !biaLogOpen[id];
  var body = biaById("biaListBody");
  var st = body ? body.scrollTop : 0;
  biaRenderList();
  if (body) body.scrollTop = st;
}

function biaMountLogTools() {
  var body = biaById("biaListBody");
  if (!body || biaById("biaLogTools")) return;
  var tools = document.createElement("div");
  tools.id = "biaLogTools";
  tools.className = "biaLogTools";
  tools.innerHTML =
    '<div class="biaListBtn biaTipBtn" id="biaClearLogBtn" data-tip="Delete every admin log entry (needs Can Edit Rights or server owner)" onclick="biaClearAdminLog()">' + biaT("Clear log") + "</div>" +
    '<div class="biaLogNote">' + biaT("Auto-clean: entries 6+ days old are removed every 6 days; the last 3 days are always kept.") + "</div>";
  body.parentNode.insertBefore(tools, body);
  try {
    biaBindTooltips(tools);
  } catch (e) {}
}
/* Endregion */
