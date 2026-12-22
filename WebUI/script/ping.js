/* Region show/hide localPlayer ping */
function showLocalPlayerPing() {
  document.getElementById("showPing").innerHTML = "Yes";
  document.getElementById("showLocalPing").style.display = "flex";
}

function hideLocalPlayerPing() {
  document.getElementById("showPing").innerHTML = "No";
  document.getElementById("showLocalPing").style.display = "none";
}
/* Endregion */

/* Region Update localPlayer ping */
function updateLocalPlayerPing(ping) {
  localPing = ping;
  document.getElementById("showLocalPing").innerHTML =
    "<p>Ping: <span>" + localPing + " ms</span></p>";
}
/* Endregion */