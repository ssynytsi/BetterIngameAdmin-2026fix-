/* boot.js - LOADED LAST (see index.html): cross-file wrappers (biaHook) for
   rules that apply to many entry points. Prefer direct calls.  cc:boot-hooks */

function biaHook(p_Name, p_Before, p_After) {
  var f = window[p_Name];
  if (typeof f !== "function") {
    try {
      biaLogError("BOOT", "hook target missing: " + p_Name);
    } catch (e) {}
    return;
  }
  window[p_Name] = function () {
    if (p_Before) {
      try {
        p_Before.apply(this, arguments);
      } catch (e) {}
    }
    var r = f.apply(this, arguments);
    if (p_After) {
      try {
        p_After.apply(this, arguments);
      } catch (e) {}
    }
    return r;
  };
}

(function biaInstallHooks() {
  /* 1. tab entry points: admin-only tabs enforced + page translated in the
        same task (no English flash), plugin page taken down first, and the
        Round/Rotation panel kept in sync afterwards */
  var tabs = ["showServerInfo", "showScoreboard", "showClientSettings", "mapRotationSetup",
    "showTabsAndEnableMouse", "managePresets", "manageModSettings"];
  for (var i = 0; i < tabs.length; i++) {
    biaHook(tabs[i], function () {
      biaHideTicketPage();
    }, function () {
      biaEnforceTabs();
      if (biaPrefs && biaPrefs.lang && biaPrefs.lang !== "en") biaI18nApply(document.body);
      biaSyncStatsView();
    });
  }

  /* 2. server setup: only for players allowed to see it */
  var origSetup = window.serverSetup;
  if (typeof origSetup === "function") {
    window.serverSetup = function () {
      biaHideTicketPage();
      if (!biaCanSeeSetup()) {
        biaEnforceTabs();
        return;
      }
      var r = origSetup.apply(this, arguments);
      try {
        biaEnforceTabs();
        biaSyncStatsView();
      } catch (e) {}
      return r;
    };
  }

  /* 3. closing the menu: tooltips never get mouseleave once the GUI hides */
  biaHook("closeSmart", function () {
    biaKillTip();
  }, function () {
    biaSyncStatsView();
  });

  /* 4. the scrolling lists follow screen size and UI zoom */
  biaHook("mapRotationSetup", null, function () {
    setTimeout(biaFitScrollLists, 60);
  });
  biaHook("biaApplyUiZoom", null, function () {
    setTimeout(biaFitScrollLists, 60);
  });
  window.addEventListener("resize", function () {
    setTimeout(biaFitScrollLists, 60);
  });

  /* 5. popups get a Back button: each of these opens through the popup stack */
  var pops = ["action", "adminpopup", "move", "kill", "kick", "tban", "ban", "adminrights"];
  for (var p = 0; p < pops.length; p++) {
    (function (n) {
      var f = window[n];
      if (typeof f !== "function") {
        try {
          biaLogError("BOOT", "popup target missing: " + n);
        } catch (e) {}
        return;
      }
      window[n] = function () {
        biaPopupOpen(f, Array.prototype.slice.call(arguments));
      };
    })(pops[p]);
  }
  biaHook("closepopup", function () {
    biaPopupStack = [];
  });
})();

/* every tooltip that is in the static markup (Mod Settings vote rows, ...):
   those were only bound when one particular sub tab got clicked */
// (scripts load in <head>: wait until the body is parsed; the timers are a
// fallback in case DOMContentLoaded already fired)
function biaBindStaticTips() {
  try {
    if (document.body) biaBindTooltips(document.body);
  } catch (e) {}
}
document.addEventListener("DOMContentLoaded", biaBindStaticTips);
setTimeout(biaBindStaticTips, 0);
setTimeout(biaBindStaticTips, 2000);

/* safety tick for the Round/Rotation panel, and the first layout pass */
setInterval(biaSyncStatsView, 400);
setTimeout(function () {
  try {
    biaEnsureKitToggle();
    biaApplyStatsView();
  } catch (e) {}
}, 1500);

/* tell the server the UI is up: after a mod hot reload this is what brings
   back owner/admin rights (the server's own re-auth runs too early) */
setTimeout(function () {
  try {
    WebUI.Call("DispatchEvent", "WebUI:BiaUiReady");
  } catch (e) {}
}, 500);
