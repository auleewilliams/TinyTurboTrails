# Treetop Timbers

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
use the existing one-way platform model and wood materials.

The left play bound meets the outer wooden catches at X40. The Star 3 bough
starts at X60, so a left walk-off lands on its Y360 catch; continued held-left
input stays on that catch. The middle bough and the catch below the spring
balcony also reach the bound. The low Star 1 bough reaches X40 to catch a
long bounce past the first slime.

TREE keeps its four stable pickup IDs, including separate E1 and E2 tiles.
Thirty-three gems, three independent stars and one optional spring remain.
The low left, spring reward and upper left canopy branches each hold one star;
an outer canopy catch extends past the initial footprint of star 3. The three
checkpoints sit on fixed, wide boughs. A missed-letter action returns Henry to
the lookout with zero motion, retains the run's rewards and requires deliberate
movement before the bounded, grounded finish can reopen. The height ribbon and
current area follow ascent and descent; previously visited posts stay marked.

## The middle fork

For the [iPad playtest](https://github.com/auleewilliams/TinyTurboTrails/issues/271),
let the player choose a route without pointing out the spring. Watch which
side they try first, where they expect to land and whether they come back
for another bounce after collecting the star.

From the middle flag, check both ways to the canopy.

- **Ordinary climb.** Jump up the right side. Four ordinary hops reach the
  canopy. The right-hand return branches still lead back to the roots.
- **Spring.** Run left without pressing Jump. The spring carries Henry
  through two gems to the star balcony, two hops above the flag. Two more
  jumps reach the canopy. Releasing Left on launch lands near the right
  end of the balcony, with room to walk over to the star.
- **Retry.** Keep holding Left past the star. The branch one step below
  catches Henry. Run right off that branch, turn around on the middle
  bough and take the spring again. Neither the drop nor the retry costs a
  heart.

Watch Henry tuck and raise his arms once near the top of the spring flight.
His boots come down before the balcony. Retry with Sound off and reduced
motion on. The usual airborne pose should follow the same path, land on the
same branch and leave the two gems and star collected just once.

The camera shows the spring and balcony together from the flag, leaves
room at the bottom corners for touch controls and looks down again on
the way out to the return branches.

## A treehouse above the star

The [first room experiment](https://github.com/auleewilliams/TinyTurboTrails/issues/192)
gives Henry a reason to revisit a favourite branch even after he has its star.
The timber cabins on the map inspired the porch. Only this open doorway leads
inside. The other landmarks and caves keep their existing roles.

- From the star balcony, jump up and left. Walk left into the lantern-lit
  doorway. Passing it in the air or running left off the balcony skips the
  room. The ordinary climb and the catch below the star stay open.
- Inside, walk onto the red cushion. It launches Henry into a brass bell
  and the birds fly out over the trees. Try Jump again after landing.
  Each ring plays the next note of the Timbers tune at the player's pace.
  There is no score, required pickup, timer or penalty.
- Walk right into daylight to arrive on the same branch, facing the climb.
  Walk left to visit again. The outdoor simulation waits during a visit,
  including its checkpoint, hearts, collectibles and branch positions.
  A fall outside still uses the trail checkpoint. Returning to the map,
  replaying or reloading starts the next run outside as usual.

This is one fixed view inside the trail. The room, porch, bell, cushion and
four bird poses fit on one [art sheet](../assets/source/timbers/treehouse/README.md).
Use the usual directions and Jump on touch, keyboard or controller. Try it
muted and with reduced motion. Check that the bell responds visibly, the
door remains clear of the controls and pausing works on either side.

For the first iPad try, let Henry explore without pointing out the porch.
Does he spot it, work out the cushion and find his own way back out?
Watch whether he rings the bell again or returns after leaving. If he walks
past, note where he was looking before giving a hint.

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

`tests/timbers-route.test.ts` drives an ordinary climb, a full walk-off
descent for TREE and a return via the spring in one run. It checks that Henry
finishes with all 33 gems, three stars and three hearts. Separate cases cover
an E2-only miss, both forks, a wrong-end catch and short jumps.
`tests/timbers-runup.test.ts` repeats the spring and recovery with steady
and irregular input timing.

The smaller browser suite introduced in #267 retired the separate Timbers
ascent replays. `tests/browser.spec.ts` still exercises the tree with keyboard
input and checks that assembling TREE earns the sticker. Use the three jumps
above to check how the encounters feel during play.

## What to watch during play

See whether a player spots the opening over each slime, tries a second
jump after missing, and returns to a favourite branch. The automated routes
show which jumps work. They cannot tell us how much fun the climb is.
