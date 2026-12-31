# Art direction and asset provenance

Henry’s shipped master reference and source poses are under `assets/source/henry/`.
See `PROVENANCE.md` there for tool and prompt records.

## Art direction

Henry is a detailed human child with brown hair, a yellow construction hard hat,
a bright orange safety vest with pale reflective strips, blue clothes and brown
work boots. Keep the face, soft human silhouette and clothing readable at small
sizes. Terrain is chunky grass/dirt; Henry is not a cuboid avatar.

Plains palette families: deep blue-green outlines, warm skin, warm yellow and
orange accents, cool blue clothes, spring/moss greens and warm earth browns.
Use the generated reference swatches for visual matching. Prefer restrained
background contrast so Henry and hazards remain legible at speed. UI text is
rendered separately from illustrated assets.

## Illustrated trail conventions

These apply to every art refresh, unless the owner decides otherwise for a trail:

- **No path markers.** Illustrated platforms, fixed or moving, do not show the
  white path dots or the small "T" marks at each end.
- **Keep the slimes.** Keep each trail's slimes and how they behave: walking
  patrols stay patrols, and the Timbers slimes keep hopping in place.
- **Match the theme.** Decorations belong to the trail's setting, such as
  construction props on Sunset Site and leafy bushes on Treetop Timbers. Do not
  fill gaps with generic props from another setting.
- **Check the other trails.** When the owner corrects one trail, check whether the
  same fix applies to the others and say so in the pull request.

## Additional plains scenery

The generated [plains scenery pack](../../assets/source/plains/scenery/PROVENANCE.md)
contains a wide background and a transparent sheet with eight foreground props.
Project assets and measured crop/anchor metadata are in
`public/assets/plains/scenery/`; exact generation prompts and original PNGs are
in `assets/source/plains/scenery/`. Plains uses the panorama and generated
decoration in adventure and both world/gameplay previews. Low foreground plants
sit on safe flat ledges; gameplay sprites and collision remain unchanged.
Quarry uses the shared trail panorama described below. The background pans within its image bounds
instead of repeating, because the generated edges are not certified seamless.

## Sunset Site construction atlas

Sunset Site loads its own 16-cell construction atlas from
`public/assets/site/`. It preserves the shared world-asset names while
re-theming them as girders, a warning-cone/cement-mixer prop, scaffold,
culvert pipes, weeds, a pneumatic jack, cement slime, construction checkpoint,
finish arch and sunset skyline. The large arrow on the jack distinguishes its
bounce role; bright barricade beacons and cone grouping distinguish the obstacle
art from low, unlit scenery. Under the interim #191 rule all static props are
harmless pass-through scenery despite their warning-themed artwork; no raster
art or original stripes are changed. Slimes retain their own contact/squash rules.

The owner has confirmed completion of the child-readability playtest. See the
[issue #85 acceptance record](https://github.com/auleewilliams/TinyTurboTrails/blob/52b5997d21eb3d6b5cf226d12168f659c9b13ca5/docs/evidence/issue-85/README.md) and linked playtest
record for the confirmation and its scope.

The unmodified final generated sheet, exact generation/edit prompts and provenance
record are under `assets/source/site/`. The processed atlas is 192 × 192 RGBA,
uses nearest-neighbour resampling plus a documented alpha-128 visibility
threshold, and gives every bottom-planted sprite a visible-base anchor at row
44. Recreate it with:

```sh
python3 scripts/process_sprite_atlas.py \
  assets/source/site/environment-sheet.png public/assets/site/environment.png --hard-alpha
```

## Runtime contract

The preview loader reads `public/assets/henry/manifest.json` and a local atlas.
The manifest records logical size, common anchor, source frame rectangles and
`idle`, `run`, `jump`, `fall` and non-looping `celebrate` clips. Each clip declares frame indices, seconds per
frame and whether it loops. Non-looping clips hold their last frame; the preview
replays them after a short hold for inspection.

The preview is selected with `?scene=art`. It shows each clip at gameplay size
and doubled size against dark/light backgrounds, with a baseline and center
anchor guide. Escape pauses it, including animation time. The foundation
preview is available at `/?scene=foundation`; bare `/` opens the adventure. A failed image or
manifest load produces a readable error and a visible Retry loading control.

## Processing record

The generator returned RGB source images with a visible checkerboard. The
project-local `scripts/process_sprite_atlas.py` script flood-fills that neutral
border-connected background, resamples each source cell with nearest-neighbor
sampling and writes an RGBA 192 × 192 atlas. It also normalizes every pose to a
48 × 48 cell, a shared x-center and a y=44 boot baseline. The original source
images remain untouched.

Recreate the runtime output with:

```sh
python3 scripts/process_sprite_atlas.py \
  assets/source/henry/starter-atlas.png public/assets/henry/starter.png
```

The browser asset check confirms all 16 cells contain transparent pixels, no
opaque pixels touch a cell edge, and each has a non-empty character. The
reference and atlas are still generated source material; historical review evidence retains its original scope.


## Frost Ridge and Sandy Cove

The `frost` and `cove` runtime directories each contain a 192 × 192 RGBA atlas
and manifest in the shared 16-cell world-asset order. Original built-in-generated
sheets, exact prompts and provenance are preserved in `assets/source/frost/`
and `assets/source/cove/`. Their processing commands are in each `PROVENANCE.md`.
The standard-library processor accepts opaque RGB and transparent RGBA sources;
it preserves generated alpha rather than removing white snow highlights.

Frost uses gold collectibles, snowy firs, dark-blue edges and cyan ice glints.
Cove uses palms, driftwood springs, purple jellyfish and amber/blue surface
markings for soft sand/shallow water. Material marks follow the authored ground
segments exactly. Water itself never damages Henry. Atlas anchors align the
visible bases and checkpoint posts to their collision positions.

The [Sandy Cove sandcastle sheet](../../assets/source/cove/sandcastle/PROVENANCE.md)
contains the mound, spade, castle and pennant for the optional beach interaction.
The [castle pieces](../../assets/source/discoveries/README.md) share one
sheet between the station and the finished design on the beach. The trail
sticker uses separate artwork.

Gameplay clarity (#89–#91) reuses each shipped atlas's `dust` cell for meaningful
landings and its existing spring sprite for event-driven compression/release.
Small code-drawn sparkles, outlined pixel hearts and a checked gold checkpoint
pennant add high-contrast cues without new raster assets. Damage brightness/fading
applies to Henry's sprite alpha rather than a rectangle. Reduced-motion settings
suppress travel, dust and spring deformation. Evidence and reproduction live in
[`../evidence/issues-89-91/`](https://github.com/auleewilliams/TinyTurboTrails/blob/52b5997d21eb3d6b5cf226d12168f659c9b13ca5/docs/evidence/issues-89-91/README.md).

## Coordinated trail presentation

The [overworld source](../../assets/source/overworld/PROVENANCE.md) provides the
adventure map. Results now show the actual finish arch and skip the old
landmark sheet at startup. The [trail sheets](../../assets/source/trails/PROVENANCE.md) provide
quiet materials and Quarry/Timbers panoramas. Exact prompts and untouched sources
are project-local; runtime copies live in `public/assets/overworld/` and
`public/assets/trails/`. The approved [title source](../../assets/source/title/PROVENANCE.md)
is unchanged and also appears in the root README.

The [country bus and six stops](../../assets/source/trail-bus/PROVENANCE.md)
use two prepared sheets. The map and the ride share the bus illustration.
Each journey combines the departure and destination roads with the existing
trail panoramas, Henry animation frames, sticker and interface kit.

Material identity: warm soil/turf and sparse roots in Plains, exposed rock in its
canyon/cave, cool quarry strata and chipped edges, timber grain/plank edges,
construction gravel, snowy caps over cool rock, and dry sand with distinct
authored soft-sand/water strips. Frost and Cove are already playable (#34/#35),
so their materials are integrated now rather than left as planned work. Their
actual slowdown/ice tuning remains in the movement guide.

Fill is clipped once per connected collision contour, anchored in world space
and culled to the viewport. Illustrated edges follow slopes and pit faces without
stretching source art. Dedicated timber atlas trim remains integrated. Surface
friction markers are drawn last over the material/edge, with cyan streaks for
low traction and ochre grains for high traction; normal materials do not imply
traction changes. Crumbling warnings remain distinct from static decoration.

Panoramas pan inside their source bounds without wrapping. Their restrained
contrast keeps interactive sprites forward, with trees and mine supports rooted
in their environment. The map uses one illustrated landscape. See [milestone evidence](https://github.com/auleewilliams/TinyTurboTrails/blob/52b5997d21eb3d6b5cf226d12168f659c9b13ca5/docs/evidence/trail-milestone/README.md).

## Final three trail backgrounds (#139)

Sunset Site, Frost Ridge and Sandy Cove each declare `panorama: "background.png"`
in their world manifest. These dedicated 720 x 240 images replace the repeated
enlarged `hills` cells during gameplay. Sunset's sun is
part of its illustration; the renderer does not overlay the old code-drawn sun.
Construction cranes and scaffolds, layered snowy peaks and pines, and a coastal
rock arch with distant palms distinguish the three routes.

The camera pans a 426 x 240 crop across the 294 spare horizontal pixels, clamped
at both route ends. It never wraps, stretches the image, or adds animated motion
when the camera is stationary. Existing terrain and interactive sprites draw on
top of the background. Failed panorama loads use the existing loading-error and
Retry loading flow.

Untouched generated images, exact prompts and provenance are stored in
[`assets/source/site/background/`](../../assets/source/site/background/PROVENANCE.md),
[`assets/source/frost/background/`](../../assets/source/frost/background/PROVENANCE.md), and
[`assets/source/cove/background/`](../../assets/source/cove/background/PROVENANCE.md).
Reproduce runtime images with `node scripts/prepare-backgrounds.mjs`.
This keeps the new backgrounds at their actual draw height, coordinating with
the broader asset-size work in #124. See [visual evidence](https://github.com/auleewilliams/TinyTurboTrails/blob/52b5997d21eb3d6b5cf226d12168f659c9b13ca5/docs/evidence/issue-139/README.md).

## Signature challenge stars (#93)

Original code-authored gold star silhouettes and landing bands are
separate from the ordinary gem atlas. Their dark rim and pale center preserve a
shape distinction as well as a color distinction. See the
[local source/provenance record](../../assets/source/specials/PROVENANCE.md) and
[gameplay guide](../signature-challenges.md). No new raster asset is required.
Issue #170 removed the in-level text signboards and posts, retaining the stars
and gold terrain markings.


## Henry celebration and retired illustrated story

Results draw Henry at double size beside the trail's finish arch.
Henry's required `celebrate` clip appends eight frames to the runtime atlas while
preserving the original sixteen gameplay cells. Its normal preview is
`/?scene=art&animation=celebrate`; reduced motion shows final victory. The
four-animation preview remains unchanged at `/?scene=art`.

The [celebration provenance](../../assets/source/henry/celebration/PROVENANCE.md)
and [story provenance](../../assets/source/story/PROVENANCE.md) retain exact
prompts and source art. Play on the title screen leads to the map. The processed
story sheet is retired and its source artwork is retained as history.
The [current premise](../patchwork-vale-story.md) needs no story art.

## Shared ordinary gems (#145)

Ordinary world gems use `drawGem` in `src/world/renderer.ts` to display the
transparent `public/assets/gems/gems.png` atlas. Its three 32 x 24 cells derive
from the selected cut-diamond artwork, retaining bright edges and facets without
an added outline. Amber, gold (Frost) and cyan (Cove) share identical alpha masks
and bottom-center anchors. `node scripts/prepare-gems.mjs` reproduces the atlas.
The original environment atlas cells remain as source history. See
`assets/source/gems/PROVENANCE.md` for the generated source and prompt.

## Trail stickers and Race initials (#194)

Each trail uses one existing 56 × 56 sticker in `public/assets/spelling/`.
The map and both book pages use the image's alpha mask for a silhouette
until Henry finishes that trail. The results card shows the same artwork
in colour in Explore and Race. Race initials use the blank timber backing at
`public/assets/interface/initial.png`. Only the initials picker requests it.

Run `node scripts/prepare-spelling-art.mjs` to verify and copy these seven
images. The script also re-derives the five chroma-keyed stickers from their
originals. The [source archive](../../assets/source/spelling/sprites/PROVENANCE.md)
keeps the prompts, generated originals, concept and native-size copies,
including the retired pouch. The game loads only the prepared artwork.

The [reward paper](../../assets/source/interface/PROVENANCE.md#reward-paper-for-286)
uses the same nine-slice renderer as the buttons and panels. It keeps the
folded corner intact and repeats the edges and centre on the small prize
card and both book pages. Run `node scripts/prepare-interface-kit.mjs` to
verify and copy the prepared images.

See the [integration evidence](https://github.com/auleewilliams/TinyTurboTrails/blob/52b5997d21eb3d6b5cf226d12168f659c9b13ca5/docs/evidence/issue-194/README.md) and the
[all-trail sticker evidence](https://github.com/auleewilliams/TinyTurboTrails/blob/52b5997d21eb3d6b5cf226d12168f659c9b13ca5/docs/evidence/issue-194/all-trail-stickers/README.md)
for checks and native/small in-game screenshots in Chromium, Firefox and WebKit. Owner-led
in-game reading comfort and physical-controller ergonomics remain manual.
