function escapestring(stringToEscape, withBackSlash) {
  stringToEscape = stringToEscape.replace(/\&/g, "&amp;");
  stringToEscape = stringToEscape.replace(/\</g, "&lt;");
  stringToEscape = stringToEscape.replace(/\>/g, "&gt;");
  stringToEscape = stringToEscape.replace(/\"/g, "&quot;");
  stringToEscape = stringToEscape.replace(/\'/g, "&#39;");

  if (withBackSlash == true) {
    stringToEscape = stringToEscape.replace(/\\/g, "&#92;&#92;");
  } else {
    stringToEscape = stringToEscape.replace(/\\/g, "&#92;");
  }
  return stringToEscape;
}

/* Gameface: <input type="checkbox"> is unsupported, these are div switches. */
function toggleBiaCheck(el) {
  if (el.classList.contains("checked")) {
    el.classList.remove("checked");
  } else {
    el.classList.add("checked");
  }
}

/* Inline-handler argument registry. */
var biaArgTable = [];
var biaArgIds = {};
function biaArgRef(value) {
  var s = String(value == null ? "" : value);
  var id = biaArgIds.hasOwnProperty(s) ? biaArgIds[s] : -1;
  if (id < 0) {
    id = biaArgTable.length;
    biaArgTable.push(s);
    biaArgIds[s] = id;
  }
  return String(id);
}
function biaArg(id) {
  var s = biaArgTable[Number(id)];
  return s == null ? "" : s;
}
