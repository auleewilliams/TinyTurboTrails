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

The camera shows the spring and balcony together from the flag, leaves
room at the bottom corners for touch controls and looks down again on
the way out to the return branches.

## A treehouse above the star

The timber cabins on the map inspired the porch. Only this open doorway
leads inside. The [bell room](https://github.com/auleewilliams/TinyTurboTrails/issues/281)
and [treetop lookout](https://github.com/auleewilliams/TinyTurboTrails/issues/305)
give Henry a reason to come back even after he has the star.

- From the star balcony, jump up and left. The lantern-lit doorway gets a
  direction arrow when you land on the porch. Walk into the doorway.
  Passing it in the air or running left off the balcony skips the
  room. The ordinary climb and the catch below the star stay open.
- Release the direction after each doorway. Walk left onto the red cushion
  in the first room. It launches Henry into a brass bell
  and the birds fly out over the trees. Try Jump again after landing.
  Each ring plays the next note of the Timbers tune at the player's pace.
  There is no score, required pickup, timer or penalty.
- Walk left through the door under the slide picture. Take in the view.
  Go right through the door marked with a bell to turn back, then right
  again through the familiar daylight exit. Walk left to visit again.
- This time walk left in the lookout to ride the red slide. Try pausing
  halfway down, then finish the ride holding Left. Both exits leave Henry
  still on the original branch, facing the climb. Release and move again
  to keep going. With reduced motion, stepping onto the slide goes straight
  to the branch with a still flash around Henry.

Use the usual directions and Jump on touch, keyboard or controller. Try it
muted and in Race. The trail clock, points, hearts, checkpoint, collectibles
and branch positions should wait through both rooms and the ride. Check
the bell stays visible below the bar, the doors stay clear of touch controls
and the next jump still reaches the canopy. A fall outside still uses the
trail checkpoint. Restart during the ride or leave for the map. A new run
should always begin at the roots.

The [original sheet](../assets/source/timbers/treehouse/README.md) supplies
the first room, porch, bell, cushion and four bird poses. The second doorway
mirrors the first. The [new sheet](../assets/source/discoveries/README.md)
holds the lookout and the outdoor slide at the same camera size.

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
