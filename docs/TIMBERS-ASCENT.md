# Timbers ascent — issue 220

The [approved issue](https://github.com/auleewilliams/TinyTurboTrails/issues/220)
replaces the former 10,200px horizontal Timbers trail with one 820×1180 tree.
Henry starts at roots Y1080, chooses either side of a low fork, reaches a broad
middle bough, climbs the canopy and finishes on a spacious lookout at Y180.
All main-route rises are ordinary jumps. Rewards and the single branch spring
are optional.

Permanent wooden boughs are both the climbing surfaces and the return route.
The right return zigzags around the outside of the tree and is reachable by
walking off actual support ends. The shared Y840 right-fork/return top ends at
X470 on descent. Catches beneath side misses keep retries local. The trunk and
scenic stems are drawn behind Henry and have no collision. Branch platforms
use the existing one-way platform model and wood materials; no new art assets
or movement controls were introduced.

The left play bound meets the outer wooden catches at X40. The Star 3 bough
starts at X60, so a left walk-off lands on its Y360 catch; continued held-left
input stays on that catch. The optional spring and middle boughs also reach the
bound, keeping their left ends supported. The low Star 1 bough now reaches
X40 to catch a long bounce past the first slime. The four gems nearest the
first two stars, R tile and spring sit on separate supported approaches, so
each reward has a distinct silhouette.

TREE keeps its four stable pickup IDs, including separate E1 and E2 tiles.
Thirty-three gems, three independent stars and one optional spring remain.
The low left, spring reward and upper left canopy branches each hold one star;
an outer canopy catch extends past the initial footprint of star 3. The three
checkpoints sit on fixed, wide boughs. A missed-letter action returns Henry to
the lookout with zero motion, retains the run's rewards and requires deliberate
movement before the bounded, grounded finish can reopen. The height ribbon and
current area follow ascent and descent; previously visited posts stay marked.

## Try the three slime jumps

Jump towards each slime from its own branch. Try releasing Jump early and
holding it through the top of the arc. Henry should land on the slime,
bounce and keep all three hearts. The branches above leave room for the
descent. The ordinary climb still works if Henry skips all three.

| Where | Takeoff | Direction | Slime |
| --- | --- | --- | --- |
| First fork at Y900 | X300 | Left | X200 |
| Above the middle bough at Y540 | X400 | Right | X500 |
| Canopy at Y420 | X365 | Left | X265 |

The input routes in `tests/timbers-route.test.ts` try both an 8-frame and
a 30-frame press at 60 Hz and continue to the lookout after all three jumps.

## Baseline observations

At clean base `bcf42cf066ed9fc1e78fe4b1549795e3eb1fbfc1`, the unchanged
opening was played with real right-key input in Chromium and captured at the
start, around X1142, X2332 and X3521. That observed portion showed a continuous
wood contour, shallow valleys, a spring, the timber palette and backdrop.
The route's full length and enjoyment were not observed through that capture;
10,200px is a source geometry fact. The original screenshots and observation
notes were local to that earlier review.

## Test provenance and coverage migration

`tests/timbers-route.test.ts` drives ordinary input through right ascent,
full walk-off descent, same-run TREE recovery and re-ascent, an E2-only miss,
then retries all three stars during that same re-ascent. It also checks the
left fork, a wrong-end catch, lower finish-X crossing and a short-held jump
from a standing start. These tests run the game simulation directly.

The smaller browser suite introduced in #267 retired the separate Timbers
ascent replays. `tests/browser.spec.ts` still exercises the tree with keyboard
input and checks that assembling TREE earns the sticker. Use the three jumps
above to check how the encounters feel during play.

## What to watch during play

See whether a player spots the opening over each slime, tries a second
jump after missing, and returns to a favourite branch. The automated routes
show which jumps work. They cannot tell us how much fun the climb is.
