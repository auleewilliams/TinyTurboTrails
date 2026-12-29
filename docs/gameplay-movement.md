# Henry movement tuning — issue #3

The movement preview is available at `/?scene=movement`. It uses the same local
Henry atlas as the art preview and draws explicit course geometry beneath it.
Arrows/A-D move, Space jumps, and the orange marker launches a spring when Henry
crosses it. The preview is diagnostic; open `/` for the complete adventure.

## Tuning contract

| Constant | Value | Purpose |
| --- | ---: | --- |
| max speed | 220 px/s | horizontal cap in air and on ground |
| ground acceleration | 920 px/s² | reach momentum quickly |
| air acceleration | 620 px/s² | retain control without instant turning |
| braking | 1200 px/s² | release input or reverse smoothly |
| gravity | 1500 px/s² | forgiving platform arc |
| jump velocity | 510 px/s | full jump impulse |
| jump cut | 48% extra gravity | variable height on release |
| coyote time | 100 ms | ledge grace |
| jump buffer | 120 ms | press just before landing |
| spring velocity | 620 px/s | reusable launch response |
| platform top speed | 90 px/s | readable ride, enforced by level validation |
| platform ride snap | 6 px | vertical slack that keeps a rider planted |

The simulation receives seconds and is intended to run from the foundation's
fixed 60 Hz clock. A movement update subdivides any displacement above four
pixels, so a fast fall cannot cross a terrain top between collision checks.

Terrain is data, not drawing logic: each surface is an explicit segment with
`x1`, `x2`, `y1` and `y2`. The collision geometry is independent of the sprite
atlas. The current preview course has flat ground, a broad ramp, a raised flat
section and a spring marker. Boundary clamps stop Henry at the course edges.

`animationFor` maps vertical velocity to jump/fall and grounded horizontal
velocity to idle/run. It does not infer collision from artwork. The shared
48 × 48 atlas anchor places the sprite's boot baseline at the collision feet.

Moving platforms are the one thing terrain cannot express, because `surfaceY`
allows only one ground height per x. They are separate level data with their own
collision pass, resolved after terrain inside the same substeps, and they gave
the movement step the ground velocity it previously lacked. See
[moving platforms](moving-platforms.md).

Collision, input and animation tests cover acceleration caps, braking, variable
jumps, jump buffering, coyote time, slope following, downhill acceleration,
spring launches, state selection and high-speed landing. These are unit-level
checks; full route difficulty and controller playtesting remain release work.

## Per-surface friction — issue #39

A terrain segment may specify `friction`; omitting it is exactly `1`. Level
validation accepts finite generic-grip multipliers in the inclusive range
**0.6–1.4**. Explicit terrain materials use the bounds documented below.
The movement step samples the supporting segment once for contact height, slope
and friction. At a shared endpoint, the first segment wins; the next update
uses the new segment after Henry crosses the join.

| Surface tuning | Multiplier | Acceleration | Release braking |
| --- | ---: | ---: | ---: |
| Slippery preview | 0.6 | 552 px/s² | 720 px/s² |
| Normal / omitted | 1 | 920 px/s² | 1200 px/s² |
| Grippy preview | 1.4 | 1288 px/s² | 1680 px/s² |

Ground acceleration includes turning against existing momentum. Release braking
uses the braking rate. Air acceleration and air release braking, static ledges,
moving platforms, downhill acceleration, jump impulse and the speed cap retain
their existing values. Friction changes traction, not maximum speed. Material-specific
speed multipliers add sand drag and shallow-water resistance as described below.

Every non-default surface gets an automatic visual tell in the world renderer:
low grip has a cyan band with smooth pale streaks, high grip an ochre band with
dark grains. Shape and color both differ. The movement preview shares these cues:
its opening flat is slippery, its final flat is grippy, and the ramp and spring
section use normal grip. Try accelerating, releasing, reversing and jumping
across both ends at `/?scene=movement`.

At 60 Hz, releasing from 220 px/s on flat ground stops in approximately 32 px
at 0.6, 18 px at 1, and 13 px at 1.4. Automated movement checks enforce bounded
stopping distance and unchanged air/platform behavior. These are initial tuning
values, not a substitute for Henry's playtest. Plains and Quarry Run retain
normal grip throughout; Frost Ridge and Sandy Cove use the material tuning below.

## Terrain materials

Frost Ridge ice uses ground friction 0.45: acceleration is 414 px/s² and braking
is 540 px/s², with the usual 220 px/s top speed. Sandy Cove soft sand targets
176 px/s (0.8 speed), and shallow water targets 143 px/s (0.65). Both retain
normal friction and slow incoming momentum gradually at 1200 px/s².

Materials apply only on terrain contact. Air movement and platform rides keep
ordinary controls; landing resumes the terrain settings. A joint belongs to
the segment on its left, consistently for height and movement. Cyan glints,
amber stipples and blue wave marks identify ice, soft sand and shallow water.
Unmarked ground uses the original movement defaults. Authored friction must
be finite in [0.25, 2] and speed in [0.5, 1]. Friction outside the generic grip
range and any reduced speed require an explicit material. All non-default friction uses
automatic visual cues above the decorative material, including ice. Ice preserves normal top speed; sand and water must reduce it.

## Running downhill and sliding on ice

Run right past the first flag on Plains. Once Henry crests the hill at
three quarters of top speed or faster, three tapered lines follow the slope
behind him. Walk, turn uphill or jump to see them fade. Run left down the
other side to see them change direction.

On [Frost Ridge](frost-ridge-222.md#jump-out-of-the-ice-bowl), keep running
down the long blue slide. At the flat bottom, release Right or steer left.
The spray fans higher as the boots brake, then switches sides when Henry
starts moving left. Try the jump onto the shelf and a slide underneath it.
The shelf and the ordinary snow beyond the ice produce no spray.

Both effects sample resolved movement on terrain. A step with no foot
contact can only age existing marks. One set of lines or up to three small
fans last at most 0.2 seconds on the run clock. Pause stops that clock,
and reduced motion omits the marks. Landing dust and sounds still use
their usual impact threshold.

## One-jump gem sweeps

Run right past the three low Plains gems and tap Jump at the first daisies.
Catch all three gems over the crest to see white and blue glints trace the
arc. To compare, restart and hold Jump a little later, just past the first
high gem. Turn around and jump back for the leftovers. Collecting all six
opening gems is worth 600 Race points either way.

| Trail | Eligible jump | Gem IDs in route order |
| --- | --- | --- |
| Plains | Tap at the meadow daisies | `gem-004` to `gem-006` |
| Plains | Hold Jump at the final daisies, before the second L | `gem-029` to `gem-032` |
| Treetop Timbers | Run left onto the middle spring toward the balcony star | `timber-gem-023`, `timber-gem-024` |
| Frost Ridge | Hold Jump on the High Ledges spring, ease off Right briefly on the way up, then steer right | `frost-bonus-1` to `frost-bonus-3` |
| Sandy Cove | Hold Jump just as Henry reaches the gem on the middle bay ledge | `cove-bonus-4`, `cove-gem-30`, `cove-gem-31` |
| Sandy Cove | Keep running right onto the spring toward the castle | `cove-bonus-3`, `cove-bonus-5`, `cove-bonus-6` |

Only fresh pickups between launch and touchdown count, in either direction.
On the middle bay ledge, walking into the takeoff gem before jumping still
earns that gem. It leaves the jump short of a sweep. Reduced motion holds
the glints in place and muting keeps the visual cue.
