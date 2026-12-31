# Overworld destination landmarks

Generated on 2026-09-20 using the built-in imagegen tool for issues #94/#87/#92.
The original output is `landmarks.png`; the high-quality offline-resampled production sheet is
`../../../public/assets/overworld/landmarks.png`. The renderer samples six cells
in reading order. No external stock material or runtime generation is used.
The approved title artwork remains unchanged in its separate title directory.

The layout was prototyped and inspected at 426 × 240 before generation;
see [the prototype capture](https://github.com/auleewilliams/TinyTurboTrails/blob/52b5997d21eb3d6b5cf226d12168f659c9b13ca5/docs/evidence/trail-milestone/before/map-prototype-426x240.png).
The exact generation prompt is in `prompt.txt`.

Production sizes are 288 × 192 (landmarks), 576 × 384 (materials), and
720 × 480 (backdrops). Reproduce with `node scripts/prepare-trail-art.mjs`
from the repository root. Source pixels remain untouched.

The quiet illustrated meadow background is separately generated in
`background.png` with its exact prompt in `background-prompt.txt`, using the
same built-in tool on 2026-09-20. Production normalization is 426 × 240.

## Adventure map for #285

The first map generation on 25 December 2026 used the built-in image generator
in edit mode. The inputs, in order, were the [owner's concept from #285](https://github.com/user-attachments/assets/906c9a6a-235a-4996-8404-d374b040ae68)
for layout and [the original landmark sheet](landmarks.png) for the six destinations.
The [full prompt](adventure-map-prompt.txt) requests an unlabelled landscape with
six stone stops and a clear lower quarter.

[The source](adventure-map.png) is the unchanged 1672 × 941 result. The
[game asset](../../../public/assets/overworld/adventure-map.png) is a 426 × 240
high-quality resample produced by `node scripts/prepare-trail-art.mjs`.
The game draws the [bus route](../trail-bus/PROVENANCE.md), names, flags,
progress and controls separately.
The old meadow background is no longer requested at startup. Since #286,
results use the actual trail and the landmark sheet also stays out of startup.

This used one of four map generations. The supplied concept is excluded.
