/* ==========================================================================
   Front-end log system.

   GameFace's console.log does not reach the game/server logs, so every UI log
   line goes through here:
     biaLog(level, tag, msg)  -> buffered here + forwarded to the client Lua
                                 (WebUI:BiaLog -> BiaLog:FromWebUI -> print)
   Levels match the Lua side: 0 off / 1 error / 2 warn / 3 info / 4 debug / 5 trace /
   6 all (= trace without the menu=open/closed lines).
   Set window.BIA_LOG_LEVEL before scripts load (or call biaLogSetLevel) to filter.
   ========================================================================== */
var BIA_LOG_LEVEL = typeof window.BIA_LOG_LEVEL === "number" ? window.BIA_LOG_LEVEL : 0; // off by default
var BIA_LOG_NAMES = ["OFF", "ERROR", "WARN", "INFO", "DEBUG", "TRACE", "ALL"];
var BIA_LOG_BUFFER = [];
var BIA_LOG_BUFFER_MAX = 300;

function biaLogSetLevel(level) {
  var n = Number(level);
  if (isNaN(n)) return;
  BIA_LOG_LEVEL = Math.max(0, Math.min(6, Math.floor(n)));
  biaLog(3, "UI", "log level set to " + BIA_LOG_NAMES[BIA_LOG_LEVEL]);
}

function biaLog(level, tag, msg) {
  var n = Number(level);
  if (isNaN(n)) n = 3;
  if (n > BIA_LOG_LEVEL) return;
  // level 6: everything except the menu open/closed chatter
  if (BIA_LOG_LEVEL === 6 && /menu=(open|closed)/.test(String(msg))) return;

  var line = "[" + BIA_LOG_NAMES[n] + "][" + String(tag || "UI") + "] " + String(msg == null ? "" : msg);
  BIA_LOG_BUFFER.push(line);
  if (BIA_LOG_BUFFER.length > BIA_LOG_BUFFER_MAX) BIA_LOG_BUFFER.shift();

  try {
    if (typeof WebUI !== "undefined" && WebUI.Call) {
      WebUI.Call("DispatchEvent", "WebUI:BiaLog",
        JSON.stringify({ level: n, tag: String(tag || "UI"), msg: String(msg == null ? "" : msg) }));
    }
  } catch (e) {}
}

function biaLogError(tag, msg) { biaLog(1, tag, msg); }
function biaLogWarn(tag, msg) { biaLog(2, tag, msg); }
function biaLogInfo(tag, msg) { biaLog(3, tag, msg); }
function biaLogDebug(tag, msg) { biaLog(4, tag, msg); }

function biaLogDump(count) {
  var n = Number(count);
  if (isNaN(n) || n <= 0) n = BIA_LOG_BUFFER.length;
  var from = Math.max(0, BIA_LOG_BUFFER.length - n);
  var out = BIA_LOG_BUFFER.slice(from).join("\n");
  biaLog(1, "UI", "dump (" + (BIA_LOG_BUFFER.length - from) + " lines)");
  return out;
}