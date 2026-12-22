/* Region Manage Mod Settings */
/* binds tooltips + translates the Mod Settings rows (called by manageModSettings)
   cc:mod-settings-general */
function showGeneralModSettings() {
  var page = document.getElementById("manageModSettings");
  if (page) {
    try {
      biaBindTooltips(page); // once per element, safe to repeat
    } catch (e) {}
  }
  biaI18nSoon(page);
}

function manageModSettings() {
  biaKbRelease();
  document.getElementById("serverInfo").style.display = "none";
  document.getElementById("tables").style.display = "none";
  document.getElementById("clientSettings").style.display = "none";
  document.getElementById("serverSetupSettings").style.display = "none";
  document.getElementById("managePresetsSettings").style.display = "none";
  document.getElementById("manageModSettings").style.display = "flex";
  showGeneralModSettings();
  //WebUI.Call('DispatchEvent', 'WebUI:GetPresetsSettings');
}

function toggleEnemyCorpsesScoreboard() {
  if (biaGetVal("showEnemyCorpses") == "Yes") {
    document.getElementById("showEnemyCorpses").innerHTML = "No";
  } else {
    document.getElementById("showEnemyCorpses").innerHTML = "Yes";
  }
  biaI18nSoon(document.getElementById("manageModSettings"));
}
function plusVoteDuration() {
  let newValue =
    parseInt(document.getElementById("showVoteDuration").innerHTML) + 15;
  document.getElementById("showVoteDuration").innerHTML = newValue;
  biaI18nSoon(document.getElementById("manageModSettings"));
}
function plusCooldownBetweenVotes() {
  let newValue =
    parseInt(document.getElementById("showCooldownBetweenVotes").innerHTML) +
    15;
  document.getElementById("showCooldownBetweenVotes").innerHTML = newValue;
}
function plusMaxVotingStartsPerPlayer() {
  let newValue =
    parseInt(
      document.getElementById("showMaxVotingStartsPerPlayer").innerHTML
    ) + 1;
  document.getElementById("showMaxVotingStartsPerPlayer").innerHTML = newValue;
}
function plusVotingParticipation() {
  let newValue = Math.min(
    100,
    parseInt(
      document.getElementById("showMaxVotingParticipationNeeded").innerHTML
    ) + 1
  );
  document.getElementById("showMaxVotingParticipationNeeded").innerHTML =
    newValue;
}
function minusVoteDuration() {
  let newValue =
    parseInt(document.getElementById("showVoteDuration").innerHTML) - 15;
  if (newValue >= 0) {
    document.getElementById("showVoteDuration").innerHTML = newValue;
  } else {
    document.getElementById("showVoteDuration").innerHTML = "0";
  }
  biaI18nSoon(document.getElementById("manageModSettings"));
}
function minusCooldownBetweenVotes() {
  let newValue =
    parseInt(document.getElementById("showCooldownBetweenVotes").innerHTML) -
    15;
  if (newValue >= 0) {
    document.getElementById("showCooldownBetweenVotes").innerHTML = newValue;
  } else {
    document.getElementById("showCooldownBetweenVotes").innerHTML = "0";
  }
}
function minusMaxVotingStartsPerPlayer() {
  let newValue =
    parseInt(
      document.getElementById("showMaxVotingStartsPerPlayer").innerHTML
    ) - 1;
  if (newValue >= 0) {
    document.getElementById("showMaxVotingStartsPerPlayer").innerHTML =
      newValue;
  } else {
    document.getElementById("showMaxVotingStartsPerPlayer").innerHTML = "0";
  }
}
function minusVotingParticipation() {
  let newValue =
    parseInt(
      document.getElementById("showMaxVotingParticipationNeeded").innerHTML
    ) - 1;
  if (newValue >= 0) {
    document.getElementById("showMaxVotingParticipationNeeded").innerHTML =
      newValue;
  } else {
    document.getElementById("showMaxVotingParticipationNeeded").innerHTML = "0";
  }
}
function toggleEnableAssist() {
  if (biaGetVal("showEnableAssistFunction") == "On") {
    document.getElementById("showEnableAssistFunction").innerHTML = "Off";
  } else {
    document.getElementById("showEnableAssistFunction").innerHTML = "On";
  }
  biaI18nSoon(document.getElementById("manageModSettings"));
}
function toggleShowLoadingScreenInfo() {
  if (biaGetVal("showLoadingScreenInfo") == "Yes") {
    document.getElementById("showLoadingScreenInfo").innerHTML = "No";
  } else {
    document.getElementById("showLoadingScreenInfo").innerHTML = "Yes";
  }
  biaI18nSoon(document.getElementById("manageModSettings"));
}
function resetGeneralModSettings() {
  document.getElementById("showEnemyCorpses").innerHTML = "Yes";
  document.getElementById("showVoteDuration").innerHTML = "30";
  document.getElementById("showCooldownBetweenVotes").innerHTML = "0";
  document.getElementById("showMaxVotingStartsPerPlayer").innerHTML = "3";
  document.getElementById("showMaxVotingParticipationNeeded").innerHTML = "50";
  document.getElementById("showEnableAssistFunction").innerHTML = "On";
  document.getElementById("showLoadingScreenInfo").innerHTML = "Yes";

  WebUI.Call("DispatchEvent", "WebUI:ResetGeneralModSettings");
  closeSmart();
}
function resetAndSaveGeneralModSettings() {
  document.getElementById("showEnemyCorpses").innerHTML = "Yes";
  document.getElementById("showVoteDuration").innerHTML = "30";
  document.getElementById("showCooldownBetweenVotes").innerHTML = "0";
  document.getElementById("showMaxVotingStartsPerPlayer").innerHTML = "3";
  document.getElementById("showMaxVotingParticipationNeeded").innerHTML = "50";
  document.getElementById("showEnableAssistFunction").innerHTML = "On";
  document.getElementById("showLoadingScreenInfo").innerHTML = "Yes";

  WebUI.Call("DispatchEvent", "WebUI:ResetAndSaveGeneralModSettings");
  closeSmart();
}
function applyGeneralModSettings() {
  modSettings = [];
  if (biaGetVal("showEnemyCorpses") == "Yes") {
    modSettings.push(true);
  } else {
    modSettings.push(false);
  }
  modSettings.push(biaGetVal("showVoteDuration"));
  modSettings.push(
    biaGetVal("showCooldownBetweenVotes")
  );
  modSettings.push(
    biaGetVal("showMaxVotingStartsPerPlayer")
  );
  modSettings.push(
    biaGetVal("showMaxVotingParticipationNeeded")
  );
  if (biaGetVal("showEnableAssistFunction") == "On") {
    modSettings.push(true);
  } else {
    modSettings.push(false);
  }
  if (biaGetVal("showLoadingScreenInfo") == "Yes") {
    modSettings.push(true);
  } else {
    modSettings.push(false);
  }
  WebUI.Call(
    "DispatchEvent",
    "WebUI:ApplyGeneralModSettings",
    JSON.stringify(modSettings)
  );
  closeSmart();
}
function saveGeneralModSettings() {
  modSettings = [];
  if (biaGetVal("showEnemyCorpses") == "Yes") {
    modSettings.push(true);
  } else {
    modSettings.push(false);
  }
  modSettings.push(biaGetVal("showVoteDuration"));
  modSettings.push(
    biaGetVal("showCooldownBetweenVotes")
  );
  modSettings.push(
    biaGetVal("showMaxVotingStartsPerPlayer")
  );
  modSettings.push(
    biaGetVal("showMaxVotingParticipationNeeded")
  );
  if (biaGetVal("showEnableAssistFunction") == "On") {
    modSettings.push(true);
  } else {
    modSettings.push(false);
  }
  if (biaGetVal("showLoadingScreenInfo") == "Yes") {
    modSettings.push(true);
  } else {
    modSettings.push(false);
  }
  WebUI.Call(
    "DispatchEvent",
    "WebUI:SaveGeneralModSettings",
    JSON.stringify(modSettings)
  );
  closeSmart();
}
function refreshModSettings(args) {
  if (args[0] == true) {
    document.getElementById("showEnemyCorpses").innerHTML = "Yes";
  } else {
    document.getElementById("showEnemyCorpses").innerHTML = "No";
  }
  document.getElementById("showVoteDuration").innerHTML = args[1];
  document.getElementById("showCooldownBetweenVotes").innerHTML = args[2];
  document.getElementById("showMaxVotingStartsPerPlayer").innerHTML = args[3];
  document.getElementById("showMaxVotingParticipationNeeded").innerHTML =
    args[4];
  enableAssistFunction = args[5];
  if (args[5] == true) {
    document.getElementById("showEnableAssistFunction").innerHTML = "On";
  } else {
    document.getElementById("showEnableAssistFunction").innerHTML = "Off";
  }
  if (args[6] == true) {
    document.getElementById("showLoadingScreenInfo").innerHTML = "Yes";
  } else {
    document.getElementById("showLoadingScreenInfo").innerHTML = "No";
  }
}
/* Endregion */
