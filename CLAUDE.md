# Garbagetron

Prototype of a deckbuilder where you destroy small card packs to alter other packs, then fight with drones over a run of tougher rounds.
Original design notes: `docs/design-notes.md`. Treat them as the source of intent. Decisions are recorded in `docs/adr/`.

## Commands

- `npm test`: the tests of the rules and screens, in Blood
- `npm run build` (`blood/build.sh`): checks, lints, tests, then builds `web/game.js`, `web/models.js` and `dist/garbagetron.html`.
  `blood/build.sh quick` skips the checks
- `npm run test:page`: plays the built page by touch at phone size (Node, Playwright and Chromium)
- `npm run sim -- 3000`: how far whole runs get with different spending plans. Add settings such as `drone=6 hand=4`, `nofuse`,
  `nopolish`, `plan=5` or `seed=2`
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
    circle, bench or core. `h.alt`, `stg`, `plug` and `cor` are packs placed in a spot. Nothing burns until its button is pressed.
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
- `android/`: a WebView wrapper that ships `web/` as its assets.

## Rules

A run is endless rounds of prepare, then fight. Losing a fight ends the run. The hull is fully repaired between fights.
**Packs are the only currency.** You start with 3, loaded in 1 drone with no affinity: always one Fire
and two other different elements, all on the normal curve. You gain 2 random packs per win.

A pack can be loaded into a drone, where it stays and is reusable, or burned for good:

- **On another pack.** Fire burns its 2 lowest cards. Air rerolls values on another curve. Water rerolls effects from
  all elements. Earth rolls a new maximum from 6 to 13 and rescales values to fit: good for low packs, a gamble for
  high ones. The odds are shown before you commit.
  The first burn of each element on a pack is safe. Repeating one risks destroying both packs: 15%, then 30%, 45% and so
  on, counting every repeat that pack has taken. It is refused if losing both would leave nothing able to fly.
- **On a drone's core.** The third pack sets its affinity: the most burned element, or the last one if all three differ. Three
  more change it.
- **For a new drone.** 5 packs for the first, then 10, then 15, paid in instalments. It arrives with no affinity. Maximum 4 drones.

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

- **Improvise**, once per turn: for one action, merge two cards in one drone's hand whose marks make a symbol. Both effects
  happen now. The fusion joins that drone's deck for the battle, along with a Spare Parts card that can't be played.
- **Reinforce:** with the fusion and a Spare Parts card in the same hand, spend one action to use up the parts and keep the
  fusion for good. It replaces its two cards, in the first card's pack.
- **Otherwise** the fusion and both original cards are lost after the battle.
- A fusion can't be fused again. In simulations, allowing it broke the game.

### Acts, bosses and discoveries

Every fourth round is a boss: a flagship version of a faction, 30% stronger. Discoveries last for the run only, and a new
run starts with none.

| Discovery | Found by | Effect |
| --- | --- | --- |
| Improvise | First boss | Unlocks fusing |
| Field weld | Second boss | After each win, reinforce one fusion for free |
| Jig | Polished enemies | Once per battle, redraw a hand holding a loose fusion and Spare Parts |
| Re-etch | Polished enemies | Burn a pack to reroll the marks on another |
| Transplant | Polished enemies | Move fusions between packs, between battles |

From act 2, one round per act offers a choice of opponent: a normal one, or a polished one that is 20% stronger. Beating the
polished one gives a choice of two common discoveries, or 2 extra packs once they have all been found.
After the first boss, enemies are 10% stronger but grow at half speed (`FUSED`, `EASE`).

**Decided by the designer:** the four uses for a pack, 3 packs for affinity, 5 for the first new drone and more for each one after, 1 drone and 3 packs at the
start, 2 packs per win, minimum packs per drone that falls over time, one card played per loaded pack, Fire and Air roles.

Also theirs: improvising fuses two cards mid-battle, reinforcing needs a Spare Parts card, failed fusions lose both cards,
and marks limit which cards can fuse. Fusing sits behind a mid-game boss, improvising unlocks discoveries, and everything
resets after a run. All four abilities besides Improvise were the designer's ideas.

They also set the 10-card minimum with matching cards counting double, and polished enemies as the source of discoveries
because discoveries were arriving too fast.

They also asked for repeat burns to be unstable, and chose this version over a hard limit per element. Earth regenerating a
pack's range, instead of always adding, was their idea too.

**Interpretations by Claude, check with the designer:** drone costs are counted in packs; affinity by majority; each drone
draws and plays only its own cards; hull repairs fully; runs are endless; polished enemies are optional and start in act 2.

**Placeholders Claude made up:** Water and Earth roles, card effects and numbers, cards drawn, the match
bonus, the opponents and how they scale, all names and art.

## Balance so far (3,000 runs per plan, simple greedy player that always fights polished enemies)

| Plan | Average wins | Beat first boss | More wins after it | In 0.13 | In 0.12 |
| --- | --- | --- | --- | --- | --- |
| Load every pack | 5.2 | 76% | 1.9 | 3.3 | 2.7 |
| Load the best, burn nothing | 3.6 | 14% | 4.9 | 1.8 | 3.1 |
| Upgrade packs | 12.2 | 78% | 11.0 | 2.9 | 4.2 |
| Affinity, then upgrades | 7.1 | 44% | 9.6 | 1.8 | 4.6 |
| Affinity, then load all | 5.5 | 79% | 2.4 | 2.5 | 2.9 |
| Save for a second drone | 24.4 | 82% | 25.6 | 5.2 | 12.1 |
| All drones, then share out | 23.8 | 82% | 24.8 | 5.1 | 12.7 |

- Playing by pack made the game much easier for every plan, because a new run now plays 3 cards a turn instead of 2. Runs stop
  at 39 wins in the simulator, so the drone plans would go even further. Enemies haven't been adjusted. That is a question for
  the designer. Saving for a second drone wins 11.7 with `foe=115` and 2.6 with `foe=130` (600 runs each).
- A drone still draws 4 cards, so a fifth pack adds an action it can only use after Recycle draws more.
- One pack can no longer be upgraded forever. When Earth always added 2, 40 spare packs took a pack's average card from
  about 3.5 to 20. Regenerating the range caps that near 9 by itself, and near 7 with risky repeats.
- Always fighting polished enemies costs this player a little. Compare with `npm run sim -- 3000 nopolish`.
- The player picks discoveries at random, never uses Re-etch or Transplant, only uses Earth on packs with a maximum of 9
  or less, and won't take more than a 26% risk.

## Look and feel, agreed with the designer

- It should feel like a game, not a set of menus. Drag packs instead of using pop-ups.
- One hangar: the drone in front, the alchemy circle and a workbench behind it, each brought into focus by tapping it or by
  holding a pack over it. The workbench takes packs as power and builds the new drone piece by piece. Not a forge.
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
- Marks, fusions and discoveries stay hidden until the first boss is beaten.
- Mock-ups are in the Claude design "Garbagetron layout options". Its battle screen, where you drag cards to play them or
  onto each other to fuse, was built in v0.10.

## Not built yet

- Haywire: drones have a power limit, and going over it risks a random card being played. Simulated, then parked by the
  designer. A random card alone is barely a penalty. Playing it free but damaging the hull by its number worked best. Keep
  the 10-card minimum beside it, or decks shrink to about 4 cards
- A further brake on extra drones: all drones sharing one pool of actions. Each new drone already costs more than the last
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
