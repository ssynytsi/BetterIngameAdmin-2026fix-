var BIA_LANG_MAP = {
    "en": {
        dict: Object.assign({}, window.BIA_LANG_DATA_EN, window.BIA_LANG_JS_EN),
        maps: window.BIA_MAP_NAMES_EN,
        modes: window.BIA_MODE_NAMES_EN,
        rx: window.BIA_I18N_RX_EN
    },
    "zh": {
        dict: Object.assign({}, window.BIA_LANG_DATA_ZH, window.BIA_LANG_JS_ZH),
        maps: window.BIA_MAP_NAMES_ZH,
        modes: window.BIA_MODE_NAMES_ZH,
        rx: window.BIA_I18N_RX_ZH
    },
    "ru": {
        dict: Object.assign({}, window.BIA_LANG_DATA_RU, window.BIA_LANG_JS_RU),
        maps: window.BIA_MAP_NAMES_RU,
        modes: window.BIA_MODE_NAMES_RU,
        rx: window.BIA_I18N_RX_RU
    },
    "uk": {
        dict: Object.assign({}, window.BIA_LANG_DATA_UK, window.BIA_LANG_JS_UK),
        maps: window.BIA_MAP_NAMES_UK,
        modes: window.BIA_MODE_NAMES_UK,
        rx: window.BIA_I18N_RX_UK
    },
    "ja": {
        dict: Object.assign({}, window.BIA_LANG_DATA_JA, window.BIA_LANG_JS_JA),
        maps: window.BIA_MAP_NAMES_JA,
        modes: window.BIA_MODE_NAMES_JA,
        rx: window.BIA_I18N_RX_JA
    }
};


function biaT(en) {
    var out = biaT0(en);
    var lang = (typeof biaPrefs !== "undefined" && biaPrefs.lang) || "en";
    /* CJK has no spaces: zero-width spaces let long strings wrap. */
    if ((lang === "zh" || lang === "ja") && out !== en && out && out.length > 10) {
        out = out.replace(/([\u3040-\u30FF\u4E00-\u9FFF\uFF01-\uFF60\u3001-\u3002])(?=[^\s\u200B])/g, "$1\u200B");
    }
    return out;
}

function biaT0(en) {
    var lang = (typeof biaPrefs !== "undefined" && biaPrefs.lang) || "en";
    var pack = BIA_LANG_MAP[lang];
    if (!pack || !pack.dict) return en;

    var key = String(en);
    var row = pack.dict[key];
    if (row) return row;

    var flat = key.replace(/\s+/g, " ");
    var flatCore = flat.trim();
    if (flatCore !== key) {
        var r2 = pack.dict[flatCore];
        if (r2) {
            var lead = /^\s*/.exec(key)[0];
            var tail = /\s*$/.exec(key)[0];
            return lead + r2 + tail;
        }
    }
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(key);
    if (m && m[2] !== key) {
        var inner = pack.dict[m[2]];
        if (inner) return m[1] + inner + m[3];
    }

    if (pack.rx) {
        for (var i = 0; i < pack.rx.length; i++) {
            var rx = pack.rx[i][0];
            var core = m ? m[2] : key;
            if (rx.test(core)) return (m ? m[1] : "") + core.replace(rx, pack.rx[i][1]) + (m ? m[3] : "");
        }
    }
    return en;
}

function generateMapName(map) {
    var lang = (typeof biaPrefs !== "undefined" && biaPrefs.lang) || "en";
    if (typeof biaMapNamesTranslated === "function" && !biaMapNamesTranslated()) lang = "en";
    var pack = BIA_LANG_MAP[lang];
    if (pack && pack.maps && pack.maps[map]) return pack.maps[map];
    var enPack = BIA_LANG_MAP["en"];
    if (enPack && enPack.maps && enPack.maps[map]) return enPack.maps[map];
    return map;
}

function generateModeName(mode) {
    var lang = (typeof biaPrefs !== "undefined" && biaPrefs.lang) || "en";
    if (typeof biaMapNamesTranslated === "function" && !biaMapNamesTranslated()) lang = "en";
    var pack = BIA_LANG_MAP[lang];
    if (pack && pack.modes && pack.modes[mode]) return pack.modes[mode];
    var enPack = BIA_LANG_MAP["en"];
    if (enPack && enPack.modes && enPack.modes[mode]) return enPack.modes[mode];
    return mode;
}

function biaGetVal(id) {
    var el = document.getElementById(id);
    if (!el) return "";
    if (el._biaEnVal !== undefined) return el._biaEnVal;
    var node = el.firstChild;
    while (node) {
        if (node.nodeType === 3) {
            if (node._biaEn !== undefined) return node._biaEn;
            var v = (node.nodeValue || "").trim();
            if (v) return v;
        }
        node = node.nextSibling;
    }
    return (el.textContent || "").trim();
}

var BIA_I18N_ATTRS = ["placeholder", "data-tip", "value"];
function biaI18nNode(n) {
    if (n.nodeType === 3) {
        var cur = n.nodeValue;
        if (!cur || !/[A-Za-z\u0400-\u04FF\u3040-\u30FF\u4E00-\u9FFF]/.test(cur)) return;
        var en = n._biaOut !== undefined && cur === n._biaOut ? n._biaEn : cur;
        /* The "revert to English if it does not fit" decision is made once per language, so a hidden
           element (clientWidth=0) cannot cause the ru/uk text to flip back and forth */
        var lang = (typeof biaPrefs !== "undefined" && biaPrefs.lang) || "en";
        if (n._biaFitLang === lang) {
          if (n.nodeValue !== en) n.nodeValue = en;
          return;
        }
        if (n._biaFitLang !== undefined) n._biaFitLang = undefined;
        var out = biaT(en);
        n._biaEn = en;
        n._biaOut = out;
        if (out !== cur) {
          n.nodeValue = out;
          /* biaFit controls: fall back to English if the translation does not fit (only translate when it fits) */
          var pEl = n.parentNode;
          if (pEl && pEl.nodeType === 1 && String(pEl.className || "").indexOf("biaFit") !== -1 &&
              pEl.clientWidth > 8 && pEl.scrollWidth > pEl.clientWidth + 2) {
            n.nodeValue = en;
            n._biaOut = en;
            n._biaFitLang = lang;
            if (typeof biaLogWarn === "function") biaLogWarn("VERIFY", "i18nfit revert lang=" + lang + " en=" + en);
          }
        }
        return;
    }
    if (n.nodeType !== 1) return;
    var tag = n.tagName;
    if (tag === "SCRIPT" || tag === "STYLE") return;
    if (n === biaKbField) return;
    
    /* Team cells #team1..4 always keep the server value US/RU: the whole-body i18n pass
       (biaI18nApply(body)) bypasses the header-only translation, which used to flip team names */
    if (n.id && String(n.id).indexOf("team") === 0) return;

    var cls = n.className && typeof n.className === "string" ? n.className : "";
    if (!n._biaAttr) n._biaAttr = {};
    for (var a = 0; a < BIA_I18N_ATTRS.length; a++) {
        var name = BIA_I18N_ATTRS[a];
        var v = n.getAttribute(name);
        if (!v) continue;
        var rec = n._biaAttr[name];
        var src = rec && v === rec.out ? rec.en : v;
        var tr = biaT(src);
        n._biaAttr[name] = { en: src, out: tr };
        if (tr !== v) n.setAttribute(name, tr);
    }

    if (cls.indexOf("sbBody") !== -1 || cls.indexOf("mapRotationFieldElementMap") !== -1 ||
        cls.indexOf("biaNoI18n") !== -1 || cls.indexOf("biaKeepFont") !== -1 ||
        cls.indexOf("biaLogText") !== -1 || cls.indexOf("biaSayLine") !== -1 ||
        n.id === "biaBigYell" || n.id === "biaYellBox" || n.id === "biaSayFeed" || n.id === "biaFavPickText")
        return;
    var kids = n.childNodes;
    for (var i = 0; i < kids.length; i++) biaI18nNode(kids[i]);
}

var biaI18nEverRan = false;
function biaI18nApply(root) {
    if (!root) return;
    var lang = (biaPrefs && biaPrefs.lang) || "en";
    if (lang === "en" && !biaI18nEverRan) return;
    biaI18nEverRan = true;
    biaI18nNode(root);
}