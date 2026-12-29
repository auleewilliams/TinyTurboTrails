# Tiny Turbo Trails gameplay review

This review describes the game at `e486e32` and two experiments in a
temporary build. The first pass has since opened the space above all three
[forest slimes](TIMBERS-ASCENT.md) and rebuilt the
[middle Quarry chamber](QUARRY-PLAYTEST.md). The [Sunset crane crossing](SUNSET-SCAFFOLDS.md)
now has an optional pair of high jumps. Try the
[Frost Ridge snow shelf](frost-ridge-222.md#jump-out-of-the-ice-bowl),
[Plains running jumps](PLAINS-PLAYTEST.md#two-running-jumps) and
[Sandy Cove spring](sandy-cove-223.md#jump-across-sheltered-bay) in the current
build. The observations below describe the earlier routes. The
[finish sticker milestone](https://github.com/auleewilliams/TinyTurboTrails/milestone/13)
supersedes the suggestions about collecting and assembling letters.

**Keep the easy way through. Give Henry a reason to leave it.** He should see
something he wants to try, make a move, see what he caused and have another
go nearby. The best sign of success is turning around to do it again after
the reward is gone.

Keep all six places open, the forgiving movement and checkpoint recovery, the
illustrations, and the optional words and stickers. Start with the spaces
between platforms. Changing jump height globally would affect every trail.

## 1. Give the forest slimes room

In [Treetop Timbers](../src/world/treetop-timbers.ts) the three slimes stand
on tops at heights 900, 720 and 420. Each has a one-way branch just 60 pixels
above it. A full jump rises about 84 pixels. On the way down Henry lands on
the wood before his boots can reach the slime. The same branch that helps
him climb gets in the way when he wants to play.

**Try it.** On the first fork, stand to the right of the R tile and jump
left towards the leaf hat. With a normal held jump from x300, Henry came to
rest directly above the slime. In a separate same-branch test starting about
60 pixels from each slime, a one-frame tap worked on all three. Holds of
two, eight or thirty frames missed all three at 60 Hz. A player can also
approach from another height. The ordinary approach should work.

**What worked in the experiment.** Shortening the two overlapping branches
at height 840 left an opening from x180 to x280. The same recorded input
from x300 squashed the first slime and bounced Henry with all hearts intact.
The [squash rules](../src/game/interactions.ts) stayed unchanged.

Give each slime a visible takeoff and open sky over the landing. Move the
middle one off the recovery shelf onto a side branch. Keep clear of arrivals
from below, flag approaches and the only way back. Check a short press, a
held jump and an overshoot from actual play for each. Keep the bounce small,
with a gem just beyond it to suggest where to go next.

Then change the climb. From the roots I could walk to x380, release direction,
make 15 full jumps in place and walk right to finish. That missed all flags,
stars, slimes and the spring. Keep two easy opening hops. Offset the next
groups around broad forks so the player can see both a playful detour and
the way up. Put the spring in view from the middle fork and let it skip
two jumps to a balcony. Keep a normal route and an easy catch underneath.

## 2. Open up Quarry Run

[Quarry](../src/world/quarry-run.ts) has 42 fixed platform pieces and three
lifts. Of those fixed pieces, 26 help catch falls around the shafts. Some
pieces join into a single ledge. At the upper right dock the next top is
only 24 pixels below it. Henry's collision body is 34 pixels tall. The
[usual descent](../tests/quarry-route.ts) repeats the same four 70-pixel
drops three times. It's easy to see lots of rock and hard to pick a landing.

**Start in the middle chamber.** Let the player stand beside the upper flag
and choose between following gems down and jumping across to the star. Put
the lift at the edge, with a permanent floor under it when it leaves.

| Part of the chamber | Original route | Temporary experiment |
| --- | --- | --- |
| Upper workings to mine | Four 70 px drops | Two 140 px drops with one 240 px wide shelf between |
| Opening beside the upper flag's shelf | 40 px | 104 px |
| Right shaft | Nine fixed catch pieces around the lift | Open shaft with a wide lower dock flush with the mine |
| View before stepping off | About 102 px below the boots | About 154 px below, enough to see the next top |

The test route dropped onto the middle shelf, jumped past the miner to the
mine, crossed to the right, rode the lift up and jumped from the star dock
back to the upper workings. A normal jump cannot reverse a 140 px drop.
The ride back is essential. Test arriving just after the lift leaves, missing
it on either side and finding a missed letter. Try having the lift come to
a waiting Henry if he spends the visit standing still.

The prototype still put a lower gem partly behind the touch Jump button.
Keep the landing and gem trail between the thumbs. Test the camera on the
ride up too. The wider opening asks more of the optional star jump.
If that is frustrating, widen the dock towards Henry.

If the chamber works, give the other two a different rhythm. Open with a
short walk along the rim and one obvious step down. End with a choice
between a big gem-lined drop and a miner bounce, both leading to the floor
arch. Move the opening R onto the approach to the first edge. It's visible
behind Henry at the start, but missing it can mean a three-lift return trip.

## 3. Give the other four trails a favourite move

| Trail | What the route allows today | Change to try |
| --- | --- | --- |
| [Sunset Site](../src/world/sunset-site.ts) | Three jumps at x290 lead to over ten seconds of holding Right through the crossing, descent and yard. A full route missed every checkpoint and the crane. | Make the crane deliver Henry to a high row of beams. String gems over two running jumps and down to the E. Keep the long girder below as the catch. Put flags on the natural landings. |
| [Plains](../src/world/level.ts) | Holding Right earned 28/33 gems, all of HILL and a star despite a slime hit. | Teach one running leap with a low arc of gems over the first hill. Echo it on the final climb with a bigger arc to a lookout. Keep the grass underneath. |
| [Frost Ridge](../src/world/frost-ridge.ts) | Holding Right earned 36/39 gems and all of SNOW despite four hits and one recovery. Ice changes steering and braking, while the speed cap stays the same. | Let the ice bowl lead into a visible lip. Carry speed into a long jump to a high snow shelf, coast underneath on a miss, then rejoin. Put the spring gems along one forward flight. |
| [Sandy Cove](../src/world/sandy-cove.ts) | Holding Right earned 33/42 gems and S, N and D. The A is on the hollow shelf. The water already makes a safe route. | Keep the quiet beach. Let the stones teach a short hop, then a longer hop to the spring. Aim its gem arc towards a sandcastle on the headland. Let wading lead there too. |

**Fix a shared finish surprise early.** Run right and jump around x5480 on
Frost or x4090 on Cove. Henry can clear the arch, land against the right
boundary and remain in play until he walks left. Extend the grounded finish
region to the end of each flat summit. Keep the [finish safeguards](../src/game/adventure-scene.ts)
for returning to find letters. Check walking, jumping, landing and re-entry.

## 4. Make exploration worth repeating

- **Make the camera serve the move.** The [vertical camera](../src/world/camera.ts)
  follows almost the whole jump, even on the beach. On a standing jump in
  Cove, Henry rose about 14 pixels on screen while the scenery moved about
  70. Try holding the view through short hops, following a higher landing,
  and looking down at a drop. Keep the hat below the HUD and the next
  landing visible. Compare this separately from changes to jump physics.
- **Give rewards different jobs.** Gems sketch a route, stars invite a trick,
  letters reward looking around. Give stars a distinct chord and a full bag
  a visible ready cue that also works muted. The [sticker collection](https://github.com/auleewilliams/TinyTurboTrails/blob/e486e32a6982ced460b366cff40e96d840d21cf7/src/game/education-overlay.ts)
  shows placed letters, so a full unassembled bag can look empty. Show the
  bag on results and the map, and let a ready bag open its word from there.
  Keep the celebration and the option to head straight to another trail.
- **Shorten the trip to a missed letter.** A missed opening S in Frost means
  roughly 49 seconds at full speed from the finish back to S and out again.
  First try a picture of the missing letter's landmark. If retracing remains
  a chore, offer an optional return to a visited flag or the start with
  the same run's pickups. That would change the current walk-back rule.
- **Give the map's treehouse a purpose.** For [#192](https://github.com/auleewilliams/TinyTurboTrails/issues/192),
  try one optional walk-in room on the spring balcony. Enter by walking
  sideways through an open doorway off the main climb. Inside, bounce on a
  cushion to ring a bell and send birds out over the tree. Walk back through
  the door to the same safe branch. Keep the room repeatable and free of
  required letters, checkpoints or new currency.
- **Try one tool in one place.** For [#186](https://github.com/auleewilliams/TinyTurboTrails/issues/186),
  let a jump onto a marked sand mound make Henry scoop with a shovel. A
  sandcastle rises into a climbable lookout. Keep it built through recovery
  and reset it on a fresh run. No inventory, materials or new button.
  Test these two feature ideas separately after the routes are fun.

  **Decision for #186.** The owner chose a [walk-through sandcastle](sandy-cove-223.md#build-a-sandcastle-186)
  with an explicit spade action. Jumping and landing leave the pile alone.

## How to decide what ships

1. Fix and test the three forest jumps and the two finish edges in small
   independent changes. Compare the middle Quarry chamber against today's
   route before rebuilding the other chambers. Next tackle the Timbers
   ascent and Sunset crossing. Test one new move per remaining trail.
2. Let Henry choose a trail without directions. Watch where he stops, jumps,
   turns around or asks for help. After the first go, ask “Which bit would
   you do again?” Offer the map and see what he chooses. Try the other
   version on another turn. Record any coaching, a voluntary repeat, and
   whether a miss led to a quick retry or leaving. If he rushes past a
   feature, move the invitation into view before adding more rewards.
3. Keep the existing TypeScript simulation and illustrated assets. Validate
   the new supports against their artwork. Exercise both directions with
   ordinary inputs, including missed jumps, flags, letters, pause and replay.
   Check what is visible at takeoff and landing, including the touch overlay.
   [#258](https://github.com/auleewilliams/TinyTurboTrails/issues/258) and
   [#263](https://github.com/auleewilliams/TinyTurboTrails/issues/263) are
   good guides for focused tests. Leave reduced-motion pickup work to
   [PR #257](https://github.com/auleewilliams/TinyTurboTrails/pull/257).

### Evidence limits

The baseline used fresh runs of the game simulation at 60 Hz and scripted
keyboard journeys in the Chromium production build across all six trails.
The three Right-only runs began at spawn without jumping. These examples
establish which routes are possible. The experiments
tested one forest encounter and one Quarry chamber. They did not cover
all lift phases or every return path. Physical controls, iPad usability,
audio quality and Henry's reaction still need real play. Measure exploration
time separately before using the 3–5 minute target to justify longer levels.
