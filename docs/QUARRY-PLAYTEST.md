# Quarry terrace descent — issue 219

The [approved issue](https://github.com/auleewilliams/TinyTurboTrails/issues/219)
replaces the long horizontal Quarry with four resting levels at support Y
140, 420, 700 and 980. The main descent uses permanent staggered shelves above a
continuous floor. Three automatically cycling, 96px lifts connect rim ↔ upper
workings on the left, upper workings ↔ mine on the right, and mine ↔ floor on
the left. Travel takes four seconds, with a 1.5-second pause at each endpoint.

The world is 820×1080. The two left lifts retain their one-way catches.
The right lift runs against the wall. Its lower dock spans the entire shaft,
so Henry can wait on solid ground and board as it arrives. The carriage
draws over the rock and carries Henry up from their shared top.

## Try the minecart

1. Look for the full hopper over the red lever between the first two gems.
   Walk a few steps right. The picture changes to **Minecart**.
   Use E, D-pad Up or a tap. Release the
   controls while the cart rolls onto the rail.
2. Try **Tip** in the middle. The rocks stay in the cart. Steer left with
   arrows, D-pad or stick until the blue star bin lights up. Press Space,
   Enter or a face button. Use **Pause** during the drop and resume.
3. Choose **Another load**, drag or tap over the red heart and tap **Tip**.
   Check the rocks fill the other bin with the sound off and reduced motion.
4. Leave with **Exit**, Escape or Start. Look for the full heart hopper
   where the cart stood on the rim. Reopen, exit while aiming and
   check Henry is still on the rim. In Race the clock and lifts should wait
   together. Walk right past the lever and continue to the upper flag.

See the [sprite sources and packing steps](../assets/source/discoveries/README.md).

## Try the middle chamber

1. Walk right from the upper flag. The camera looks down far enough to see
   the wide shelf at Y560 before Henry leaves Y420. Follow the gems down,
   then jump left over the miner and drop to the mine at Y700. Check that
   both landings are easy to pick out with the touch controls visible.
2. Try the other choice at the upper flag. Jump across the 104px opening
   to the star. Step right while the lift is away. Wait on the lower dock
   or the carriage and ride back up. Check that the notices leave Henry
   visible and that the lift is easy to spot when parked.
3. Jump left from the star dock with a short run-up. A miss leads back to
   the broad shelf. From the mine, walk off the right edge into the 80px
   gap before the lower dock to continue towards the floor.

R/O/C/K retain their identities and use explicit support heights. The three
checkpoints require grounded contact on their own resting level, can reactivate
on an upward visit, and retain the run's rewards. Existing horizontal trails
keep their forgiving swept checkpoint activation. The floor finish requires
actual floor support. Find more letters returns to (470, 980), between K and
the arch, and deliberate re-entry uses the existing results and word flow.
The ribbon follows descent height and climbs back during retracing; visited
checkpoint posts and completion remain recorded independently.

## Baseline and observations

An unchanged archive of base `cdc33129cfc1af67f502b6649cec328f6fd65d2c`
was played with real keyboard input in Chromium 156.0.8078.4, with a measured
426×240 canvas. The short opening capture showed the shallow rise, automatic R
pickup, checkpoint feedback and first miner slime knockback. The panorama and
miner costume establish the theme. This opening capture did not establish
repetition, enjoyment or waiting behaviour across the entire old trail.

Source inspection separately found six horizontal sections, repeated flat/rise/
pit patterns, nine springs, three crumbling ledges and three stars on one shelf.
Those are geometry facts. The approved descent's changing views are an intended
experience, not measured owner enjoyment. No automated duration is a human play
measurement.

## Automated verification and retained evidence

`tests/quarry-descent.test.ts` drives the real AdventureScene from the rim,
finishes without letters/stars/lift rides, uses the actual Find more letters
action, rides C → B → A, retrieves ROCK, takes all three star branches and
returns to finish without teleports, restarts or reward writes. The upper and
lower side return jumps reconnect through the nearby terrace above the branch.

`tests/quarry-run.test.ts` uses explicitly labelled local phase/position
fixtures for endpoint pauses, absent berths, both slip directions, full ride
cycles at 60/30/10 Hz and fixed checkpoint recovery. Those fixtures are not
claims of complete input routes. `tests/vertical-support.test.ts` supplies
unsupported/edge/moving-support negatives, shelf discrimination, letter
render/contact/flight agreement, floor-only finish and retained HUD history.

`tests/quarry-framing.test.ts` checks the view at each landing and the
position of notices during the return ride. `tests/quarry-owner-revision.test.ts`
checks that the parked lift draws over the lower dock. The shared browser
suite checks the trail preview and start. Use the steps above to try the
full descent and return on a device.

## Historical browser evidence

The original browser pilot used keyboard input and recorded canvas draws
at native, 320px and desktop sizes. The smaller browser suite introduced
in #267 retired this pilot.

Raw RED/GREEN logs, initial failed cohorts, native reports, discovery logs,
source/build hashes and screenshots live in the task evidence directory:
`/home/leew/.hermes/cache/scratch/m8-219-evidence/`.
The worker handoff there records actual final results and any unfinished gates.
Historical or draft files alone do not establish that a cohort passed.

## Review corrections and CI failure disposition

Fresh review of the first published revision found that gem 015 occupied the
same position as star 2, and that a shared star-contact test had been relaxed
to accept the accidental gem pickup. Gem 015 now sits separately on the fixed
upper approach; the cross-trail test again requires zero gems from star contact.
The coordinator separately identified that the next descent shelf was outside
the native view at the upper and mine landings. Quarry-only camera framing now
shows those lower shelves while preserving the horizontal trails' camera rule.
Real-input native and small-window captures and pixel observations accompany
the correction. The map thumbnail now renders the starting rim and platform
bodies rather than showing a support-free view.

The first published revision's full CI run `40341439231` failed 26 browser
identities on its tested merge of base `cdc3312` and head `6d268a0`; its 465
passes and one existing conditional Firefox audio skip do not clear this
revision. Follow-up evidence in the worker handoff records the corrected
fixtures and actual new results. Old Quarry-only crumbling browser coverage
was retired with the geometry; the generic mechanic has unit, renderer and
world-fixture coverage, not browser coverage.

## Old test assumptions

The obsolete Quarry spring/pit/ferry/crumbling counts and X-sorted routes were
replaced with tests for its current permanent supports, three vertical lifts
and real vertical return. At the time, shared damage and controller-rumble
browser tests used the first flat patrol on Sunset Site. Those browser tests
were also retired in #267.

## What to watch during play

At the upper flag, see whether a player spots the landing below and the
optional star across the gap. On the way back, watch where they wait for
the right lift and whether a missed jump leads to another try. Record time
spent exploring separately from the automated route duration.
