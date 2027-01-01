# Garbagetron

Prototype of a deckbuilder where you destroy small card packs to alter other packs, then fight with drones over a run of tougher rounds.
Original design notes: `docs/design-notes.md`. Treat them as the source of intent. Decisions are recorded in `docs/adr/`.

## Commands

- `npm test`: the tests of the rules and screens, in Blood
- `npm run build` (`blood/build.sh`): checks, lints, tests, then builds `web/game.js`, `web/models.js` and `dist/garbagetron.html`.
  `blood/build.sh quick` skips the checks
- `npm run test:page`: plays the built page by touch at phone size (Node, Playwright and Chromium)
- `npm run sim -- 3000`: how far whole runs get with different spending plans. Add settings such as `drone=6 hand=4`, `nofuse`,
  `nokeep`, `nopolish`, `plan=5` or `seed=2`
- `tools/scenery.sh`: paints the backgrounds and textures in `web/art/` again (needs `cwebp`). Only after changing `blood/scenery/` or
  `blood/drones/sets.blood`
- `node tools/icon.js`: redraws the launcher icon from the ship's model
- `android/build-apk.sh`: signed APK in `dist/` on Ubuntu/Debian, no Google downloads
- `cd android && ./gradlew assembleRelease`: same app through the normal Android toolchain

All but the Android ones need Blood 0.0.26, Clang 16+ and `wasm-ld`. To install Blood, clone
https://github.com/anomalyco/blood, run `sh tools/install/install.sh --version 0.0.26` in it, and put `~/.blood/bin` on the `PATH`.

To play, open `web/index.html` in a browser. The built game is in Git, so that needs no build. After changing anything in
`blood/`, build and commit `web/game.js` and `web/models.js` too: the page and the Android app only see what was built.

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/): `type(scope): summary`, such as `feat(drones): ...`, `fix(ui): ...`, `docs: ...`.

## Layout

The game is written in [Blood](https://github.com/anomalyco/blood), a pre-alpha language, and runs as WebAssembly.

- `blood/rules/`: every rule. Chance comes in through the `Dice` service, so tests can replay a run.
- `blood/screens/`: everything the player sees and does.
  - `game.blood`: `Game` is all the game remembers, and also the saved game. `Game.act` maps each button's `data-a` to a move.
    `Game.drop` handles both dragging and tapping. Preparing happens in the hangar, one scene with a camera: `h.focus` is home,
    circle, bench or core. `h.alt` and `stg` are the packs in the circle. Nothing burns until its button is pressed.
  - `lessons.blood`: the fusing tutorial (`coach`, steps 1 to 3) and the explanation shown once as each other mechanic comes up.
    `seen` lists those read, across runs. They stay in the menu.
  - `runlog.blood`: the log of a run, as lines of text in the save (`log`, and `past` for the run before). `Game.during` logs every move
    in a fight, so a new kind of move needs words in `told`. Share buttons are named `share:0` and `share:1`.
  - `hangar.blood` and `battle.blood`: write each screen as HTML, in full after each move. `art.blood` has the drawings.
- `blood/web/`: the module's entry points. The page sends an event in JSON and gets back the next screen and the save.
- `blood/drones/`: the drones and ships in 3D, as a second WebAssembly module that knows nothing about the game.
  - `shapes.blood` has the five drones and `ships.blood` the factions' ships and yours. `FLAGSHIP` and `POLISHED` are added to a
    ship's number. `sets.blood` has the hangar and the scrapyard, which aren't in the module. All are built from the pieces in `model.blood`. A drone's solids are built in order, which is also the order
    the workbench fills them in. `finish.blood` has each one's palette and wear.
  - `skin.blood` paints every face once, a few at a time. `view.blood` is a software renderer: it only needs the painted dots.
  - `aura.glsl` is the shader for the aura and thrust. It gets the picture, its depth, a blurred outline and where the jets are.
- `blood/scenery/`: a native program that paints the pictures that never change: both sets, and tiles of steel, wear and card.
- `blood/sim/`: the balance simulator, a native program.
- `web/page.js`: connects the page to the game. A browser can't start WebAssembly, touch the page or keep a save without some. It knows no
  rules and draws no screens: it passes on taps and keys, moves what is being dragged, animates cards and stores the save.
  The page is never redrawn during a drag, because removing the touched element ends the touch.
- `web/drones.js`: draws a drone or ship on every `<canvas data-drone>` a screen contains, 30 times a second, or once if
  its spot starts with `icon`. It keeps the canvases between
  screens, and lowers their resolution if the device can't keep up.
- `web/game.js`, `web/models.js`: built from `blood/`. Don't edit them.
- `web/style.css`, `web/fonts/`, `web/art/`: look, bundled fonts and painted pictures. Layout comes first in the style sheet, and what
  things are made of is in the section "worn metal, tins and card".
- `android/`: a WebView wrapper that ships `web/` as its assets. A web view can't share files, so the page calls `Phone.share` in
  `Main.java`, and `RunFile.java` lets the app that was picked read the file.

## Rules

**On screen, a pack is a drive, a card is a rune, and a fusion is a bindrune.** The code and this file keep the older words.

A run is endless rounds of prepare, then fight. Losing a fight ends the run. The hull is fully repaired between fights.
You start with 3 packs, loaded in 1 drone with no affinity: always one Fire
and two other different elements, all on the normal curve. You gain 2 random packs per win.

A pack can be loaded into a drone, where it stays and is reusable, or burned for good on another pack:

- **Burning**, in the alchemy circle, opens after the first win. Fire burns its 2 lowest cards. Air rerolls values on another curve. Water rerolls effects from
  all elements. Earth rolls a new maximum from 6 to 13 and rescales values to fit: good for low packs, a gamble for
  high ones. The odds are shown before you commit.
  The first burn of each element on a pack is safe. Repeating one risks destroying both packs: 15%, then 30%, 45% and so
  on, counting every repeat that pack has taken. It is refused if losing both would leave nothing able to fly.
Affinity and new drones aren't bought. Both grow from fusing:

- **Affinity.** Each fusion charges the core of the drone that made it with the elements of both cards. After a win, an
  element 3 ahead of every other becomes that drone's affinity, and the core starts again from empty.
- **New drones.** Spare Parts left over after a win go to the workbench, one for each fusion that wasn't reinforced. 5 parts build
  the first drone, then 8, then 11. It arrives with no affinity. Maximum 4 drones.

Each drone has its own deck, made of the packs loaded in it, and needs 10 cards to fly. Cards from packs that match its
affinity count double, so a specialised drone can fly on one untouched pack. Extra packs are allowed. Each turn every
drone draws 4 cards and can play one for each pack loaded in it. `plays: 0` in the settings means one per pack, and any
other number fixes it.
Affinity gives matching cards +50% value, unless the opponent has that element.
A burn is refused if it would leave too few cards to fly any drone.
Drones can't be lost. The run ends when the ship's hull reaches 0.

The designer chose the play limit in place of 0.13's rule, which was to draw one card per pack and play 2.

### Fusions

Every card carries one of five marks: circle, crescent, cross, dart, bar. Marks are separate from elements.

| Marks | Symbol |
| --- | --- |
| circle + cross | Copper |
| circle + dart | Iron |
| circle + bar | Salt |
| circle + crescent | Crystal (historically congelation, drawn as Taurus; `congelation` in code) |
| crescent + cross | Lead |

A fusion is named after its symbol and both effects, in the order they happen: Copper Pierce Ram. Two of the same effect
make a Twin: Iron Twin Blast.

The card you drag, or tap first, goes first. The first effect finishes before the second starts, so Plate then Ram counts the new
shield, and Expose then a damage card uses the bonus at once. The other way round, neither does.

- **Improvise**, from round 1, once per turn: for one action, merge two cards in one drone's hand whose marks make a symbol. The
  fusion waits in the hand, between turns too, until it is played for another action. Then both effects happen, and it joins that
  drone's deck for the battle. Improvising also adds a Spare Parts card, which can't be played.
- **Reinforce:** with the fusion and a Spare Parts card in the same hand, spend one action to use up the parts and keep the
  fusion for good. It replaces its two cards, in the first card's pack.
- **Otherwise** the fusion and both original cards are lost after the battle, and its Spare Parts go to the workbench. After round 1
  they come apart instead: both cards return, with no parts.
- A fusion can't be fused again. In simulations, allowing it broke the game.

### Acts, bosses and discoveries

Every fourth round is a boss: a flagship version of a faction, 30% stronger. Discoveries last for the run only, and a new
run starts with none.

| Discovery | Found by | Effect |
| --- | --- | --- |
| Field weld | First boss | After each win, reinforce one fusion for free. Its parts still go to the workbench |
| Jig | Polished enemies | Once per battle, redraw a hand holding a loose fusion and Spare Parts |
| Re-etch | Polished enemies | Burn a pack to reroll the marks on another |
| Transplant | Polished enemies | Move fusions between packs, between battles |

From act 2, one round per act offers a choice of opponent: a normal one, or a polished one that is 20% stronger. Beating the
polished one gives a choice of two common discoveries, or 2 extra packs once they have all been found.
After the first boss, enemies are 10% stronger but grow at half speed (`FUSED`, `EASE`).

**Decided by the designer:** more for each drone after the first, 1 drone and 3 packs at the
start, 2 packs per win, minimum packs per drone that falls over time, one card played per loaded pack, Fire and Air roles.

Also theirs: improvising fuses two cards mid-battle, reinforcing needs a Spare Parts card, failed fusions lose both cards,
and marks limit which cards can fuse. Discoveries reset after a run. All four abilities besides Improvise were the designer's ideas.

They also set the 10-card minimum with matching cards counting double, and polished enemies as the source of discoveries
because discoveries were arriving too fast.

They also asked for repeat burns to be unstable, and chose this version over a hard limit per element. Earth regenerating a
pack's range, instead of always adding, was their idea too.

In 0.17 they chose to lean on fusing instead of adding mechanics: it comes first, affinity and new drones are background loops, and
packs and cards have more fitting names. They asked for a tutorial for fusing and an explanation as each other mechanic comes up. This
replaced paying packs for affinity and drones, and keeping fusing behind a boss. They approved Claude's proposal for how: fusions
that wait, affinity from fused elements, drones from Spare Parts, and the names. See `docs/adr/0004-improvise-first.md`.

**Interpretations by Claude, check with the designer:** an element needs a lead of 3; drones cost 5, 8 and 11 parts; fusions come
apart after round 1; reinforced fusions wait in the hand too; each drone
draws and plays only its own cards; hull repairs fully; runs are endless; polished enemies are optional and start in act 2.

**Placeholders Claude made up:** Water and Earth roles, card effects and numbers, cards drawn, the match
bonus, the opponents and how they scale, all names and art.

## Balance so far (1,000 runs per plan, simple greedy player that always fights polished enemies)

| Plan | Average wins | Beat first boss | More wins after it | Second drone |
| --- | --- | --- | --- | --- |
| Load every pack into one drone | 5.8 | 80% | 2.5 | 72% |
| Load the best, burn nothing | 8.8 | 71% | 7.4 | 14% |
| Upgrade packs | 21.9 | 91% | 19.8 | 38% |
| Share out every pack | 21.7 | 84% | 21.4 | 72% |
| Upgrade, then share out | 32.3 | 97% | 29.3 | 90% |
| Upgrade packs, never fuse | 8.4 | 77% | 6.1 | 0% |
| Upgrade packs, never reinforce | 26.6 | 84% | 27.3 | 71% |

- The best plan in 0.16, saving for a second drone, won 24.4. Runs stop at 39 wins in the simulator. A careful player finds the game
  easy, and enemies haven't been adjusted. That is a question for the designer: "Upgrade, then share out" wins 24.3 with `foe=115`, 15.3 with `foe=130` and 8.8 with `foe=145` (500 runs each).
- Reinforcing a fusion and leaving its parts for a drone are close rivals: reinforcing is safer against the first boss, and leaving
  them goes further.
- Whether to fuse is rarely a hard choice, even counting the cards it costs. Which pair to fuse, and when to use the fusion, matter more.
- A drone still draws 4 cards, so a fifth pack adds an action it can only use after Recycle draws more.
- One pack can no longer be upgraded forever. When Earth always added 2, 40 spare packs took a pack's average card from
  about 3.5 to 20. Regenerating the range caps that near 9 by itself, and near 7 with risky repeats.
- Always fighting polished enemies costs this player a little. Compare with `npm run sim -- 3000 nopolish`.
- The player picks discoveries at random, never uses Re-etch or Transplant, only uses Earth on packs with a maximum of 9
  or less, and won't take more than a 26% risk.

## Look and feel, agreed with the designer

- It should feel like a game, not a set of menus. Drag packs instead of using pop-ups.
- One hangar: the drone in front, the alchemy circle and a workbench behind it, each brought into focus by tapping it or by
  holding a pack over the circle. The workbench builds the new drone piece by piece from Spare Parts. Not a forge.
- Drones look worn and used, like machines that have done work. They aren't creatures and have no faces. The base is plain, with
  the only propeller. Fire flies on rockets, air under a gas bag, water on jets and earth on magnetic stones. The shapes, paint,
  propulsion and auras were approved. Which structure goes with which element was Claude's choice.
- Tried but not in the game: two more structures (a flying crane and one made of odd parts), and three sets of ornament (yard
  stencils, keepsakes and alchemist's fittings) that fit any drone.
- Everything else has the same worn look, at the designer's request: "redo enemies" and "the whole ui". The materials are Claude's
  choice: painted steel for surfaces, tins for packs, job tickets for cards, enamel signs, and a screen for the ship's words.
  Paint wears at the edges and never under words.
- The three factions fly ships built from their one element, with flagships and polished versions. Yours is patched together
  from parts of everything. Their designs are Claude's and wait for the designer's view.
- The circle, workbench and core can't be opened until the first win, so that a run starts with fusing alone.
- Mock-ups are in the Claude design "Garbagetron layout options". Its battle screen, where you drag cards to play them or
  onto each other to fuse, was built in v0.10.

## Not built yet

- Haywire: drones have a power limit, and going over it risks a random card being played. Simulated, then parked by the
  designer. A random card alone is barely a penalty. Playing it free but damaging the hull by its number worked best. Keep
  the 10-card minimum beside it, or decks shrink to about 4 cards
- A further brake on extra drones: all drones sharing one pool of actions. Each new drone already costs more than the last
- A new shape for runes and drives, so that they look less like cards. Only their names have changed
- More discoveries. There are only three common ones
- Bosses with their own moves, and enemies that gain tricks in later rounds
- Ideas offered for fusions, not agreed: a small trait per symbol, Mercury as a rare circle + crescent + cross fusion, and
  same, neighbouring or opposite elements changing how a fusion behaves
- Drones with their own hull that can be destroyed, offered as an idea and not agreed
- Dungeons with a shape or an end, and choosing which packs to take
- Factions you can talk to as well as fight, and the taboo on mixing elements
- Rune drives that hack enemy drones

## Watch out for

- Blood has no backward compatibility before 1.0, so `blood/workspace.blood` pins 0.0.26. Upgrading may mean changing code.
- The screens are HTML and CSS written by Blood. The designer decided against Blood's own interface library, `ui`, after a trial:
  see `docs/adr/0001-keep-screens-as-html.md`.
- The build turns WebAssembly's SIMD instructions off, because older Android web views can't run them.
- If the module crashes, the page goes back to the last save.
- The drones' module has its own `Point` and `Place` instead of Blood's `math` package, which isn't part of the install.
- The page puts packs, power cells and words exactly over the painted circle and workbench. If either moves in `sets.blood`, move it in
  `style.css` too. A test checks their middles.
- The JavaScript rules and screens are in Git up to `cc0f424`. The Blood version was compared with them screen by screen before they went.
- Raise `RULES` in `blood/rules/data.blood` whenever a rule changes. Runs begun under an older number then offer a fresh start.
- Saves are in localStorage under `packlab6`. New fields in `Game` need a default, so that older saves still open. `resume` in
  `game.blood` converts saves from the JavaScript versions, `packlab5` and `packlab5-blood`. They are left where they were.
- The version number is in `package.json`, `android/app/build.gradle` and `android/build-apk.sh`. Raise all three for each
  release, add it to `CHANGELOG.md` and tag the commit.
- `android/test-key.jks` (password `android`) is a throwaway and is not in Git. Copy it into `android/` before building.
  Updates must use the same key to install over the
  old app. Never use it for a store release.
- `Main.java` pads the game by the system bars and camera cutout. Check portrait and landscape on a Pixel 9 after edits.
- `build-apk.sh` compiles against API 23, so newer Android calls need reflection there. Drop that script once Gradle is
  the only build in use.
- The Gradle build has never been run: Google's servers were blocked where this project was made.
