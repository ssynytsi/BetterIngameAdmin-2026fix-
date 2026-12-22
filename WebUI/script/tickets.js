/* ==========================================================================
   Ticket Values page (admin only)

   Backed by BiaTickets.lua on the server:
     WebUI:BiaGetTicketSettings  -> NetEvents BiaGetTicketSettings -> BiaTicketSettings
     WebUI:BiaSetTicketsEnabled  -> toggles the whole feature
     WebUI:BiaSetTicketPercent   -> { mode, percent }
   The server answers every change with a fresh BiaTicketSettings payload.
   ========================================================================== */
var biaTicketData = null;
var biaTicketTimers = {};
var biaTicketToastTimer = null;

/* One entry in Server Setup opens this page; it holds one tab per extra
   plugin: [Ticket Values] [Kill announcements] [Welcome]. */
function biaPluginsPage(tab) {
  /* same gate as the server (BiaTickets/BiaKills/BiaWelcome/BiaRound all
     check the map-functions right); any-admin used to open an empty page */
  if (!biaIsMapAdmin()) {
    return;
  }
  biaKbRelease();
  var others = ["serverInfo", "tables", "clientSettings", "serverSetupSettings", "managePresetsSettings", "manageModSettings"];
  for (var i = 0; i < others.length; i++) {
    var el = biaById(others[i]);
    if (el) el.style.display = "none";
  }
  var page = biaById("biaPluginSettings");
  if (!page) return;
  page.style.display = "flex";
  biaPluginsTab(tab || "tickets");
  biaI18nSoon(page);
}

/* 'tickets' | 'broadcast' - the broadcast tab holds kill, welcome and round
   sections, they are one announcement system with three parts. */
function biaPluginsTab(tab) {
  if (tab !== "broadcast") tab = "tickets";

  var t1 = biaById("biaPluginTabTickets");
  var t2 = biaById("biaPluginTabBroadcast");
  var p1 = biaById("biaTicketSettings");
  var p2 = biaById("biaBroadcastSettings");

  /* explicit class strings: classList on the tab divs behaved inconsistently
     in Gameface, which left the wrong tab highlighted */
  if (t1) t1.className = tab === "tickets" ? "headertab active" : "headertab";
  if (t2) t2.className = tab === "broadcast" ? "headertab active" : "headertab";
  if (p1) p1.style.display = tab === "tickets" ? "flex" : "none";
  if (p2) p2.style.display = tab === "broadcast" ? "flex" : "none";

  if (tab === "tickets") {
    if (biaTicketData) biaRenderTicketPage();
    try {
      WebUI.Call("DispatchEvent", "WebUI:BiaGetTicketSettings");
    } catch (e) {}
    if (p1) biaI18nSoon(p1);
  } else {
    if (typeof biaKillPageOpen === "function") biaKillPageOpen();
    if (typeof biaWelcomePageOpen === "function") biaWelcomePageOpen();
    if (typeof biaRoundPageOpen === "function") biaRoundPageOpen();
    if (p2) biaI18nSoon(p2);
  }
}

function biaHideTicketPage() {
  var page = biaById("biaPluginSettings");
  /* called on every scoreboard render: only touch the DOM when it is open */
  if (page && page.style.display !== "none") page.style.display = "none";
}

function biaTicketBack() {
  biaHideTicketPage();
  serverSetup();
}

/* Called from the server (client bridge: BiaTicketSettings -> biaSetTicketSettings) */
function biaSetTicketSettings(p) {
  if (typeof p === "string") {
    try { p = JSON.parse(p); } catch (e) { return; }
  }
  if (!p || !p.rows) return;
  biaTicketData = p;
  biaRenderTicketPage();
}

/* "On"/"Off" text next to the master switch */
function biaTicketSyncState() {
  var el = biaById("biaTicketState");
  if (!el || !biaTicketData) return;
  el.innerHTML = biaTicketData.enabled ? biaT("On") : biaT("Off");
}

/* Live counter when the server managed to read it, otherwise the stored value
   of the mode that is running right now. */
function biaTicketRunningPercent() {
  var d = biaTicketData;
  if (!d) return -1;
  if (typeof d.current === "number" && d.current >= 0) return d.current;
  var r = biaTicketFind(d.currentMode);
  return r ? r.pct : -1;
}

function biaRenderTicketPage() {
  var d = biaTicketData;
  if (!d) return;

  var box = biaById("biaTicketsEnabled");
  if (box) {
    if (d.enabled) box.classList.add("checked");
    else box.classList.remove("checked");
  }
  biaTicketSyncState();

  var status = biaById("biaTicketStatus");
  if (status) {
    var cur = biaTicketRunningPercent();
    var curTxt = cur >= 0 ? cur + "%" : "?";
    var curMode = d.currentMode ? generateModeName(d.currentMode) : "?";
    var nextMode = d.nextMode ? generateModeName(d.nextMode) : "?";
    status.innerHTML = biaT("Current") + ": " + curMode + " " + curTxt +
      " &nbsp;|&nbsp; " + biaT("Next map") + ": " + nextMode;
  }

  var rows = biaById("biaTicketRows");
  if (!rows) return;
  /* Never rebuild the list under the cursor: a server answer arrives while the
     admin is still typing in one of the fields. */
  if (biaTicketEditingRows()) {
    for (var j = 0; j < d.rows.length; j++) {
      var inp = biaById("biaTicketInput_" + d.rows[j].mode);
      if (inp && inp !== document.activeElement) inp.value = String(d.rows[j].pct);
    }
    return;
  }
  rows.innerHTML = "";
  for (var i = 0; i < d.rows.length; i++) {
    rows.appendChild(biaTicketRowEl(d.rows[i]));
  }
  biaI18nSoon(rows);
}

/* True while one of the value fields has the caret. */
function biaTicketEditingRows() {
  var a = document.activeElement;
  if (!a || !a.id) return false;
  return a.id.indexOf("biaTicketInput_") === 0;
}

/* One row: [mode name] ... [<] [value %] [>] - same markup the settings pages
   use, so it inherits their look (row gradient, chevrons, spacing). */
function biaTicketRowEl(r) {
  var row = document.createElement("div");
  row.className = "biaTicketRow";

  var name = document.createElement("div");
  name.className = "biaTicketName";
  var nameText = document.createElement("p");
  nameText.textContent = generateModeName(r.mode);
  name.appendChild(nameText);

  var right = document.createElement("div");
  right.className = "biaTicketRight";

  var line = document.createElement("p");

  var minus = document.createElement("i");
  minus.className = "arrow left";
  minus.onclick = function () { biaTicketStep(r.mode, -1); };

  var val = document.createElement("span");
  val.className = "biaTicketVal";

  var input = document.createElement("input");
  input.type = "text";
  input.className = "biaTicketInput";
  input.id = "biaTicketInput_" + r.mode;
  input.value = String(r.pct);
  input.onchange = function () { biaTicketInput(r.mode, input.value); };
  input.onblur = function () { biaTicketInput(r.mode, input.value); };

  var pct = document.createElement("span");
  pct.className = "biaTicketPct";
  pct.textContent = "%";

  val.appendChild(input);
  val.appendChild(pct);

  var plus = document.createElement("i");
  plus.className = "arrow right";
  plus.onclick = function () { biaTicketStep(r.mode, 1); };

  line.appendChild(minus);
  line.appendChild(val);
  line.appendChild(plus);
  right.appendChild(line);

  row.appendChild(name);
  row.appendChild(right);
  return row;
}

function biaTicketFind(mode) {
  if (!biaTicketData || !biaTicketData.rows) return null;
  for (var i = 0; i < biaTicketData.rows.length; i++) {
    if (biaTicketData.rows[i].mode === mode) return biaTicketData.rows[i];
  }
  return null;
}

function biaTicketStep(mode, dir) {
  var r = biaTicketFind(mode);
  if (!r) return;
  var min = biaTicketData.min || 25;
  var max = biaTicketData.max || 1000;
  var v = Math.max(min, Math.min(max, (parseInt(r.pct, 10) || 100) + dir * 5));
  r.pct = v;
  var input = biaById("biaTicketInput_" + mode);
  if (input) input.value = v;
  biaTicketSend(mode, v);
}

function biaTicketInput(mode, value) {
  var r = biaTicketFind(mode);
  if (!r) return;
  var min = biaTicketData.min || 25;
  var max = biaTicketData.max || 1000;
  var v = parseInt(value, 10);
  if (isNaN(v)) v = r.pct;
  v = Math.max(min, Math.min(max, v));
  r.pct = v;
  var input = biaById("biaTicketInput_" + mode);
  if (input) input.value = v;
  biaTicketSend(mode, v);
}

function biaTicketSend(mode, percent) {
  if (biaTicketTimers[mode]) clearTimeout(biaTicketTimers[mode]);
  biaTicketTimers[mode] = setTimeout(function () {
    biaTicketTimers[mode] = null;
    try {
      WebUI.Call("DispatchEvent", "WebUI:BiaSetTicketPercent",
        JSON.stringify({ mode: mode, percent: percent }));
    } catch (e) {}
    biaTicketToast();
  }, 350);
}

function biaToggleTicketsEnabled(el) {
  if (!biaTicketData) return;
  var on = !el.classList.contains("checked");
  if (on) el.classList.add("checked");
  else el.classList.remove("checked");
  biaTicketData.enabled = on ? 1 : 0;
  biaTicketSyncState();
  try {
    WebUI.Call("DispatchEvent", "WebUI:BiaSetTicketsEnabled", JSON.stringify(on));
  } catch (e) {}
  biaTicketToast();
}

function biaTicketsReset() {
  if (!biaTicketData || !biaTicketData.rows) return;
  for (var i = 0; i < biaTicketData.rows.length; i++) {
    var r = biaTicketData.rows[i];
    r.pct = r.def;
    var input = biaById("biaTicketInput_" + r.mode);
    if (input) input.value = r.def;
    biaTicketSend(r.mode, r.def);
  }
  biaTicketToast();
}

/* Small self-hiding notice: "Changes apply from the next round." */
function biaTicketToast() {
  var el = biaById("biaTicketToast");
  if (!el) {
    el = document.createElement("div");
    el.id = "biaTicketToast";
    document.body.appendChild(el);
  }
  el.textContent = biaT("Saved - applies from the next round");
  el.style.display = "flex";
  if (biaTicketToastTimer) clearTimeout(biaTicketToastTimer);
  biaTicketToastTimer = setTimeout(function () {
    biaTicketToastTimer = null;
    el.style.display = "none";
  }, 3000);
}



