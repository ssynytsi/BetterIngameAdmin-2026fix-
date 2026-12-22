/* Region IsAdmin */
isOwner = false;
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
/* Endregion */

/* Region Mute */
playersMuted = [];
channelsMuted = [];
adminChannel = false;
allChannel = false;
teamChannel = false;
squadChannel = false;
/* Endregion */

/* Region Scoreboard Place */
place1 = 0;
place2 = 0;
place3 = 0;
place4 = 0;
/* Endregion */

/* Region Votings */
novotes = 0;
yesvotes = 0;
secondsLeft = 0;
isVoteInProgress = false;
/* Endregion */

/* Region SquadCount */
const squadCount = [];
maxSquadSize = 4;
/* Endregion */

/* Region Local Player */
localPlayer = "";
localPlayerSquad = 9999;
localPlayerIsSquadLeader = false;
localPlayerIsSquadPrivate = false;
localPing = "–";
/* Endregion */

/* Region Client Settings */
toggleScoreboard = false;
showHideVotings = true;
showPing = false;
/* Endregion */

/* Region Admin actions for player */
teamIdToSwitch = "1";
teamNameToSwitch = "Team US";
squadIdToSwitch = "0";
squadNameToSwitch = "No Squad";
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
/* Endregion */

/* Region presets */
varsPresetNormal = true;
varsPresetInfantry = true;
varsPresetHardcore = true;
varsPresetHardcoreNoMap = true;
/* Endregion */

/* Region Assist */
isInAssistQueue = false;
enableAssistFunction = true;
/* Endregion */

/* Region v3.3 (ported from BetterIngameAdmin 0.3.3) */
var biaEor = { insta: { menu: 2, msg: 2, board: 2 }, regular: { menu: 15, msg: 4, board: 4 } };
var biaEorMin = 2;
var biaMapChangeMode = "endround";
var biaInstaOpen = false; // whether instavote is open to all players (mod.db instavote_open)
var biaEorSendTimer = {};
var biaEorRequested = false;
var biaClearArmed = null;
var biaHideEnemyKits = false;
var biaLogOpen = {};
var biaPlaceTries = 0;
var biaPlaceTimer = null;
var biaTablesBox = null; /* last valid tables box in #scoreboard-local px */
var biaStatsView = "round";
var biaRotTimer = null;
var biaRotData = null;
var BIA_LOG_CATS = [
  { id: "chat", label: "Chat messages", ctl: true, rx: /^\S.* (said|yelled|BIG-yelled): / },
  { id: "danger", main: true, rx: /\b(kicked|banned|temp-banned|unbanned)\b/i },
  { id: "player", main: true, rx: /( moved .+ to team | killed |promoted|admin rights|removed admin|swapped teams|assisted)/i },
  { id: "map", label: "Map rotation & votes", ctl: true, rx: /(queue|favorite|maplist|insta|map vote|next map|next round|restarted the round|forced|map change)/i },
  { id: "settings", label: "Server & mod settings", ctl: true, rx: /(preset|mod settings|server name|end-of-round|round end|enemy kit|password)/i },
  { id: "upkeep", label: "Log & stats upkeep", rx: /(admin log|rotation stats)/i }
];
/* Endregion */
var biaRotPage = 0;
var BIA_ROT_PAGE_SIZE = 15;
