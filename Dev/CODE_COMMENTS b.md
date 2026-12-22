# BetterIngameAdmin — code comments

The long "why" stories live here, not in the code. The code keeps a short
comment (what it does, or the one warning that stops someone breaking it)
and a key like `cc:endround-guards`. Search the code for the key to find the
spot, search this file for the key to read the story.

Entry format: `## cc:<key> — title`, the files, then the story. When code
changes, update or delete its entry in the same commit.

## cc:sb-hover — Stuck scoreboard hover

Files: ui/script/scoreboard.js, ui/script/script.js

The rows are kept between openings (cc:fast-tab), and Gameface keeps `:hover`
on an element until the mouse moves again. Mouseout never fires once the GUI
is hidden, so the white row (and the blue squad highlight from
showWholeSquad) stayed lit when the scoreboard came back. A capturing
mouseover listener remembers the last hovered player row; clearScoreboardBody
swaps that row for `cloneNode(true)` (a new element has no hover state until
the mouse moves) and clears every inline squad background.
Only rows directly inside `.sbBody` are swapped. The first version also
swapped the header row (`#firstrow`, also an `.sbRow`): cloneNode does not
copy JS properties, so the header cells lost their i18n markers (`_biaEn` /
`_biaOut`) and stayed in the language of the moment (RU "ОЧКИ/ПИНГ" on one
half after switching to ZH/JA/UK, squares in EN). Rule: never clone or
re-create a node the i18n engine has translated; set its text through
biaSetT or let biaI18nNode re-translate it.
Augusta's fork removed the v3.x `.biaHover` mirroring (which re-applied the
hover after each refresh), but the kept rows still carried the stale state.

## cc:next-round-timing — Next Round uses the Instavote timings

Files: ext/Server/Admin.lua

Next Round is an admin's "change the map now" like Insta, so in End round
mode it uses the insta EOR profile (the blue box in Map Rotation groups the
Map change method with those timings). Regular is left for passed votes and
normal round ends. The queue panel's ">>" (load queue head now) did the same
as Next Round, which already flushes a pending queue save, so the button,
WebUI:ForceNextFromQueue and BiaManager:OnForceNextFromQueue were removed.
Difference worth knowing: Next Round loads the map shown as "Next Map"; if an
admin picked a different next map in the list, that one wins over the queue
head (">>" forced the queue head).

## cc:tips — Rotating announcements + feature tips

Files: ext/Server/BiaWelcome.lua, ui/script/welcome.js, ui/script/core.js, ui/script/clientsettings.js, ui/lang/*.js

The server only sends a counter `n` and `general` (= Welcome plugin on AND
"Rotating announcements" on). It ticks every "Announcement interval" even
when the plugin is off, because feature tips are each player's own switch
(Settings -> General -> Feature Tips, stored in biaPrefs.tips on that PC,
default On). An admin can't turn tips off for players; a player can turn
them on even when the admin turned all announcements off.
Each client picks its own line: both on = general and tip alternate, one on
= that one every tick, both off = nothing. Players get `tips` (things every
player can open: scoreboard, own/other player popup, F8/F9, Map Rotation
vote, Settings, zoom/language bar); admins and the owner get `tips` +
`adminTips`. The client knows its own rights, so no per-player sends.
Augusta's 4th line ("Rules and the map rotation are in the Server Setup
page") was wrong (no rules page; Map Rotation is its own tab, Server Setup
is admin-only) and was replaced by the tips. The menu opens with a
right-click (IDB_Button_1), not a left click.

## cc:deploy-menu — Full menu on the deploy screen, deploy screen hidden

Files: ext/Client/Scoreboard.lua

The right-click that turns the Tab scoreboard into the clickable menu is read
with InputManager:WentMouseButtonDown. On the deploy screen (and the end of
round) the game's own UI owns the cursor and that right-click never opened
the menu, so a dead player only got the scoreboard and could not vote, e.g.
when no flag was left to spawn on. Tab while dead (no soldier, not
spectator, not end of round) opens the full menu right away (OpenMenu).

Hiding the deploy screen: the BIA menu only draws over the game UI, so clicks
also hit the deploy buttons underneath, and VU can't hide or pop a screen
that is already up; it can only change a screen while it is being pushed.
Try 1 (swallowed): let Tab through so BF3 pushes its scoreboard, swap that
for the emptied ScoreboardBackScreen like the Esc -> Scoreboard path. In game
the deploy-screen scoreboard is `ScoreboardTwoTeamsHUD32Screen` (not in the
Esc-path list, so nothing was swapped and BF3's scoreboard stayed up), and
it lives in the HUD graph anyway, so swapping it would not cover the deploy
screen.
Try 2 (failed): remember the deploy screen's push (screen, graph priority,
parent graph) and use BF3 scoreboard pushes as carriers to put an empty
screen into the deploy screen's graph. In game, Tab on the deploy screen
pushes no scoreboard at all (HUD32 only comes once, by itself, right after
the deploy screen), so there was nothing to carry the swap.
Try 3 (current): the in-game menu. The log shows that leaving IngameMenuMP
re-pushes the deploy screens (SpawnScreenTicketCounter*, SpawnButtonScreen,
SpawnScreenPC), so the Esc menu takes the deploy screen's place. The swap
works (tested: with BIA open, a real Esc swapped the menu and the deploy
buttons were gone). Turning Tab into UIInputAction_Menu through
UI:InputConceptEvent did NOT open the menu (BF3 ignores it), so BIA presses
the game's Esc itself through `Input:PreUpdate` ->
`ConceptCache:SetLevel(concept, level)`. Tested in game 2026-12-19, all
failed: ConceptMenu for one frame; then (after outside suggestions)
WebUI:ResetKeyboard()/ResetMouse() first, BIA's menu taking the mouse only
after the swap, and proper taps (up, down 2 frames, up) of ConceptMenu (69),
ConceptCancel (71) and ConceptBack (78) in turn. The log confirmed
"Input:PreUpdate runs on the deploy screen", so the hook runs but BF3 opens
its menu from the real keyboard only. Conclusion: a mod can't open BF3's
in-game menu. Don't retry these.
ConceptSpawnMenu (70) taps on open/close: tested 2026-12-19, nothing
happened either; removed with the Input:PreUpdate hook.

Long Esc (2 s) to open BIA over an emptied BF3 menu: tested 2026-12-19,
can't work: BF3 opens its menu on Esc key-DOWN (seen in game), so the
menu is up before any hold time is known. Removed.
Side notes from that test: InputManager does see Esc down/up on the deploy
screen, but the hold always read 0.0 s although down and up were ~1 s
apart, so SharedUtils:GetTime() doesn't advance there; time a hold with
summed Engine:Update deltas instead.

## cc:roster — Real-player roster

Files: ext/Server/BiaManager.lua

Original comment (ext/Server/BiaManager.lua):

```
Region real-player roster
A human is whoever fired Player:Authenticated (bots never do). After a mod
hot reload nobody fires it again, so those players start as UNKNOWN (nil),
never as "all human". An unknown player is resolved from evidence the
engine has: a real account has a non-zero account GUID, a bot has none.
Until resolved, an unknown player counts as neither human nor bot.
```

## cc:admin-log-created — Admin log `created` column

Files: ext/Server/BiaManager.lua

Original comment (ext/Server/BiaManager.lua):

```
one-time upgrade per server start: admin_log gets the unix-time column
(ALTER fails harmlessly when it exists). Rows without it (older mod.db,
or written by a build that dropped the column) get it from their local
`ts` text: the 'utc' modifier turns that LOCAL time into UTC seconds.
```

## cc:hot-reload-rights — Rights after a hot reload

Files: ext/Server/BiaManager.lua, ext/Server/GameAdmin.lua, ext/Server/ServerOwner.lua

Original comment (ext/Server/BiaManager.lua):

```
The WebUI says it finished loading (boot.js). After a mod hot reload the
server's 1 s re-auth in __init__.lua fires while the clients are still
reloading their UI, so owner/admin rights got lost. Answering the client's
own "ready" always lands. Never assigns a NEW owner, only re-sends.
```

Original comment (ext/Server/GameAdmin.lua):

```
The gameadmin extension sends its list only when IT loads a level. After
a mod reload BIA's list was empty until the next map, so admins lost
their rights. BIA keeps the last list it got in mod.db and uses it until
gameadmin sends a fresh one (GameAdmin:Clear + GameAdmin:Player).
```

Original comment (ext/Server/ServerOwner.lua):

```
the owner used to be read only when something asked vars.serverOwner
(level load). After a mod reload m_Owner was nil, so the owner had no
rights - and the hot-reload re-auth could even hand ownership to the
first player in the list (the table is dropped on a new owner).
```

## cc:bia-reload — bia.reload soft reload

Files: ext/Server/BiaManager.lua

Original comment (ext/Server/BiaManager.lua):

```
bia.reload (RCON / Procon): BIA's own "reload" without touching other
extensions. VU can't unload ONE extension's Lua (modList.ReloadExtensions
reloads them all, fun-bots included), so this is a soft reload: every
cached setting is re-read from mod.db, owner + admins restored, the roster
re-checked, and every player gets rights + UI state again. Code changes
still need modList.ReloadExtensions.
```

## cc:favorites — Favorites by engine code

Files: ext/Server/BiaManager.lua

Original comment (ext/Server/BiaManager.lua):

```
Load a favorite: every entry is resolved by engine code (map + mode).
Entries no longer in the rotation are appended to the LIVE rotation with
mapList.add (maplist.txt on disk is untouched), so every map still plays.
A later "Reload maplist.txt" drops those extra entries again.
```

## cc:endround — mapList.endRound vs runNextRound

Files: ext/Server/BiaManager.lua

Original comment (ext/Server/BiaManager.lua):

```
Region end of round (mapList.endRound + EOR screen profiles)
mapList.runNextRound aborts the round: no end-of-round sequence, and the
players' kills/deaths/score carry into the next map (the engine refuses
to reset them from Lua). mapList.endRound <team> runs the real end of
round, so stats reset normally. Its screen timing comes from the profile
sent to ext/Shared/BiaEndOfRound.lua right before.
```

## cc:endround-guards — End round safety nets

Files: ext/Server/BiaManager.lua

Original comment (ext/Server/BiaManager.lua):

```
Map change entry point for Insta and Next Round (both use the insta EOR profile).
"End round" mode: mapList.endRound + EOR profile. Safety nets, because a
stuck "round is ending" flag blocked every later map change until a level
load (switching modes looked like it broke End round):
* the flag expires after the EOR time + 30 s,
* our own restartRound no longer sets it (see OnRoundOver),
* if endRound answers OK but no RoundOver follows within 8 s, the map is
changed with runNextRound (+ restart after load to reset scores),
* the winning-team lookup can't throw (Gun Master etc.).
```

## cc:rotation-stats — Round stats + rotation totals

Files: ext/Server/BiaManager.lua

Original comment (ext/Server/BiaManager.lua):

```
Region per-round stats + rotation totals
Round stats: reset on every Level:Loaded. If the engine refuses the write
(read-only property), a per-player baseline makes the BANKED numbers
correct anyway (delta = now - baseline).
Rotation totals: banked once per map (RoundOver, or Level:Destroy for maps
skipped with Next Round). A rotation = as many maps as the queue holds, or
the whole map list without a queue; then the totals start over.
```

## cc:update-check — Update check

Files: ext/Server/updateCheck.lua

Original comment (ext/Server/updateCheck.lua):

```
Results go through BiaLog:Always, so they show at every log level. An
outdated mod is a warning line now, not error() (that printed a red script
error at every start and was likely why the check had been switched off).
```

## cc:logging — Logging level 6 / print()

Files: ext/Server/BiaLog.lua

Original comment (ext/Server/BiaLog.lua):

```
print() replacement for the classic BIA / original-mod logs ("BIA - QUEUE -
...", "ADMIN - ...", "VOTEKICK: ..."). They are NOT part of the 1-5 levels
(those stay exactly as the fork made them); level 6 prints them, unchanged,
next to the [BIA][...] lines. Menu open/closed never shows at 6.
```

## cc:tickets — Ticket values plugin

Files: ext/Server/BiaTickets.lua

Original comment (ext/Server/BiaTickets.lua):

```
Per-game-mode ticket setting (P0).

One percentage per game mode, applied through the RCON command
"vars.gameModeCounter". That is the only setting that works for every mode:
* Conquest / Conquest Assault / Rush: scales the starting ticket pool
    (the team that runs out first loses),
* Team Deathmatch / Squad Deathmatch / Domination / Scavenger
    Tank&nbsp;Superiority / Air Superiority: scales the score limit
    (both teams start at 0, first to reach the limit wins),
* Capture the Flag: scales the flag/ticket limit.

When to set it: the engine reads the counter when the level loads, so it is
written right after a round ends (before the next map loads). A mismatch is
only logged on level load, never "fixed" in the middle of a running round.

Edit MODE_PERCENT below, restart the server, play one round per mode and
read the "BIA - TICKETS - ..." console lines.
```

Original comment (ext/Server/BiaTickets.lua):

```
RCON answers { 'OK', '<value>' }: the number is the SECOND word
(reading the first one made every read fail, so the mismatch check on
level load never saw a value)
```

## cc:hud-not-chat — Notices are HUD lines, not chat

Files: ext/Server/BiaKills.lua, ext/Server/BiaRound.lua, ext/Server/BiaWelcome.lua, ui/script/kills.js, ui/script/welcome.js, ui/script/round.js

Original comment (ext/Server/BiaKills.lua):

```
Kill announcements (ProCon "Server Kills" port, phase 1).

The server never builds text: it decides WHAT happened and broadcasts a
small structured event. Every client draws the line with its OWN UI
language, which is why the announcements follow the language of each
player's UI. They are drawn by the mod's HUD overlay (same path as the big
yell) and not posted to the BF3 chat box, because BF3 chat cannot draw CJK
and a single chat line can only ever have one language for the whole server.

Settings live in mod.db ("kills_<key>", master switch "kills_enabled") and
are edited in the "Extra plugins -> Kill announcements" page.
```

Original comment (ext/Server/BiaRound.lua):

```
Round summary broadcast (extra plugin): at the start of the next round every
player sees the most kills, the top score and the ACE squad of the round that
just ended. The server sends numbers and names only; every client renders the
line in its own UI language, like the kill feed and the welcome notices.
```

Original comment (ext/Server/BiaWelcome.lua):

```
Welcome / leave notices and rotating announcements (extra plugin).

Same rule as the kill feed: the server only says what happened, every client
draws the line in its own UI language. Notices therefore never depend on the
server language and always fit the CJK font.

Settings live in mod.db ("welcome_<key>", master switch "welcome_enabled")
and are edited in the "Extra plugins -> Welcome" page.
```

Original comment (ui/script/kills.js):

```
      -> biaKillFeed(p): rendered here with the language packs, so every player
      reads them in their own UI language (switching the language changes new
      lines immediately). They are HUD lines, not game chat: BF3 chat cannot
      draw Chinese/Japanese and a chat line can only have one language.
```

Original comment (ui/script/welcome.js):

```
                                    { kind: welcome|join|leave|announce, name, n }

Every player reads the notice in their own UI language (language packs), and
the text never goes through the BF3 chat box.
```

Original comment (ui/script/round.js):

```
Like the other notices, the text is drawn by each player's own UI in their
own language and never goes into the game chat.
```

## cc:eor-module — Shared end-of-round module

Files: ext/Shared/BiaEndOfRound.lua

Original comment (ext/Shared/BiaEndOfRound.lua):

```
End-of-round screen timing (merged from the "end of round time" mod).
Runs on server AND client (ext/Shared). Server BiaManager picks a profile
(Instavote / Regular) right before it calls mapList.endRound.

Changes vs the original mod:
* keeps references to the loaded instances and re-applies new values to
them immediately, so a profile switch mid-round can take effect without
waiting for the next level load (the original only applied at load).
* the NetEvent is only subscribed on the CLIENT. The original also
subscribed it on the server, so any client could change server timing.
```

## cc:kit-cache — Kit label cache

Files: ext/Client/Scoreboard.lua

Original comment (ext/Client/Scoreboard.lua):

```
CharacterCustomizationAsset() goes through the engine asset manager, so asking
it for every player on every refresh piles up engine objects while the menu is
left open. Cache the label per player and only look up again when his
customization actually changed.
```

## cc:boot-hooks — boot.js wrappers

Files: ui/script/boot.js

Original comment (ui/script/boot.js):

```
boot.js - LOADED LAST (see index.html)

Every wrapper that extends a function defined in another file is installed
here, after all files are loaded. Installing them inside the feature files
depended on the <script> order: a wrapper in tickets.js around
clearScoreboardBody (defined later in script.js) was silently skipped.
biaHook() logs a missing target instead of skipping it quietly.

Where a feature only needs "also do X", prefer calling X directly in the
function body (clearScoreboardBody, biaEnforceTabs, the scoreboard flushes
and biaApplyLang do that now). What is left here are cross-cutting rules
that apply to MANY entry points (every tab switch).
```

## cc:fav-dropdown — Favorites dropdown on top

Files: ui/script/features.js

Original comment (ui/script/features.js):

```
The open list is moved to the end of #scoreboard and placed under the
Favorites button: inside the queue panel it painted UNDER the queue list,
the Say row and the tools (Gameface paints same-level siblings in DOM
order, and the panel rows each make their own stacking context).
```

## cc:fav-after-clear — Favorite right after Clear

Files: ui/script/features.js

Original comment (ui/script/features.js):

```
picking a favorite REPLACES the queue on the server, which answers with
the new queue: drop the 8 s echo guard of an earlier local edit (Clear,
drag, X), otherwise that answer was ignored and the list stayed empty
```

## cc:cp1251 — Typing in RU/UK

Files: ui/script/features.js

Original comment (ui/script/features.js):

```
typing in RU/UK
VU passes typed keys to the page in the Windows ANSI code page: with a
Russian/Ukrainian layout that is Windows-1251, read as Latin-1, so
"фыва" arrived as "ôûâà". Map those bytes back to Cyrillic (incl.
Ukrainian Ґ Є І Ї). Pasted text is already correct and is untouched.
Side effect: Western accented letters (é, ü) typed on a keyboard would
also turn Cyrillic - fine for EN/RU/UK/ZH/JA players.
```

## cc:vote-index — Map vote by list index

Files: ui/script/mapqueue.js

Original comment (ui/script/mapqueue.js):

```
k is the 1-based map list index - the same base the queue and
BiaManager:ApplyNextMap use (they subtract 1 for RCON). Sending k-1 here
made a passed vote load the map ABOVE the one voted for.
```

Original comment (ui/script/mapqueue.js):

```
only the list index goes to the server: it reads map + mode from its own
map list (client-sent labels used to end up in chat and in other UIs)
```

## cc:vote-result — Vote result shown a few seconds

Files: ui/script/mapqueue.js

Original comment (ui/script/mapqueue.js):

```
Show the result for a few seconds instead of vanishing (a vote that
passes instantly - e.g. you + bots only - used to flash for ~1s).
```

## cc:mod-settings-general — Mod Settings General tab

Files: ui/script/modsettings.js

Original comment (ui/script/modsettings.js):

```
The General tab in index.html calls this on click, but the function was
never defined (upstream 0.3.1/0.3.3 both miss it), so clicking the tab
threw "showGeneralModSettings is not a function".
(the General sub tab was removed: it was the only tab, and clicking it set
display:flex on the settings block, which laid the rows out side by side)
```

## cc:fast-tab — Rows kept for fast Tab

Files: ui/script/script.js

Original comment (ui/script/script.js):

```
The rendered rows are kept on purpose: reopening the scoreboard reuses
them (biaShowScoreboardFast), so fast Tab tapping does not rebuild the
whole board every time. Only the level change clears the bodies.
```

## cc:menu-open — Menu open on every click

Files: ui/script/topbar.js

Original comment (ui/script/topbar.js):

```
Scoreboard.lua calls this on EVERY left click while the menu is open.
Rebuilding the admin UI + zoom each time was wasted work and could steal
focus from a field being clicked. Only do the full setup when opening.
```

## cc:sb-buffer — Scoreboard row buffer

Files: ui/script/scoreboard.js

Original comment (ui/script/scoreboard.js):

```
Rows are buffered and written once per table per update instead of one
innerHTML += per player (that re-parsed the whole table every row: O(n^2)).
```

## Older moved comments (0.4.1 merge, Augusta's fork)

Moved out of the code when the fork was merged; located by the code line:

 `ui/script/core.js`

**At** `var biaKbOn = false;`

> --- keyboard ownership --------------------------------------------------
> Gameface: WebUI.Call("EnableKeyboard") alone is not reliable, which is why
> the chat key ("J") had to be pressed first (and then both the chat and the
> field got the keys). Every toggle also goes to ext/Client/BiaExtras.lua,
> which calls WebUI:EnableKeyboard() from Lua and blocks game UI hotkeys
> (chat, etc.) while a field is being typed in.
> Rules: click a text field -> keyboard on. Click anything else, Enter or
> Esc -> keyboard off. A spurious blur (Gameface re-focusing the view) is
> undone automatically, so you never have to click back after each key.

### `ui/script/features.js`

**At** `function biaFavPick(i) {`

> Picking a favorite replaces the current queue. The SERVER resolves every
> entry by engine code (map + mode): maps still in the rotation are used as
> they are, maps that are no longer there are appended to the live rotation
> with mapList.add (maplist.txt itself is not modified), so every favorite
> map can still be played. Old favorites saved before codes were stored are
> matched by name + mode against the current list first.

**At** `mapCode = mapCode || biaCodeFromName("maps", want.name);`

> Old favorite without engine codes: its names were saved in whatever
> language the admin had, so look them up in EVERY language pack. This
> does not depend on maplist.txt at all; the server adds maps that are
> missing from the live rotation.

**At** `function biaSetRoundEnd(p) {`

> --- round-end wait (now the Regular EOR total; +/- changes its menu time) ---
> The old fixed wait is gone: it skipped the end-of-round screen. This row now
> shows menu + msg + board of the Regular profile and edits its menu part.

### `ui/script/i18n.js`

**At** `if ((lang === "zh" || lang === "ja") && out !== en && out && out.length > 10) {`

> CJK has no spaces, so long strings never wrapped and ran out of their
> boxes. Zero-width spaces between characters give the layout break
> points. (Lost when the script was split into files; restored.)

### `ui/script/kills.js`

**At** `function biaRenderBigBanner() {`

> The big banner is its own section now: it changes HOW first blood and big
> streaks are drawn (huge centered text instead of the left feed), it does not
> enable or disable those announcements.

### `ui/script/mapqueue.js`

**At** `var biaMapListCache = null;`

> ==========================================================================
> Map lists (v3) - ONE builder for Server Info + Map Rotation.
> Before, getServerInfo and getCurrentMapRotation each had their own copy of
> the loop, and only one of them added Vote/Insta buttons, so the buttons
> vanished whenever the rotation was re-broadcast (level load, queue save).
> Also: HTML is built as one string and written once (was innerHTML += per
> cell), and words-per-map comes from the RCON reply instead of assuming 3.
> ==========================================================================

**At** `setInterval(function () {`

> Safety net for the small dynamic popups only. The scoreboard used to be
> walked here too, but it holds no translatable text (names and numbers) and
> that walk ran while Tab was held - one of the causes of the stutter. Pages
> are translated when they are shown, so they do not need this either.

### `ui/script/scoreboard.js`

**At** `function biaSbReset(n, team, tickets, hard) {`

> 0.3.3 behaviour: only rebuild the table shell when it is missing (hard reset
> or first paint). On a normal refresh just update the team/ticket text and let
> the flush swap the rows in one write, so the head/banners are never re-parsed.

**At** `for (var n = 1; n <= 4; n++) {`

> only the tables of the current mode: tables 3/4 are squad-mode only, and
> showing them here was the "double scoreboard" (empty squad headers under
> the normal one)

**At** `var biaSquadMode = false;`

> --- squad deathmatch: explicit 2x2 grid ---------------------------------
> Gameface doesn't wrap the table row reliably (tables 3/4 were drawn over
> 1/2), so squad mode places the four tables absolutely:
> [ squad 1 ][ squad 2 ]   6 rows visible, the rest scrolls
> [ squad 3 ][ squad 4 ]   8 rows visible, the rest scrolls
> Works for any squad size (a squad-size mod just means more scrolling).

### `ui/script/utils.js`

**At** `var biaArgTable = [];`

> Inline-handler argument registry.
> Player names used to be pasted straight into onclick="fn(`NAME`)". A name
> containing a backtick or ${...} broke out of that template literal and ran
> as script. Now the markup only carries a number: onclick="fn(biaArg(12))",
> and the raw string stays in this table. Ids are reused per string, so the
> table only grows with the number of distinct names seen.

### `ext/Client/Scoreboard.lua`

**At** `local s_Interval = self.m_UpdateScoreboardInterval`

> m_DontUpdate = the clickable menu is open. It used to freeze the
> scoreboard completely; now it keeps refreshing while the scoreboard tab
> is the one on screen (other tabs aren't touched).
> While the menu stays open the scoreboard keeps refreshing (0.3.3 behaviour),
> but slower: 2 s of engine work for minutes on end is what a 32-bit client
> does not like.

**At** `function Scoreboard:UpdateUI(p_Player)`

> One refresh = ONE ExecuteJS call (was one per player, ~70 for a full server),
> and nothing at all when the data didn't change since the last refresh
> (no re-render -> no hover/scroll flicker, no wasted work).

### `ext/Server/BiaKills.lua`

**At** `function BiaKills:HandleKill(p_Victim, p_Inflictor, p_Position, p_Weapon, p_RoadKill, p_HeadShot, p_ReviveState, p_Info)`

> State is counted first, for every kill (bots and humans alike), and only
> then is it decided what gets ANNOUNCED. Before, a kill by a bot returned
> early, so a human killed by bots never built up a death streak.

### `ext/Server/BiaManager.lua`

**At** `local LOG_UNPROTECTED_SQL = [[`

> Every row carries `created` = unix seconds (INTEGER). All date maths runs on
> that number; `ts` is only the display text. (A text-only version compared
> strftime('%s', ts) TEXT with a number, which SQLite never treats as equal
> types, and applied 'localtime' twice.)
> WHERE fragment: row is NOT on today's date and NOT on one of the
> LOG_PROTECT_DAYS most recent dates (before today) that have entries.
> Bind: now, now (unix seconds). Gaps don't count: with entries on 9/12, 9/15,
> 9/16 and new ones on 9/18, all four dates are kept.

**At** `Events:Subscribe('Player:Left', self, self.OnPlayerLeft)`

> ONE handler per engine event. (A merge left two of each, a "0.3.1" and a
> "V33" one, both subscribed; the old ones still carried a dead
> runNextRound timer.)

**At** `function BiaManager:OnLevelLoaded(p_LevelName, p_GameMode, p_Round, p_RoundsPerMap)`

> The queue only advances when the map that actually loaded IS the queue
> head. Insta-loads, votes and manual "Next Round"s of other maps no longer
> throw away the map that was up next.

**At** `local s_Data = DecodePayload(p_Payload, 'table')`

> Only the 1-based list index is read from the client. Map, mode and
> every label are derived here from the server's own map list: client
> strings used to go straight into chat and into other players' UIs.

**At** `if s_Vote.playerCount > 1 then`

> resolve early only when the result can no longer change: yes wins even
> if everyone left votes no AND the turnout is already reached, or yes can
> no longer win at all (resolving a "decided" vote before the turnout was
> reached used to fail votes that could still pass)

**At** `function BiaManager:GetRoundEndWait()`

> Region round-end wait
> The old fixed wait (runNextRound N seconds after round over) is gone: it cut
> the end-of-round screen short and fought the EOR timings. This row now reads
> and writes the Regular EOR profile instead (menu + msg + board).

### `ext/Server/BiaTickets.lua`

**At** `local s_Current = self:ReadCounter()`

> Startup.txt has run by now: remember ITS counter as the value to
> restore when ticket control is switched off. (On a hot reload the
> counter already holds our own value; that one is not stored.)

### `ext/Server/BiaWelcome.lua`

**At** `self.m_Welcomed = {}`

> names already welcomed THIS SESSION. Kept across level loads: a human
> who was in the previous level is not welcomed again on every map.
> Cleared per name on Player:Left.

### `ext/Server/GeneralSettings.lua`

**At** `table.insert(s_Args, " ")`

> slot 4 used to carry vars.gamePassword in this PUBLIC broadcast (every
> player received it). The slot stays as a placeholder so the array indices
> don't shift; admins read the password through Admin:OnGetServerSetupSettings.

### `ext/Server/Voting.lua`

**At** `function Voting:CanVote(p_Player)`

> Who may vote in the running vote: real players only, and for a surrender
> only the surrendering team. The client used to be trusted for this (any
> player, even with no vote running, could push the counters).
