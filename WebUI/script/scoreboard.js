/* ==========================================================================
   Scoreboard rendering (v3)
   Each table is:  .sbTable > [.sbHead (team banner + K/D/SCORE/PING),
                               .sbBody (rows, THIS scrolls),
                               hint arrows]
   so the red/blue banners and column names never scroll away.
   Rows are buffered and written once per table per update  cc:sb-buffer
   Scroll position survives the periodic refresh.
   ========================================================================== */
var biaSbBuf = {};
var biaSbReplace = {}; // tbody that must be swapped (not appended to) on the next flush
var biaSbFlushTimer = null;
var biaSbSavedScroll = {};

function biaSbShell(n, team, tickets) {
  return (
    '<div class="sbHead" id="table' + n + 'head">' +
    '<div class="sbRow" id="firstrow">' +
    '<div class="sbCell" id="team' + n + '">' + team + "</div>" +
    '<div class="sbCell" id="tickets' + n + '">' + tickets + "</div>" +
    '<div class="sbCell" id="killsHeader' + n + '">K</div>' +
    '<div class="sbCell" id="deathsHeader' + n + '">D</div>' +
    '<div class="sbCell" id="scoreHeader' + n + '">SCORE</div>' +
    '<div class="sbCell" id="pingHeader' + n + '">PING</div>' +
    "</div></div>" +
    '<div class="sbBody" id="table' + n + 'tbody"></div>'
  );
}
/* 0.3.3 behaviour: only rebuild the table shell when it is missing (hard reset
   or first paint). */
function biaSbReset(n, team, tickets, hard) {
  var t = biaById("table" + n);
  if (!t) return;
  var id = "table" + n + "tbody";
  var head = biaById("table" + n + "head");
  var body = biaById(id);
  if (body && body.scrollTop > 0) {
    biaSbSavedScroll[id] = body.scrollTop;
  }
  biaSbBuf[id] = [];
  if (hard || !head || !body) {
    t.innerHTML = biaSbShell(n, "", tickets);
    biaSbReplace[id] = false;
  } else {
    var tk = biaById("tickets" + n);
    if (tk) tk.textContent = tickets;
    biaSbReplace[id] = true;
  }
  var tc = biaById("team" + n);
  if (tc) {
    tc._biaTeam = String(team == null ? "" : team);
    tc.textContent = biaTeamLabel(tc._biaTeam);
  }
  biaAttachHints(id, "table" + n, n % 2 === 1 ? "left" : "right");
  biaSbTranslateHead(n);
}

/* Team names always keep the server value US/RU (upstream requirement); the other header cells are still translated. */
var biaSbTeamLogKey = "";

function biaSbLogTeamLang() {
  var lang = (typeof biaPrefs !== "undefined" && biaPrefs.lang) || "en";
  if (lang === biaSbTeamLogKey) return;
  biaSbTeamLogKey = lang;
  biaLogInfo("VERIFY", "teamnames lang=" + lang + " translated=0");
}

/* Team names: the server value (US / RU) in every language except Chinese
   and Japanese, which get 美军/俄军 and 米軍/ロシア軍 from their packs. */
function biaTeamLabel(team) {
  var lang = (typeof biaPrefs !== "undefined" && biaPrefs.lang) || "en";
  if ((lang === "zh" || lang === "ja") && (team === "US" || team === "RU")) {
    var pack = BIA_LANG_MAP[lang];
    if (pack && pack.dict && pack.dict[team]) return pack.dict[team];
  }
  return team;
}
function biaSbTranslateHead(n) {
  var headEl = biaById("table" + n + "head");
  if (!headEl || typeof biaI18nNode !== "function") return;
  var tc = biaById("team" + n);
  if (tc && tc._biaTeam != null) tc.textContent = biaTeamLabel(tc._biaTeam);

  biaSbLogTeamLang();

  var row = headEl.firstChild;
  var cells = (row && row.childNodes) || [];

  for (var i = 0; i < cells.length; i++) {
    var c = cells[i];
    if (!c || c.nodeType !== 1) continue;
    if (String(c.id || "").indexOf("team") === 0) continue;
    try {
      biaI18nNode(c);
    } catch (e) {}
  }
}

function biaSbAppend(id, html) {
  /* Kit icons are always drawn (Tab and right-click menu alike). Only the
     admin policy "hide enemy kits" strips them from the enemy tables. */
  var strip = biaHideEnemyKits && id !== "table1tbody";
  biaSbLogKitState(strip);
  if (strip) {
    html = String(html).replace(/ ID_M_[A-Z_]+/g, "");
  }
  if (!biaSbBuf[id]) biaSbBuf[id] = [];
  biaSbBuf[id].push(html);
  if (biaSbFlushTimer === null) {
    biaSbFlushTimer = setTimeout(biaSbFlush, 0);
  }
}
/* ids: which tbodies to write (Body3 -> tables 1/2, Body6 -> 3/4), so a squad
   table is never emptied before its own rows have arrived. */
function biaSbFlush(ids) {
  if (!ids && biaSbFlushTimer !== null) {
    clearTimeout(biaSbFlushTimer);
    biaSbFlushTimer = null;
  }
  var list = ids || Object.keys(biaSbBuf);
  for (var i = 0; i < list.length; i++) {
    var id = list[i];
    var arr = biaSbBuf[id] || [];
    var el = biaById(id);
    if (!el) continue;
    if (biaSbReplace[id]) {
      // same element, same scroll position; content swapped in one write
      var st = el.scrollTop;
      el.innerHTML = arr.join("");
      if (st > 0) biaSbSavedScroll[id] = st;
      biaSbReplace[id] = false;
    } else if (arr.length) {
      el.innerHTML += arr.join("");
    }
    biaSbBuf[id] = [];
  }
  biaSbAfterRender(false);
}
/* Level change: the rows kept for fast Tab switching are for the old map. */
function biaDropScoreboardRows() {
  for (var n = 1; n <= 4; n++) {
    var b = biaById("table" + n + "tbody");
    if (b) b.innerHTML = "";
  }
  place1 = 0;
  place2 = 0;
  place3 = 0;
  place4 = 0;
  biaSbBuf = {};
  biaSbReplace = {};
  biaSbSavedScroll = {};
  biaSbLastSize = {};
}

/* hovered row swapped for a fresh copy when the scoreboard hides  cc:sb-hover */
var biaSbHoverRow = null;

/* player rows only: the header row (#firstrow) carries the i18n markers
   (_biaEn) that a clone would lose  cc:sb-hover */
function biaSbRowOf(el) {
  while (el && el !== document) {
    if (el.classList && el.classList.contains("sbRow")) {
      var p = el.parentNode;
      return p && p.classList && p.classList.contains("sbBody") ? el : null;
    }
    el = el.parentNode;
  }
  return null;
}

document.addEventListener(
  "mouseover",
  function (e) {
    var r = biaSbRowOf(e.target);
    if (r) biaSbHoverRow = r;
  },
  true
);

function biaSbDropHover() {
  var rows = document.getElementsByClassName("sbRow");
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].style.background) rows[i].style.background = null; // squad highlight
  }
  var r = biaSbHoverRow;
  biaSbHoverRow = null;
  if (r && r.parentNode) r.parentNode.replaceChild(r.cloneNode(true), r);
}

/* Reopening the scoreboard: the rows are already in the DOM, just show them.
   No rebuild, no i18n walk - this is what keeps fast Tab tapping smooth. */
function biaShowScoreboardFast() {
  try {
    biaKillTip();
    biaHideTicketPage();
  } catch (e) {}
  var sb = biaById("scoreboard");
  if (sb) {
    sb.style.display = "flex";
    sb.style.visibility = "visible";
    sb.style.opacity = "1";
  }
  var tb = biaById("tables");
  if (tb) {
    tb.style.display = "flex";
    tb.style.visibility = "visible";
  }
  /* the rotation stats panel belongs to the right-click menu; hide it in the Tab view */
  var rotPanel = biaById("biaRotPanel");
  if (rotPanel) rotPanel.style.display = "none";
  /* only the tables of the current mode (3/4 are squad-mode only) */
  for (var n = 1; n <= 4; n++) {
    var t = biaById("table" + n);
    if (!t) continue;
    var want = n <= 2 || biaSquadMode ? "flex" : "none";
    try {
      t.style.display = want;
    } catch (e) {}
  }
  /* recompute control positions once the Tab-view table layout has settled (the controls are hidden here, but the box must stay correct) */
  setTimeout(function () {
    try {
      if (typeof biaPlaceSbControls === "function") biaPlaceSbControls();
    } catch (e) {}
  }, 120);
}

function biaSbSizeBodies() {
  if (biaSquadMode) {
    biaSquadLayout();
    return;
  }
  for (var n = 1; n <= 4; n++) {
    var t = biaById("table" + n);
    var h = biaById("table" + n + "head");
    var b = biaById("table" + n + "tbody");
    if (!t || !h || !b) continue;
    var th = t.clientHeight;
    if (th > 60) {
      var want = Math.max(28, th - (h.offsetHeight || 30));
      if (biaSbLastSize[n] !== want) {
        b.style.height = want + "px";
        biaSbLastSize[n] = want;
      }
    }
  }
}

var biaSbLastSize = {};
function biaSbAfterRender(final) {
  /* The game scoreboard is being drawn: the plugin page must not stay on
     screen next to it (pressing Tab used to show both at once). */
  try {
    if (typeof biaHideTicketPage === "function") biaHideTicketPage();
  } catch (e) {}
  biaApplyPin();
  biaSbSizeBodies();
  for (var id in biaSbSavedScroll) {
    if (!biaSbSavedScroll.hasOwnProperty(id)) continue;
    var b = biaById(id);
    if (b) b.scrollTop = biaSbSavedScroll[id];
    if (final) delete biaSbSavedScroll[id];
  }
  biaRefreshAllHints();
}
function biaSbEmptyRows(n, count) {
  var one =
    '<div id="empty" class="sbRow"><div class="sbCell" id="place' + n + '"></div><div class="sbCell" id="name' + n +
    '"></div><div class="sbCell" id="kills' + n + '"></div><div class="sbCell" id="deaths' + n +
    '"></div><div class="sbCell" id="points' + n + '"></div><div class="sbCell" id="ping' + n + '"></div></div>';
  var s = "";
  for (var i = 0; i < count; i++) s += one;
  return s;
}

/* squad deathmatch: explicit 2x2 grid */
var biaSquadMode = false;
var BIA_SQUAD_TOP_ROWS = 6;
var BIA_SQUAD_BOTTOM_ROWS = 8;
var BIA_SQUAD_GAP = 8;
function biaSquadRowH(n) {
  var b = biaById("table" + n + "tbody");
  var r = b && b.firstElementChild;
  return (r && r.offsetHeight) || 28;
}
function biaSquadLayout() {
  var tables = biaById("tables");
  if (!tables) return;
  tables.classList.add("biaSquadMode");
  var t = [null, biaById("table1"), biaById("table2"), biaById("table3"), biaById("table4")];
  if (!t[1] || !t[2] || !t[3] || !t[4]) return;
  var rowsFor = [0, BIA_SQUAD_TOP_ROWS, BIA_SQUAD_TOP_ROWS, BIA_SQUAD_BOTTOM_ROWS, BIA_SQUAD_BOTTOM_ROWS];
  var setH = [0, 0, 0, 0, 0];
  for (var n = 1; n <= 4; n++) {
    var head = biaById("table" + n + "head");
    var body = biaById("table" + n + "tbody");
    var hh = (head && head.offsetHeight) || 30;
    var bh = rowsFor[n] * biaSquadRowH(n);
    if (body) body.style.height = bh + "px";
    setH[n] = hh + bh;
    t[n].style.height = setH[n] + "px";
    t[n].style.position = "absolute";
    t[n].style.marginTop = "0px";
  }
  var w = t[1].offsetWidth || 556;
  // offsetHeight includes the table padding; fall back to the heights we set
  var topH = Math.max(t[1].offsetHeight, t[2].offsetHeight, setH[1], setH[2]);
  var y2 = topH + BIA_SQUAD_GAP;
  t[1].style.left = "0px";
  t[1].style.top = "0px";
  t[2].style.left = w + 2 + "px";
  t[2].style.top = "0px";
  t[3].style.left = "0px";
  t[3].style.top = y2 + "px";
  t[4].style.left = w + 2 + "px";
  t[4].style.top = y2 + "px";
  tables.style.height = y2 + Math.max(t[3].offsetHeight, t[4].offsetHeight, setH[3], setH[4]) + "px";
  tables.style.marginTop = "30px";
}
function biaSquadLayoutOff() {
  biaSquadMode = false;
  var tables = biaById("tables");
  if (tables) {
    tables.classList.remove("biaSquadMode");
    tables.style.height = "";
    tables.style.marginTop = "";
  }
  for (var n = 1; n <= 4; n++) {
    var t = biaById("table" + n);
    if (!t) continue;
    t.style.position = "";
    t.style.left = "";
    t.style.top = "";
    t.style.height = "";
    t.style.marginTop = "";
    if (n > 2) t.style.display = "none";
  }
}

var biaVoteResultTimer = null;

var biaVoteNeeded = 0;

/* Region v3.3: kit icons, control placement, Round/Rotation view */

function biaSetKitPolicy(p) {
  if (typeof p === "string") {
    try {
      p = JSON.parse(p);
    } catch (e) {
      p = {};
    }
  }
  biaHideEnemyKits = !!(p && p.hide);
  var t = biaById("biaKitToggle");
  if (t) {
    // checked = icons visible
    if (biaHideEnemyKits) t.classList.remove("checked");
    else t.classList.add("checked");
  }
}

function biaEnsureKitToggle() {
  var tables = biaById("tables");
  var host = biaById("scoreboard");
  if (!tables || !host) return;
  var t = biaById("biaKitToggle");
  if (t && t.parentNode !== host) {
    t.parentNode.removeChild(t);
    t = null;
  }
  if (!t) {
    t = document.createElement("div");
    t.id = "biaKitToggle";
    t.className = "mapQueueToggle biaTipBtn" + (biaHideEnemyKits ? "" : " checked");
    t.setAttribute("data-tip", biaT("Show or hide the kit (class) icons of enemy teams/squads for everyone. Admin only."));
    t.setAttribute("onclick", "biaToggleEnemyKits()");
    t.innerHTML = '<div class="mapQueueToggleBox"></div><span id="biaKitToggleLabel">' + biaT("Enemy kit icons") + "</span>";
    host.appendChild(t);
    try {
      biaBindTooltips(t);
    } catch (e) {}
  }
  biaPlaceKitToggle();
}

function biaPlaceKitToggle() {
  biaPlaceSbControls();
}

function biaToggleEnemyKits() {
  if (!biaIsAnyAdmin()) return;
  // optimistic; the server broadcast confirms it for everyone
  biaSetKitPolicy({ hide: !biaHideEnemyKits });
  WebUI.Call("DispatchEvent", "WebUI:BiaSetEnemyKits", JSON.stringify(biaHideEnemyKits));
  WebUI.Call("DispatchEvent", "WebUI:BiaSbForce");
}

function biaPlaceSbControls() {
  var tables = biaById("tables");
  var sb = biaById("scoreboard");
  var kit = biaById("biaKitToggle");
  var view = biaById("biaViewToggle");
  var panel = biaById("biaRotPanel");
  if (!tables || !sb) return;
  var tablesOn = tables.style.display === "flex";
  var panelOn = !!(panel && panel.style.display === "flex");
  /* 0.3.3 behaviour: these two controls only show in the right-click menu, not while Tab is held */
  var menuOpen = biaSbMenuOpen();
  var showKit = !!(kit && biaIsAnyAdmin() && tablesOn && menuOpen);
  var showView = !!(view && (tablesOn || panelOn) && menuOpen);
  if (kit && !showKit) kit.style.display = "none";
  if (view && !showView) view.style.display = "none";
  if (!showKit && !showView) return;

  var box = null;
  if (tablesOn) {
    var sr = sb.getBoundingClientRect();
    var tr = tables.getBoundingClientRect();
    var s = sr.width / (sb.offsetWidth || 1);
    if (tr.width > 50 && tr.height > 20 && s > 0.05 && tr.top > sr.top) {
      box = { left: (tr.left - sr.left) / s, top: (tr.top - sr.top) / s, width: tr.width / s, height: tr.height / s };
      biaTablesBox = box;
    }
  } else {
    box = biaTablesBox; // rotation view: tables are hidden, reuse their last box
  }
  if (!box) {
    if (showKit) {
      kit.style.display = "flex";
      kit.style.visibility = "hidden";
    }
    if (showView) {
      view.style.display = "flex";
      view.style.visibility = "hidden";
    }
    if (biaPlaceTries < 20 && biaPlaceTimer === null) {
      biaPlaceTries++;
      biaPlaceTimer = setTimeout(function () {
        biaPlaceTimer = null;
        biaPlaceSbControls();
      }, 50);
    }
    return;
  }
  biaPlaceTries = 0;
  var top = Math.max(0, box.top - 26);
  /* with the menu open the controls must sit below the top tab bar, not be covered by it */
  if (menuOpen) {
    var tabsEl = biaById("headertabs");
    if (tabsEl) {
      var sr2 = sb.getBoundingClientRect();
      var tr2 = tabsEl.getBoundingClientRect();
      var s2 = sr2.width / (sb.offsetWidth || 1);
      if (s2 > 0.05) {
        var tabsBottom = (tr2.bottom - sr2.top) / s2;
        top = Math.max(top, tabsBottom + 4);
      }
    }
  }
  if (showKit) {
    kit.style.display = "flex";
    kit.style.left = Math.max(0, box.left + box.width - (kit.offsetWidth || 150)) + "px";
    kit.style.top = top + "px";
    kit.style.visibility = "visible";
  }
  if (showView) {
    view.style.display = "flex";
    view.style.left = Math.max(0, box.left) + "px";
    view.style.top = top + "px";
    view.style.visibility = "visible";
  }
  if (panelOn) {
    panel.style.left = box.left + "px";
    panel.style.top = box.top + "px";
    panel.style.width = box.width + "px";
    panel.style.height = Math.max(200, box.height) + "px";
  }
}
window.addEventListener("resize", function () {
  biaPlaceSbControls();
});

function biaEnsureViewToggle() {
  var sb = biaById("scoreboard");
  if (!sb || biaById("biaViewToggle")) return;
  var v = document.createElement("div");
  v.id = "biaViewToggle";
  v.className = "biaTipBtn";
  v.setAttribute("data-tip", biaT("This map only / totals across the whole map rotation"));
  v.innerHTML =
    '<div id="biaViewRound" class="biaSeg active" onclick="biaSetStatsView(\'round\')">' + biaT("Round") + "</div>" +
    '<div id="biaViewRot" class="biaSeg" onclick="biaSetStatsView(\'rotation\')">' + biaT("Rotation") + "</div>";
  sb.appendChild(v);
  try {
    biaBindTooltips(v);
  } catch (e) {}
}

/* rewrite scoreboard control labels after a language switch (generated in JS, the page pass skips the scoreboard) */
function biaSbTranslateControls() {
  var kit = biaById("biaKitToggle");
  if (kit) {
    kit.setAttribute("data-tip", biaT("Show or hide the kit (class) icons of enemy teams/squads for everyone. Admin only."));
    var kl = biaById("biaKitToggleLabel");
    if (kl) kl.textContent = biaT("Enemy kit icons");
  }
  var view = biaById("biaViewToggle");
  if (view) {
    view.setAttribute("data-tip", biaT("This map only / totals across the whole map rotation"));
    var rot = typeof biaStatsView !== "undefined" && biaStatsView === "rotation";
    view.innerHTML =
      '<div id="biaViewRound" class="biaSeg' + (rot ? "" : " active") + '" onclick="biaSetStatsView(\'round\')">' + biaT("Round") + "</div>" +
      '<div id="biaViewRot" class="biaSeg' + (rot ? " active" : "") + '" onclick="biaSetStatsView(\'rotation\')">' + biaT("Rotation") + "</div>";
  }
}

function biaSetStatsView(mode, quiet) {
  if (mode === "rotation" && biaStatsView !== "rotation") {
    biaRotPage = 0;
  }
  biaStatsView = mode === "rotation" ? "rotation" : "round";
  var r = biaById("biaViewRound");
  var t = biaById("biaViewRot");
  if (r) r.classList[biaStatsView === "round" ? "add" : "remove"]("active");
  if (t) t.classList[biaStatsView === "rotation" ? "add" : "remove"]("active");
  if (biaRotTimer) {
    clearInterval(biaRotTimer);
    biaRotTimer = null;
  }
  if (biaStatsView === "rotation") {
    biaRequestRotStats();
    biaRotTimer = setInterval(function () {
      var p = biaById("biaRotPanel");
      if (p && p.style.display === "flex") biaRequestRotStats();
    }, 30000);
  }
  if (!quiet) biaApplyStatsView();
}

function biaRequestRotStats() {
  try {
    WebUI.Call("DispatchEvent", "WebUI:BiaGetRotationStats");
  } catch (e) {}
}

var biaRotDirty = true;

function biaApplyStatsView() {
  biaEnsureViewToggle();
  var ht = biaById("headertabs");
  var sbTab = biaById("scoreboardTab");
  var menuOpen = !!(ht && ht.style.display === "flex");
  var onSb = !!(menuOpen && sbTab && sbTab.classList.contains("active"));
  var want = biaStatsView === "rotation" && onSb;
  var panel = biaById("biaRotPanel");
  if (want) {
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "biaRotPanel";
      panel.innerHTML = '<div id="biaRotHead"></div><div id="biaRotCols"></div><div id="biaRotBody"></div>';
      biaById("scoreboard").appendChild(panel);
      biaRotDirty = true;
    }
    if (panel.style.display !== "flex") {
      panel.style.display = "flex";
      biaRotDirty = true;
    }
    biaPlaceSbControls(); // the panel sits on the tables' box, the tables stay untouched
    if (biaRotDirty) {
      biaRotDirty = false;
      biaRenderRotStats();
    }
  } else if (panel && panel.style.display !== "none") {
    // leaving the scoreboard tab (or switching back to Round) must never leave
    // the rotation list floating on top of the map list / server setup pages
    panel.style.display = "none";
  }
  biaPlaceSbControls();
}

function biaSetRotationStats(p) {
  if (typeof p === "string") {
    try {
      p = JSON.parse(p);
    } catch (e) {
      p = null;
    }
  }
  biaRotData = p;
  biaRotDirty = true;
  biaRenderRotStats();
}

function biaRenderRotStats() {
  var panel = biaById("biaRotPanel");
  if (!panel || panel.style.display !== "flex") return;
  var head = biaById("biaRotHead");
  var cols = biaById("biaRotCols");
  var body = biaById("biaRotBody");
  var d = biaRotData || { rows: [], played: 0, length: 0 };
  var s_RowTotal = (d.rows || []).length;
  var s_Pages = s_RowTotal > 0 ? Math.ceil(s_RowTotal / BIA_ROT_PAGE_SIZE) : 1;

  if (biaRotPage > s_Pages - 1) biaRotPage = s_Pages - 1;
  if (biaRotPage < 0) biaRotPage = 0;
  head.innerHTML =
    '<div class="biaRotTitle">' + biaT("Rotation: map " + (d.played || 0) + " of " + (d.length || "?")) + "</div>" +
    '<div class="biaRotScrollBtn biaTipBtn" data-tip="' + biaT("Previous page") + '" onclick="biaRotPageBy(-1)"><div class="biaRotArrowUp"></div></div>' +
    '<div class="biaRotPage">' + (biaRotPage + 1) + " / " + s_Pages + '</div>' +
    '<div class="biaRotScrollBtn biaTipBtn" data-tip="' + biaT("Next page") + '" onclick="biaRotPageBy(1)"><div class="biaRotArrowDown"></div></div>' +
    (biaIsAnyAdmin()
      ? '<div class="biaListBtn biaTipBtn" data-tip="Start the rotation totals over (admin)" onclick="biaResetRotStats()">' + biaT("Reset totals") + "</div>"
      : "");
  cols.innerHTML =
    '<div class="biaRc biaRcPos">#</div><div class="biaRc biaRcName">' + biaT("Name") + "</div>" +
    '<div class="biaRc">' + biaT("Maps") + '</div><div class="biaRc">K</div><div class="biaRc">D</div>' +
    '<div class="biaRc">K/D</div><div class="biaRc biaRcScore">' + biaT("SCORE") + "</div>";
  var rows = d.rows || [];
  if (!rows.length) {
    body.innerHTML = '<div class="biaListEmpty">' + biaT("No stats yet.") + "</div>";
  } else {
    var html = "";
    var me = typeof localPlayer === "string" ? localPlayer : "";
    var s_From = biaRotPage * BIA_ROT_PAGE_SIZE;
    var s_To = Math.min(rows.length, s_From + BIA_ROT_PAGE_SIZE);
    for (var i = s_From; i < s_To; i++) {
      var r = rows[i];
      var kd = r.d > 0 ? (r.k / r.d).toFixed(2) : String(r.k);
      var safe = biaEsc(r.name);
      html +=
        '<div class="biaRotRow' + (i % 2 ? " biaRotAlt" : "") + (safe === me ? " biaRotMe" : "") + (r.online ? "" : " biaRotOffline") + '">' +
        '<div class="biaRc biaRcPos">' + (i + 1) + '</div><div class="biaRc biaRcName">' + safe + "</div>" +
        '<div class="biaRc">' + r.m + '</div><div class="biaRc">' + r.k + '</div><div class="biaRc">' + r.d + "</div>" +
        '<div class="biaRc">' + kd + '</div><div class="biaRc biaRcScore">' + r.s + "</div></div>";
    }
    var st = body.scrollTop;
    body.innerHTML = html;
    body.scrollTop = st;
  }
  try {
    biaBindTooltips(head);
  } catch (e) {}
  biaAttachHints("biaRotBody", "biaRotPanel", "left");
}

function biaRotPageBy(dir) {
  biaRotPage += dir;
  biaRenderRotStats();
  try {
    biaRefreshHints("biaRotBody");
  } catch (e) {}
}

function biaResetRotStats() {
  if (!biaIsAnyAdmin()) return;
  WebUI.Call("DispatchEvent", "WebUI:BiaResetRotationStats");
}
/* Endregion */

/* Region v3.3 live scoreboard while the menu is open */
var biaSbVisibleSent = null;

function biaReportSbVisible() {
  var ht = biaById("headertabs");
  var menuOpen = !!(ht && ht.style.display === "flex");
  var tab = biaById("scoreboardTab");
  var onSb = !!(tab && tab.classList.contains("active"));
  var shown = false;
  var tables = biaById("tables");
  if (tables && tables.style.display !== "none") shown = true;
  var rot = biaById("biaRotPanel");
  if (rot && rot.style.display === "flex") shown = true;
  // the rotation totals panel has its own refresh, the tables behind it need none
  var send = menuOpen && onSb && shown && biaStatsView !== "rotation" ? "1" : "0";
  if (send === biaSbVisibleSent) return;
  biaSbVisibleSent = send;
  try {
    WebUI.Call("DispatchEvent", "WebUI:BiaSbVisible", send);
  } catch (e) {}
}
/* Endregion */
