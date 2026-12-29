# Treetop Timbers treehouse art

Two original text-to-image generations for the [optional treehouse](https://github.com/auleewilliams/TinyTurboTrails/issues/192)
in Tiny Turbo Trails. Both used the built-in ImageGen tool on 17 December
2026. No reference image was supplied to the generator. The existing Timbers
backdrop and the little timber houses on the trail map guided the palette.

- [Window and room](window.png) is the original opaque 1672 × 941 background.
  See the [room prompt](window-prompt.txt).
- [Props and poses](sprites.png) is the original transparent 1536 × 1024
  image. The cabin, bell, cushion and four poses of one bird were generated
  together. See the [sprite prompt](sprites-prompt.txt).

Run `node assets/source/timbers/treehouse/prepare.mjs` from the repo root
with the project's Playwright Chromium installed. The [packing script](prepare.mjs)
downsamples the room to 426 × 240 and crops the sprites below it, keeping
the birds' beaks aligned in 32 × 28 cells. These pieces share the
[426 × 336 WebP sheet](../../../../public/assets/timbers/treehouse/atlas.webp).
See the [discovery artwork](../../discoveries/README.md) for the second
room and slide. Henry, the wooden branch and the interface use their
existing game art.
