# 3. Paint the backgrounds and textures once, and keep them as pictures

- Status: accepted
- Date: 2026-12-31
- Decided by: Dave asked for the enemies and the whole interface to match the drones. Claude chose how it is built.

## Context

The drones looked worn and real beside flat purple screens. The hangar and the place where fights happen needed the same paint, but
they never move, and painting them takes several seconds.

## Decision

- Build the hangar and the scrapyard from the same pieces and paint as the drones, in `blood/drones/sets.blood`.
- Paint them ahead of time with a native program, `blood/scenery/`, and keep the results in Git as WebP pictures in `web/art/`.
- Paint three tiles the same way: steel, wear that can lie over any colour, and card. The style sheet makes everything from those.
- Ships move, so they are drawn on the device by the drones' module.
- The screens stay HTML ([decision 1](0001-keep-screens-as-html.md)). The page puts packs and words over the painted circle and bench.

## Consequences

- The backgrounds cost the phone almost nothing, and can't fail to load separately in the single-file version.
- The pictures add about 260 KB. The circle and the workbench have finer pictures of their own, because the camera goes close.
- After a change to the sets or tiles, somebody has to run `tools/scenery.sh` and commit the pictures.
- The circle and the workbench are placed in two files, the model and the style sheet. A test checks that they agree.
