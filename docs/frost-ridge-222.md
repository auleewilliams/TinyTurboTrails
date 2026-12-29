# Frost Ridge: snow decisions and three slides

Refs #222. The route uses a short introductory ice slope, a fir climb to the
first ridge, a longer descending and flattening ice bowl, high snow shelves
with one optional spring, a short upper glide, and a snowy summit. The summit
is above the first ridge. All six trails remain freely selectable.

Ice remains terrain at friction 0.45. No movement, jump, recovery, input,
progression, persistence or camera defaults changed. Frost enables the existing
vertical camera with a local 60px forward lead while retaining horizontal progress, grounded checkpoints,
supported finish activation and the existing finish/retrace/word flow.

The terrain spans 5600px. Snow runouts follow ice at x360, x2350 and x3650.
Checkpoints stand on snow at x1350, x2760 and x4040. Return supports are permanent
normal-grip one-way tops. The intro uses three steps rather than copying the
sketch's two close overhead supports. Bowl returns use five steps and the upper
glide uses two. Their undersides clear the full 48px sprite during grounded
forward travel. A boundary jump may board a return support; its real outer edge
reconnects to continuous terrain. After a missed return takeoff, Henry can stop
on the connected terrain; a release does not guarantee an automatic slide.
Ordinary right input follows that support downhill to the snow approach for a
new attempt, without requiring uphill ice travel. There is no drop-through control.

The original 36 main gem IDs and three bonus IDs remain, with no stars. The
spring and its higher gem arc are optional; a held flight permits collection,
landing fully clear on normal snow and another deliberate attempt. Each of the
three reward flights is counted from setup through settled landing and repositioning,
with exactly one spring launch; the right-side landing returns over the spring by a jump. Main-route jumps can bypass it in either
direction. SNOW keeps its original identities on snow at x110, x1190, x2620 and
x5320. S moved away from the starting body so a zero-letter journey is possible.
Walking through the arch at x5520 finishes the trail. A jump over the arch
finishes on landing anywhere beyond it on the flat summit. Henry's centre
stops 18px before the right edge so his whole landing stays in view.
**Find more letters** returns Henry to x5410. He can run all the way to the
edge again without triggering the celebration. Going back to x5360 or farther
left rearms the finish.

The all-gem pilot takes the ice bowl jump before reaching the spring.
Each of the five timing patterns still gives one launch per spring attempt.
The adverse landing test targets x3050 and checks that the third attempt
triggers a second launch.
Native map navigation uses
the authored opening section (`FIRST SLIDE`) while preserving exact destinations.
Sunset's test driver observes intermediate points on long fixed decks without
braking at each generated point; requested destinations and physical jump/drop
contacts remain, with unchanged frame guards, clock protocol and deadlines.

## Jump out of the ice bowl

After the first flag, follow the long blue slide downhill. When the ice
flattens, keep running right and hold Jump. Henry can land on the lowest
snow shelf, collect both gems and run off the far end towards the O in SNOW.
Those two gems count towards the usual 39 and are worth 200 points in Race.

Try sliding underneath, too. The lower route leads to the same patch of
snow. Turn left there and jump back onto the shelf to collect any gems
you missed. The higher shelves still lead back to the N.

On a first playthrough, watch whether Henry notices the pair without a
hint and whether he turns back for another go after a miss.

## Roll a snowman

Just past the first checkpoint and the bobble-hat slime, stop on the last
patch of flat snow before the long blue slope. The glint and downhill
arrow at the ball give way to **Push**. Press **E** or **D-pad Up**
or tap **Push** or the little snowball. Run right to follow it as it grows.
Try the shelf jump one time and the slide underneath another. Look for
the red hat and striped scarf beyond the end of the shelf, before the O.

The ball rolls for about four seconds on normal trail time in both modes.
It passes behind Henry, the gems and the return ledges. Henry can walk
through the snowman. There are no extra points or pickups. With reduced
motion the ball appears at a few still positions down the slope.

Pause halfway, resume, then let the ball roll out of sight. The snowman
should be waiting on the runout even after recovery. Take the return
ledges back up, drop down at the left end and approach the lip again.
**Roll again** replaces the old snowman with one new roll. Walking by or
holding a button on approach leaves the scene alone. A new outing starts
with the little ball.

## Observation and evidence limits

The new baseline observation used actual Chromium keyboard input on unmodified
1fb12883075e31a50440bff9e35ebfa400265c48 at a 426×300 window with a 426×240
canvas. It reached the old actual finish with 37/39 gems and all four letters.
Captured old sections include x420/2350/4200/6100/7900/9700 and snow stops near
x760/3100/4700/6900/8800/10700. The optional x5090 hop was attempted. The x4700
image shows health below full. This records an automated journey, not owner fun
or an exhaustive explanation of every missed reward or contact.

Canonical raw evidence is outside the repository in the coordinator's
`m8-222-evidence` directory; continuation scratch is in
`m8-222-capacity-retry-evidence`. The handoff identifies each cohort and its
source. The interrupted baseline report remains failed: 1813 loaded tests,
1809 passed, four failed, and seven finish-grounding identities did not load
because Python subprocess creation returned EPERM. An approved unchanged repeat
of the two affected files passed all 11 tests. The first browser attempt had
connection refusal before gameplay. The first development native cohort loaded
the old bundle after a build failed on unused test imports; its six failures are
retained and do not evaluate the new geometry. Later failures and dispositions
remain in the handoff; none is silently relabelled as passing.

The b508 control with landing target 3100 accepted a first-attempt clearance
error with only one launch; it did not prove a rebounce. Its earlier scratch
mutant report imported a live working-tree helper whose exact bytes were not
pinned with that report. Those historical outputs and handoffs remain unchanged
and cannot establish the final b508 control's rebounce sensitivity. The new
precision evidence records the old input failing the tightened predicate and
3050 producing the required third-attempt two-launch failure, with every pilot
guard still active.

## Coverage migration ledger

| Existing coverage | Preserved purpose and replacement |
| --- | --- |
| Frost exploration: nine cases | Preserve all 39 IDs/no stars, optional reward separation, five real all-gem cadence journeys, actual-earned retention through recovery, ordinary finish. Retire exact historical layout equality and the old x5090 hop. |
| Grouped biome validity | Keep Cove's six checkpoints, six springs, ≤240px terrain and slope bounds. Frost gets three grounded snow checkpoints, one optional spring, connected height range and approved snow rises. |
| Frost ice-flat case | Replace six flat patches with three contiguous downhill experiences, a flattening bowl and clear snow runouts. |
| Grouped biome gameplay: seven cases | Keep both selection/finish/replay/reward identities. Frost uses its own input route and all-gem journey; Cove assertions remain applicable and unchanged. |
| All-trails education Frost identity | Explicitly route Frost to Frost's actual-finish missed-SNOW journey. Sunset retains Sunset's pilot; no generic vertical-camera dispatch remains. |
| Existing native material/completion/replay | Observe the bowl's flat ice, keeping the 120ms/>80 terrain-grip obligation (the downhill intro can briefly be airborne), Pause freeze, finish rewards and fresh replay. Frost observes its actual status during Pause instead of a removed slime. Cove retains its creature observation. |
| Existing native spelling Frost | Preserve missed-ID/partial assembly/manual assembly/sticker/navigation/reload checks, using Frost's returns and real keyboard input. |
| Three generated Frost slime cases | Retire Frost's patrol, slime-side-damage and scene-squash parameters because Frost now has no slimes. Other trails retain those positive contracts; Frost's complete main/reward/retrace journeys assert no damage and clear runouts. |
| Generated Frost checkpoint-crossing case | Retire the legacy airborne/spring-height flag parameter when enabling grounded activation. The new full input trips require exact forward/reverse checkpoint order and supported recovery without repeated standing feedback. |
| Area and camera fixtures | Preserve all six route labels and expiry, plus exact reset framing for abandon/replay/Next; reanchor Frost to its authored sections and y362 starting camera. |
| New Frost route units | Mixed cadence complete returns, W and N/S trips, stopping/reversal/boundary jumps, full sprite clearance, finish height/rearm, failed-jump retries and support/bypass-removal controls. |
| Four new native cases per engine | 426px/320px keyboard journeys, full missed-SNOW retrace/manual assembly, and actual Gamepad API movement/jumps through finish. Moving-paint captures supplement resting screenshots. |

Multiplicity: the complete baseline has 1820 unit identities. Three obsolete Frost slime parameters and one legacy checkpoint parameter retire; 16 route cases are added, yielding 1832 before review correction. The correction adds five unit identities
(two negative controls and three higher-step retry cases), yielding 1837; no
existing identity is retired in that correction. The subsequent precision pass
replaces one adverse-control title with the same purpose and total 1837; no
native identity changes. Native discovery retires the generated Frost slime/patrol case in each engine (three cases), retains the other 537 existing identities, and adds four Frost cases per engine (12 cases), yielding 549.

The shared renderer adds only Frost's snow-top presentation within the existing
platform drawer. It adds no import or fixture dependency. Cached previews already
use the vertical-camera/platform path; native framing and renderer fixture checks
remain part of validation. See the [route tests](../tests/frost-route.test.ts),
[input simulations](../tests/frost-serialized-pilot.test.ts) and
[finish and return tests](../tests/finish-first.test.ts).

Review, full CI and artifact verification belong to the coordinator and are
pending unless separately recorded. Owner enjoyment, stopping feel, frustration,
clarity, retries, summit payoff, duration, hardware controller, child, native
Safari and assistive-technology observations remain unobserved. Automated
reachability does not establish those outcomes. Issue #222 stays open; this
change does not authorize merge, deployment or release.
