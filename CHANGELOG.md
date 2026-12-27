# Changelog

Every version of the game, newest first, in UTC dates. The game was built in a chat before this repository existed, so the
history was reconstructed on 2026-12-29 from that chat and the files that survived.

**Code kept** means the files are in the commit tagged with that version. **Notes only** means the code for that version was
overwritten by later ones and could not be recovered. Its changes are in the next version whose code was kept.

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

*Code kept*

- First playable prototype: deal eight packs, combine them, pick three drones and fight one of three ships.
- Fire burns the 2 lowest cards, Air rerolls values, Water rerolls effects, Earth raises the maximum by 2.
- The applied pack is destroyed. Matching cards get +50% value.
- Fight simulator for balance.
