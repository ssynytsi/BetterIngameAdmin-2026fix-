/* Region admin actions for player */
function biaSyncReasonHint(inputId) {
  var inp = document.getElementById(inputId);
  var hint = document.getElementById(inputId + "Hint");
  if (!inp || !hint) return;
  hint.style.display = inp.value && inp.value.length ? "none" : "flex";
}
function biaBindReasonHints() {
  var ids = ["moveReason", "killReason", "kickReason", "tbanDuration", "tbanReason", "banReason"];
  for (var i = 0; i < ids.length; i++) {
    (function (id) {
      var inp = document.getElementById(id);
      if (!inp) return;
      if (!inp._biaHintBound) {
        inp._biaHintBound = true;
        inp.addEventListener("input", function () {
          biaSyncReasonHint(id);
        });
      }
      biaSyncReasonHint(id);
    })(ids[i]);
  }
}

function move(playerName) {
  let playerNameInline = playerName;
  /* raw name: handlers get it through biaArgRef(), display goes through biaEsc() */

  WebUI.Call("DispatchEvent", "WebUI:IgnoreReleaseTab");
  biaKbPopupOpen();
  document.getElementById("popup").innerHTML =
    '<div id="titlepopup">Moving: ' +
    biaEsc(playerNameInline) +
    '<div id="close" onclick="keyboardResetAndClosepopup()"></div></div>';
  document.getElementById("popup").innerHTML +=
    '<div id="popupelements"></div>';
  document.getElementById("popupelements").innerHTML +=
    '<div class="dropdown"><input onclick="teamDropdownOpen()" id="teamIdInput" type="text" name="1" value="Team US"></input><div class="dropDownButton" onclick="teamDropdownOpen()"></div><div id="teamNamesDropDown" class="dropdown-content"><p onclick="teamDropdownClose(&grave;1&grave;, &grave;Team US&grave;)">Team US</p><p onclick="teamDropdownClose(&grave;2&grave;, &grave;Team RU&grave;)">Team RU</p></div></div>';
  document.getElementById("popupelements").innerHTML +=
    '<div class="dropdown"><input onclick="squadDropdownOpen()" id="squadIdInput" type="text" name="0" value="No Squad"></input><div class="dropDownButton" onclick="squadDropdownOpen()"></div><div id="squadNamesDropDown" class="dropdown-content"><p onclick="squadDropdownClose(&grave;0&grave;, &grave;No Squad&grave;)">No Squad</p><p onclick="squadDropdownClose(&grave;1&grave;, &grave;Squad Alpha&grave;)">Squad Alpha</p><p onclick="squadDropdownClose(&grave;2&grave;, &grave;Squad Bravo&grave;)">Squad Bravo</p><p onclick="squadDropdownClose(&grave;3&grave;, &grave;Squad Charlie&grave;)">Squad Charlie</p><p onclick="squadDropdownClose(&grave;4&grave;, &grave;Squad Delta&grave;)">Squad Delta</p><p onclick="squadDropdownClose(&grave;5&grave;, &grave;Squad Echo&grave;)">Squad Echo</p><p onclick="squadDropdownClose(&grave;6&grave;, &grave;Squad Foxtrot&grave;)">Squad Foxtrot</p><p onclick="squadDropdownClose(&grave;7&grave;, &grave;Squad Golf&grave;)">Squad Golf</p><p onclick="squadDropdownClose(&grave;8&grave;, &grave;Squad Hotel&grave;)">Squad Hotel</p><p onclick="squadDropdownClose(&grave;9&grave;, &grave;Squad India&grave;)">Squad India</p><p onclick="squadDropdownClose(&grave;10&grave;, &grave;Squad Juliet&grave;)">Squad Juliet</p><p onclick="squadDropdownClose(&grave;11&grave;, &grave;Squad Kilo&grave;)">Squad Kilo</p><p onclick="squadDropdownClose(&grave;12&grave;, &grave;Squad Lima&grave;)">Squad Lima</p><p onclick="squadDropdownClose(&grave;13&grave;, &grave;Squad Mike&grave;)">Squad Mike</p><p onclick="squadDropdownClose(&grave;14&grave;, &grave;Squad November&grave;)">Squad November</p><p onclick="squadDropdownClose(&grave;15&grave;, &grave;Squad Oscar&grave;)">Squad Oscar</p><p onclick="squadDropdownClose(&grave;16&grave;, &grave;Squad Papa&grave;)">Squad Papa</p><p onclick="squadDropdownClose(&grave;17&grave;, &grave;Squad Quebec&grave;)">Squad Quebec</p><p onclick="squadDropdownClose(&grave;18&grave;, &grave;Squad Romeo&grave;)">Squad Romeo</p><p onclick="squadDropdownClose(&grave;19&grave;, &grave;Squad Sierra&grave;)">Squad Sierra</p><p onclick="squadDropdownClose(&grave;20&grave;, &grave;Squad Tango&grave;)">Squad Tango</p><p onclick="squadDropdownClose(&grave;21&grave;, &grave;Squad Uniform&grave;)">Squad Uniform</p><p onclick="squadDropdownClose(&grave;22&grave;, &grave;Squad Victor&grave;)">Squad Victor</p><p onclick="squadDropdownClose(&grave;23&grave;, &grave;Squad Whiskey&grave;)">Squad Whiskey</p><p onclick="squadDropdownClose(&grave;24&grave;, &grave;Squad Xray&grave;)">Squad Xray</p><p onclick="squadDropdownClose(&grave;25&grave;, &grave;Squad Yankee&grave;)">Squad Yankee</p><p onclick="squadDropdownClose(&grave;26&grave;, &grave;Squad Zulu&grave;)">Squad Zulu</p><p onclick="squadDropdownClose(&grave;27&grave;, &grave;Squad Haggard&grave;)">Squad Haggard</p><p onclick="squadDropdownClose(&grave;28&grave;, &grave;Squad Sweetwater&grave;)">Squad Sweetwater</p><p onclick="squadDropdownClose(&grave;29&grave;, &grave;Squad Preston&grave;)">Squad Preston</p><p onclick="squadDropdownClose(&grave;30&grave;, &grave;Squad Redford&grave;)">Squad Redford</p><p onclick="squadDropdownClose(&grave;31&grave;, &grave;Squad Faith&grave;)">Squad Faith</p><p onclick="squadDropdownClose(&grave;32&grave;, &grave;Squad Celeste&grave;)">Squad Celeste</p></div></div>';
  document.getElementById("popupelements").innerHTML +=
    '<div class="biaReasonWrap"><input id="moveReason" type="text"></input><div class="biaReasonHint" id="moveReasonHint">Reason: (Optional)</div></div>';
  document.getElementById("popupelements").innerHTML +=
    '<div id="popupelement" onclick="moveNow(biaArg(' + biaArgRef(playerName) + '))">Move</div>';
  if (
    document.getElementById("popupelements").offsetHeight >
    document.getElementById("popup").offsetHeight
  ) {
    document.getElementById("popupelements").style.height = "100%";
  }
  biaI18nSoon(document.getElementById("popup"));
  document.getElementById("teamIdInput").value = biaT(teamNameToSwitch);
  document.getElementById("squadIdInput").value = biaT(squadNameToSwitch);
  biaBindReasonHints();
}
function teamDropdownOpen() {
  document.getElementById("teamNamesDropDown").style.display = "flex";
}
function teamDropdownClose(teamId, teamName) {
  teamIdToSwitch = teamId;
  teamNameToSwitch = teamName;
  document.getElementById("teamIdInput").name = teamId;
  document.getElementById("teamIdInput").value = biaT(teamName);
  document.getElementById("teamNamesDropDown").style.display = "none";
}
function squadDropdownOpen() {
  document.getElementById("squadNamesDropDown").style.display = "flex";
}
function squadDropdownClose(squadId, squadName) {
  squadIdToSwitch = squadId;
  squadNameToSwitch = squadName;
  document.getElementById("squadIdInput").name = squadId;
  document.getElementById("squadIdInput").value = biaT(squadName);
  document.getElementById("squadNamesDropDown").style.display = "none";
}
function moveNow(playerName) {
  biaKbRelease();
  const moveArgs = [
    playerName,
    teamIdToSwitch,
    squadIdToSwitch,
    document.getElementById("moveReason").value,
  ];
  WebUI.Call("DispatchEvent", "WebUI:MovePlayer", JSON.stringify(moveArgs));
  closepopup();
  teamIdToSwitch = "1";
  teamNameToSwitch = "Team US";
  squadIdToSwitch = "0";
  squadNameToSwitch = "No Squad";
}
function kill(playerName) {
  let playerNameInline = playerName;
  /* raw name: handlers get it through biaArgRef(), display goes through biaEsc() */

  WebUI.Call("DispatchEvent", "WebUI:IgnoreReleaseTab");
  biaKbPopupOpen();
  document.getElementById("popup").innerHTML =
    '<div id="titlepopup">Killing: ' +
    biaEsc(playerNameInline) +
    '<div id="close" onclick="keyboardResetAndClosepopup()"></div></div>';
  document.getElementById("popup").innerHTML +=
    '<div id="popupelements"></div>';
  document.getElementById("popupelements").innerHTML +=
    '<div class="biaReasonWrap"><input id="killReason" type="text"></input><div class="biaReasonHint" id="killReasonHint">Reason: (Optional)</div></div>';
  document.getElementById("popupelements").innerHTML +=
    '<div id="popupelement" onclick="killNow(biaArg(' + biaArgRef(playerName) + '))">Kill</div>';
  if (
    document.getElementById("popupelements").offsetHeight >
    document.getElementById("popup").offsetHeight
  ) {
    document.getElementById("popupelements").style.height = "100%";
  }
  biaI18nSoon(document.getElementById("popup"));
  biaBindReasonHints();
}

function killNow(playerName) {
  biaKbRelease();
  const killArgs = [playerName, document.getElementById("killReason").value];
  WebUI.Call("DispatchEvent", "WebUI:KillPlayer", JSON.stringify(killArgs));
  closepopup();
}
function kick(playerName) {
  let playerNameInline = playerName;
  /* raw name: handlers get it through biaArgRef(), display goes through biaEsc() */

  WebUI.Call("DispatchEvent", "WebUI:IgnoreReleaseTab");
  biaKbPopupOpen();
  document.getElementById("popup").innerHTML =
    '<div id="titlepopup">Kicking: ' +
    biaEsc(playerNameInline) +
    '<div id="close" onclick="keyboardResetAndClosepopup()"></div></div>';
  document.getElementById("popup").innerHTML +=
    '<div id="popupelements"></div>';
  document.getElementById("popupelements").innerHTML +=
    '<div class="biaReasonWrap"><input id="kickReason" type="text"></input><div class="biaReasonHint" id="kickReasonHint">Reason: (Optional)</div></div>';
  document.getElementById("popupelements").innerHTML +=
    '<div id="popupelement" onclick="kickNow(biaArg(' + biaArgRef(playerName) + '))">Kick</div>';
  if (
    document.getElementById("popupelements").offsetHeight >
    document.getElementById("popup").offsetHeight
  ) {
    document.getElementById("popupelements").style.height = "100%";
  }
  biaI18nSoon(document.getElementById("popup"));
  biaBindReasonHints();
}

function kickNow(playerName) {
  biaKbRelease();
  const kickArgs = [playerName, document.getElementById("kickReason").value];
  WebUI.Call("DispatchEvent", "WebUI:KickPlayer", JSON.stringify(kickArgs));
  closepopup();
}

function tban(playerName) {
  if (biaIsBot(playerName)) {
    biaRefuseBot(playerName);
    return;
  }
  let playerNameInline = playerName;
  /* raw name: handlers get it through biaArgRef(), display goes through biaEsc() */

  WebUI.Call("DispatchEvent", "WebUI:IgnoreReleaseTab");
  biaKbPopupOpen();
  document.getElementById("popup").innerHTML =
    '<div id="titlepopup">Temp. Ban: ' +
    biaEsc(playerNameInline) +
    '<div id="close" onclick="keyboardResetAndClosepopup()"></div></div>';
  document.getElementById("popup").innerHTML +=
    '<div id="popupelements"></div>';
  document.getElementById("popupelements").innerHTML +=
    '<div class="biaReasonWrap"><input id="tbanDuration" type="text"></input><div class="biaReasonHint" id="tbanDurationHint">Time: (in minutes)</div></div>';
  document.getElementById("popupelements").innerHTML +=
    '<div class="biaReasonWrap"><input id="tbanReason" type="text"></input><div class="biaReasonHint" id="tbanReasonHint">Reason: (Optional)</div></div>';
  document.getElementById("popupelements").innerHTML +=
    '<div id="popupelement" onclick="tbanNow(biaArg(' + biaArgRef(playerName) + '))">TBan</div>';
  if (
    document.getElementById("popupelements").offsetHeight >
    document.getElementById("popup").offsetHeight
  ) {
    document.getElementById("popupelements").style.height = "100%";
  }
  biaI18nSoon(document.getElementById("popup"));
  biaBindReasonHints();
}

function tbanNow(playerName) {
  biaKbRelease();
  const tbanArgs = [
    playerName,
    document.getElementById("tbanDuration").value,
    document.getElementById("tbanReason").value,
  ];
  WebUI.Call("DispatchEvent", "WebUI:TBanPlayer", JSON.stringify(tbanArgs));
  closepopup();
}
function ban(playerName) {
  if (biaIsBot(playerName)) {
    biaRefuseBot(playerName);
    return;
  }
  let playerNameInline = playerName;
  /* raw name: handlers get it through biaArgRef(), display goes through biaEsc() */

  WebUI.Call("DispatchEvent", "WebUI:IgnoreReleaseTab");
  biaKbPopupOpen();
  document.getElementById("popup").innerHTML =
    '<div id="titlepopup">Banning: ' +
    biaEsc(playerNameInline) +
    '<div id="close" onclick="keyboardResetAndClosepopup()"></div></div>';
  document.getElementById("popup").innerHTML +=
    '<div id="popupelements"></div>';
  document.getElementById("popupelements").innerHTML +=
    '<div class="biaReasonWrap"><input id="banReason" type="text"></input><div class="biaReasonHint" id="banReasonHint">Reason: (Optional)</div></div>';
  document.getElementById("popupelements").innerHTML +=
    '<div id="popupelement" onclick="banNow(biaArg(' + biaArgRef(playerName) + '))">Ban</div>';
  if (
    document.getElementById("popupelements").offsetHeight >
    document.getElementById("popup").offsetHeight
  ) {
    document.getElementById("popupelements").style.height = "100%";
  }
  biaI18nSoon(document.getElementById("popup"));
  biaBindReasonHints();
}

function banNow(playerName) {
  biaKbRelease();
  const banArgs = [playerName, document.getElementById("banReason").value];
  WebUI.Call("DispatchEvent", "WebUI:BanPlayer", JSON.stringify(banArgs));
  closepopup();
}
function getAdminRightsOfPlayer(playerName) {
  adminrights(playerName);
  WebUI.Call("DispatchEvent", "WebUI:GetAdminRightsOfPlayer", playerName);
}
function getAdminRightsOfPlayerDone(abilities) {
  if (abilities == null) {
    playerCanMovePlayers = false;
    playerCanKillPlayers = false;
    playerCanKickPlayers = false;
    playerCanTemporaryBanPlayers = false;
    playerCanPermanentlyBanPlayers = false;
    playerCanEditGameAdminList = false;
    playerCanEditBanList = false;
    playerCanEditMapList = false;
    playerCanUseMapFunctions = false;
    playerCanAlterServerSettings = false;
    playerCanEditReservedSlotsList = false;
    playerCanEditTextChatModerationList = false;
    playerCanShutdownServer = false;
  } else {
    if (abilities.canMovePlayers == true) {
      playerCanMovePlayers = true;
    } else {
      playerCanMovePlayers = false;
    }
    if (abilities.canKillPlayers == true) {
      playerCanKillPlayers = true;
    } else {
      playerCanKillPlayers = false;
    }
    if (abilities.canKickPlayers == true) {
      playerCanKickPlayers = true;
    } else {
      playerCanKickPlayers = false;
    }
    if (abilities.canTemporaryBanPlayers == true) {
      playerCanTemporaryBanPlayers = true;
    } else {
      playerCanTemporaryBanPlayers = false;
    }
    if (abilities.canPermanentlyBanPlayers == true) {
      playerCanPermanentlyBanPlayers = true;
    } else {
      playerCanPermanentlyBanPlayers = false;
    }
    if (abilities.canEditGameAdminList == true) {
      playerCanEditGameAdminList = true;
    } else {
      playerCanEditGameAdminList = false;
    }
    if (abilities.canEditBanList == true) {
      playerCanEditBanList = true;
    } else {
      playerCanEditBanList = false;
    }
    if (abilities.canEditMapList == true) {
      playerCanEditMapList = true;
    } else {
      playerCanEditMapList = false;
    }
    if (abilities.canUseMapFunctions == true) {
      playerCanUseMapFunctions = true;
    } else {
      playerCanUseMapFunctions = false;
    }
    if (abilities.canAlterServerSettings == true) {
      playerCanAlterServerSettings = true;
    } else {
      playerCanAlterServerSettings = false;
    }
    if (abilities.canEditReservedSlotsList == true) {
      playerCanEditReservedSlotsList = true;
    } else {
      playerCanEditReservedSlotsList = false;
    }
    if (abilities.canEditTextChatModerationList == true) {
      playerCanEditTextChatModerationList = true;
    } else {
      playerCanEditTextChatModerationList = false;
    }
    if (abilities.canShutdownServer == true) {
      playerCanShutdownServer = true;
    } else {
      playerCanShutdownServer = false;
    }
  }
  if (playerCanMovePlayers == false) {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck" data-name="editRightsInput" data-value="canMovePlayers" id="pCanMove" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Move</div></div>';
  } else {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck checked" data-name="editRightsInput" data-value="canMovePlayers" id="pCanMove" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Move</div></div>';
  }
  if (playerCanKillPlayers == false) {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck" data-name="editRightsInput" data-value="canKillPlayers" id="pCanKill" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Kill</div></div>';
  } else {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck checked" data-name="editRightsInput" data-value="canKillPlayers" id="pCanKill" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Kill</div></div>';
  }
  if (playerCanKickPlayers == false) {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck" data-name="editRightsInput" data-value="canKickPlayers" id="pCanKick" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Kick</div></div>';
  } else {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck checked" data-name="editRightsInput" data-value="canKickPlayers" id="pCanKick" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Kick</div></div>';
  }
  if (playerCanTemporaryBanPlayers == false) {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck" data-name="editRightsInput" data-value="canTemporaryBanPlayers" id="pCanTban" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Tban</div></div>';
  } else {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck checked" data-name="editRightsInput" data-value="canTemporaryBanPlayers" id="pCanTban" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Tban</div></div>';
  }
  if (playerCanPermanentlyBanPlayers == false) {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck" data-name="editRightsInput" data-value="canPermanentlyBanPlayers" id="pCanBan" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Ban</div></div>';
  } else {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck checked" data-name="editRightsInput" data-value="canPermanentlyBanPlayers" id="pCanBan" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Ban</div></div>';
  }
  if (playerCanEditGameAdminList == false) {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck" data-name="editRightsInput" data-value="canEditGameAdminList" id="pCanEdit" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Edit Rights</div></div>';
  } else {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck checked" data-name="editRightsInput" data-value="canEditGameAdminList" id="pCanEdit" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Edit Rights</div></div>';
  }
  if (playerCanEditBanList == false) {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck" data-name="editRightsInput" data-value="canEditBanList" id="pCanEditBanList" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Edit Ban List</div></div>';
  } else {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck checked" data-name="editRightsInput" data-value="canEditBanList" id="pCanEditBanList" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Edit Ban List</div></div>';
  }
  if (playerCanEditMapList == false) {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck" data-name="editRightsInput" data-value="canEditMapList" id="pCanEditMapList" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Edit Map List</div></div>';
  } else {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck checked" data-name="editRightsInput" data-value="canEditMapList" id="pCanEditMapList" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Edit Map List</div></div>';
  }
  if (playerCanUseMapFunctions == false) {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck" data-name="editRightsInput" data-value="canUseMapFunctions" id="pCanUseMapFunctions" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Use Map Functions</div></div>';
  } else {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck checked" data-name="editRightsInput" data-value="canUseMapFunctions" id="pCanUseMapFunctions" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Use Map Functions</div></div>';
  }
  if (playerCanAlterServerSettings == false) {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck" data-name="editRightsInput" data-value="canAlterServerSettings" id="pCanAlterServerSettings" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Alter Server Settings</div></div>';
  } else {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck checked" data-name="editRightsInput" data-value="canAlterServerSettings" id="pCanAlterServerSettings" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Alter Server Settings</div></div>';
  }
  if (playerCanEditReservedSlotsList == false) {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck" data-name="editRightsInput" data-value="canEditReservedSlotsList" id="pCanEditReservedSlotsList" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Edit Reserved Slot List</div></div>';
  } else {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck checked" data-name="editRightsInput" data-value="canEditReservedSlotsList" id="pCanEditReservedSlotsList" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Edit Reserved Slot List</div></div>';
  }
  if (playerCanEditTextChatModerationList == false) {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck" data-name="editRightsInput" data-value="canEditTextChatModerationList" id="pCanEditTextChatModerationList" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Edit Text Chat Moderation List</div></div>';
  } else {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck checked" data-name="editRightsInput" data-value="canEditTextChatModerationList" id="pCanEditTextChatModerationList" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Edit Text Chat Moderation List</div></div>';
  }
  if (playerCanShutdownServer == false) {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck" data-name="editRightsInput" data-value="canShutdownServer" id="pCanShutdownServer" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Shutdown Server</div></div>';
  } else {
    document.getElementById("checkBoxSwitches").innerHTML +=
      '<div class="biaCheck checked" data-name="editRightsInput" data-value="canShutdownServer" id="pCanShutdownServer" onclick="toggleBiaCheck(this)"><div class="biaCheckTrack"><div class="biaCheckKnob"></div></div><div class="biaCheckLabel">Can Shutdown Server</div></div>';
  }

  if (
    document.getElementById("popupelements").offsetHeight >
    document.getElementById("popup").offsetHeight
  ) {
    document.getElementById("popupelements").style.height = "100%";
  }
  biaI18nSoon(document.getElementById("popup"));
}

function adminrights(playerName) {
  let playerNameInline = playerName;
  /* raw name: handlers get it through biaArgRef(), display goes through biaEsc() */

  document.getElementById("popup").innerHTML =
    '<div id="titlepopup">Edit Admin Rights: ' +
    biaEsc(playerNameInline) +
    '<div id="close" onclick="closeEditAdminpopup()"></div></div>';
  document.getElementById("popup").innerHTML +=
    '<div id="popupelements"><div id="checkBoxSwitches"></div></div>';

  document.getElementById("popupelements").innerHTML +=
    '<div id="popupelement" onclick="deleteAdminRights(biaArg(' + biaArgRef(playerName) + '))">Delete</div>';
  document.getElementById("popupelements").innerHTML +=
    '<div id="popupelement" onclick="deleteAndSaveAdminRights(biaArg(' + biaArgRef(playerName) + '))">Delete & Save</div>';
  document.getElementById("popupelements").innerHTML +=
    '<div id="popupelement" onclick="applyAdminRights(biaArg(' + biaArgRef(playerName) + '))">Apply</div>';
  document.getElementById("popupelements").innerHTML +=
    '<div id="popupelement" onclick="saveAdminRights(biaArg(' + biaArgRef(playerName) + '))">Save</div>';
    biaI18nSoon(document.getElementById("popup"));
}

function deleteAdminRights(playerName) {
  const args = [playerName];
  WebUI.Call("DispatchEvent", "WebUI:DeleteAdminRights", JSON.stringify(args));
  if (typeof biaAdminList !== "undefined" && Array.isArray(biaAdminList)) {
    biaAdminList = biaAdminList.filter(function (a) {
      var n = typeof a === "string" ? a : a && (a.name || a[0]);
      return n !== playerName;
    });
    if (typeof biaRenderList === "function") biaRenderList();
  }
  setTimeout(function () { WebUI.Call("DispatchEvent", "WebUI:GetAdminList"); }, 400);
  setTimeout(function () { WebUI.Call("DispatchEvent", "WebUI:GetAdminList"); }, 1600);
  closeEditAdminpopup();
}

function deleteAndSaveAdminRights(playerName) {
  const args = [playerName];
  WebUI.Call(
    "DispatchEvent",
    "WebUI:DeleteAndSaveAdminRights",
    JSON.stringify(args)
  );
  if (typeof biaAdminList !== "undefined" && Array.isArray(biaAdminList)) {
    biaAdminList = biaAdminList.filter(function (a) {
      var n = typeof a === "string" ? a : a && (a.name || a[0]);
      return n !== playerName;
    });
    if (typeof biaRenderList === "function") biaRenderList();
  }
  setTimeout(function () { WebUI.Call("DispatchEvent", "WebUI:GetAdminList"); }, 400);
  setTimeout(function () { WebUI.Call("DispatchEvent", "WebUI:GetAdminList"); }, 1600);
  closeEditAdminpopup();
}

function applyAdminRights(playerName) {
  const checkboxes = document.querySelectorAll('.biaCheck[data-name="editRightsInput"]');
  const num = checkboxes.length;
  const args = [playerName];
  for (let i = 0; i < num; i++) {
    if (checkboxes[i].classList.contains("checked")) {
      args.push("true");
    } else {
      args.push("false");
    }
  }
  WebUI.Call("DispatchEvent", "WebUI:UpdateAdminRights", JSON.stringify(args));
  closeEditAdminpopup();
}

function saveAdminRights(playerName) {
  const checkboxes = document.querySelectorAll('.biaCheck[data-name="editRightsInput"]');
  const num = checkboxes.length;
  const args = [playerName];
  for (let i = 0; i < num; i++) {
    if (checkboxes[i].classList.contains("checked")) {
      args.push("true");
    } else {
      args.push("false");
    }
  }
  WebUI.Call(
    "DispatchEvent",
    "WebUI:UpdateAndSaveAdminRights",
    JSON.stringify(args)
  );
  closeEditAdminpopup();
}

function closeEditAdminpopup() {
  playerCanMovePlayers = false;
  playerCanKillPlayers = false;
  playerCanKickPlayers = false;
  playerCanTemporaryBanPlayers = false;
  playerCanPermanentlyBanPlayers = false;
  playerCanEditGameAdminList = false;
  playerCanEditBanList = false;
  playerCanEditMapList = false;
  playerCanUseMapFunctions = false;
  playerCanAlterServerSettings = false;
  playerCanEditReservedSlotsList = false;
  playerCanEditTextChatModerationList = false;
  playerCanShutdownServer = false;
  closepopup();
}

function setOwnerRights() {
  isOwner = true;
  biaRefreshAdminUi();
}
// for the local Player:
function biaTruthy(v) {
  return v === true || v === 1 || v === "1" || v === "true";
}
function getAdminRights(abilities) {
  if (abilities == null) {
    admin = false;
    canMovePlayers = false;
    canKillPlayers = false;
    canKickPlayers = false;
    canTemporaryBanPlayers = false;
    canPermanentlyBanPlayers = false;
    canEditGameAdminList = false;
    canEditBanList = false;
    canEditMapList = false;
    canUseMapFunctions = false;
    canAlterServerSettings = false;
    canEditReservedSlotsList = false;
    canEditTextChatModerationList = false;
    canShutdownServer = false;
    biaRefreshAdminUi();
    return;
  }
  admin = true;
  canMovePlayers = biaTruthy(abilities.canMovePlayers);
  canKillPlayers = biaTruthy(abilities.canKillPlayers);
  canKickPlayers = biaTruthy(abilities.canKickPlayers);
  canTemporaryBanPlayers = biaTruthy(abilities.canTemporaryBanPlayers);
  canPermanentlyBanPlayers = biaTruthy(abilities.canPermanentlyBanPlayers);
  canEditGameAdminList = biaTruthy(abilities.canEditGameAdminList);
  canEditBanList = biaTruthy(abilities.canEditBanList);
  canEditMapList = biaTruthy(abilities.canEditMapList);
  canUseMapFunctions = biaTruthy(abilities.canUseMapFunctions);
  canAlterServerSettings = biaTruthy(abilities.canAlterServerSettings);
  canEditReservedSlotsList = biaTruthy(abilities.canEditReservedSlotsList);
  canEditTextChatModerationList = biaTruthy(abilities.canEditTextChatModerationList);
  canShutdownServer = biaTruthy(abilities.canShutdownServer);
  biaRefreshAdminUi();
}
function biaIsMapAdmin() {
  return isOwner === true || canUseMapFunctions === true || canEditMapList === true;
}
function biaRefreshAdminUi() {
  biaEnforceTabs();
  biaEnsureQueuePanel();
  biaRenderQueue();
  // Vote/Insta buttons depend on rights: rebuild locally from the cached list,
  // then ask the server for a fresh copy (throttled).
  biaRebuildMapListsFromCache();
  biaRequestMapRotation(false);
}

/* Region v3.3 back button for the player / admin popups */
var biaPopupStack = [];

function biaPopupOpen(p_Fn, p_Args) {
  biaPopupStack.push({ fn: p_Fn, args: p_Args });
  p_Fn.apply(null, p_Args);
  biaPopupAttachBack();
}

function biaPopupAttachBack() {
  var title = biaById("titlepopup");
  if (!title || biaPopupStack.length < 2 || biaById("biaPopupBack")) {
    return;
  }
  var btn = document.createElement("div");
  btn.id = "biaPopupBack";
  btn.onclick = biaPopupBack;
  title.insertBefore(btn, title.firstChild);
}

function biaPopupBack() {
  if (biaPopupStack.length < 2) {
    return;
  }
  biaPopupStack.pop();
  var prev = biaPopupStack[biaPopupStack.length - 1];
  biaPopupStack.pop();
  biaPopupOpen(prev.fn, prev.args);
}

/* Endregion */
