/* ==========================================================================
   BIA v3.2 features
   ========================================================================== */

/* --- favorite queues (max 10, stored in mod.db) ---------------------------- */
var biaFavs = [];
var biaFavSelected = "";
var BIA_FAV_MAX = 10;

function biaFavRowHtml() {
  return (
    '<div id="biaFavPick" class="mapQueueBtn wide biaTipBtn" data-tip="Load a saved queue" onclick="biaFavToggleList()">' +
    '<span id="biaFavPickText">Favorites</span><span class="biaCaret"></span></div>' +
    '<div id="biaFavList"></div>' +
    '<input id="biaFavName" type="text" maxlength="24" placeholder="Queue name..." data-bia-enter="biaFavSave" />' +
    '<div class="mapQueueBtn wide biaTipBtn" data-tip="Save current queue as..." onclick="biaFavSave()">Save</div>' +
    '<div class="mapQueueBtn wide biaTipBtn" data-tip="Delete selected saved queue" onclick="biaFavDelete()">Delete</div>'
  );
}
function biaEnsureFavRow() {
  var panel = biaById("mapQueuePanel");
  if (!panel) return;
  var row = biaById("biaFavRow");
  if (!row) {
    row = document.createElement("div");
    row.id = "biaFavRow";
    row.className = "biaAdminOnly";
    row.innerHTML = biaFavRowHtml();
    var list = biaById("mapQueueList");
    panel.insertBefore(row, list || null);
    biaBindTooltips(row);
    try {
      WebUI.Call("DispatchEvent", "WebUI:BiaGetFavs");
    } catch (e) {}
  }
  biaI18nSoon(biaById("biaFavRow"));
  biaRenderFavPick();
}
/* Lua -> JS: [{name, maps:[{index,name,mode}], random}] */
function biaSetFavs(list) {
  if (typeof list === "string") {
    try {
      list = JSON.parse(list);
    } catch (e) {
      list = [];
    }
  }
  biaFavs = list || [];
  var still = false;
  for (var i = 0; i < biaFavs.length; i++) if (biaFavs[i].name === biaFavSelected) still = true;
  if (!still) biaFavSelected = "";
  biaRenderFavPick();
}
function biaRenderFavPick() {
  var t = biaById("biaFavPickText");
  if (t) t.textContent = biaFavSelected || biaT("Favorites");
  var list = biaById("biaFavList");
  if (!list) return;
  if (!biaFavs.length) {
    list.innerHTML = '<div class="biaFavItem biaFavEmpty">' + biaT("No saved queues yet.") + "</div>";
    biaI18nSoon(list);
    return;
  }
  var html = "";
  for (var i = 0; i < biaFavs.length; i++) {
    var f = biaFavs[i];
    var n = (f.maps && f.maps.length) || 0;
    html +=
      '<div class="biaFavItem' + (f.name === biaFavSelected ? " active" : "") + '" data-i="' + i +
      '" onclick="biaFavPick(' + i + ')"><span class="biaFavItemName biaUni">' + biaEsc(f.name) +
      '</span><span class="biaFavItemCount">' + n + (f.random ? " R" : "") + "</span></div>";
  }
  list.innerHTML = html;
  biaI18nSoon(list);
}
/* open list re-parented to #scoreboard so it paints on top  cc:fav-dropdown */
function biaFavToggleList(force) {
  var list = biaById("biaFavList");
  if (!list) return;
  var open = force != null ? force : list.style.display !== "flex";
  if (open) {
    var sb = biaById("scoreboard");
    var btn = biaById("biaFavPick");
    if (sb && btn) {
      if (list.parentNode !== sb) sb.appendChild(list);
      var z = typeof biaUiZoom === "number" && biaUiZoom > 0 ? biaUiZoom : 1;
      var br = btn.getBoundingClientRect();
      var sr = sb.getBoundingClientRect();
      list.style.left = Math.round((br.left - sr.left) / z) + "px";
      list.style.top = Math.round((br.bottom - sr.top) / z + 1) + "px";
      list.style.zIndex = "10050";
    }
  }
  list.style.display = open ? "flex" : "none";
}
/* engine codes (e.g. MP_001 / ConquestLarge0) for a 1-based list index */
function biaCodesForIndex(k) {
  if (!biaMapListCache) return { map: "", mode: "" };
  var wpm = parseInt(biaMapListCache.list[1], 10) || 3;
  var base = 2 + (Number(k) - 1) * wpm;
  return { map: biaMapListCache.list[base] || "", mode: biaMapListCache.list[base + 1] || "" };
}
/* reverse lookup: display name (any language, any letter case) -> engine code */
function biaCodeFromName(kind, name) {
  var want = String(name || "").replace(/\s+/g, " ").trim().toLowerCase();
  if (!want) return "";
  // spellings used by older BIA versions
  var legacy = { "teheran highway": "MP_003", "operation metro": "MP_Subway" };
  if (kind === "maps" && legacy[want]) return legacy[want];
  for (var lang in BIA_LANG_MAP) {
    var table = BIA_LANG_MAP[lang] && BIA_LANG_MAP[lang][kind];
    if (!table) continue;
    for (var code in table) {
      if (String(table[code]).toLowerCase() === want || code.toLowerCase() === want) return code;
    }
  }
  return "";
}
/* Picking a favorite replaces the current queue. */
function biaFavPick(i) {
  var f = biaFavs[i];
  biaFavToggleList(false);
  if (!f || !biaIsMapAdmin()) return;
  biaFavSelected = f.name;
  var count = biaMapListCache ? parseInt(biaMapListCache.list[0], 10) || 0 : 0;
  var entries = [];
  var unknown = 0;
  var maps = f.maps || [];
  for (var m = 0; m < maps.length; m++) {
    var want = maps[m];
    var mapCode = want.map || "";
    var modeCode = want.gm || "";
    if (!mapCode || !modeCode) {
      /* Old favorite without engine codes: its names were saved in whatever
         language the admin had, so look them up in EVERY language pack. */
      mapCode = mapCode || biaCodeFromName("maps", want.name);
      modeCode = modeCode || biaCodeFromName("modes", want.mode);
      if (mapCode && !modeCode) {
        // mode name unknown: use the mode this map has in the current list
        for (var k = 1; k <= count; k++) {
          var c = biaCodesForIndex(k);
          if (c.map === mapCode) {
            modeCode = c.mode;
            break;
          }
        }
        // not in the list either: a mode every map of that pack has
        if (!modeCode) modeCode = mapCode.indexOf("XP2_") === 0 ? "TeamDeathMatchC0" : "ConquestLarge0";
      }
    }
    if (mapCode && modeCode) entries.push({ map: mapCode, gm: modeCode, name: want.name, mode: want.mode || "" });
    else unknown++;
  }
  biaRenderFavPick();
  if (entries.length) {
    /* drop the echo guard: the server answers with the new queue  cc:fav-after-clear */
    if (biaSaveTimer !== null) biaFlushQueueSave();
    biaLocalDirty = false;
    biaSuppressRestoreUntil = 0;
    WebUI.Call("DispatchEvent", "WebUI:BiaApplyFav", JSON.stringify({ name: f.name, random: f.random === true, maps: entries }));
  }
  if (unknown > 0) {
    showPopupResponse([
      biaT("Favorite loaded"),
      unknown + " " + biaT("old favorite map(s) could not be identified - re-save this favorite once to fix it.")
    ]);
  }
}
function biaFavSave() {
  if (!biaIsMapAdmin()) return;
  var inp = biaById("biaFavName");
  var name = ((inp && inp.value) || biaFavSelected || "").replace(/\s+/g, " ").trim();
  if (!name) {
    showPopupResponse([biaT("Name needed"), biaT("Type a name for this queue first.")]);
    return;
  }
  if (!biaMapQueue.length) {
    showPopupResponse([biaT("Queue empty"), biaT("Add maps to the queue first.")]);
    return;
  }
  var exists = false;
  for (var i = 0; i < biaFavs.length; i++) if (biaFavs[i].name === name) exists = true;
  if (!exists && biaFavs.length >= BIA_FAV_MAX) {
    showPopupResponse([biaT("Favorites full"), biaT("Delete a saved queue first (max 10).")]);
    return;
  }
  biaFavSelected = name;
  var maps = [];
  for (var m = 0; m < biaMapQueue.length; m++) {
    var codes = biaCodesForIndex(biaMapQueue[m].index);
    maps.push({
      index: biaMapQueue[m].index,
      name: biaMapQueue[m].name,
      mode: biaMapQueue[m].mode || "",
      map: codes.map,
      gm: codes.mode
    });
  }
  WebUI.Call("DispatchEvent", "WebUI:BiaSaveFav", JSON.stringify({ name: name, maps: maps, random: biaQueueRandom === true }));
  if (inp) inp.value = "";
}
function biaFavDelete() {
  if (!biaIsMapAdmin() || !biaFavSelected) {
    showPopupResponse([biaT("Nothing selected"), biaT("Pick a saved queue in the list first.")]);
    return;
  }
  WebUI.Call("DispatchEvent", "WebUI:BiaDeleteFav", JSON.stringify(biaFavSelected));
  biaFavSelected = "";
  biaRenderFavPick();
}
document.addEventListener("mousedown", function (e) {
  var list = biaById("biaFavList");
  if (!list || list.style.display !== "flex") return;
  var t = e.target;
  while (t) {
    if (t.id === "biaFavList" || t.id === "biaFavPick") return;
    t = t.parentNode;
  }
  list.style.display = "none";
});

/* --- EXTRA YELL: huge flashing text, about a quarter of the screen tall ----- */
var biaBigYellTimer = null;
var biaBigYellFlash = null;
var BIA_YELL_COLORS = ["#ff3030", "#ffb000", "#ffffff", "#ff7a00"]; // alarm palette
function biaBigYell(p) {
  if (typeof p === "string") {
    try {
      p = JSON.parse(p);
    } catch (e) {
      p = { text: p };
    }
  }
  if (!p || !p.text) return;
  var el = biaById("biaBigYell");
  if (!el) {
    el = document.createElement("div");
    el.id = "biaBigYell";
    el.innerHTML = '<div id="biaBigYellText"></div><div id="biaBigYellFrom"></div>';
    document.body.appendChild(el);
  }
  var txt = biaById("biaBigYellText");
  txt.textContent = String(p.text);
  biaById("biaBigYellFrom").textContent = p.from ? biaT("From") + " " + p.from : "";
  el.style.display = "flex";

  // place + size in real screen pixels (body is transform-scaled)
  var body = document.body;
  var br = body.getBoundingClientRect();
  var s = br.width / (body.offsetWidth || 1074);
  if (!s || s < 0.05) s = 1;
  var vw = window.innerWidth || 1920;
  var vh = window.innerHeight || 1080;
  el.style.position = "absolute";
  el.style.left = (0 - br.left) / s + "px";
  el.style.top = (vh * 0.22 - br.top) / s + "px";
  el.style.width = vw / s + "px";
  var size = (vh * 0.055) / s; 
  txt.style.fontSize = size + "px";
  txt.style.lineHeight = size * 1.1 + "px";
  // shrink long messages until they fit on one line
  for (var i = 0; i < 12 && txt.offsetWidth * s > vw * 0.94; i++) {
    size *= 0.85;
    txt.style.fontSize = size + "px";
    txt.style.lineHeight = size * 1.1 + "px";
  }
  var n = 0;
  if (biaBigYellFlash) clearInterval(biaBigYellFlash);
  biaBigYellFlash = setInterval(function () {
    n++;
    txt.style.color = BIA_YELL_COLORS[n % BIA_YELL_COLORS.length];
    el.style.opacity = n % 2 ? "1" : "0.85";
  }, 170);
  if (biaBigYellTimer) clearTimeout(biaBigYellTimer);
  biaBigYellTimer = setTimeout(function () {
    clearInterval(biaBigYellFlash);
    biaBigYellFlash = null;
    biaBigYellTimer = null;
    el.style.display = "none";
  }, (p.seconds || 6) * 1000);
}

/* round-end wait = the Regular EOR total; +/- changes its menu time */
function biaSetRoundEnd(p) {
  biaRenderEor();
}
function biaRenderRoundEnd() {
  biaRenderEor();
}
function biaRoundEndStep(dir) {
  biaEorStep("regular.menu", dir);
}

/* --- pin local player to the top of the scoreboard ------------------------- */
function biaTogglePin() {
  biaPrefs.pinMe = !biaPrefs.pinMe;
  biaPrefsSave();
  biaApplyPin();
  biaSbSizeBodies();
  biaRefreshAllHints();
}
function biaApplyPin() {
  var old = biaById("biaPinnedRow");
  if (old && old.parentNode) old.parentNode.removeChild(old);
  var me = biaById("localPlayerScoreboard");
  if (!me) return;
  var cells = me.children;
  var nameCell = cells && cells.length > 1 ? cells[1] : null;
  if (nameCell && !nameCell.querySelector(".biaPinBox")) {
    var box = document.createElement("div");
    box.className = "biaPinBox biaTipBtn";
    box.setAttribute("data-tip", "Pin me to the top of the scoreboard");
    box.setAttribute("onmousedown", "event.stopPropagation();biaTogglePin()");
    nameCell.insertBefore(box, nameCell.firstChild);
    try {
      biaBindTooltips(me);
    } catch (e) {}
  }
  var boxes = document.getElementsByClassName("biaPinBox");
  for (var b = 0; b < boxes.length; b++) {
    if (biaPrefs.pinMe) boxes[b].classList.add("checked");
    else boxes[b].classList.remove("checked");
  }
  if (!biaPrefs.pinMe) return;
  // pinned copy lives in the table head, which never scrolls
  var body = me.parentNode;
  var tableId = body && body.id ? body.id.replace("tbody", "") : "";
  var head = biaById(tableId + "head");
  if (!head) return;
  var copy = me.cloneNode(true);
  copy.id = "biaPinnedRow";
  copy.classList.add("biaPinned");
  head.appendChild(copy);
  try {
    biaBindTooltips(copy);
  } catch (e) {}
}

/* --- language picker ---------------------------------------------------------- */
var BIA_LANGS = [
  { id: "en", flag: "eng", label: "EN", name: "English" },
  { id: "zh", flag: "chin", label: "ZH", name: "Chinese" },
  { id: "ru", flag: "rus", label: "RU", name: "Russian" },
  { id: "uk", flag: "ukr", label: "UK", name: "Ukrainian" },
  { id: "ja", flag: "jap", label: "JA", name: "Japanese" }
];
function biaLangInfo(id) {
  for (var i = 0; i < BIA_LANGS.length; i++) if (BIA_LANGS[i].id === id) return BIA_LANGS[i];
  return BIA_LANGS[0];
}
function biaLangPickerHtml() {
  var cur = biaLangInfo(biaPrefs.lang || "en");
  var html =
    '<div id="biaLangBtn" class="biaZoomBtn wide biaTipBtn" data-tip="Language" onclick="biaLangToggle()">' +
    '<img id="biaLangFlag" class="biaFlag" src="images/' + cur.flag + '.png" /><span id="biaLangCode" class="biaKeepFont">' + cur.label + "</span></div>" +
    '<div id="biaLangList" class="biaNoI18n">';
  for (var i = 0; i < BIA_LANGS.length; i++) {
    var l = BIA_LANGS[i];
    html +=
      '<div class="biaLangItem" id="biaLangItem_' + l.id + '" onclick="biaSetLang(\'' + l.id + '\')"' +
      ' onmouseover="biaLangItemEnter(\'' + l.id + '\')" onmouseout="biaLangItemLeave()"><img class="biaFlag" src="images/' + l.flag +
      '.png" /><span class="biaLangLabel biaKeepFont">' + l.name + "</span></div>";
  }
  // the sub menu sits OUTSIDE the .biaNoI18n list so its text gets translated
  return html + '</div><div id="biaLangSub"></div>';
}
function biaLangToggle(force) {
  var list = biaById("biaLangList");
  if (!list) return;
  var open = force != null ? force : list.style.display !== "flex";
  list.style.display = open ? "flex" : "none";
  if (!open) biaLangSubHide();
}

/* --- per language: translate map names + game modes yes/no ------------------
   Hovering a language for 1 s opens a small sub menu next to it. Some players
   know the maps by their English names, so this is a per-language choice
   (stored with the other UI prefs on this PC). Default: yes. */
var biaLangHoverTimer = null;
function biaMapNamesTranslated() {
  var l = (biaPrefs && biaPrefs.lang) || "en";
  if (l === "en") return false;
  return !(biaPrefs.mapTr && biaPrefs.mapTr[l] === false);
}
function biaLangItemEnter(id) {
  if (biaLangHoverTimer) clearTimeout(biaLangHoverTimer);
  var sub = biaById("biaLangSub");
  if (sub && sub.style.display === "flex" && sub.getAttribute("data-lang") !== id) biaLangSubHide();
  if (id === "en") return;
  biaLangHoverTimer = setTimeout(function () {
    biaLangHoverTimer = null;
    biaLangSubShow(id);
  }, 1000);
}
function biaLangItemLeave() {
  if (biaLangHoverTimer) clearTimeout(biaLangHoverTimer);
  biaLangHoverTimer = null;
}
function biaLangSubHide() {
  var sub = biaById("biaLangSub");
  if (sub) sub.style.display = "none";
}
function biaLangSubShow(id) {
  var sub = biaById("biaLangSub");
  var item = biaById("biaLangItem_" + id);
  var list = biaById("biaLangList");
  if (!sub || !item || !list || list.style.display !== "flex") return;
  var on = !(biaPrefs.mapTr && biaPrefs.mapTr[id] === false);
  var tip = "Translate map name and gamemode";
  sub.setAttribute("data-lang", id);
  sub.innerHTML =
    '<div class="biaLangSubTitle biaTipBtn" data-tip="' + tip + '">' + tip + "</div>" +
    '<div class="biaLangSubOpt biaTipBtn' + (on ? " active" : "") + '" data-tip="' + tip + '" onclick="biaSetMapTr(\'' + id + '\', true)">Yes</div>' +
    '<div class="biaLangSubOpt biaTipBtn' + (on ? "" : " active") + '" data-tip="' + tip + '" onclick="biaSetMapTr(\'' + id + '\', false)">No</div>';
  sub.style.top = list.offsetTop + item.offsetTop + "px";
  sub.style.display = "flex";
  try {
    biaBindTooltips(sub);
  } catch (e) {}
  biaI18nSoon(sub);
}
function biaSetMapTr(id, on) {
  if (!biaPrefs.mapTr) biaPrefs.mapTr = {};
  biaPrefs.mapTr[id] = on === true;
  biaPrefsSave();
  if ((biaPrefs.lang || "en") === id) biaApplyLang();
  biaLangSubShow(id);
}
function biaSetLang(id) {
  biaLangToggle(false);
  biaPrefs.lang = biaLangInfo(id).id;
  biaPrefsSave();
  biaApplyLang();
}
function biaApplyLang() {
  var lang = biaPrefs.lang || "en";
  var cur = biaLangInfo(lang);
  var flag = biaById("biaLangFlag");
  if (flag) flag.setAttribute("src", "images/" + cur.flag + ".png");
  var code = biaById("biaLangCode");
  if (code) code.textContent = cur.label;
  var root = document.documentElement;
  // bffont (Purista) has no Cyrillic/CJK glyphs -> switch the whole UI font
  root.classList.remove("biaCyr");
  root.classList.remove("biaCJK");
  if (lang === "ru" || lang === "uk") root.classList.add("biaCyr");
  else if (lang === "zh" || lang === "ja") root.classList.add("biaCJK");
  // this setting is per player: stored on this PC (SettingsManager +
  // localStorage via biaPrefsSave), never sent to the server
  biaI18nApply(document.body);
  if (window._biaLastServerInfo) {
    try { getServerInfo(window._biaLastServerInfo); } catch (e) {}
  }
  biaRebuildMapListsFromCache();
  biaRenderQueue();
  biaRenderFavPick();
  biaRenderRoundEnd();
  var ti = biaById("teamIdInput");
  if (ti) ti.value = biaT(teamNameToSwitch);
  var si = biaById("squadIdInput");
  if (si) si.value = biaT(squadNameToSwitch);
  // mode names and On/Off texts on the plugin pages are generated in JS:
  // draw those pages again so they come out in the new language
  try {
    if (typeof biaTicketData !== "undefined" && biaTicketData) biaRenderTicketPage();
    if (typeof biaKillData !== "undefined" && biaKillData) biaRenderKillPage();
    if (typeof biaWelcomeData !== "undefined" && biaWelcomeData) biaRenderWelcomePage();
    if (typeof biaRoundData !== "undefined" && biaRoundData) biaRenderRoundPage();
    biaSbTranslateControls();
    biaTranslateInstaRow();
    for (var n = 1; n <= 4; n++) biaSbTranslateHead(n);
  } catch (e) {}
}
document.addEventListener("mousedown", function (e) {
  var list = biaById("biaLangList");
  if (!list || list.style.display !== "flex") return;
  var t = e.target;
  while (t) {
    if (t.id === "biaLangList" || t.id === "biaLangBtn" || t.id === "biaLangSub") return;
    t = t.parentNode;
  }
  list.style.display = "none";
  biaLangSubHide();
});


/* --- typing in RU/UK: VU sends keys as cp1251 bytes read as Latin-1; map them
   back to Cyrillic (pasted text untouched).  cc:cp1251 */
var BIA_CP1251_EXTRA = {
  0xa8: 0x0401, 0xb8: 0x0451, // Ё ё
  0xa5: 0x0490, 0xb4: 0x0491, // Ґ ґ
  0xaa: 0x0404, 0xba: 0x0454, // Є є
  0xaf: 0x0407, 0xbf: 0x0457, // Ї ї
  0xb2: 0x0406, 0xb3: 0x0456  // І і
};
function biaFixCp1251(el) {
  var v = el.value;
  if (!v || !/[\u00A5-\u00FF]/.test(v)) return;
  var out = "";
  var changed = false;
  for (var i = 0; i < v.length; i++) {
    var c = v.charCodeAt(i);
    var u = c >= 0xc0 && c <= 0xff ? c + 0x350 : BIA_CP1251_EXTRA[c];
    if (u) {
      out += String.fromCharCode(u);
      changed = true;
    } else {
      out += v.charAt(i);
    }
  }
  if (!changed) return;
  var pos = el.selectionStart;
  el.value = out;
  try {
    if (pos != null) el.setSelectionRange(pos, pos);
  } catch (e) {}
}
document.addEventListener(
  "input",
  function (e) {
    if (biaIsTextField(e.target)) biaFixCp1251(e.target);
  },
  true
);

/* --- Say / Yell with Chinese/Japanese ---------------------------------------
   BF3's chat can't draw CJK, so the server sends those messages here instead
   and the mod draws them itself (all-language font):
     say  -> feed in the upper left under the chat, ~1/8 of BIG, white
     yell -> centred low on screen, ~1/5 of BIG, blue */
function biaScreenPlace(el, x, y, w) {
  var body = document.body;
  var br = body.getBoundingClientRect();
  var s = br.width / (body.offsetWidth || 1074);
  if (!s || s < 0.05) s = 1;
  el.style.position = "absolute";
  el.style.left = (x - br.left) / s + "px";
  el.style.top = (y - br.top) / s + "px";
  if (w != null) el.style.width = w / s + "px";
  return s;
}
var biaYellTimer = null;
function biaChatOverlay(p) {
  if (typeof p === "string") {
    try {
      p = JSON.parse(p);
    } catch (e) {
      return;
    }
  }
  if (!p || !p.text) return;
  var vw = window.innerWidth || 1920;
  var vh = window.innerHeight || 1080;
  var big = vh * 0.2; // BIG yell font size
  if (p.kind === "yell") {
    var y = biaById("biaYellBox");
    if (!y) {
      y = document.createElement("div");
      y.id = "biaYellBox";
      y.className = "biaUni";
      document.body.appendChild(y);
    }
    y.textContent = String(p.text);
    y.style.display = "flex";
    var s = biaScreenPlace(y, 0, vh * 0.7, vw);
    y.style.fontSize = big / 5 / s + "px";
    y.style.lineHeight = (big / 5) * 1.25 / s + "px";
    if (biaYellTimer) clearTimeout(biaYellTimer);
    biaYellTimer = setTimeout(function () {
      biaYellTimer = null;
      y.style.display = "none";
    }, (p.seconds || 8) * 1000);
    return;
  }
  var feed = biaById("biaSayFeed");
  if (!feed) {
    feed = document.createElement("div");
    feed.id = "biaSayFeed";
    document.body.appendChild(feed);
  }
  var s2 = biaScreenPlace(feed, vw * 0.015, vh * 0.25, vw * 0.4);
  var line = document.createElement("div");
  line.className = "biaSayLine biaUni";
  line.style.fontSize = big / 8 / s2 + "px";
  line.style.lineHeight = (big / 8) * 1.3 / s2 + "px";
  line.textContent = (p.from ? "[" + p.from + "] " : "") + p.text;
  feed.appendChild(line);
  while (feed.children.length > 6) feed.removeChild(feed.firstChild);
  setTimeout(function () {
    if (line.parentNode) line.parentNode.removeChild(line);
  }, 12000);
}

/* --- labels that don't fit: slide on hover (like the mode name in Server Info) */
var BIA_SLIDE_CLASSES = ["resetAndSave", "closeTab", "applyMultipliers", "resetFov", "resetMouseSensitivityMultipliers",
  "serverSetupButtons", "serverSetupManageButtons", "mapRotationButtons", "biaListTab", "mapQueueBtn", "biaChip", "headertab"];
var biaSlide = null;
function biaSlideStop() {
  if (!biaSlide) return;
  clearInterval(biaSlide.timer);
  biaSlide.el.scrollLeft = 0;
  biaSlide = null;
}
function biaSlideTarget(t) {
  for (var d = 0; t && d < 4; d++, t = t.parentNode) {
    if (!t.classList) continue;
    for (var i = 0; i < BIA_SLIDE_CLASSES.length; i++) {
      if (t.classList.contains(BIA_SLIDE_CLASSES[i])) return t;
    }
    if (t.id === "serverSetup" || t.id === "mapRotationSetup") return t;
  }
  return null;
}
document.addEventListener("mouseover", function (e) {
  var el = biaSlideTarget(e.target);
  if (biaSlide && biaSlide.el === el) return;
  biaSlideStop();
  if (!el) return;
  var over = (el.scrollWidth || 0) - (el.clientWidth || 0);
  if (over < 3) return;
  el.style.overflow = "hidden";
  el.style.whiteSpace = "nowrap";
  var state = { el: el, pos: 0, wait: 20, dir: 1, timer: null };
  state.timer = setInterval(function () {
    if (state.wait > 0) {
      state.wait--;
      return;
    }
    state.pos += state.dir * 2;
    if (state.pos >= over) {
      state.pos = over;
      state.dir = -1;
      state.wait = 30;
    } else if (state.pos <= 0) {
      state.pos = 0;
      state.dir = 1;
      state.wait = 30;
    }
    el.scrollLeft = state.pos;
  }, 30);
  biaSlide = state;
});

/* Region v3.3: end-of-round profiles + map change method (Menu / Msg / Board) */

function biaEorTotal(kind) {
  var e = biaEor[kind];
  return e.menu + e.msg + e.board;
}

function biaRenderEor() {
  var m1 = biaById("biaModeEnd");
  var m2 = biaById("biaModeRestart");
  if (m1) m1.classList[biaMapChangeMode === "endround" ? "add" : "remove"]("active");
  if (m2) m2.classList[biaMapChangeMode === "restart" ? "add" : "remove"]("active");
  biaRenderInstaOpen();
  var v = biaById("biaRoundEndVal");
  if (v) v.textContent = biaEorTotal("regular") + "s";
  ["insta", "regular"].forEach(function (kind) {
    ["menu", "msg", "board"].forEach(function (f) {
      var el = biaById("biaEor_" + kind + "_" + f);
      if (el) el.textContent = biaEor[kind][f] + "s";
    });
  });
}

function biaEorSend(kind) {
  if (biaEorSendTimer[kind]) clearTimeout(biaEorSendTimer[kind]);
  biaEorSendTimer[kind] = setTimeout(function () {
    biaEorSendTimer[kind] = null;
    var e = biaEor[kind];
    WebUI.Call("DispatchEvent", "WebUI:BiaSetEorProfile", JSON.stringify({ kind: kind, menu: e.menu, msg: e.msg, board: e.board }));
  }, 600);
}

function biaEorStep(key, dir) {
  var parts = key.split(".");
  var e = biaEor[parts[0]];
  e[parts[1]] = biaClamp(e[parts[1]] + dir, biaEorMin, 60); // < 2s can crash the game
  biaRenderEor();
  biaEorSend(parts[0]);
}

function biaSetMapChangeMode(mode) {
  biaMapChangeMode = mode;
  biaRenderEor();
  WebUI.Call("DispatchEvent", "WebUI:BiaSetMapChangeMode", JSON.stringify(mode));
}

function biaMapChangeRowHtml() {
  return (
    '<div class="biaToolRow">' +
    '<div class="biaToolLabel biaEorName biaTipBtn" data-tip="How Insta and Next Round change the map">Map change</div>' +
    '<div id="biaModeEnd" class="biaSeg biaFit' + (biaMapChangeMode === "endround" ? " active" : "") +
    ' biaTipBtn" data-tip="mapList.endRound: real end of round with the timings below" onclick="biaSetMapChangeMode(\'endround\')">End round</div>' +
    '<div id="biaModeRestart" class="biaSeg biaFit' + (biaMapChangeMode === "restart" ? " active" : "") +
    ' biaTipBtn" data-tip="mapList.runNextRound, then mapList.restartRound once the new map has loaded: no end-of-round screen, scores reset by the restart" onclick="biaSetMapChangeMode(\'restart\')">Next + restart</div>' +
    "</div>"
  );
}

function biaRenderInstaOpen() {
  var on = biaById("biaInstaOpenOn");
  var off = biaById("biaInstaOpenOff");
  if (on) on.classList[biaInstaOpen ? "add" : "remove"]("active");
  if (off) off.classList[!biaInstaOpen ? "add" : "remove"]("active");
}

/* repaint the map list when the instavote policy changes: the Insta button visibility changed */
function biaRefreshMapListForInsta() {
  try {
    if (typeof biaMapListCache !== "undefined" && biaMapListCache && typeof biaBuildMapLists === "function") {
      biaBuildMapLists(biaMapListCache.list, biaMapListCache.cur, biaMapListCache.next);
    }
  } catch (e) {}
}

/* rewrite the instavote row after a language switch (generated in JS, the page pass cannot see it) */
function biaTranslateInstaRow() {
  var lbl = biaById("biaInstaRowLabel");
  if (lbl) {
    lbl.textContent = biaT("Instavote for everyone");
    lbl.setAttribute("data-tip", biaT("On = every player can instavote (120s cooldown); Off = admins only"));
  }
  var on = biaById("biaInstaOpenOn");
  if (on) {
    on.textContent = biaT("On");
    on.setAttribute("data-tip", biaT("Allow every player to instavote (120 s cooldown)"));
  }
  var off = biaById("biaInstaOpenOff");
  if (off) {
    off.textContent = biaT("Off");
    off.setAttribute("data-tip", biaT("Only admins can instavote (no cooldown)"));
  }
}

function biaSetInstaOpen(on) {
  biaInstaOpen = on === true;
  biaRenderInstaOpen();
  WebUI.Call("DispatchEvent", "WebUI:BiaSetInstaOpen", JSON.stringify(biaInstaOpen));
  biaRefreshMapListForInsta();
}

/* current policy broadcast by the server (keeps multiple admins in sync) */
function biaSetInstaPolicy(p) {
  if (typeof p === "string") {
    try {
      p = JSON.parse(p);
    } catch (e) {
      return;
    }
  }
  if (p && p.open !== undefined) biaInstaOpen = p.open === true;
  biaRenderInstaOpen();
  biaRefreshMapListForInsta();
}

function biaInstaOpenRowHtml() {
  return (
    '<div class="biaToolRow" id="biaInstaRow">' +
    '<div id="biaInstaRowLabel" class="biaToolLabel biaEorName biaTipBtn" data-tip="' +
    biaT("On = every player can instavote (120s cooldown); Off = admins only") + '">' + biaT("Instavote for everyone") + "</div>" +
    '<div id="biaInstaOpenOn" class="biaSeg biaFit' + (biaInstaOpen ? " active" : "") +
    ' biaTipBtn" data-tip="' + biaT("Allow every player to instavote (120 s cooldown)") + '" onclick="biaSetInstaOpen(true)">' + biaT("On") + "</div>" +
    '<div id="biaInstaOpenOff" class="biaSeg biaFit' + (!biaInstaOpen ? " active" : "") +
    ' biaTipBtn" data-tip="' + biaT("Only admins can instavote (no cooldown)") + '" onclick="biaSetInstaOpen(false)">' + biaT("Off") + "</div>" +
    "</div>"
  );
}

function biaEorRowHtml(kind, label, tip) {
  function stepper(f, short, ftip) {
    return (
      '<div class="biaEorLbl biaTipBtn" data-tip="' + ftip + '">' + short + "</div>" +
      '<div class="mapQueueBtn biaKeepFont" onmousedown="biaHold(event, biaEorStep, \'' + kind + "." + f + '\', -1)">-</div>' +
      '<div class="biaEorVal" id="biaEor_' + kind + "_" + f + '">' + biaEor[kind][f] + "s</div>" +
      '<div class="mapQueueBtn biaKeepFont" onmousedown="biaHold(event, biaEorStep, \'' + kind + "." + f + '\', 1)">+</div>'
    );
  }
  return (
    '<div class="biaToolRow biaEorRow">' +
    '<div class="biaToolLabel biaEorName biaTipBtn" data-tip="' + tip + '">' + label + "</div>" +
    stepper("menu", "Menu", "End-of-round menu time") +
    stepper("msg", "Msg", "\'Your team wins\' message time") +
    stepper("board", "Board", "End-of-round scoreboard time") +
    "</div>"
  );
}

function biaSetEorProfiles(p) {
  if (typeof p === "string") {
    try {
      p = JSON.parse(p);
    } catch (e) {
      p = null;
    }
  }
  if (p && p.insta) biaEor.insta = p.insta;
  if (p && p.regular) biaEor.regular = p.regular;
  if (p && p.min) biaEorMin = p.min;
  if (p && p.mode) biaMapChangeMode = p.mode;
  if (p && p.instaOpen !== undefined) biaInstaOpen = p.instaOpen === true;
  biaRenderEor();
  biaRefreshMapListForInsta();
}

function biaMountEorRows() {
  var host = biaById("biaAdminTools");
  if (!host) return;
  if (biaById("biaEorRows")) {
    biaRenderEor();
    return;
  }
  /* order: Instavote for everyone (a permission, not a timing), then the
     map change method boxed together with the Instavote timings it uses,
     then Round end wait + Regular load (the same timing, total / parts) */
  var html =
    '<div id="biaEorRows">' +
    biaInstaOpenRowHtml() +
    '<div id="biaMapChangeBox">' +
    biaMapChangeRowHtml() +
    biaEorRowHtml("insta", "Instavote", "End-of-round timing used by Insta and Next Round (End round mode)") +
    "</div>" +
    '<div id="biaRoundEndSlot"></div>' +
    biaEorRowHtml("regular", "Regular load", "Regular vote and normal round ends") +
    "</div>";
  host.insertAdjacentHTML("beforeend", html);
  var reRow = biaById("biaRoundEndRow");
  var slot = biaById("biaRoundEndSlot");
  if (reRow && slot) slot.parentNode.replaceChild(reRow, slot);
  biaRenderEor();
  try {
    biaBindTooltips(biaById("biaEorRows"));
  } catch (e) {}
  if (!biaEorRequested) {
    biaEorRequested = true;
    setTimeout(function () {
      WebUI.Call("DispatchEvent", "WebUI:BiaGetEorProfiles");
    }, 300);
  }
}
/* Endregion */
