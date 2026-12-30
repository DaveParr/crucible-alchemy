# 2. Draw the drones in 3D, in Blood, with a shader for the aura

- Status: accepted
- Date: 2026-12-30
- Decided by: Dave chose the look and asked for it in the game. Claude chose how it is built.

## Context

The drones were flat drawings that only changed colour with their affinity. Dave wanted them to look worn and used, to turn into
a different machine for each affinity, to fly in different ways, and to have an aura made with shaders.

Blood 0.0.26 has no 3D engine. A trial renderer written in Blood, without WebGL, drew 8 drones at 60 pictures a second on Dave's
phone.

## Decision

- Write the models, their paint and the renderer in Blood, in `blood/drones/`, as a second WebAssembly module.
- Use one WebGL 2 shader, `aura.glsl`, for the aura and thrust. It works on the finished picture, not on the models.
- Keep the screens as HTML ([decision 1](0001-keep-screens-as-html.md)). They only say where a drone goes, with a `<canvas>`.

## Consequences

- A second module can be built for speed while the game's is built for size. If it fails, the game plays on without drones.
- Without WebGL 2, or while Android has taken it away, the drones are still drawn, without aura or thrust.
- Paint is worked out on the device the first time a drone is seen. It takes a moment, so it fills in over the first pictures.
- The phone now draws all the time, not only after a move. It is held to 30 pictures a second to save the battery. With reduced
  motion turned on, the drones stand still and are only drawn again when the screen changes.
- There is more JavaScript: `web/drones.js` passes pictures to the page and the shader.
