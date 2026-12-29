# Sunset Site scaffold route

The first scaffold has two routes across the site. The crane leads to two
running jumps for stars. The long girder under it lets you walk all the way
across. Both routes descend through the frame to a quiet yard, then climb a
second tower to the rooftop. Four checkpoints work in both directions.
Retracing the trail keeps the rewards and any completed run.

## Try the crane crossing

At the first flag, look for a star over the moving carriage. Board it and let
go of the direction button. It carries Henry through the star to the A dock.
Run right and jump at the gem near the edge. The next gem marks the landing.
Repeat across the wider gap. On the long beam, jump at the next gem to
bounce off the hard hat. Follow the gems down to the first beam of the
descent. Turn left on that beam for E.

The gaps are 80 and 100 pixels wide. The first landing gives Henry room to
stop or keep running. The camera shows both directions, including the stars
from below. If a jump falls short, the girder underneath catches Henry.
Turn around and jump up through the previous beam to try again, or keep
walking. The lower route works both ways even when the crane is away.

For an iPad playtest, start at the first scaffold and let the player choose
a route without a hint. Watch where they jump, what they do after a miss
and whether they repeat the crossing once the stars are gone.

## Stack blocks in the lower yard

Look for a striped block under a hook as you drop into the yard.
Walk right past the third flag to the yellow crane between two gems.
Use **Crane** with E, D-pad Up or a tap and release the controls. The high
ferry and the Race clock wait while you play.

1. Steer with Left/Right, the stick or D-pad. Or tap a block and drag the
   hook. Pick a dot, stripes or triangle. Choose **Pick up** with Space,
   Enter, a face button or a tap.
2. Try placing it over the gap. The block stays on the hook. Move over a
   base until the shadow lands on it and choose **Place**. Each block needs
   its own trip. Use Down or **Undo** to return the load or remove the last
   placement. A stack of three sparkles and offers **New tower**.
3. Exit while carrying a block. Check the tiny stacks under the crane
   show only the blocks you placed. Walk away, return and try the other base.
   Confirmed work survives a checkpoint retry. A new outing clears it.
   Run through the toy on the way to the final climb without stopping.

The [art notes](../assets/source/discoveries/README.md) cover the new
sprites. The toy uses the same controls and safe return as the
[Quarry minecart](QUARRY-PLAYTEST.md#try-the-minecart).

## Three optional stomps

- **At B**, keep running right off the beam. Henry lands on the first hard
  hat and bounces toward a gem. Turn back and jump up to resume the climb.
- **After the second high jump**, the slime patrols between two gems. Either
  gem marks a running jump toward it. If Henry bumps into its side, there
  is room to turn around and try from the other direction.
- **At E**, run left off the edge. The last slime is one beam down. The
  camera keeps it in sight as Henry lands beside E.

The side beams extend past the bounce so Henry has room to stop. To come
back up, jump where two gems line up under the last high beam or at the
gem two tiers below E. Both spots put Henry clear of the patrol.

To skip all three, keep climbing at B, cross on the lower girder and
continue right through the descent. The yard and checkpoint approaches
stay clear.

## Layout and recovery

[Level data](../src/world/sunset-site.ts) uses permanent one-way support tops.
Dark posts, braces and machinery are pass-through scenery. Most adjacent tiers
rise 60 pixels. Both panel joins have a fixed support spanning the seam. The
96-pixel crane moves between x470 and x554 at y320, taking 1.4 seconds each way
and pausing 1.2 seconds at each dock. The fixed y380 deck covers its entire
travel and both boarding edges. Walking off the near dock's left edge provides
a main route that cannot accidentally board an arriving carriage.

The lower girder spans x340–1900 at y380, over the gap between the two
ground sections. Its top meets the first scaffold at x340. A missed jump
from any of the three high beams lands on this girder. If Henry walks off
the far end, he drops onto the first beam of the descent.

```mermaid
flowchart LR
  start[Entrance / local catches] --> climb[First climb / CP1 y320]
  climb --> crossing[Lower girder y380]
  climb --> crane[Crane and A dock] --> jumps[Two high jumps]
  jumps --> crossing
  crossing --> descent[Frame descent / E y440 / CP2 y500]
  descent --> yard[Yard / CP3 y620]
  yard --> tower[Final climb / CP4 y440]
  tower --> roof[Highest roof y140]
  start --> floor[First lower terrain island y680]
  floor --> recovery[Gap fall returns to active checkpoint]
```

### Why the lower terrain has a gap

The entrance floor ends at x720. The next catch ends at x840 and the flat
ground at x960. These shelves let Henry climb back to the first tower. An
older layout let him jump against the far wall, jump again and skip straight
to the yard. The far wall now starts at x1320. A fall into the gap returns
Henry to the active checkpoint.

A generous estimate puts the farthest possible reach below x1243. Start at
x980 with feet at y680. A held jump at 510 pixels per second under gravity
of 1500 pixels per second squared takes at most 0.952 seconds to reach the
recovery height of y874. At 220 pixels per second, allow another 22 pixels
for coyote time, 22 for a full frame and nine for half the body width.
The floor at y1000 is below the recovery height, so there is no second jump
from the bottom of the gap.

### Rooftop and return

The rooftop finish requires a grounded body at y140 inside x3050–3096.
Find more letters returns to x2930 on the same roof with no inherited motion.
Completion is disarmed until moving left to x2870 or descending to y200.
Lower crossings of finish X remain inert. M, the return point and the arch have
separate standing areas. Existing results-first word building and replay remain.

Horizontal progress follows Henry during the two climbs and the descent.
The marker moves back on the return trip. The camera leads forward on the
crane approach and centers Henry between the beams. The view holds both
decks still through most of a jump and rises near the apex to clear the HUD.

The [original scaffold worksheet](https://github.com/auleewilliams/TinyTurboTrails/blob/73eaaa131924f29ac8948634a61841f7e49d9745/docs/SUNSET-SCAFFOLDS.md)
preserves the rollout notes and the checks used before the crane experiment.

## Current checks

- [Scaffold routes](../tests/sunset-scaffolds.test.ts) cover the lower crossing
  without crane or letters, the return for BEAM, checkpoint reactivation and
  the view of each landing and star.
- [Exploration](../tests/sunset-exploration.test.ts) covers a single run that
  finishes, returns for letters, rides the crane, stomps all three slimes
  and collects all 62 gems and three stars. It also checks retries at both
  gaps and a return stomp after a side hit on the high beam.
- [Fixed edges](../tests/sunset-catches.test.ts) check both ends of each
  combined top with held, released and reversed input at steady and irregular
  frame rates. The player can jump back up from the catch.
- [Crane boarding](../tests/sunset-crane.test.ts) and [carry and step-off
  checks](../tests/sunset-site.test.ts) cover both directions at different
  phases of the ride.
- [Bypass checks](../tests/sunset-bypass.test.ts) and [wall contact](../tests/sunset-wall.test.ts)
  cover the gap between the lower terrain islands.
- [Steel artwork](../tests/site-terrain.test.ts) checks that native artwork
  spans the playable supports, including where several tops share one image.
  The [browser suite](../tests/browser.spec.ts) covers the trail map and
  touch controls. Use the steps above to judge the crossing on a device.
