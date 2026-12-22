/* Region ServerBanner Loading Screen */
function info(args) {
  document.getElementById("bannerHeader").innerHTML = "<p>" + biaEsc(args[0]) + "</p>";
  document.getElementById("bannerDescription").innerHTML =
    "<p>" + biaEsc(args[1]) + "</p>";
  if (args[2] != null) {
    /* the URL goes into a CSS url(""): quotes, parens, backslashes and
       newlines would let it escape the string, so they are dropped */
    var url = String(args[2]).replace(/["'()\\\s<>]/g, "");
    document.getElementById("bannerImgSrc").style.backgroundImage =
      'url("' + url + '")';
    document.getElementById("serverInfoBannerImgSrc").style.backgroundImage =
      'url("' + url + '")';
  }
  biaPlaceBanner();
}
function hideLoadingScreen() {
  document.getElementById("banner").style.display = "none";
}
function showLoadingScreen() {
  document.getElementById("banner").style.display = "flex";
  biaPlaceBanner();
}
/* Endregion */
/* Region ServerOwner Quick Server Setup */
function quickServerSetup() {
  //document.getElementById("quickSetupPopup").style.display = "flex";
}
/* Endregion */
/* Loading stage = the original 1280x720 design box, centred on the real
screen and scaled by min(vw/1920, vh/1080) so it grows with resolution.
Counter-scaled against body's zoom so the menu zoom never touches it. */
function biaPlaceBanner() {
  var el = document.getElementById("banner");
  if (!el || !document.body) return;
  var body = document.body;
  var br = body.getBoundingClientRect();
  var s = br.width / (body.offsetWidth || 1074);
  if (!s || s < 0.05) s = 1;
  var vw = window.innerWidth || 1920;
  var vh = window.innerHeight || 1080;
  var f = Math.min(vw / 1920, vh / 1080);
  el.style.position = "absolute";
  el.style.width = "1280px";
  el.style.height = "720px";
  el.style.left = (vw / 2 - 640 * f - br.left) / s + "px";
  el.style.top = (vh / 2 - 360 * f - br.top) / s + "px";
  el.style.margin = "0px";
  el.style.transform = "scale(" + f / s + ")";
  el.style.transformOrigin = "0 0";
}