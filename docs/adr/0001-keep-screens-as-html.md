# 1. Keep the screens as HTML instead of Blood's interface library

- Status: accepted
- Date: 2026-12-30
- Decided by: Dave

## Context

From 0.13 the whole game is written in Blood, but it draws its screens as HTML and CSS. Blood 0.0.26 also comes with an
interface library, `ui`, which draws to a canvas and has browser and Android hosts. Using it would make the screens Blood
all the way through.

To find out whether it was worth it, the battle screen was built a second time with `ui`, as a separate page that used the
same rules. Both versions opened on the same fight, for a side-by-side comparison.

| | HTML | `ui` |
| --- | --- | --- |
| Cards | Tilted in a fan | Upright: the browser host doesn't rotate |
| Ship and drone art | SVG | Turned into triangles, which the browser host ignores until its JavaScript is patched |
| Long text | Wraps by itself | Broken into lines by hand, using estimated widths |
| Work per movement of a dragged card | About 5 ms | About 250 ms |
| Size of the page | 0.9 MB | 1.4 MB |
| JavaScript around the game | `page.js`, 284 lines | The library's own host, 59 KB when minified |

The timings come from desktop Chromium slowed down 4 times, with no graphics chip, and with the library's faster WebGPU
drawing turned off because the patch didn't cover it. A phone should do better than that. None was tested.

The trial did play properly by emulated touch: playing, fusing and reinforcing cards all worked.

## Decision

Keep writing the screens as HTML and CSS from Blood. Don't use `ui`.

## Consequences

- The look, the artwork and `style.css` stay as they are, and older Android web views keep working.
- `web/page.js` stays, because a browser can't start WebAssembly, touch the page or keep a save without some JavaScript.
- We don't depend on patches to a pre-alpha library's internals.
- The screens stay tied to a browser or web view.
- Look at this again if the library's browser host learns to draw filled shapes, rotate and wrap text.
