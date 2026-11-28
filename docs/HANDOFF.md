# Super L.E.O. Maker 3 handoff

Updated 2026-11-27. Development computer: Linux Mint.

## Project and repository

- GitHub: https://github.com/DistilleryPi/Super-L.E.O.-Maker-3 (public).
- Local main checkout: `~/Projects/jump-workshop`. Codex built the game there. Work
  happens on a branch in this checkout, or in a separate `git worktree` while another
  agent is active in it.
- Check `git status`, `git log` and `gh pr list` for current state; do not treat the
  branch or PR state below as current without checking.

## History

- `ae42117` README only. `1f610cf` the full game, built with Codex (2026-10-25).
- PR #1 merged 2026-10-25 as `e8ebea2`, from the DistilleryPi GitHub account: three save
  and World Maker fixes, plus `AGENTS.md`, `CLAUDE.md` and this handoff.
- Branch `fix/spike-hitbox` (pull request open, not merged): spikes hurt only where drawn.

## Current save behaviour

- With the launcher, pages save `world` (story, levels, map, drawing) and
  `soundSettings` into `data/game.json`; audio goes to `data/sounds/<id>.audio`.
  Each save first copies the old `game.json` to `game.previous.json`.
- `game.json` keeps a revision for `world` and for `soundSettings`. Saves send the
  revision they were edited from, and the server refuses older ones with 409. Tabs in
  one browser share saves over `BroadcastChannel`. Pages check for newer saves on focus
  or when shown again, which covers a second browser. A refused page shows a banner
  asking to reload.

## Latest work: Super L.E.O. Learning (`feature/number-jump-math`, PR #5, open, not merged)

### Spelling and grammar (added 2026-11-28, HA app 1.3.0)

User request: a spelling and grammar module. Their choices: all grades (K–5) included but never
shown to the child ("so the kiddo is not discouraged if below grade level"); built-in words plus a
grown-up's own list; all four grammar skills with checkboxes in settings; spelling by hopping letter
platforms. The family asked for the princess's dress to reach the ground: done (hem at
the feet, shoes hidden).

- New modes `spell` and `grammar` (NumberJump.modes now has four). `words-core.js` (`WordJump`):
  banks (149 words in five levels, 143 grammar items), `pool()`, `pick()`, `nextStage()` (auto
  level: last 9 answers since the last move, ≥8 right up, ≤3 down), `tip()`/`hintFor()`, slips, a
  logistic model with its own features, `report()`. `words.js`: tile layout (`makeTiles`), the
  level chain, input (tap, typed letter, typed tile number), `speechSynthesis` (en-CA, rate 0.85),
  drawing; it calls `startPage()` last, since math.js needs it loaded first.
- Player record gained `spell`, `grammar` (memories), `words` (own list text), `stages` and
  `stageAt` (auto level per game). Settings gained `words: {stage, source, skills}`; course keys for
  word games use those. The settings dialog shows only the chosen game's parts (`data-for`).
- Page renamed "Super L.E.O. Learning" (file still `math.html`, HA slug unchanged); header
  links to the builder moved below the game so the header fits.

Checks: `tests/test_math.py` (now loads all four scripts) adds bank validity (every answer valid,
25+ words per level, enough items per skill and level), level names without grades and
`math.html` without the word "grade", own-list parsing and sources, slips, memory and picking,
auto level up/down/hold, and on the page: spelling with wrong letters, typed letters, the glowing
helper, peek, own list read aloud, grammar with typed numbers, shuffled choices, parts of speech,
skill filter, the report. Headless Firefox screenshots: spelling mid-word and after misses, sound-
alike, capitals, parts of speech, settings. Not tested: real speech voices (Firefox on Linux may
have none), iPad/Safari, touch.

### Map position saved per player (added 2026-11-28)

The user reloaded (as I had told them to, to see the redrawn princess) and lost a player's place on the
map: only stars, settings and memory were saved. Each player now has `courses: {line, frames}`,
each `{key, results}` (`key` = mode|op|max|round from `NumberJump.courseKey`, results = finished
levels), so switching games keeps both maps (1.2.0 briefly saved a single `course`; `courses()`
still reads it). Saved after every finished level, on a new course (`startOver()`) and on a game
switch (`setMode()` resumes that game's course); synced with the rest of the player; restored by
`usePlayer()` → `newRound(savedCourse(p))`. A level part-way through is
not saved. A course for other settings, or one already finished, starts fresh. Tests cover saving,
a simulated reload, and the fresh-start cases.

### Players, Princess Blyth and chained levels (added 2026-11-28)

User requests: several players with a name entry, including "the princess from the Super LEO
Maker"; her dress green with elf ears; and each level should use adding and taking away
cumulatively to reach the flagpole instead of one answer then a run to the end.

- Princess Blyth comes from `feature/critters-and-powers` (`styles.js`, not merged, no PR), but
  the user asked for her to look like Super L.E.O.: `princess()` in `math.js` draws her with
  flat blocks in the same 26 × 31 side view facing right, no outline, green dress, gold tiara,
  long auburn hair and a pointed elf ear poking up out of the hair. One pose, like `character()`
  (copied from `game.js`). The level builder's front-facing purple sprite on that branch is
  unchanged.
- Save is version 2: `{version: 2, players: {id: {name, hero, settings, stars, learner, frames,
  changes, created}}}` (`NumberJump.family()`); a version 1 save becomes player `p1` with no name,
  the same id on every device. `mergeFamilies()` keeps each player's copy with more `changes`
  (ties keep this device's); removals are `{deleted: true}` notes. Sync and the HA app use this;
  the server is unchanged. Who played last is per device (`superLeoMathPlayer`).
- Levels: `levelPlan()` and `nextStep()` in the core. Adding climbs from near 0 to the top,
  taking away from near the top to 0 (flag on the left), "both" hops back sometimes (number line)
  or alternates monster/cage levels (ten frames). The castle picks the trickiest fitting step.
  A star per first-try problem; the level result is the whole sum.

Checks: `tests/test_math.py` reworked: chains reach their goal for every problem type and range,
"both" hops back only when allowed, castle and weighting within levels, family migration/merge/
removal, the player screen (name required, Escape blocked on first visit, Princess Blyth, switch,
rename, remove, naming an old save), chained number line and ten frame levels, per-player sync with
two children saving at once. The merge test was confirmed to fail with the merge broken.
Headless Firefox screenshots: new-player form, player list, Blyth on the number line and in ten
frames, a taking-away level with the flag on the left.

### Shared progress through a Home Assistant app (added 2026-11-28)

The user asked for progress to follow each player between devices, saved on Home Assistant, reachable
both from the HA sidebar (login) and an open home-network address (their choice: "Both").

- `homeassistant/super_leo_math/`: local HA app (`local_super_leo_math`). `server.py` is stdlib
  Python: serves `dist/` (copied in as `www/` at deploy) and `api/math` (GET `{rev,data}`; PUT
  `{base,data}` with `X-Game-Save: 1`, 409 with the newest copy on a stale base, 2 MB cap, atomic
  writes to `/data/math-progress.json`, an unreadable file is renamed aside). Ingress port 8099,
  also published on host port 8770 with no login. `panel_admin: false`.
- `math.js`: `pullShared()` on load and when the page is shown again; `writeSaved()` counts
  `changes` and `pushShared()`s. The copy with more `changes` wins, both on load and on a 409.
  Offline retries every 30 s. The status line under the game says where progress is saved. The
  level builder's folder-save banner is hidden on this page. Anywhere without `api/math` (launcher,
  file, the plain /local copy) it stays browser-only as before.
- `scripts/push-ha-app.sh` copies the app plus `dist/` to `/local_apps/super_leo_math/` over SSH,
  installs it (and turns on the sidebar panel through the Supervisor API) or updates it; raise
  `version` in `config.yaml` before updating.
- Not done: the launcher (`start_game.py`) does not serve `api/math`, so MacBook play through the
  launcher stays in that browser.

Checks: `tests/test_math_server.py` (serving, no escape, save/reload/restart, 409, bad writes,
unreadable file; the 413 case announces a large Content-Length instead of sending 2 MB, which
raced the refusal and failed about 1 run in 3 with BrokenPipeError); `tests/test_math.py` sync steps with a fake `api/math` (empty server gets this
device's copy, newer copy from another device including a mode switch, 409 both ways, offline and
catch-up, a new device closing the first-visit dialog), confirmed to fail when the merge rule is
reversed. End to end: the real server locally plus headless Chrome showed a fresh browser picking
up saved progress.

Deployed copy (2026-11-28, at the user's request): all of `dist/` was copied by hand with `scp` to the
family's Home Assistant at `/homeassistant/www/super-leo/`, served at
`http://<home-assistant>:8123/local/super-leo/math.html` (home network only). With no launcher it runs in
browser-only mode, so it makes no save requests. It does not update itself: copy `dist/` again
after changes. Never copy `data/`.

### Ten frames mode (added 2026-11-28)

The user calls the first game "the number line" and asked for a ten-frames version: throw things
onto an enemy to fill its ten frames (adding), or bust pieces off an ally's ten frame to free them
(taking away). It is a second mode on the same page (`opts.mode` `'line'|'frames'`, header buttons
and a Game fieldset in Choose numbers), sharing the map, castle, stars, input and report.

- `makeFrames()` lays out one frame (to 10) or two (to 20) on a fixed 1200×560 scene: his ledge on
  the left, the monster (adding, missing number) or caged friend (taking away) on an island.
  `cells[]` holds what is in each square; `planFrames(target)` throws one star ball per square
  from the start count to the target (fill up, bust down, one bounce-off past the end).
- Right: throws, frame glows, monster poofs or cage lifts, hops down. Wrong: throws that many,
  monster laughs, the ledge crumbles and `planSplash()` (shared with the number line) drops him in.
  `framesMessage()` explains; hints draw dotted spots or numbered X marks.
- Separate practice memory per mode: localStorage `superLeoNumberJump.frames` beside `learner`.
  Core gained `modes`, `settings().mode`, `mistakeName(kind,mode)` and ten-frame tips in
  `support(m,p,mode)`; feature names are now worded for both games.
- Page renamed "Super L.E.O. Math" and the header links to "± Math". The World Maker link was
  dropped from the math header so it fits on one line.

Checks on 2026-11-28: `tests/test_math.py` adds ten-frame layout, cell tapping, wrong answers
(too many, wrong way busting a counter or adding blocks, too many to fit, gave the total), fall and
reset, beating the monster, freeing the friend, two frames for 0–20, the castle boss, separate
memories and saves, the per-game report and erase. Headless Firefox screenshots checked the
monster with hints, a wrong throw, the cage, the freed friend, a throw in flight, the castle boss
and iron cage with two frames, and the map. Not played by hand with real timing; not tested on a
touch screen, in Chrome or Safari, or with speakers.

### Number line (added 2026-11-27)

Added 2026-11-27 at the user's request: a math-practice game for the family (`dist/math.html`,
`math.js`, `math-core.js`, `math.css`, `tests/test_math.py`), linked (now as "± Math") from the
builder and World Maker headers. See the README section for behaviour. In short:

- An island map (fixed layouts for 5 and 10 levels in `MAPS`) links the levels; the last is a lava
  castle that asks `NumberJump.hardest()`.
- Platforms are numbers on a 0–5, 0–10 or 0–20 line. A right answer hops to it and climbs the
  flagpole; a wrong answer hops to the chosen number and the platform crumbles into water or lava.
- Practice memory (`NumberJump.learner/record`): per-problem record with wrong answers and mistake
  kinds, plus an online logistic regression over seven problem features. `chance()` blends the two;
  `pick()` weights problems by it, `support()` gives tips and earlier hints. Grown-ups report in a
  dialog. Stored only in localStorage `superLeoNumberJump` (settings, stars, learner).
- `character()` is copied from `game.js`, so style changes there (PR #3) will not reach this page.

Checks on 2026-11-27: all five JS suites and the server tests pass; `tests/test_math.py` covers
problem ranges, mistake kinds, the model (raising a missed fact, generalising to unseen take-away
problems, JSON round trip, junk saves), picking weights, falls (crumble, off-the-line leap, messages),
map walking, the castle choice and lava fall, the course summary and report/erase. Headless Firefox
screenshots checked the map, a fall, the lava castle, the castle celebration and the report. Not
played by hand with real timing; not tested on a touch screen, in Chrome or Safari, or with speakers.

## Latest work: spike hitbox (`fix/spike-hitbox`)

Spikes are drawn as a triangle (base corners 2,31 and 30,31, point 16,5 inside the 32×32
square), but any overlap with the square ended the run, so clearing the point or brushing
an empty corner was Game Over. `touchesSpike()` in `game.js` now checks the triangle,
shrunk by 3 pixels so a near miss counts as a miss. Shields still protect.

Checks on 2026-10-25: all five suites pass. The new spike checks in `test_game.py` (two
near misses over the point, near misses at each side of the base, and touches from the
left, the right and above) failed on `main` at the first near miss and pass on the
branch. The same eight cases (including a shielded touch) were run inside the real game
page in headless Firefox: on `main` all four near misses were Game Over; on the branch
they are safe and the three touches still end the run. Not played by hand. No other
gameplay changed.

The user authorized this fix and opening its pull request. Merging was not authorized.

## PR #1: saves, map markers and restore (merged)

1. Two tabs or browsers could erase each other's work: each page sent back the whole
   story it had loaded, so the last save won. Fixed with the revisions described above.
2. Default map markers repeated every 25 chapters, so chapters 26–30 sat on 1–5.
   New markers now go to the nearest open spot. Already stacked markers are not moved.
3. Restore story refused files over 2 MB, but a 50-chapter story with the largest
   drawing exports at about 2.25 MB. The limit is now 8 MB (`StoryWorld.maxBackupBytes`).

Each new check failed on the old `main` and passed with the fix, including a headless
Firefox two-tab check driven by a local Marionette script that is not in the repository.
Not tested: Chrome, Safari, Windows, macOS, microphone and speaker hardware.
`BroadcastChannel` needs Safari 15.4 or newer; without it, pages still re-check on focus
and stale saves are still refused.

## Open items from the 2026-10-25 review

Smaller bugs:

1. `game.previous.json` is overwritten on every autosave, so it usually matches
   `game.json`. Consider dated backups (for example one per launch, keep the last few).
2. Recorded tunes start with silence until the first note: `instruments.js` times notes
   from pressing Record. Trim to the first note.
3. Fast drags in the level builder skip squares: `paint()` in `game.js` marks only the
   square under each pointer event. Fill the line between squares.
4. `'use strict'` is inactive in `game.js` and `map.js` because `goTo` is defined above it.
5. The README describes Firefox checks that are not in `tests/`.

Gameplay for young players:

6. Jump forgiveness: allow a jump a few frames after leaving a ledge (coyote time) and
   remember a jump pressed just before landing (jump buffer).
7. Done on `fix/spike-hitbox`: spikes hurt only where the triangle is drawn.
8. Before Play, warn if the start or castle is inside a block or has no floor.
9. Custom sound effects create a new `Audio` element per effect (noticeable lag), and a
   long recording assigned to an effect plays in full each time. Decode once with Web
   Audio and cap or restart effects.

Repository and sharing:

10. Reformat `dist/*.js` (39 lines over 400 characters) in its own commit.
11. `Start Game.bat` only runs `py`, which Python from the Microsoft Store lacks. Fall
    back to `python`.
12. Store the map drawing as its own file, like sounds. Each save currently sends the
    whole drawing (up to 1.5 MB) inline in `game.json`.
13. Sound pages download every clip on each page load. Consider loading only the clips
    that are assigned.
14. Naming: pages say "Jump Workshop" and "Elley-Oh! World Maker", never "Super L.E.O.
    Maker 3". The help dialog still says chapters save "in this browser".
15. The public repository has no LICENSE file; that choice is the user's.

## Supporting documents

- `README.md`: running, saving, sharing, features and test commands.
- `AGENTS.md`: standing development and collaboration instructions.
- `CLAUDE.md`: imports `AGENTS.md` so Claude Code loads the same instructions.
