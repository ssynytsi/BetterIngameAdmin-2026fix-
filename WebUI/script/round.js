/* ==========================================================================
   Round summary - Broadcast page, third section.

   Server side is BiaRound.lua. It collects most kills / top score / ACE squad
   at round end and broadcasts { kills, score, ace } when the next round starts:
     NetEvents BiaRoundSummary -> biaRoundSummary(p)
   Drawn in each player's own language  cc:hud-not-chat
   ========================================================================== */
var biaRoundData = null;

function biaRoundPageOpen() {
  if (biaRoundData) biaRenderRoundPage();
  try {
    WebUI.Call("DispatchEvent", "WebUI:BiaGetRoundSettings");
  } catch (e) {}
}

/* Called from the server bridge (BiaRoundSettings -> biaSetRoundSettings) */
function biaSetRoundSettings(p) {
  if (typeof p === "string") {
    try {
      p = JSON.parse(p);
    } catch (e) {
      return;
    }
  }
  if (!p) return;
  biaRoundData = p;
  biaRenderRoundPage();
}

function biaRenderRoundPage() {
  if (!biaRoundData) return;

  var box = biaById("biaRoundEnabled");
  if (box) {
    if (biaRoundData.enabled) box.classList.add("checked");
    else box.classList.remove("checked");
  }
  var state = biaById("biaRoundState");
  if (state) state.innerHTML = biaRoundData.enabled ? biaT("On") : biaT("Off");
}

function biaToggleRoundEnabled(el) {
  if (!biaRoundData) return;
  var on = !el.classList.contains("checked");
  if (on) el.classList.add("checked");
  else el.classList.remove("checked");
  biaRoundData.enabled = on ? 1 : 0;
  var state = biaById("biaRoundState");
  if (state) state.innerHTML = biaT(on ? "On" : "Off");
  try {
    WebUI.Call("DispatchEvent", "WebUI:BiaSetRoundEnabled", JSON.stringify(on));
  } catch (e) {}
  biaI18nSoon(biaById("biaBroadcastSettings"));
}

/* ==========================================================================
   The summary lines (HUD, this player's language)
   ========================================================================== */

var BIA_ROUND_MSG = {
  en: window.BIA_ROUND_MSG_EN,
  zh: window.BIA_ROUND_MSG_ZH,
  ru: window.BIA_ROUND_MSG_RU,
  uk: window.BIA_ROUND_MSG_UK,
  ja: window.BIA_ROUND_MSG_JA
};

function biaRoundMsgTable() {
  var lang = (typeof biaPrefs !== "undefined" && biaPrefs.lang) || "en";
  var t = BIA_ROUND_MSG[lang] || null;
  if (!t) t = BIA_ROUND_MSG.en || null;
  return t || {};
}

function biaRoundFill(text, p) {
  return String(text)
    .replace(/%name%/g, p.name || "?")
    .replace(/%players%/g, p.players || "?")
    .replace(/%n%/g, String(p.n == null ? 0 : p.n));
}

function biaRoundSummary(p) {
  if (typeof p === "string") {
    try {
      p = JSON.parse(p);
    } catch (e) {
      return;
    }
  }
  if (!p) return;

  var t = biaRoundMsgTable();
  var lines = [];

  if (p.kills && t.kills) {
    lines.push(biaRoundFill(t.kills, { name: p.kills.name, n: p.kills.n }));
  }
  if (p.score && t.score) {
    lines.push(biaRoundFill(t.score, { name: p.score.name, n: p.score.n }));
  }
  if (p.ace && p.ace.players && p.ace.players.length > 0 && t.ace) {
    lines.push(biaRoundFill(t.ace, { players: p.ace.players.join(", "), n: p.ace.score }));
  }
  if (lines.length === 0) return;

  var feed = biaById("biaRoundFeed");

  if (!feed) {
    feed = document.createElement("div");
    feed.id = "biaRoundFeed";
    document.body.appendChild(feed);
  }

  biaRoundPlace(feed);

  for (var i = 0; i < lines.length; i++) {
    (function (text) {
      var line = document.createElement("div");
      line.className = "biaSayLine";
      line.textContent = text;
      feed.appendChild(line);
      setTimeout(function () {
        if (line.parentNode) line.parentNode.removeChild(line);
      }, 12000);
    })(lines[i]);
  }

  while (feed.children.length > 5) feed.removeChild(feed.firstChild);
}

/* body is transform-scaled: convert screen pixels to body-local pixels */
function biaRoundPlace(feed) {
  var body = document.body;
  if (!body) return;
  var br = body.getBoundingClientRect();
  var s = br.width / (body.offsetWidth || 1074);
  if (!s || s < 0.05) s = 1;
  var vw = window.innerWidth || 1920;
  var vh = window.innerHeight || 1080;
  feed.style.position = "absolute";
  feed.style.left = (vw * 0.015 - br.left) / s + "px";
  feed.style.top = (vh * 0.55 - br.top) / s + "px";
  feed.style.width = (vw * 0.5) / s + "px";
  feed.style.fontSize = (vh * 0.02) / s + "px";
  feed.style.lineHeight = (vh * 0.02 * 1.35) / s + "px";
}