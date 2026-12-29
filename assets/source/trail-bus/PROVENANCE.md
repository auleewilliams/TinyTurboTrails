# Patchwork Vale bus

The owner approved the miniature route marker, bus, six shelters, rolling
landscapes, five-second timing and effects mix for
[#325](https://github.com/auleewilliams/TinyTurboTrails/issues/325),
[#326](https://github.com/auleewilliams/TinyTurboTrails/issues/326) and
[#327](https://github.com/auleewilliams/TinyTurboTrails/issues/327).

## Artwork

The owner's Brickwork Trails project at `23c9cd6` supplied the original
cream and green country bus in `assets/models/bus.glb`. Its construction
is recorded in that project's `assets/CREDITS.md` and `tools/art/models.py`.
The [door side](bus-door.png) and [three-quarter view](bus-quarter.png)
are offline projections used as illustration references.

The built-in ImageGen tool produced the original transparent
[country bus](country-bus.png), [shelters](trail-shelters.png) and
[roadside details](roadside-details.png) for the approved mock-ups on
29 December 2026. The [prompts](prompts.md) record the reference order.
The existing Henry and landmark references came from Tiny Turbo Trails
at `3a714df`.

Run `node scripts/prepare-trail-bus.mjs` from the repository root with the
locked dependencies and Playwright Chromium installed. The [preparation
script](../../../scripts/prepare-trail-bus.mjs) samples the original
illustrations at two or three times their final size and takes the centre
pixel of each block. It produces two local sheets.

- [bus.png](../../../public/assets/trail-bus/bus.png) holds the 209 × 106
  vehicle, its 54 × 27 map version, a round stop sign and their shadows.
- [roads.webp](../../../public/assets/trail-bus/roads.webp) is lossless.
  Its rows follow trail order from Plains to Sandy Cove. Each has a
  departure and arrival stretch with a 28-pixel overlap. Small plants,
  rocks and signs come from the existing environment and Plains scenery
  sheets. The ground reuses the Plains grass and soil, Quarry floor,
  Timbers ground, Sunset deck, Frost ice and Cove terrain atlas.

The game draws the existing full-colour panoramas behind those strips.
They are the same underlying images used for the smaller indexed ride
backgrounds in Brickwork Trails. Henry, trail stickers and interface pieces
also come from the existing game assets. Neither game needs to load files
from the other.

## Effects

[ride.wav](../../../public/assets/trail-bus/ride.wav) is the approved
five-second mix at 44.1 kHz, 16-bit stereo PCM. The five original synthesized
effects came from the owner's Brickwork Trails project at `0631b55` under
`assets/audio/effects/`. Its `assets/CREDITS.md` and `tools/audio/effects.py`
describe their creation. The mix contains no music or speech.

| Source | Use in the mix |
| --- | --- |
| `bus_ride.wav` | Engine and road at departure. A slower, quieter excerpt supplies the idle. |
| `bus_horn.wav` | One double toot at 0.90 seconds, at the original pitch. |
| `bus_arrive.wav` | Deceleration from 1.60 seconds and air brakes just before the stop at 3.22. |
| `bus_doors.wav` | Two air releases and latches timed to opening at 3.14–3.38 and closing at 3.84–4.05 seconds. |
| `bus_leave.wav` | Engine pulses joined with short crossfades, panned right and faded out as the bus leaves at 4.01–5.00 seconds. |
