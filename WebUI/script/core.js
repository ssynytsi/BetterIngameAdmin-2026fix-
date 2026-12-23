/* FOV/sens persistence is handled in client ZoomLevel.lua via SettingsManager
   (this PC). Apply buttons already DispatchEvent Set* which Lua saves. */
function biaSaveLookLocal(patch) {
  /* no-op: WebUI:SetFieldOfView / SetMouseSensitivity* persist in Lua */
}

function biaLoadLookLocal() {
  return null;
}

function biaApplyLookLocalToGame() {
  /* Lua re-applies on Extension:Loaded / Level:Loaded */
}



var biaLookLocalApplied = false;
function biaEnsureLookLocalApplied() {
  if (biaLookLocalApplied) {
    return;
  }
  biaLookLocalApplied = true;
  biaApplyLookLocalToGame();
}


/* ==========================================================================
   BIA UI CORE (v3)
   - UI prefs (zoom, vote popup offset) persisted via client Lua + localStorage
   - UI zoom bar: -/+ buttons, drag track, mouse wheel, Fit, Reset
     (no <input type=range>: Gameface renders it as a clipped text box)
   - Keyboard ownership: click a text field -> keyboard is captured, no "J"
   - Vote popup pinned to the real screen edge at any resolution
   - Generic scroll hints (down arrow while more content, up arrow once scrolled)
   ========================================================================== */
var BIA_ZOOM_MIN = 0.5;
var BIA_ZOOM_MAX = 1.8;
var BIA_ZOOM_STEP = 0.05;
var BIA_ZOOM_DEFAULT = 1.10;
var biaPrefs = { zoom: BIA_ZOOM_DEFAULT, voteX: 8, voteY: 38, lang: "en", pinMe: false, tips: true };
var biaUiZoom = BIA_ZOOM_DEFAULT;
var biaPrefsTimer = null;

function biaById(id) {
  return document.getElementById(id);
}
function biaClamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
function biaEsc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function biaPrefsMerge(p) {
  if (!p || typeof p !== "object") return;
  if (p.zoom != null && !isNaN(+p.zoom)) biaPrefs.zoom = biaClamp(+p.zoom, BIA_ZOOM_MIN, BIA_ZOOM_MAX);
  if (p.voteX != null && !isNaN(+p.voteX)) biaPrefs.voteX = biaClamp(+p.voteX, 0, 4000);
  if (p.voteY != null && !isNaN(+p.voteY)) biaPrefs.voteY = biaClamp(+p.voteY, 0, 95);
  if (typeof p.lang === "string") biaPrefs.lang = p.lang;
  if (p.pinMe != null) biaPrefs.pinMe = p.pinMe === true;
  if (p.tips != null) biaPrefs.tips = p.tips !== false;
  if (p.mapTr && typeof p.mapTr === "object") {
    biaPrefs.mapTr = {};
    for (var k in p.mapTr) {
      if (p.mapTr.hasOwnProperty(k) && /^[a-z]{2}$/.test(k)) biaPrefs.mapTr[k] = p.mapTr[k] !== false;
    }
  }
}
function biaPrefsLoadLocal() {
  try {
    if (window.localStorage) {
      var s = window.localStorage.getItem("biaUiPrefs");
      if (s) biaPrefsMerge(JSON.parse(s));
    }
  } catch (e) {}
  biaUiZoom = biaPrefs.zoom;
}
function biaPrefsSave() {
  if (biaPrefsTimer !== null) clearTimeout(biaPrefsTimer);
  biaPrefsTimer = setTimeout(function () {
    biaPrefsTimer = null;
    var s = JSON.stringify(biaPrefs);
    try {
      if (window.localStorage) window.localStorage.setItem("biaUiPrefs", s);
    } catch (e) {}
    try {
      WebUI.Call("DispatchEvent", "WebUI:BiaSaveUiPrefs", s);
    } catch (e) {}
  }, 500);
}
/* Called by ext/Client/BiaExtras.lua with the string it stored on this PC */
function biaRestoreUiPrefs(p) {
  if (typeof p === "string") {
    try {
      p = JSON.parse(p);
    } catch (e) {
      p = null;
    }
  }
  biaPrefsMerge(p);
  biaUiZoom = biaPrefs.zoom;
  var sb = biaById("scoreboard");
  if (sb && sb.style.display === "flex") biaApplyUiZoom(biaUiZoom, true);
  biaUpdateZoomReadout();
  biaPositionVotePopup();
  biaApplyLang();
}

/* --- zoom --------------------------------------------------------------- */
function biaEnsureUiTree() {
  // Keep tabs + tables in one scaled root so zoom never misaligns them
  var sb = biaById("scoreboard");
  var tb = biaById("tables");
  if (sb && tb && tb.parentNode !== sb) {
    sb.appendChild(tb);
  }
  var bar = biaById("biaZoomBar");
  var tabs = biaById("headertabs");
  if (bar && tabs && sb && bar.parentNode === sb && bar.nextSibling !== tabs) {
    sb.insertBefore(bar, tabs);
  }
}
function biaApplyUiZoom(z, noSave) {
  z = Number(z);
  if (isNaN(z)) z = BIA_ZOOM_DEFAULT;
  z = Math.round(biaClamp(z, BIA_ZOOM_MIN, BIA_ZOOM_MAX) * 100) / 100;
  biaUiZoom = z;
  biaPrefs.zoom = z;
  biaEnsureUiTree();
  var sb = biaById("scoreboard");
  if (sb) {
    sb.style.transform = "scale(" + z + ")";
    sb.style.transformOrigin = "50% 0%";
  }
  var tb = biaById("tables");
  if (tb) tb.style.transform = "none";
  biaUpdateZoomReadout();
  if (!noSave) biaPrefsSave();
  setTimeout(biaRefreshAllHints, 30);
}
function biaZoomFrac(z) {
  return (z - BIA_ZOOM_MIN) / (BIA_ZOOM_MAX - BIA_ZOOM_MIN);
}
function biaUpdateZoomReadout(previewZ) {
  var z = previewZ != null ? previewZ : biaUiZoom;
  var label = biaById("biaZoomVal");
  if (label) label.textContent = z.toFixed(2) + "x";
  var fill = biaById("biaZoomFill");
  var knob = biaById("biaZoomKnob");
  var pct = Math.round(biaZoomFrac(z) * 1000) / 10;
  if (fill) fill.style.width = pct + "%";
  if (knob) knob.style.left = pct + "%";
  var res = biaById("biaResVal");
  if (res) {
    var w = window.innerWidth || 0;
    var h = window.innerHeight || 0;
    res.textContent = w && h ? w + "x" + h : "";
  }
}
function biaZoomStep(dir) {
  biaApplyUiZoom(biaUiZoom + dir * BIA_ZOOM_STEP);
}
function biaZoomReset() {
  biaApplyUiZoom(BIA_ZOOM_DEFAULT);
}
/* Fit: scale so the whole menu (tabs + active panel) fills ~92% of the screen */
function biaZoomFit() {
  var sb = biaById("scoreboard");
  if (!sb) return;
  var r = sb.getBoundingClientRect();
  var vw = window.innerWidth || 1920;
  var vh = window.innerHeight || 1080;
  if (!r || r.width < 10 || r.height < 10) return;
  var availH = vh - Math.max(0, r.top) - vh * 0.04;
  var f = Math.min(availH / r.height, (vw * 0.94) / r.width);
  biaApplyUiZoom(biaUiZoom * f);
}
var biaZoomDrag = null;
function biaZoomTrackDown(e) {
  var track = biaById("biaZoomTrack");
  if (!track) return;
  var r = track.getBoundingClientRect();
  biaZoomDrag = { left: r.left, width: r.width || 1, z: biaUiZoom };
  biaZoomDragMove(e);
  if (e && e.preventDefault) e.preventDefault();
}
function biaZoomDragMove(e) {
  if (!biaZoomDrag || !e) return;
  var f = biaClamp((e.clientX - biaZoomDrag.left) / biaZoomDrag.width, 0, 1);
  var z = BIA_ZOOM_MIN + f * (BIA_ZOOM_MAX - BIA_ZOOM_MIN);
  z = Math.round(z / BIA_ZOOM_STEP) * BIA_ZOOM_STEP;
  biaZoomDrag.z = z;
  // preview only: applying scale mid-drag would move the track under the mouse
  biaUpdateZoomReadout(z);
}
document.addEventListener("mousemove", function (e) {
  if (biaZoomDrag) biaZoomDragMove(e);
});
document.addEventListener("mouseup", function () {
  if (biaZoomDrag) {
    var z = biaZoomDrag.z;
    biaZoomDrag = null;
    biaApplyUiZoom(z);
  }
});
function biaEnsureZoomBar() {
  var bar = biaById("biaZoomBar");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "biaZoomBar";
    bar.innerHTML =
      '<div class="biaZoomLabel">UI Zoom</div>' +
      '<div class="biaZoomBtn biaTipBtn" data-tip="Smaller" onmousedown="biaHold(event, biaZoomStep, -1)">-</div>' +
      '<div id="biaZoomTrack" onmousedown="biaZoomTrackDown(event)"><div id="biaZoomFill"></div><div id="biaZoomKnob"></div></div>' +
      '<div class="biaZoomBtn biaTipBtn" data-tip="Bigger" onmousedown="biaHold(event, biaZoomStep, 1)">+</div>' +
      '<div id="biaZoomVal">' + BIA_ZOOM_DEFAULT.toFixed(2) + 'x</div>' +
      '<div class="biaZoomBtn wide biaTipBtn" data-tip="Scale the menu to fit this screen" onclick="biaZoomFit()">Fit</div>' +
      '<div class="biaZoomBtn wide biaTipBtn" data-tip="Back to 1.10x" onclick="biaZoomReset()">Reset</div>' +
      '<div class="biaZoomSep"></div>' +
      '<div class="biaZoomLabel">Vote popup</div>' +
      '<div class="biaZoomBtn biaTipBtn" data-tip="Move vote popup left (hold to repeat)" onmousedown="biaHold(event, biaVoteNudge, -1, 0)">&lt;</div>' +
      '<div class="biaZoomBtn biaTipBtn" data-tip="Move vote popup right (hold to repeat)" onmousedown="biaHold(event, biaVoteNudge, 1, 0)">&gt;</div>' +
      '<div class="biaZoomBtn biaTipBtn" data-tip="Move vote popup up (hold to repeat)" onmousedown="biaHold(event, biaVoteNudge, 0, -1)">^</div>' +
      '<div class="biaZoomBtn biaTipBtn" data-tip="Move vote popup down (hold to repeat)" onmousedown="biaHold(event, biaVoteNudge, 0, 1)">v</div>' +
      '<div class="biaZoomBtn wide biaTipBtn" data-tip="Show a test vote popup for 5 s to place it" onclick="biaVotePreview()">Test</div>' +
      '<div id="biaResVal"></div>' +
      '<div class="biaZoomSep"></div>' +
      '<div id="biaLangWrap">' + biaLangPickerHtml() + "</div>";
    bar.addEventListener("wheel", function (e) {
      var d = e.deltaY || e.detail || 0;
      if (d) biaZoomStep(d > 0 ? -1 : 1);
      if (e.preventDefault) e.preventDefault();
    });
    var sb = biaById("scoreboard");
    var tabs = biaById("headertabs");
    if (sb && tabs) {
      sb.insertBefore(bar, tabs);
    } else {
      document.body.appendChild(bar);
    }
    try {
      biaBindTooltips(bar);
    } catch (e) {}
  }
  bar.style.display = "flex";
  biaUpdateZoomReadout();
  biaApplyLang();
}
function biaHideZoomBar() {
  var bar = biaById("biaZoomBar");
  if (bar) bar.style.display = "none";
}
/* kept for any old inline handler still pointing at it */
function biaZoomFocus(on) {}

/* keyboard ownership */
var biaKbOn = false;
var biaKbField = null;
var biaKbLastDown = 0;
var biaKbRefocus = { t: 0, n: 0 };

function biaIsTextField(t) {
  if (!t || !t.tagName) return false;
  var tag = t.tagName.toLowerCase();
  if (tag === "textarea") return true;
  if (tag !== "input") return false;
  var ty = (t.getAttribute("type") || "text").toLowerCase();
  return ty === "text" || ty === "password" || ty === "search";
}
function biaKb(on) {
  on = !!on;
  if (!on) biaKbField = null;
  if (on === biaKbOn) return;
  biaKbOn = on;
  try {
    WebUI.Call(on ? "EnableKeyboard" : "ResetKeyboard");
  } catch (e) {}
  if (on) {
    try {
      WebUI.Call("EnableMouse");
    } catch (e) {}
  }
  try {
    WebUI.Call("DispatchEvent", "WebUI:BiaKeyboard", on ? "1" : "0");
  } catch (e) {}
}
function biaKbTake(el) {
  if (!el) return;
  biaKbField = el;
  biaKb(true);
  try {
    if (document.activeElement !== el) el.focus();
  } catch (e) {}
}
function biaKbRelease() {
  var f = biaKbField;
  biaKbField = null;
  if (f) {
    try {
      f.blur();
    } catch (e) {}
  }
  biaKb(false);
}
/* Popups with a reason/duration box: focus it so you can type straight away */
function biaKbPopupOpen() {
}
function biaInstallInputFocusHooks() {
  if (window._biaFocusHooks) return;
  window._biaFocusHooks = true;
  document.addEventListener(
    "mousedown",
    function (e) {
      biaKbLastDown = Date.now();
      var t = e.target;
      if (biaIsTextField(t)) {
        biaKbTake(t);
      } else if (biaKbField) {
        biaKbRelease();
      }
    },
    true
  );
  document.addEventListener(
    "focusin",
    function (e) {
      if (biaIsTextField(e.target)) biaKbTake(e.target);
    },
    true
  );
  document.addEventListener(
    "focusout",
    function (e) {
      var el = e.target;
      if (!el || el !== biaKbField) return;
      // a real click elsewhere already released us; anything else is a
      // spurious blur (re-layout, view refocus) -> put the caret back
      if (Date.now() - biaKbLastDown < 120) return;
      setTimeout(function () {
        if (biaKbField !== el || document.activeElement === el) return;
        if (!el.parentNode || el.offsetParent === null) {
          biaKbRelease();
          return;
        }
        var now = Date.now();
        if (now - biaKbRefocus.t > 1000) biaKbRefocus = { t: now, n: 0 };
        biaKbRefocus.n++;
        if (biaKbRefocus.n > 6) return; // never fight a real focus change forever
        try {
          el.focus();
        } catch (err) {}
      }, 0);
    },
    true
  );
  document.addEventListener(
    "keydown",
    function (e) {
      if (!biaKbField) return;
      var k = e.key || "";
      var code = e.keyCode || e.which || 0;
      if (k === "Escape" || code === 27) {
        biaKbRelease();
      } else if (k === "Enter" || code === 13) {
        var f = biaKbField;
        var act = f && f.getAttribute("data-bia-enter");
        if (act && typeof window[act] === "function") {
          try {
            window[act]();
          } catch (err) {}
        }
        biaKbRelease();
      }
    },
    true
  );
}
biaInstallInputFocusHooks();

/* --- vote popup: pinned to the REAL screen, any resolution ----------------
   body carries transform: scale(), so position:fixed/absolute children resolve
   against body's box, not the viewport. Convert screen px -> body-local px. */
function biaPositionVotePopup() {
  var el = biaById("votepopup");
  if (!el || !document.body) return;
  if (el.parentNode !== document.body) document.body.appendChild(el);
  var body = document.body;
  var br = body.getBoundingClientRect();
  var bw = body.offsetWidth || 1074;
  var s = br.width / bw;
  if (!s || s < 0.05) s = 1;
  var vw = window.innerWidth || 1920;
  var vh = window.innerHeight || 1080;
  var pw = (el.offsetWidth || 230) * s;
  var ph = (el.offsetHeight || 90) * s;
  var x = biaClamp(biaPrefs.voteX, 0, Math.max(0, vw - pw));
  var y = biaClamp((vh * biaPrefs.voteY) / 100, 0, Math.max(0, vh - ph));
  el.style.position = "absolute";
  el.style.left = (x - br.left) / s + "px";
  el.style.top = (y - br.top) / s + "px";
  el.style.right = "auto";
  el.style.bottom = "auto";
  el.style.margin = "0px";
  el.style.transform = "none";
  el.style.zIndex = "9999";
}
/* old name, still called by the vote code */
function biaPinVotePopup() {
  biaPositionVotePopup();
}
function biaVoteNudge(dx, dy) {
  biaPrefs.voteX = biaClamp(biaPrefs.voteX + dx * 8, 0, 4000);
  biaPrefs.voteY = biaClamp(biaPrefs.voteY + dy * 1, 0, 95);
  biaPositionVotePopup();
  biaPrefsSave();
  biaVotePreview(true);
}
var biaPreviewTimer = null;
function biaVotePreview(keepText) {
  if (isVoteInProgress || biaMapVoteActive) {
    biaPositionVotePopup();
    return;
  }
  var pop = biaById("votepopup");
  if (!pop) return;
  if (!keepText || !pop.classList.contains("shown")) {
    biaById("votetitleleft").innerHTML = "<p>Vote popup position</p>";
    biaById("votetitleright").innerHTML = "<p>5 sec</p>";
    biaById("countyesvotes").innerHTML = "0 Y";
    biaById("countnovotes").innerHTML = "0 N";
  }
  pop.classList.add("shown");
  biaPositionVotePopup();
  if (biaPreviewTimer) clearTimeout(biaPreviewTimer);
  biaPreviewTimer = setTimeout(function () {
    biaPreviewTimer = null;
    if (!isVoteInProgress && !biaMapVoteActive) pop.classList.remove("shown");
  }, 5000);
}
window.addEventListener("resize", function () {
  biaPositionVotePopup();
  biaUpdateZoomReadout();
  biaRefreshAllHints();
});

/* --- scroll hints -----------------------------------------------------------
   Down arrow: shown whenever the list overflows (dimmed at the very bottom).
   Up arrow: appears once scrolled down, gone only at the very top.
   Both are clickable (page up / page down). CSS triangles, no font glyphs. */
var biaHintTargets = {};
function biaHintScroll(scrollId, dir) {
  var el = biaById(scrollId);
  if (!el) return;
  var step = Math.max(28, Math.round((el.clientHeight || 200) * 0.8));
  el.scrollTop = Math.max(0, (el.scrollTop || 0) + dir * step);
  setTimeout(function () {
    biaRefreshHints(scrollId);
  }, 20);
}
function biaRefreshHints(scrollId) {
  var el = biaById(scrollId);
  var t = biaHintTargets[scrollId];
  if (!el || !t) return;
  var down = biaById(t.down);
  var up = biaById(t.up);
  if (!down || !up) return;
  var st = el.scrollTop || 0;
  var max = (el.scrollHeight || 0) - (el.clientHeight || 0);
  var overflow = max > 3;
  down.style.display = overflow ? "flex" : "none";
  down.style.opacity = overflow && st >= max - 3 ? "0.3" : "1";
  up.style.display = overflow && st > 3 ? "flex" : "none";
}
function biaRefreshAllHints() {
  for (var id in biaHintTargets) {
    if (biaHintTargets.hasOwnProperty(id)) biaRefreshHints(id);
  }
}
/* scrollId: element that scrolls. hostId: positioned element to draw into.
   side: "left" | "right" (outside edge of host). */
function biaAttachHints(scrollId, hostId, side) {
  var el = biaById(scrollId);
  var host = biaById(hostId);
  if (!el || !host) return;
  var boxId = scrollId + "Hints";
  var box = biaById(boxId);
  if (!box || box.parentNode !== host) {
    if (box && box.parentNode) box.parentNode.removeChild(box);
    box = document.createElement("div");
    box.id = boxId;
    box.className = "biaHintBox " + (side === "right" ? "biaHintRight" : "biaHintLeft");
    box.innerHTML =
      '<div id="' + boxId + 'Down" class="biaScrollHint biaScrollDown" onmousedown="biaHintScroll(\'' + scrollId + '\',1)"></div>' +
      '<div id="' + boxId + 'Up" class="biaScrollHint biaScrollUp" onmousedown="biaHintScroll(\'' + scrollId + '\',-1)"></div>';
    host.appendChild(box);
  }
  biaHintTargets[scrollId] = { down: boxId + "Down", up: boxId + "Up" };
  if (el._biaHintBound !== true) {
    el._biaHintBound = true;
    el.addEventListener("scroll", function () {
      biaRefreshHints(scrollId);
    });
    el.addEventListener("wheel", function () {
      setTimeout(function () {
        biaRefreshHints(scrollId);
      }, 40);
    });
  }
  biaRefreshHints(scrollId);
}

biaPrefsLoadLocal();

/* Apply the language stored on this PC as soon as the DOM exists: the Lua copy
   of the prefs only arrives ~1s later, and until then the UI would be painted
   in English. biaApplyLang() runs again when that copy arrives. */
(function biaBootLanguage() {
  function run() {
    try {
      if (typeof biaApplyLang === "function") biaApplyLang();
    } catch (e) {}
  }
  if (document.readyState === "complete" || document.readyState === "interactive") {
    setTimeout(run, 0);
  } else {
    document.addEventListener("DOMContentLoaded", run);
  }
})();

/* --- press-and-hold auto-repeat for small step buttons ----------------------
   First step fires on press, then repeats after 350ms, accelerating. Stops on
   mouseup anywhere, or when the GUI closes. */
var biaHoldState = null;
function biaHoldStop() {
  if (!biaHoldState) return;
  clearTimeout(biaHoldState.timer);
  biaHoldState = null;
}
function biaHold(e, fn, a, b) {
  biaHoldStop();
  if (e && e.button != null && e.button !== 0) return;
  if (e && e.preventDefault) e.preventDefault();
  fn(a, b);
  var state = { timer: null, n: 0 };
  biaHoldState = state;
  function tick() {
    if (biaHoldState !== state) return;
    fn(a, b);
    state.n++;
    state.timer = setTimeout(tick, state.n < 8 ? 90 : 40);
  }
  state.timer = setTimeout(tick, 350);
}
document.addEventListener("mouseup", biaHoldStop);
window.addEventListener("blur", biaHoldStop);


function biaShowLookHint(show) {
  var el = document.getElementById("lookSettingsHint");
  if (!el) return;
  if (show) {
    el.classList.add("open");
  } else {
    el.classList.remove("open");
  }
}

/* Restore FOV/sens from this PC when WebUI boots (incl. after level reload) */
(function biaBootLookLocal() {
  function run() {
    try {
      biaApplyLookLocalToGame();
    } catch (e) {}
  }
  if (document.readyState === "complete" || document.readyState === "interactive") {
    setTimeout(run, 1500);
  } else {
    document.addEventListener("DOMContentLoaded", function () {
      setTimeout(run, 1500);
    });
  }
})();

function biaUpdateScrollHints() {
  biaRefreshAllHints();
}

/* Write the translated result and record the English key,
   so the i18n engine can re-translate when the language changes (prevents boxes/flicker) */
function biaSetT(id, en, wrap) {
  var el = document.getElementById(id);
  if (!el) return;
  var text = biaT(en);
  el.innerHTML = wrap ? ("<" + wrap + ">" + text + "</" + wrap + ">") : text;
  // record the English key on the first text node so the i18n engine can re-translate
  var node = el;
  while (node) {
    if (node.nodeType === 3) {
      node._biaEn = en;
      node._biaOut = text;
      return;
    }
    node = node.firstChild;
  }
}