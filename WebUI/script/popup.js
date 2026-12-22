/* Region PopUp (gets triggered on click on playerName on scoreboard */
function action(playerName, squadId, isSquadPrivate) {
  let playerNameInline = playerName;
  let playerNameCompare = escapestring(playerName, false);
  /* raw name: handlers get it through biaArgRef(), display goes through biaEsc() */

  WebUI.Call("DispatchEvent", "WebUI:IgnoreReleaseTab");
  document.getElementById("popup").style.display = "flex";
  if (playerNameCompare == localPlayer) {
    document.getElementById("popup").innerHTML =
      '<div id="titlepopup">Actions for yourself<div id="close" onclick="closepopup()"></div></div></div>';
    document.getElementById("popup").innerHTML +=
      '<div id="popupelements"></div>';
    document.getElementById("popupelements").innerHTML +=
      '<div id="popupelement" onclick="surrender()">Surrender</div>';
    if (enableAssistFunction == true) {
      if (isInAssistQueue == false) {
        document.getElementById("popupelements").innerHTML +=
          '<div id="popupelement" onclick="assist()">Assist</div>';
      } else {
        document.getElementById("popupelements").innerHTML +=
          '<div id="popupelement" onclick="cancelAssist()">Cancel Assist</div>';
      }
    }
    if (localPlayerIsSquadLeader == true) {
      document.getElementById("popupelements").innerHTML +=
        '<div id="popupelement" onclick="localSquad()">Squad</div>';
    } else if (localPlayerSquad != 0) {
      document.getElementById("popupelements").innerHTML +=
        '<div id="popupelement" onclick="leaveSquad()">Leave Squad</div>';
    } else {
      document.getElementById("popupelements").innerHTML +=
        '<div id="popupelement" onclick="createSquad()">Create Squad</div>';
    }
    if (admin == true || isOwner == true) {
      document.getElementById("popupelements").innerHTML +=
        '<div id="popupelement" onclick="adminpopup(biaArg(' + biaArgRef(playerName) + '))">Admin</div>';
    }
  } else {
    document.getElementById("popup").innerHTML =
      '<div id="titlepopup">Actions for the player: ' +
      biaEsc(playerNameInline) +
      '<div id="close" onclick="closepopup()"></div></div></div>';
    document.getElementById("popup").innerHTML +=
      '<div id="popupelements"></div>';
    document.getElementById("popupelements").innerHTML +=
      '<div id="popupelement" onclick="votekick(biaArg(' + biaArgRef(playerName) + '))">Votekick</div>';
    document.getElementById("popupelements").innerHTML +=
      '<div id="popupelement" onclick="voteban(biaArg(' + biaArgRef(playerName) + '))">Voteban</div>';
    if (playersMuted.includes(playerNameCompare)) {
      document.getElementById("popupelements").innerHTML +=
        '<div id="popupelement" onclick="unmute(biaArg(' + biaArgRef(playerName) + '))">Unmute</div>';
    } else {
      document.getElementById("popupelements").innerHTML +=
        '<div id="popupelement" onclick="mute(biaArg(' + biaArgRef(playerName) + '))">Mute</div>';
    }
    if (squadId == localPlayerSquad && localPlayerIsSquadLeader == true) {
      document.getElementById("popupelements").innerHTML +=
        '<div id="popupelement" onclick="squad(biaArg(' + biaArgRef(playerName) + '))">Squad</div>';
    } else if (
      squadId != localPlayerSquad &&
      squadId != 0 &&
      squadCount[squadId] < maxSquadSize &&
      isSquadPrivate == false
    ) {
      document.getElementById("popupelements").innerHTML +=
        '<div id="popupelement" onclick="joinSquad(biaArg(' + biaArgRef(playerName) + '))">Join Squad</div>';
    }
    if (admin == true || isOwner == true) {
      document.getElementById("popupelements").innerHTML +=
        '<div id="popupelement" onclick="adminpopup(biaArg(' + biaArgRef(playerName) + '))">Admin</div>';
    }
  }
  if (
    document.getElementById("popupelements").offsetHeight >
    document.getElementById("popup").offsetHeight
  ) {
    document.getElementById("popupelements").style.height = "100%";
  }
  biaI18nSoon(document.getElementById("popup"));
}
/* Region AdminPopup (gets triggered in popup button "Admin")*/
function adminpopup(playerName) {
  /* the Ban/TBan entries ask biaIsBot(): fetch the real bot list first */
  try {
    WebUI.Call("DispatchEvent", "WebUI:BiaGetBotList");
  } catch (e) {}
  let playerNameInline = playerName;
  /* raw name: handlers get it through biaArgRef(), display goes through biaEsc() */

  document.getElementById("popup").innerHTML =
    '<div id="titlepopup">Actions for the player: ' +
    biaEsc(playerNameInline) +
    '<div id="close" onclick="closepopup()"></div></div></div>';
  document.getElementById("popup").innerHTML +=
    '<div id="popupelements"></div>';
  if (canMovePlayers == true || isOwner == true) {
    document.getElementById("popupelements").innerHTML +=
      '<div id="popupelement" onclick="move(biaArg(' + biaArgRef(playerName) + '))">Move</div>';
  }
  if (canKillPlayers == true || isOwner == true) {
    document.getElementById("popupelements").innerHTML +=
      '<div id="popupelement" onclick="kill(biaArg(' + biaArgRef(playerName) + '))">Kill</div>';
  }
  if (canKickPlayers == true || isOwner == true) {
    document.getElementById("popupelements").innerHTML +=
      '<div id="popupelement" onclick="kick(biaArg(' + biaArgRef(playerName) + '))">Kick</div>';
  }
  if (canTemporaryBanPlayers == true || isOwner == true) {
    document.getElementById("popupelements").innerHTML +=
      '<div id="popupelement" onclick="tban(biaArg(' + biaArgRef(playerName) + '))">TBan</div>';
  }
  if (canPermanentlyBanPlayers == true || isOwner == true) {
    document.getElementById("popupelements").innerHTML +=
      '<div id="popupelement" onclick="ban(biaArg(' + biaArgRef(playerName) + '))">Ban</div>';
  }
  if (canEditGameAdminList == true || isOwner == true) {
    document.getElementById("popupelements").innerHTML +=
      '<div id="popupelement" onclick="getAdminRightsOfPlayer(biaArg(' + biaArgRef(playerName) + '))">Edit rights</div>';
  }
  if (canEditGameAdminList == true || isOwner == true) {
    document.getElementById("popupelements").innerHTML +=
      '<div id="popupelement" onclick="promoteToAdmin(biaArg(' + biaArgRef(playerName) + '))">Promote to admin</div>';
  }
  if (
    document.getElementById("popupelements").offsetHeight >
    document.getElementById("popup").offsetHeight
  ) {
    document.getElementById("popupelements").style.height = "100%";
  }
  biaI18nSoon(document.getElementById("popup"));
}
/* Endregion */

/* Region Closepopup */
function closepopup() {
  document.getElementById("popup").style.display = "none";
  document.getElementById("popup").innerHTML = "";
}
/* Endregion */

/* Region Popup Response */
function showPopupResponse(message) {
  document.getElementById("popupResponse").style.display = "flex";
  document.getElementById("titlepopupResponse").innerHTML =
    "<span>" + biaEsc(message[0]) + "</span>";
  /* server text can carry player names: never parsed as HTML */
  document.getElementById("popupelementResponse").textContent = message[1] == null ? "" : String(message[1]);
  biaI18nSoon(document.getElementById("popupResponse"));
  WebUI.Call("EnableMouse");
  if (message[0] == "Assist Queue.") {
    isInAssistQueue = true;
  } else if (message[0] == "Assist Enemy Team.") {
    isInAssistQueue = false;
  }
  biaI18nSoon(document.getElementById("popupResponse"));
}

function closePopupResponse() {
  document.getElementById("popupResponse").style.display = null;
  WebUI.Call("ResetMouse");
}
/* Endregion */

/* Region vote stuff */
function votekick(playerName) {
  showHideVotings = true;
  WebUI.Call("DispatchEvent", "WebUI:VotekickPlayer", playerName);
  closepopup();
  document.getElementById("voteyes").style.fontWeight = "900";
}
function voteban(playerName) {
  showHideVotings = true;
  WebUI.Call("DispatchEvent", "WebUI:VotebanPlayer", playerName);
  closepopup();
  document.getElementById("voteyes").style.fontWeight = "900";
}
function startvotekick(args) {
  let playerName = args[0].replace(/&/g, "&amp;");
  playerName = playerName.replace(/</g, "&lt;");
  playerName = playerName.replace(/>/g, "&gt;");
  playerName = playerName.replace(/"/g, "&quot;");
  playerName = playerName.replace(/'/g, "&#39;");
  playerName = playerName.replace(/\\/g, "\\\\");
  isVoteInProgress = true;
  secondsLeft = args[1];
  yesvotes = 1;
  novotes = 0;
  if (showHideVotings == true) {
    document.getElementById("votepopup").classList.add("shown");
    biaPinVotePopup();
  }
  biaSetT("votetitleleft", "Votekick:  " + playerName, "p");
  i = 1;
  width = document.getElementById("orangeRect").clientWidth;
  while (
    width > 0 &&
    i < playerName.length &&
    document.getElementById("votetitleleft").clientWidth >= width * 0.7
  ) {
    length = playerName.length - i;
    biaSetT("votetitleleft", "Votekick:  " + playerName.slice(0, length) + "...", "p");
    i = i + 1;
  }
  document.getElementById("votetitleleft").style.width = "80%";
  biaSetT("votetitleright", secondsLeft + " sec", "p");
  biaSetT("countyesvotes", yesvotes + " Y");
  biaSetT("countnovotes", novotes + " N");
}
function startvoteban(args) {
  let playerName = args[0].replace(/&/g, "&amp;");
  playerName = playerName.replace(/</g, "&lt;");
  playerName = playerName.replace(/>/g, "&gt;");
  playerName = playerName.replace(/"/g, "&quot;");
  playerName = playerName.replace(/'/g, "&#39;");
  playerName = playerName.replace(/\\/g, "\\\\");
  isVoteInProgress = true;
  secondsLeft = args[1];
  yesvotes = 1;
  novotes = 0;
  if (showHideVotings == true) {
    document.getElementById("votepopup").classList.add("shown");
    biaPinVotePopup();
  }
  biaSetT("votetitleleft", "Voteban:  " + playerName, "p");
  i = 1;
  while (
    i < playerName.length &&
    document.getElementById("votetitleleft").clientWidth >= 200
  ) {
    length = playerName.length - i;
    biaSetT("votetitleleft", "Voteban:  " + playerName.slice(0, length) + "...", "p");
    i = i + 1;
  }
  document.getElementById("votetitleleft").style.width = "80%";
  biaSetT("votetitleright", secondsLeft + " sec", "p");
  biaSetT("countyesvotes", yesvotes + " Y");
  biaSetT("countnovotes", novotes + " N");
}
function startsurrender() {
  isVoteInProgress = true;
  secondsLeft = 30;
  yesvotes = 1;
  novotes = 0;
  if (showHideVotings == true) {
    document.getElementById("votepopup").classList.add("shown");
    biaPinVotePopup();
  }
  document.getElementById("votetitleleft").style.width = "80%";
  biaSetT("votetitleleft", "Surrender", "p");
  biaSetT("votetitleright", secondsLeft + " sec", "p");
  biaSetT("countyesvotes", yesvotes + " Y");
  biaSetT("countnovotes", novotes + " N");
}
function voteYes() {
  yesvotes += 1;
  if (showHideVotings == true) {
    biaSetT("countyesvotes", yesvotes + " Y");
  }
}
function voteNo() {
  novotes += 1;
  if (showHideVotings == true) {
    biaSetT("countnovotes", novotes + " N");
  }
}
function removeOneYesVote() {
  yesvotes -= 1;
  if (showHideVotings == true) {
    biaSetT("countyesvotes", yesvotes + " Y");
  }
}
function removeOneNoVote() {
  novotes -= 1;
  if (showHideVotings == true) {
    biaSetT("countnovotes", novotes + " N");
  }
}
function updateTimer() {
  secondsLeft = secondsLeft - 1;
  if (showHideVotings == true) {
    biaSetT("votetitleright", secondsLeft + " sec", "p");
    if (secondsLeft == 0) {
      isVoteInProgress = false;
      document.getElementById("votepopup").classList.remove("shown");
      document.getElementById("voteyes").style.fontWeight = null;
      document.getElementById("voteno").style.fontWeight = null;
      document.getElementById("votetitleleft").style.width = null;
    }
  }
}
function biaUpdateVoteBar() {
  var pop = biaById("votepopup");
  if (!pop) return;
  var bar = biaById("biaVoteBar");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "biaVoteBar";
    bar.innerHTML = '<div id="biaVoteBarFill"></div><div id="biaVoteBarText"></div>';
    pop.appendChild(bar);
  }
  if (!biaMapVoteActive || !biaVoteNeeded) {
    bar.style.display = "none";
    return;
  }
  /* "needed" is the TURNOUT a map vote needs (yes + no votes), not a yes
     count: the bar fills with everyone who voted, and the text says that
     yes still has to outnumber no when time runs out */
  var voted = (Number(yesvotes) || 0) + (Number(novotes) || 0);
  var pct = biaClamp(Math.round((voted / biaVoteNeeded) * 100), 0, 100);
  bar.style.display = "flex";
  bar.className = voted >= biaVoteNeeded ? "biaQuorumMet" : "";
  biaById("biaVoteBarFill").style.width = pct + "%";
  biaById("biaVoteBarText").textContent =
    voted + " / " + biaVoteNeeded + " " + biaT("voted") + " \u00b7 " + biaT("Yes > No to pass");
}

/* Region Closepopup */
function closepopup() {
  document.getElementById("popup").style.display = "none";
  document.getElementById("popup").innerHTML = "";
}
/* Endregion */
/* Region vote extras */
function fontWeightYes() {
  document.getElementById("voteyes").style.fontWeight = "900";
  document.getElementById("voteno").style.fontWeight = null;
}
function fontWeightNo() {
  document.getElementById("voteno").style.fontWeight = "900";
  document.getElementById("voteyes").style.fontWeight = null;
}
function voteInProgress() {
  //pop up that says: You can't start a vote because a vote is already in progress.
}
/* Endregion */
/* Region Player Mute */
function mute(playerName) {
  playersMuted.push(escapestring(playerName, false));
  WebUI.Call("DispatchEvent", "WebUI:MutePlayer", playerName);
  closepopup();
}
function unmute(playerName) {
  let playerNameArg = escapestring(playerName, false);
  if (playersMuted.indexOf(playerNameArg) > -1) {
    playersMuted.splice(playersMuted.indexOf(playerNameArg), 1);
  }
  WebUI.Call("DispatchEvent", "WebUI:UnmutePlayer", playerName);
  closepopup();
}
/* Endregion */
/* Region Local Player Squad Actions */
function localSquad() {
  document.getElementById("popup").innerHTML =
    '<div id="titlepopup">Actions for your squad <div id="close" onclick="closepopup()"></div></div>';
  document.getElementById("popup").innerHTML +=
    '<div id="popupelements"></div>';
  document.getElementById("popupelements").innerHTML +=
    '<div id="popupelement" onclick="leaveSquad()">Leave Squad</div>';
  if (localPlayerIsSquadPrivate == true) {
    document.getElementById("popupelements").innerHTML +=
      '<div id="popupelement" onclick="privateSquad()">Open Squad</div>';
    localPlayerIsSquadPrivate = false;
  } else {
    document.getElementById("popupelements").innerHTML +=
      '<div id="popupelement" onclick="privateSquad()">Close Squad</div>';
    localPlayerIsSquadPrivate = true;
  }
  if (
    document.getElementById("popupelements").offsetHeight >
    document.getElementById("popup").offsetHeight
  ) {
    document.getElementById("popupelements").style.height = "100%";
  }
  biaI18nSoon(document.getElementById("popup"));
}
function leaveSquad() {
  WebUI.Call("DispatchEvent", "WebUI:LeaveSquad");
  closepopup();
}
function privateSquad() {
  WebUI.Call("DispatchEvent", "WebUI:PrivateSquad");
  closepopup();
}
function createSquad() {
  WebUI.Call("DispatchEvent", "WebUI:CreateSquad");
  closepopup();
}
/* Endregion */
/* Region Squad Action for other players */
function squad(playerName) {
  let playerNameInline = playerName;
  /* raw name: handlers get it through biaArgRef(), display goes through biaEsc() */
  document.getElementById("popup").innerHTML =
    '<div id="titlepopup">Squadactions for the player: ' +
    biaEsc(playerNameInline) +
    ' <div id="close" onclick="closepopup()"></div></div></div>';
  document.getElementById("popup").innerHTML +=
    '<div id="popupelements"></div>';
  document.getElementById("popupelements").innerHTML +=
    '<div id="popupelement" onclick="kickSquad(biaArg(' + biaArgRef(playerName) + '))">Kick from Squad</div>';
  document.getElementById("popupelements").innerHTML +=
    '<div id="popupelement" onclick="makeSquadLeader(biaArg(' + biaArgRef(playerName) + '))">Promote to SQ Leader</div>';
  if (
    document.getElementById("popupelements").offsetHeight >
    document.getElementById("popup").offsetHeight
  ) {
    document.getElementById("popupelements").style.height = "100%";
  }
  biaI18nSoon(document.getElementById("popup"));
}
function joinSquad(playerName) {
  WebUI.Call("DispatchEvent", "WebUI:JoinSquad", playerName);
  closepopup();
}
function kickSquad(playerName) {
  WebUI.Call("DispatchEvent", "WebUI:KickFromSquad", playerName);
  closepopup();
}
function makeSquadLeader(playerName) {
  WebUI.Call("DispatchEvent", "WebUI:MakeSquadLeader", playerName);
  closepopup();
}
/* Endregion */
/* Region another close action for whatever reason */
function keyboardResetAndClosepopup() {
  biaKbRelease();
  closepopup();
}
/* Endregion */
/* Region Surrender (move to vote stuff) */
function surrender() {
  showHideVotings = true;
  WebUI.Call("DispatchEvent", "WebUI:Surrender");
  closepopup();
  document.getElementById("voteyes").style.fontWeight = "900";
}
/* Endregion */
/* Region Assist */
function assist() {
  WebUI.Call("DispatchEvent", "WebUI:AssistEnemyTeam");
  closepopup();
}
function cancelAssist() {
  WebUI.Call("DispatchEvent", "WebUI:CancelAssistEnemyTeam");
  isInAssistQueue = false;
  closepopup();
}
/* Endregion */