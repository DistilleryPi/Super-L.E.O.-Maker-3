# Super L.E.O. Maker 3

Featuring Elley-Oh!, Jump Workshop, and World Maker.

A family platformer, level editor, world-map builder, and sound studio. The browser game uses plain HTML/CSS/JavaScript; the local launcher needs Python 3 and has no third-party dependencies.

## Start the game

Use a launcher from this folder:

- Linux: run `./start-game.sh`.
- macOS: open `Start Game.command` (Python 3 must be installed).
- Windows: open `Start Game.bat` (Python 3 and its `py` launcher must be installed).
- Any platform with Python: run `python3 start_game.py` (or `py -3 start_game.py` on Windows).

The launcher opens **http://127.0.0.1:8767/map.html**. Keep its terminal window open while playing. Ctrl+C stops it. If an older server already occupies that port, stop the older server first. Use `python3 start_game.py --port 8769` to choose another port.

Opening `dist/index.html` directly still works as a browser-only game, but cannot save into the game folder. The Python launcher provides folder saving and microphone recording through localhost. The server listens only on this computer.

## Where saves live

With the launcher, the game saves next to its source:

```text
data/
  game.json             story, levels, World Maker layout/drawing, progress, sound choices
  game.previous.json    previous JSON save, for recovery
  sounds/
    <clip-id>.audio      uploaded, recorded, or instrument-generated sound files
```

Sound names and formats are recorded in `game.json`; the `.audio` filenames are internal storage names. Download from Sound setup to obtain WAV, MP3, or WebM files with ordinary extensions. Writes replace files atomically. The save-status banner reports pending writes and failures; wait for **Saved in game folder** before closing or copying the folder. Keep a separate backup of the complete `data` folder; the previous JSON save is not a backup of deleted audio files.

The game can be open in several tabs or browsers at once. Tabs in the same browser pass each save to one another immediately, and a page that was in the background checks for newer saves when you return to it. `game.json` keeps a revision number for the story and for sound choices; if a page still tries to save from an older copy, the launcher refuses it and the banner asks you to reload, so newer work is never overwritten.

When the game folder has no story yet, the launcher version adopts the existing world, single-course save, or tab draft from the same browser and address. Existing browser sound files migrate when a game, World Maker, or Sound setup page opens. Browser copies are retained as fallbacks. After migration, folder data takes precedence, including in a different browser. An existing populated game folder is not overwritten by an unrelated browser save.

Browser-only mode stores story data in localStorage (`jumpWorkshopWorld`), tab drafts in sessionStorage (`jumpWorkshopDraft`), and audio in IndexedDB (`jumpWorkshopAudio`). Different browsers and addresses have separate browser storage. Opening the original address is necessary to migrate older saves; `localhost`, `127.0.0.1`, and direct-file pages do not share browser storage.

## Share the game

Stop the launcher after the save-status banner is clear. Zip **this whole folder**, including `start_game.py`, `dist`, the launchers, and `data`. Your friend unzips it and runs the launcher with Python 3. Their copy includes your chapters, map drawing, sounds, and current completion stars. To start fresh progress, use Clear completion stars in World Maker.

Export whole story and Restore story remain available in World Maker. A story JSON backup includes the map and its reference drawing, but not audio files. Single-course Export/Import also remains available. Download sounds separately when sharing JSON exports rather than the whole folder.

## Build and play levels

Select tiles and click or drag to paint. Right-click erases; Undo reverses strokes. The slider scrolls a 60 × 16 block course. Place the start and the Pink castle finish above a floor. Course edits save automatically as chapters. Play opens the chapter’s story, then Begin adventure starts the run.

Move with arrows or A/D, jump with Space, W, or Up, and hold Shift or Sprint for higher, farther jumps. Small Elley-Oh! bumps bricks and knocks out hidden rewards once. Empty blocks stay solid. Milk makes him visibly taller; Big Elley-Oh! breaks bricks and releases rewards. Growth waits for room under low ceilings. Milk glasses move, turn at walls, and fall from edges. Side contact with an enemy shrinks a big player, with 1.5 seconds of grace to escape. A small player hit by an enemy, unshielded spike contact, or a fall shows Game Over and plays the chosen sound. Try again restarts the chapter.

Treats add to a treat counter. Shields last 10 seconds and protect against enemies/spikes. Jump boosts last 12 seconds. Collecting another refreshes its timer. Restart restores hidden items and resets size and powers. Reaching the pink house door completes the chapter and offers connected next chapters.

## World Maker

Open **World Maker**, then **Build your world**:

- Drag level markers to match your imagined geography. With Move selected, arrow keys also move a focused level marker; Shift makes larger steps.
- Choose Connect levels, click the starting chapter, then click its destination. Arrows indicate story direction. Multiple outgoing connections create a choice after finishing that chapter.
- Place trees, mountains, water, flowers, houses, or road pieces. Move also drags scenery. Erase removes scenery and paths; it does not delete levels.
- Use Undo to reverse map edits. Clear scenery keeps the levels, paths, and drawing.
- **Use your drawing** imports a JPG, PNG, or WebP photo (up to 12 MB). It is resized and stored with your world as a background guide. Remove drawing removes the guide without changing level positions.
- Done building returns to play mode; click a level marker to play its chapter.

The chapter list below edits level names, pre-level story text, and chapter order. Add blank level creates a chapter and map marker; Import level adds an exported course. Up to 50 chapters fit in a story. Default paths follow chapter order until you customize connections. Reordering chapters then keeps your custom paths. Deleting a chapter removes its map marker and attached paths. Layout edits to a course clear its completion star.

## Sound studio

Use Sound setup to record a microphone, upload audio, or play the piano/xylophone. Start recording asks for microphone permission. Stop & save finishes; recordings stop automatically at two minutes. Uploads may be up to 20 MB. Leaving the visible studio stops recording and releases the microphone.

Piano and xylophone keys are clickable or playable using A W S E D F T G Y H U J K (C4–C5). Record tune captures up to one minute or 256 notes without using the microphone. Stop & save tune generates a WAV file in your sound library; switch instruments during the tune to mix them. Discard clears a take.

Assign library clips to background music and individual effects. Music loops during play. Built-in and Silent options are available. Choices and volume save automatically; Stop preview ends playback. Browser sound formats vary; WAV or MP3 uploads are good alternatives if a recording cannot play.

## Super L.E.O. Math (math practice)

Open **± Learning** from the level builder or World Maker (or `math.html`). Four games: number line, ten frames, spelling and grammar. The hero walks an island map from level to level. Each level is a chain of problems (2 for 0–5, 3 for 0–10, 4 for 0–20): each answer carries the hero on from where the last one landed, until the goal, and the level ends as one sum such as 2 + 3 + 4 + 1 = 10. Adding levels start near 0 and climb to the top number; taking-away levels start near the top and go down to 0; with **Both**, a level heads for its goal but some steps hop back a little. Two games share the map, stars and settings; switch with **📏 Number line** and **🔟 Ten frames** at the top (switching starts a new course).

### Players

**👤** at the top opens "Who's playing?". Each player has a name, a character (**Super L.E.O.** or **Princess Blyth**, from the level builder's player choice, redrawn for this page in Super L.E.O.'s blocky side view: no outline, a green dress and a pointed elf ear), their own stars and settings, and their own practice memory for each game. Each player's place on the island map (the levels finished in the current course) is saved too, one for each game so switching between the number line and ten frames keeps both, so a reload or another device picks up at the next level; a level part-way through starts again from its beginning. Each device remembers who played on it last. A first visit asks for a name before anything else. Players can be renamed, change character, or be removed (two clicks). Progress saved before players existed becomes a player with no name yet, who is asked for one.

### Number line

Each platform is a number on a number line and each gap is one hop. Type the answer in the sky cloud, use the number buttons, or tap the platform where Super L.E.O. will land, then press Go!

- A right answer sends the hero hopping one gap at a time, each hop numbered, to the answer, and the next problem starts there (earlier hops stay as faded arcs). The answer that lands on the goal ends with the flagpole: after the last number, or before 0 on a taking-away level. Back on the map the hero walks to the next level.
- A wrong answer sends him hopping (red arcs) to the number chosen; that platform crumbles and he falls into the water, then tries that problem again from where it started. A number past the end of the line ends with a leap into the gap. After two misses (or with **Show the hops**) dashed, numbered arcs show the hops to count.
- The last level on the map is a castle with lava under the platforms. Each of its problems is the trickiest one that fits.
- A first-try answer without hints earns a star. **Choose numbers** picks adding, taking away, both, or "how many hops?" (3 + ? = 7); a number line of 0–5, 0–10 or 0–20; and 5 or 10 levels.

### Ten frames

Numbers sit in ten frames (two rows of 5 squares; two frames side by side for 0–20). Type the answer, use the number buttons, or tap the square where the count ends.

- Adding: an original horned monster wears the ten frame, holding a few red counters. Each right answer has the hero throw one star ball per square from the ledge, each numbered, and the balls stay; when the frame is full the monster poofs and the hero hops down. "How many more?" (3 + ? = 7) works the same way.
- Taking away: a friend is trapped in a cage whose front is a ten frame of stone blocks. Each star ball busts one block, starting from the last one. When the last block is busted the cage opens and the friend hops out. With **Both**, monster and cage levels take turns, and some steps go the other way (the monster shakes counters off, or more blocks fall on the cage).
- A wrong answer still throws that many (red numbers): too many fills extra squares, the wrong way busts counters or adds blocks, and anything that will not fit bounces off. The monster laughs (or the lock holds), his ledge crumbles and he falls into the water, then everything resets for another try. After two misses (or with **Show the counting**) dotted spots or marked blocks show what to count.
- The castle boss is a red, crowned monster (or an iron cage) over lava, asking the trickiest problem.

### Spelling and grammar

**🔤 Spelling** and **✏️ Grammar** use the same map, castle, players, stars and saving (Letter Island and Sentence Island). The browser's own voice reads each word and a sentence with it (**🔊** repeats it; no sound files).

- Spelling: the word's letters, plus 2–3 likely slips (another vowel, b/d, c/k), sit on tiles along the platforms. Hop on each letter in order by tapping it or typing it. A wrong letter crumbles and the hero falls; that tile is gone for the next try, and after two misses the next right tile glows. **💡 Peek** shows the word for a moment (no star). A level is 2–3 words, then the flagpole.
- Grammar: a sentence in the sky and the choices on the platforms (tap, or type the tile's number). Capitals & punctuation (which word needs a capital, how a sentence ends, where a comma goes), sound-alike words (their/there/they're, to/too/two …), parts of speech (hop on the noun, verb, adjective or adverb; any one counts) and word forms (mice, went, she runs, bigger). A wrong tile gives a short rule as a tip. Settings has a checkbox for each skill.
- Word levels cover kindergarten to grade 5 but are only ever shown as 🐚 Shell, ⭐ Starfish, 🐢 Turtle, 🐬 Dolphin and 🐋 Whale, so a child never sees a grade. **Let the game choose** (the default) starts at Shell and, after each level, looks at the last nine answers: eight or nine right moves up a level, three or fewer moves down. Nothing is announced. Each level also mixes in a few items from the level below.
- Words come from the game's lists (about 30 per level, Canadian spelling), a grown-up's own list for each player (Settings → Spelling words: one word per line, optionally `word: a sentence using it`), or both.
- `dist/words-core.js` (`WordJump`) holds the banks, question building, slips (double letter, silent e, vowel, b/d flips, sound-alike letters; for grammar the rule or the part of speech picked) and a practice memory like the math one. `dist/words.js` runs these levels on the page and starts the page.

### Practice memory and learning

Each game keeps its own memory, because a slip on a number line is a different slip in a ten frame. Every answer is remembered: which problems were missed, the wrong answers given, and what kind of slip each was (off by one from counting platforms instead of hops, hopping the wrong way, or giving the landing number instead of the hops). A small logistic-regression model learns from first tries which features make problems harder for him (taking away, adding or taking away 5 or more, crossing 10, numbers past 10, zero, missing number), and each problem's own record is blended with that prediction. Problems with a higher miss chance come up more often and start with a tip aimed at his usual slip; after two misses on a problem, its hops appear after one wrong answer. **📊 Grown-ups** shows, for the game being played, the trickiest problems, kinds of mistakes, what the model has noticed and what is coming up more often, and can erase that game's memory.

Settings, stars and practice memory are kept in the browser (`superLeoNumberJump` in localStorage: `{version: 2, players: {id: {name, hero, settings, stars, learner, frames, changes}}}`; `superLeoMathPlayer` is who played last on this device); they are not part of `game.json` or a shared game folder. Sound effects follow Sound setup.

### Progress that follows him between devices (Home Assistant)

`homeassistant/super_leo_math/` is a Home Assistant app that serves the game and keeps one shared copy of that progress in Home Assistant (`/data/math-progress.json`, included in HA backups). Open it from the **Super L.E.O. Math** sidebar panel (HA login) or at `http://<home-assistant>:8770/` (home network or Tailscale, no login). The page finds `api/math` next to itself, loads the shared copy and saves every change back; each browser keeps a copy too, so it keeps working if HA is briefly away and catches up afterwards (player by player, the copy with more changes wins, so two children playing at once on two devices both keep their progress). Install or update it with `scripts/push-ha-app.sh`; see its README.

## Source and verification

- `start_game.py`: localhost server, atomic folder saves, audio storage.
- `dist/game.js`: course editor, physics, character/castle drawings.
- `dist/world.js`: chapter library, story graph, and map data.
- `dist/world-maker.js`: draggable map editor and photo guide.
- `dist/sound.js`, `sound-studio.js`, `instruments.js`: audio library and instruments.
- `dist/folder-store.js`: folder-save queue and browser fallback.
- `dist/math-core.js`, `math.js`, `math.html`, `math.css`: Super L.E.O. Learning (number line and ten frames); `dist/words-core.js`, `words.js`: spelling and grammar.
- `homeassistant/super_leo_math/`: the Home Assistant app that shares math progress between devices; `scripts/push-ha-app.sh` installs it.

Run `python3 tests/test_world.py`, `python3 tests/test_game.py`, `python3 tests/test_math.py`, `python3 -m unittest tests/test_math_server.py`, `python3 tests/test_audio.py`, and `python3 -B tests/test_folder_sync.py` on Linux with JavaScriptCore installed. Run `python3 -B -m unittest discover -s tests -p test_folder_server.py -v` for isolated localhost server tests.

Checks cover gameplay, milk movement, growing/shrinking, story/map validation and branching, map marker spacing up to 50 chapters, restoring a full-size story backup, JSON/audio persistence, atomic backups, two tabs or browsers saving the same story, and rejected cross-origin writes. Firefox checks cover real dragging/keyboard map movement, drawing upload, branch choices, instrument WAV generation, folder migration, and loading after browser storage is cleared. Microphone capture is tested with a fake microphone; actual microphone and speaker hardware still need a check on your computer.
