/* ==========================================================================
   Welcome / leave notices + rotating announcements - Extra plugins, third tab.

   Server side is BiaWelcome.lua:
     WebUI:BiaGetWelcomeSettings -> NetEvents BiaGetWelcomeSettings -> BiaWelcomeSettings
     WebUI:BiaSetWelcomeEnabled  -> master switch (mod.db: welcome_enabled)
     WebUI:BiaSetWelcomeValue    -> { key, value } one row
     BiaWelcomeFeed              -> biaWelcomeFeed(p) one notice:
                                    { kind: welcome|join|leave|announce, name, n, general }
   Drawn in each player's own language, never in the game chat  cc:hud-not-chat
   ========================================================================== */
var biaWelcomeData = null;
var biaWelcomeTimers = {};

var BIA_WELCOME_ROWS = [
  { key: "join", kind: "bool", label: "Welcome screen" },
  { key: "leave", kind: "bool", label: "Leave notices" },
  { key: "rotating", kind: "bool", label: "Rotating announcements", tip: "General lines only; feature tips are set per player" },
  { key: "interval", kind: "num", label: "Announcement interval (seconds)" }
];

function biaWelcomePageOpen() {
  if (biaWelcomeData) biaRenderWelcomePage();
  try {
    WebUI.Call("DispatchEvent", "WebUI:BiaGetWelcomeSettings");
  } catch (e) {}
}

function biaWelcomeValue(key) {
  if (!biaWelcomeData || !biaWelcomeData.rows) return null;
  for (var i = 0; i < biaWelcomeData.rows.length; i++) {
    if (biaWelcomeData.rows[i].key === key) return biaWelcomeData.rows[i];
  }
  return null;
}

function biaWelcomeNumText(v) {
  var n = parseFloat(v);
  if (isNaN(n)) n = 0;
  return String(Math.round(n));
}

/* Called from the server bridge (BiaWelcomeSettings -> biaSetWelcomeSettings) */
function biaSetWelcomeSettings(p) {
  if (typeof p === "string") {
    try {
      p = JSON.parse(p);
    } catch (e) {
      return;
    }
  }
  if (!p || !p.rows) return;
  biaWelcomeData = p;
  biaRenderWelcomePage();
}

function biaRenderWelcomePage() {
  if (!biaWelcomeData) return;

  var box = biaById("biaWelcomeEnabled");
  if (box) {
    if (biaWelcomeData.enabled) box.classList.add("checked");
    else box.classList.remove("checked");
  }
  var state = biaById("biaWelcomeState");
  if (state) state.innerHTML = biaWelcomeData.enabled ? biaT("On") : biaT("Off");

  var rows = biaById("biaWelcomeRows");
  if (!rows) return;

  if (rows.childNodes.length === BIA_WELCOME_ROWS.length) {
    for (var i = 0; i < BIA_WELCOME_ROWS.length; i++) biaWelcomeSyncRow(BIA_WELCOME_ROWS[i]);
    return;
  }

  rows.innerHTML = "";
  for (var j = 0; j < BIA_WELCOME_ROWS.length; j++) {
    rows.appendChild(biaWelcomeRowEl(BIA_WELCOME_ROWS[j]));
  }
  biaI18nSoon(rows);
  try {
    biaBindTooltips(rows);
  } catch (e) {}
}

function biaWelcomeSyncRow(cfg) {
  var rec = biaWelcomeValue(cfg.key);
  if (!rec) return;

  var label = biaById("biaWelcomeLabel_" + cfg.key);
  if (label) label.textContent = biaT(cfg.label);

  if (cfg.kind === "bool") {
    var el = biaById("biaWelcomeVal_" + cfg.key);
    if (el) el.innerHTML = biaT(rec.value ? "On" : "Off");
  } else {
    var input = biaById("biaWelcomeInput_" + cfg.key);
    if (input && document.activeElement !== input) {
      input.value = biaWelcomeNumText(rec.value);
    }
  }
}

function biaWelcomeRowEl(cfg) {
  var rec = biaWelcomeValue(cfg.key);
  var value = rec ? rec.value : 0;

  var row = document.createElement("div");
  row.className = "biaTicketRow";

  var name = document.createElement("div");
  name.className = "biaTicketName";
  var label = document.createElement("p");
  label.id = "biaWelcomeLabel_" + cfg.key;
  label.textContent = biaT(cfg.label);
  if (cfg.tip) {
    label.className = "biaTipBtn";
    label.setAttribute("data-tip", biaT(cfg.tip));
  }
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
    var doToggle = function () {
      biaWelcomeToggle(cfg.key);
    };
    val.id = "biaWelcomeVal_" + cfg.key;
    val.textContent = value ? biaT("On") : biaT("Off");
    val.onclick = doToggle;
    minus.onclick = doToggle;
    plus.onclick = doToggle;
  } else {
    var input = document.createElement("input");
    input.type = "text";
    input.className = "biaTicketInput";
    input.id = "biaWelcomeInput_" + cfg.key;
    input.value = biaWelcomeNumText(value);
    input.onchange = function () {
      biaWelcomeSetNum(cfg.key, input.value);
    };
    input.onblur = function () {
      biaWelcomeSetNum(cfg.key, input.value);
    };
    val.appendChild(input);
    minus.onclick = function () {
      biaWelcomeStep(cfg.key, -1);
    };
    plus.onclick = function () {
      biaWelcomeStep(cfg.key, 1);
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

function biaWelcomeSend(key, value) {
  if (biaWelcomeTimers[key]) clearTimeout(biaWelcomeTimers[key]);
  biaWelcomeTimers[key] = setTimeout(function () {
    biaWelcomeTimers[key] = null;
    try {
      WebUI.Call("DispatchEvent", "WebUI:BiaSetWelcomeValue",
        JSON.stringify({ key: key, value: value }));
    } catch (e) {}
  }, 350);
}

function biaWelcomeClamp(rec, v) {
  var n = parseFloat(v);
  if (isNaN(n)) n = rec && rec.def != null ? rec.def : 0;
  if (rec) {
    if (rec.min != null && n < rec.min) n = rec.min;
    if (rec.max != null && n > rec.max) n = rec.max;
  }
  if (rec && rec.step != null && rec.step < 1) {
    n = Math.floor(n / rec.step + 0.5) * rec.step;
  }
  return Math.round(n);
}

function biaWelcomeSetBool(key, on) {
  var rec = biaWelcomeValue(key);
  if (rec) rec.value = on ? 1 : 0;
  var el = biaById("biaWelcomeVal_" + key);
  if (el) el.innerHTML = biaT(on ? "On" : "Off");
  biaWelcomeSend(key, on ? 1 : 0);
}

function biaWelcomeToggle(key) {
  var rec = biaWelcomeValue(key);
  if (!rec) return;
  biaWelcomeSetBool(key, !rec.value);
}

function biaWelcomeStep(key, dir) {
  var rec = biaWelcomeValue(key);
  if (!rec) return;
  var step = rec.step != null ? rec.step : 1;
  var v = biaWelcomeClamp(rec, parseFloat(rec.value) + dir * step);
  rec.value = v;
  var input = biaById("biaWelcomeInput_" + key);
  if (input) input.value = biaWelcomeNumText(v);
  biaWelcomeSend(key, v);
}

function biaWelcomeSetNum(key, raw) {
  var rec = biaWelcomeValue(key);
  if (!rec) return;
  var v = biaWelcomeClamp(rec, raw);
  rec.value = v;
  var input = biaById("biaWelcomeInput_" + key);
  if (input) input.value = biaWelcomeNumText(v);
  biaWelcomeSend(key, v);
}

function biaToggleWelcomeEnabled(el) {
  if (!biaWelcomeData) return;
  var on = !el.classList.contains("checked");
  if (on) el.classList.add("checked");
  else el.classList.remove("checked");
  biaWelcomeData.enabled = on ? 1 : 0;
  var state = biaById("biaWelcomeState");
  if (state) state.innerHTML = biaT(on ? "On" : "Off");
  try {
    WebUI.Call("DispatchEvent", "WebUI:BiaSetWelcomeEnabled", JSON.stringify(on));
  } catch (e) {}
  biaI18nSoon(biaById("biaWelcomeSettings"));
}

function biaWelcomeReset() {
  if (!biaWelcomeData || !biaWelcomeData.rows) return;
  for (var i = 0; i < biaWelcomeData.rows.length; i++) {
    var rec = biaWelcomeData.rows[i];
    biaWelcomeSend(rec.key, rec.def);
  }
}

/* ==========================================================================
   The notices themselves (HUD lines, this player's language)
   ========================================================================== */

var BIA_WELCOME_MSG = {
  en: window.BIA_WELCOME_MSG_EN,
  zh: window.BIA_WELCOME_MSG_ZH,
  ru: window.BIA_WELCOME_MSG_RU,
  uk: window.BIA_WELCOME_MSG_UK,
  ja: window.BIA_WELCOME_MSG_JA
};

function biaWelcomeMsgTable() {
  var lang = (typeof biaPrefs !== "undefined" && biaPrefs.lang) || "en";
  var t = BIA_WELCOME_MSG[lang] || null;
  if (!t) t = BIA_WELCOME_MSG.en || null;
  return t || {};
}

function biaWelcomeFormatText(p) {
  var t = biaWelcomeMsgTable();
  var text = "";

  if (p.kind === "announce") {
    text = biaWelcomeAnnounceLine(t, p.n || 1, p.general === true, biaTipsOn());
  } else {
    text = t[p.kind] || "";
  }

  text = String(text).replace(/%name%/g, p.name || "?");
  /* long tips wrap: CJK needs zero-width spaces as break points (same as biaT) */
  var lang = (typeof biaPrefs !== "undefined" && biaPrefs.lang) || "en";
  if (lang === "zh" || lang === "ja") {
    text = text.replace(/([\u3040-\u30FF\u4E00-\u9FFF\uFF01-\uFF60\u3001-\u3002])(?=[^\s\u200B])/g, "$1\u200B");
  }
  return text;
}

/* Both on: general lines and tips alternate; one on: that one every tick.
   Admins/owner get player + admin tips, players only player tips.  cc:tips */
function biaWelcomeIsAdmin() {
  return (typeof isOwner !== "undefined" && isOwner === true) || (typeof admin !== "undefined" && admin === true);
}

function biaTipsOn() {
  return typeof biaPrefs === "undefined" || biaPrefs.tips !== false;
}

function biaWelcomeAnnounceLine(t, n, generalOn, tipsOn) {
  var general = generalOn ? t.announce || [] : [];
  var tips = tipsOn ? (t.tips || []).slice() : [];
  if (tipsOn && biaWelcomeIsAdmin()) tips = tips.concat(t.adminTips || []);
  n = Math.max(1, parseInt(n, 10) || 1);
  if (!general.length && !tips.length) return "";
  if (!tips.length) return general[(n - 1) % general.length];
  if (!general.length) return tips[(n - 1) % tips.length];
  if (n % 2 === 1) return general[((n + 1) / 2 - 1) % general.length];
  return tips[(n / 2 - 1) % tips.length];
}

function biaWelcomeFeed(p) {
  if (typeof p === "string") {
    try {
      p = JSON.parse(p);
    } catch (e) {
      return;
    }
  }
  if (!p || !p.kind) return;

  var text = biaWelcomeFormatText(p);

  if (!text) return;

  var feed = biaById("biaWelcomeFeed");

  if (!feed) {
    feed = document.createElement("div");
    feed.id = "biaWelcomeFeed";
    document.body.appendChild(feed);
  }

  var line = document.createElement("div");
  line.className = "biaSayLine";
  line.textContent = text;
  feed.appendChild(line);

  biaWelcomePlace(feed);

  while (feed.children.length > 4) feed.removeChild(feed.firstChild);
  setTimeout(function () {
    if (line.parentNode) line.parentNode.removeChild(line);
  }, 8000);
}

/* body is transform-scaled: convert screen pixels to body-local pixels */
function biaWelcomePlace(feed) {
  var body = document.body;
  if (!body) return;
  var br = body.getBoundingClientRect();
  var s = br.width / (body.offsetWidth || 1074);
  if (!s || s < 0.05) s = 1;
  var vw = window.innerWidth || 1920;
  var vh = window.innerHeight || 1080;
  feed.style.position = "absolute";
  feed.style.left = (vw * 0.015 - br.left) / s + "px";
  feed.style.top = (vh * 0.2 - br.top) / s + "px";
  feed.style.width = (vw * 0.45) / s + "px";
  feed.style.fontSize = (vh * 0.02) / s + "px";
  feed.style.lineHeight = (vh * 0.02 * 1.3) / s + "px";
}