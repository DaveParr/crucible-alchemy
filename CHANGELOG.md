# Changelog

Every version of the game, newest first, in UTC dates. The game was built in a chat before this repository existed, so the
history was reconstructed on 2026-12-29 from that chat and the files that survived.

**Code kept** means the linked commit holds the files for that version. **Notes only** means the code for that version was
overwritten by later ones and could not be recovered. Its changes are in the next version whose code was kept.

## 0.18.0 - 2027-01-01

- The game keeps a log of your run: every hand, what you played and fused, what the enemy did, how each fight ended, and what you
  burned in between.
- **Share run**, in the menu and after a loss, hands you the log as a text file to send wherever you like. Nothing leaves the device
  until then. The run before this one can be shared too.
- A run from 0.17 carries on, and its log starts from there. The rules haven't changed.

## 0.17.0 - 2027-01-01

- Fusing comes first. You can fuse from round 1, instead of after the first boss.
- A fusion no longer plays at once. It waits in your hand, between turns too, until you spend another action on it.
- Affinity grows from fusing. Each fusion charges the drone's core with the elements of both cards, and an element 3 ahead of the others
  becomes the affinity. It no longer costs packs.
- New drones are built from Spare Parts left over after a win: 5 for the first, then 8, then 11. They no longer cost packs.
- After the first battle of a run, fusions you didn't keep come apart and give their cards back.
- The alchemy circle opens after the first win. Field weld moves up to the first boss.
- New names on screen: packs are drives, cards are runes and fusions are bindrunes.
- A tutorial in your first battle teaches fusing. Each other mechanic is explained when it first comes up, and the menu keeps every
  explanation under "How it works".
- Fusions are easier to read in the hand.
- The tutorial and "How it works" say which rune goes first in a bindrune, and why it matters.
- Why it works this way: [decision 4](docs/adr/0004-improvise-first.md).

## 0.16.0 - 2026-12-31

- The three factions have ships in 3D, in the same worn style as the drones: Cinder Choir's foundry with a rank of organ pipes,
  Basalt Synod's stack of columns behind three slabs of armour, and Vapour Court's barge under a gas bag, trailing lances. Each has
  its element's aura.
- A flagship adds a mast with searchlights, and banners. A polished ship is the same machine with new paint and bright metal.
- Your own ship is in 3D too, patched together from parts that don't match.
- Every screen has been restyled as worn machinery. The hangar and the scrapyard behind fights are painted from 3D models. Packs are
  tins, cards are job tickets, buttons are bolted on, and messages come up on a screen.
- New fonts and a new launcher icon. The rules haven't changed.
- How this is built: [decision 3](docs/adr/0003-paint-the-scenery-once.md).

## 0.15.0 - 2026-12-30

- Drones are drawn in 3D, with worn paint, in the hangar, on the workbench and in fights. A drone with no affinity is a plain grey
  shell with one propeller and an empty core. Setting an affinity turns it into a different machine:
  - Fire: a pressure barrel on three rockets.
  - Air: a watchtower under a patched gas bag.
  - Water: a caged diving hull standing on four water jets.
  - Earth: an armoured deck held up by wound stones.
- A shader gives each affinity an aura and draws its thrust. Without WebGL 2 the drones appear without them.
- The next drone starts as a plan on the workbench and is filled in piece by piece as you add packs.
- The three core slots are now a plate under the drone. Tap the drone, or hold a pack over it, to open its core as before.
- How this is built: [decision 2](docs/adr/0002-draw-drones-in-3d.md).

## 0.14.0 - 2026-12-30

- Each drone can play one card per turn for every pack loaded in it, instead of 2. It draws 4 again, however many packs it has.
- The hangar shows how many cards a drone plays. Above 4 actions, the battle shows a number instead of a dot for each.
- Runs in progress switch over, even in the middle of a fight, and offer a fresh start.
- The screens stay as HTML instead of moving to Blood's interface library:
  [decision 1](docs/adr/0001-keep-screens-as-html.md).

## 0.13.0 - 2026-12-29

- Each drone draws one card per turn for every pack loaded in it, instead of 4. The hangar shows how many, and Tuning can still
  fix the number. Runs in progress switch over, and offer a fresh start.
- The whole game is now written in Blood: rules, screens, tests and simulator. The JavaScript versions are gone, apart from a
  small script that connects the page. It looks and plays the same.
- Saves from 0.12 still open.

## 0.12.0 - 2026-12-28

*Code kept in [b01947d](https://github.com/DaveParr/crucible-alchemy/tree/b01947d8a12b3d347133af320d112a6e34084150)*

- New drones cost 5, 10, then 15 packs. Runs in progress switch to the new cost.

## 0.11 - 2026-12-28

*Notes only*

- Each new drone costs 10 packs more than the last: 10, 20, 30.

## 0.10 - 2026-12-28

*Notes only*

- Battle has a fanned hand. Drag a card up to play it, or onto another to fuse or reinforce.
- Cards keep their place in the hand for the whole turn.
- Packs show an icon for their curve.
- Hold, right-click or press I to look inside a pack. A tap picks it up.

## 0.9.0 - 2026-12-28

*Code kept in [d684862](https://github.com/DaveParr/crucible-alchemy/tree/d684862afcddfcad1edaaa780295904388e01e6f)*

- The prepare screen is now a hangar: drag packs onto the drone, the alchemy circle or the workbench.
- Affinity has its own zoomed view with a confirm step.
- Swipe between drones and scroll the pack shelf.
- Marks, fusions and discoveries stay hidden until the first boss is beaten.

## 0.8.1 - 2026-12-28

*Notes only*

- Fusions keep their card names, such as Copper Pierce Ram. Two of the same make a Twin.
- Congelation is now called Crystal.
- Runs begun under older rules offer a fresh start.

## 0.8 - 2026-12-28

*Notes only*

- Burning Earth rolls a new maximum from 6 to 13 and rescales the cards, instead of always adding 2.
- The odds are shown before you burn.

## 0.7 - 2026-12-28

*Notes only*

- The first burn of each element on a pack is safe. Repeats risk destroying both packs: 15%, 30%, 45% and so on.
- Haywire was simulated and parked.

## 0.6.2 - 2026-12-28

*Notes only*

- All three starter packs use the normal curve.

## 0.6.1 - 2026-12-28

*Notes only*

- Runs start with one Fire pack and two packs of other, different elements.

## 0.6 - 2026-12-27

*Notes only*

- A drone needs 10 cards, with no pack minimum. Cards matching its affinity count double.
- Optional polished enemies, 20% stronger, are now the source of common discoveries.

## 0.5.1 - 2026-12-27

*Notes only*

- Drones show separate pack and card minimums, and what is missing to fly.
- Packs show how many cards they hold.

## 0.5 - 2026-12-27

*Notes only*

- Every fourth round is a boss, 30% stronger.
- The first boss unlocks Improvise and the second gives Field weld.
- New symbols unlock Jig, Re-etch or Transplant. Everything resets after a run.
- Enemies grow at half speed after the first boss.

## 0.4 - 2026-12-27

*Notes only*

- Improvise fuses two cards in battle when their marks make an alchemical symbol: five marks, five recipes.
- Reinforce a fusion with a Spare Parts card to keep it. Otherwise both cards are lost.
- Drones need at least 8 cards. Enemies are 10% tougher.

## 0.3 - 2026-12-27

*Notes only*

- The game becomes a run of rounds that get harder until you lose.
- Packs are the only currency: start with 3, win 2 per battle.
- Burn packs to change another pack, set a drone's affinity (3) or buy a drone (10).
- Packs load directly into drones, which need fewer as the run goes on.

## 0.2 - 2026-12-27

*Notes only*

- The app stays clear of the camera cutout and system bars, for the Pixel 9.
- Code split into a project with rules, interface, tests, simulator and Android build.

## First Android app - 2026-12-27

*Notes only*

- Offline Android app for Android 7 and later, with saved progress and back button support.

## Unnumbered update - 2026-12-27

*Notes only*

- Each pack shows an icon for whether it is in the deck.

## 0.1.0 - 2026-12-26

*Code kept in [9a7d41c](https://github.com/DaveParr/crucible-alchemy/tree/9a7d41c8f265e314f90c31a1bbee4076ab72b7cc)*

- First playable prototype: deal eight packs, combine them, pick three drones and fight one of three ships.
- Fire burns the 2 lowest cards, Air rerolls values, Water rerolls effects, Earth raises the maximum by 2.
- The applied pack is destroyed. Matching cards get +50% value.
- Fight simulator for balance.
