/* ==========================================================================
   Kill announcements - Extra plugins page, second tab.

   Server side is BiaKills.lua. Two independent directions:

   1. settings (admin only)
      WebUI:BiaGetKillSettings   -> NetEvents BiaGetKillSettings  -> BiaKillSettings
      WebUI:BiaSetKillsEnabled   -> master switch (mod.db: kills_enabled)
      WebUI:BiaSetKillValue      -> { key, value } one row
      WebUI:BiaResetKillSettings -> back to the defaults
      The server answers every change with a fresh BiaKillSettings payload.

   2. the announcements themselves
      server broadcasts BiaKillFeed { kind, killer, victim, n, big }
      -> biaKillFeed(p), drawn in this player's language  cc:hud-not-chat
   ========================================================================== */
var biaKillData = null;
var biaKillTimers = {};

/* label + control type; bounds/defaults come from the server payload */
var BIA_KILL_ROWS = [
  { key: "first_blood", kind: "bool", label: "First blood" },
  { key: "kill_streak_start", kind: "num", label: "Kill streak start" },
  { key: "kill_streak_interval", kind: "num", label: "Kill streak interval" },
  { key: "kill_streak_end", kind: "num", label: "End kill streak at" },
  { key: "death_streak_start", kind: "num", label: "Death streak start" },
  { key: "death_streak_interval", kind: "num", label: "Death streak interval" },
  { key: "death_streak_end", kind: "num", label: "End death streak at" },
  { key: "multikill_window", kind: "num", label: "Multikill window (seconds)" },
  { key: "bots", kind: "bool", label: "Announce kills on bots" },
  { key: "special", kind: "bool", label: "Special kills" },
  { key: "headshot", kind: "bool", label: "Headshots" },
  { key: "rate_limit", kind: "num", label: "Announce rate limit (seconds)" }
];

/* Called by the plugin tab switcher */
function biaKillPageOpen() {
  if (biaKillData) biaRenderKillPage();
  try {
    WebUI.Call("DispatchEvent", "WebUI:BiaGetKillSettings");
  } catch (e) {}
}

function biaKillValue(key) {
  if (!biaKillData || !biaKillData.rows) return null;
  for (var i = 0; i < biaKillData.rows.length; i++) {
    if (biaKillData.rows[i].key === key) return biaKillData.rows[i];
  }
  return null;
}

function biaKillNumText(v) {
  var n = parseFloat(v);
  if (isNaN(n)) n = 0;
  return String(Math.round(n * 10) / 10);
}

/* Called from the server bridge (BiaKillSettings -> biaSetKillSettings) */
function biaSetKillSettings(p) {
  if (typeof p === "string") {
    try {
      p = JSON.parse(p);
    } catch (e) {
      return;
    }
  }
  if (!p || !p.rows) return;
  biaKillData = p;
  biaRenderKillPage();
}

function biaRenderKillPage() {
  if (!biaKillData) return;

  var box = biaById("biaKillsEnabled");
  if (box) {
    if (biaKillData.enabled) box.classList.add("checked");
    else box.classList.remove("checked");
  }
  var state = biaById("biaKillsState");
  if (state) state.innerHTML = biaKillData.enabled ? biaT("On") : biaT("Off");

  biaRenderBigBanner();

  var rows = biaById("biaKillRows");
  if (!rows) return;

  /* Update the existing rows in place. Rebuilding them on every server answer
     replaced the element under the cursor, which made clicks feel unreliable. */
  if (rows.childNodes.length === BIA_KILL_ROWS.length) {
    for (var i = 0; i < BIA_KILL_ROWS.length; i++) biaKillSyncRow(BIA_KILL_ROWS[i]);
    return;
  }

  rows.innerHTML = "";
  for (var j = 0; j < BIA_KILL_ROWS.length; j++) {
    rows.appendChild(biaKillRowEl(BIA_KILL_ROWS[j]));
  }
  biaI18nSoon(rows);
}

function biaKillSyncRow(cfg) {
  var rec = biaKillValue(cfg.key);
  if (!rec) return;

  /* language may have changed while the page was built */
  var label = biaById("biaKillLabel_" + cfg.key);
  if (label) label.textContent = biaT(cfg.label);

  if (cfg.kind === "bool") {
    var el = biaById("biaKillVal_" + cfg.key);
    if (el) el.innerHTML = biaT(rec.value ? "On" : "Off");
  } else {
    var input = biaById("biaKillInput_" + cfg.key);
    if (input && document.activeElement !== input) {
      input.value = biaKillNumText(rec.value);
    }
  }
}

/* Same row markup as the ticket page, so both tabs look identical: the middle
   slot is always 175px wide, which keeps the chevrons in the same place on
   number rows and on On/Off rows. */
function biaKillRowEl(cfg) {
  var rec = biaKillValue(cfg.key);
  var value = rec ? rec.value : 0;

  var row = document.createElement("div");
  row.className = "biaTicketRow";

  var name = document.createElement("div");
  name.className = "biaTicketName";
  var label = document.createElement("p");
  label.id = "biaKillLabel_" + cfg.key;
  label.textContent = biaT(cfg.label);
  name.appendChild(label);

  var right = document.createElement("div");
  right.className = "biaTicketRight";
  var line = document.createElement("p");

  var minus = document.createElement("i");
  minus.className = "arrow left";
  var plus = document.createElement("i");
  plus.className = "arrow right";

  var val = document.createElement("span");
  val.className = "biaTicketVal";

  if (cfg.kind === "bool") {
    /* a switch has two states, not a left and a right value: every control
       (both chevrons and the text itself) toggles it, like the other switch
       rows of the mod */
    var doToggle = function () {
      biaKillToggle(cfg.key);
    };
    val.id = "biaKillVal_" + cfg.key;
    val.textContent = value ? biaT("On") : biaT("Off");
    val.onclick = doToggle;
    minus.onclick = doToggle;
    plus.onclick = doToggle;
  } else {
    var input = document.createElement("input");
    input.type = "text";
    input.className = "biaTicketInput";
    input.id = "biaKillInput_" + cfg.key;
    input.value = biaKillNumText(value);
    input.onchange = function () {
      biaKillSetNum(cfg.key, input.value);
    };
    input.onblur = function () {
      biaKillSetNum(cfg.key, input.value);
    };
    val.appendChild(input);
    minus.onclick = function () {
      biaKillStep(cfg.key, -1);
    };
    plus.onclick = function () {
      biaKillStep(cfg.key, 1);
    };
  }

  line.appendChild(minus);
  line.appendChild(val);
  line.appendChild(plus);
  right.appendChild(line);
  row.appendChild(name);
  row.appendChild(right);
  return row;
}

function biaKillSend(key, value) {
  if (biaKillTimers[key]) clearTimeout(biaKillTimers[key]);
  biaKillTimers[key] = setTimeout(function () {
    biaKillTimers[key] = null;
    try {
      WebUI.Call("DispatchEvent", "WebUI:BiaSetKillValue",
        JSON.stringify({ key: key, value: value }));
    } catch (e) {}
  }, 350);
}

function biaKillClamp(rec, v) {
  var n = parseFloat(v);
  if (isNaN(n)) n = rec && rec.def != null ? rec.def : 0;
  if (rec) {
    if (rec.min != null && n < rec.min) n = rec.min;
    if (rec.max != null && n > rec.max) n = rec.max;
  }
  return Math.round(n * 10) / 10;
}

function biaKillSetBool(key, on) {
  var rec = biaKillValue(key);
  if (rec) rec.value = on ? 1 : 0;
  var el = biaById("biaKillVal_" + key);
  if (el) el.innerHTML = biaT(on ? "On" : "Off");
  biaKillSend(key, on ? 1 : 0);
}

function biaKillToggle(key) {
  var rec = biaKillValue(key);
  if (!rec) return;
  biaKillSetBool(key, !rec.value);
}

/* Big banner section: sets HOW first blood and big streaks are drawn. */
function biaRenderBigBanner() {
  var rec = biaKillValue("big");
  var on = rec && rec.value ? true : false;
  var box = biaById("biaBigEnabled");
  if (box) {
    if (on) box.classList.add("checked");
    else box.classList.remove("checked");
  }
  var state = biaById("biaBigState");
  if (state) state.innerHTML = biaT(on ? "On" : "Off");
}

function biaToggleBigBanner(el) {
  var on = !el.classList.contains("checked");
  if (on) el.classList.add("checked");
  else el.classList.remove("checked");
  var state = biaById("biaBigState");
  if (state) state.innerHTML = biaT(on ? "On" : "Off");
  var rec = biaKillValue("big");
  if (rec) rec.value = on ? 1 : 0;
  try {
    WebUI.Call("DispatchEvent", "WebUI:BiaSetKillValue",
      JSON.stringify({ key: "big", value: on ? 1 : 0 }));
  } catch (e) {}
  biaI18nSoon(biaById("biaBroadcastSettings"));
}

function biaKillStep(key, dir) {
  var rec = biaKillValue(key);
  if (!rec) return;
  var step = rec.step != null ? rec.step : 1;
  var v = biaKillClamp(rec, parseFloat(rec.value) + dir * step);
  rec.value = v;
  var input = biaById("biaKillInput_" + key);
  if (input) input.value = biaKillNumText(v);
  biaKillSend(key, v);
}

function biaKillSetNum(key, raw) {
  var rec = biaKillValue(key);
  if (!rec) return;
  var v = biaKillClamp(rec, raw);
  rec.value = v;
  var input = biaById("biaKillInput_" + key);
  if (input) input.value = biaKillNumText(v);
  biaKillSend(key, v);
}

function biaToggleKillsEnabled(el) {
  if (!biaKillData) return;
  var on = !el.classList.contains("checked");
  if (on) el.classList.add("checked");
  else el.classList.remove("checked");
  biaKillData.enabled = on ? 1 : 0;
  var state = biaById("biaKillsState");
  if (state) state.innerHTML = biaT(on ? "On" : "Off");
  try {
    WebUI.Call("DispatchEvent", "WebUI:BiaSetKillsEnabled", JSON.stringify(on));
  } catch (e) {}
  biaI18nSoon(biaById("biaKillSettings"));
}

function biaKillsReset() {
  try {
    WebUI.Call("DispatchEvent", "WebUI:BiaResetKillSettings");
  } catch (e) {}
}

/* ==========================================================================
   The announcements themselves (HUD lines, rendered in this player's language)
   ========================================================================== */

var BIA_KILL_MSG = {
  en: window.BIA_KILL_MSG_EN,
  zh: window.BIA_KILL_MSG_ZH,
  ru: window.BIA_KILL_MSG_RU,
  uk: window.BIA_KILL_MSG_UK,
  ja: window.BIA_KILL_MSG_JA
};

function biaKillMsgTable() {
  var lang = (typeof biaPrefs !== "undefined" && biaPrefs.lang) || "en";
  var t = BIA_KILL_MSG[lang] || null;
  if (!t) t = BIA_KILL_MSG.en || null;
  return t || {};
}

function biaKillFormatText(p) {
  var t = biaKillMsgTable();
  var text = "";

  if (p.kind === "multikill") {
    var mk = t.multikill || {};
    text = mk[p.n] || t.multikill_more || "";
  } else {
    text = t[p.kind] || "";
  }

  if (!text) text = String(p.kind || "");

  return text
    .replace(/%killer%/g, p.killer || "?")
    .replace(/%victim%/g, p.victim || "?")
    .replace(/%name%/g, p.name || p.killer || p.victim || "?")
    .replace(/%n%/g, String(p.n || 0));
}

var biaKillFeedTimer = null;

function biaKillFeed(p) {
  if (typeof p === "string") {
    try {
      p = JSON.parse(p);
    } catch (e) {
      return;
    }
  }
  if (!p || !p.kind) return;

  var text = biaKillFormatText(p);

  if (!text) return;

  if (p.big) {
    try {
      biaBigYell({ text: text, seconds: 3 });
    } catch (e) {}
    return;
  }

  var feed = biaById("biaKillFeed");

  if (!feed) {
    feed = document.createElement("div");
    feed.id = "biaKillFeed";
    document.body.appendChild(feed);
  }

  var line = document.createElement("div");
  line.className = "biaSayLine";
  line.textContent = text;
  feed.appendChild(line);

  biaKillPlace(feed);

  while (feed.children.length > 6) feed.removeChild(feed.firstChild);
  setTimeout(function () {
    if (line.parentNode) line.parentNode.removeChild(line);
  }, 8000);
}

/* body is transform-scaled, so convert screen pixels to body-local pixels */
function biaKillPlace(feed) {
  var body = document.body;
  if (!body) return;
  var br = body.getBoundingClientRect();
  var s = br.width / (body.offsetWidth || 1074);
  if (!s || s < 0.05) s = 1;
  var vw = window.innerWidth || 1920;
  var vh = window.innerHeight || 1080;
  feed.style.position = "absolute";
  feed.style.left = (vw * 0.015 - br.left) / s + "px";
  feed.style.top = (vh * 0.38 - br.top) / s + "px";
  feed.style.width = (vw * 0.4) / s + "px";
  feed.style.fontSize = (vh * 0.022) / s + "px";
  feed.style.lineHeight = (vh * 0.022 * 1.3) / s + "px";
}