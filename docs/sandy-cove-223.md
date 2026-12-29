# Sandy Cove route rework (#223)

The approved coastal route replaces the former 10,600 px repeated material runs
with 4,200 px of connected dunes, a palm hollow, two pools and a dry island,
a sheltered bay, and a modest beach viewpoint. Movement, jump/spring physics,
ordinary sand (0.8), shallow water (0.65), and session-only progress are unchanged.
There are 42 gems, no stars, and the existing four SAND pickup identities.

## Route and recovery

| Beat | Geometry and choices |
| --- | --- |
| Arrival / dunes | Firm start at (60, 360); short sand at 75–105 and 520–600; S at the first crest, x280. |
| Palm hollow | Walkable floor at y368 with A on the fixed shelf at x980–1120, y297. Walking beneath leaves A uncollected. |
| Pools / island | CP1 x1320; water x1660–1860 and x2200–2500; optional fixed stones; N x2000 and CP2 x2070 on the broad dry island. |
| Sheltered bay | Three optional stone ledges lead to the spring at (3450, 272). The beach crosses shallow water at x3040–3220. Both routes reach the castle at x3646 and CP3 at x3706. |
| Viewpoint | D at x3850 with a resting spot at (4030, 200) before the arch at x4140. |

Every platform is stationary and one-way. Scenery remains pass-through. There
are no new water mechanics, crumbling supports, or compulsory spring launches.
Three snorkelling slimes now patrol low rocks above the beach. Look for them
on the last dune before Palm hollow, just beyond the first flag and between
the pools and Sheltered bay. Henry can run underneath in either direction.
For an easy stomp, stop at the gem below a rock and tap Jump. A running jump
works too. The [contact rules](gameplay-interactions.md#slime-squash-142)
keep the banks, flags and letter route clear.

Walking through the arch at x4140 finishes the trail. A jump over the arch
finishes on landing anywhere beyond it on the flat viewpoint. Henry's centre
stops 18px before the right edge so his whole landing stays in view.
**Find more letters** returns Henry to rest at x4030. He can run to the edge
again without triggering the celebration. Going back to x3960 or farther left
or descending to y250 rearms the finish. The final trail still defaults to Map.

## Jump across Sheltered bay

Run right past the last snorkelling slime. Look for the gem just beyond the palm.

1. Tap **Jump** at that gem to land on the first rock.
2. Tap again at the gem on the rock to cross the short gap over the water.
3. Hold **Jump** at the gem on the middle rock to clear the wider gap.
4. Release **Jump** and keep running right. The spring sends Henry through
   three gems in one bounce, worth 300 points in Race. Look for the blue
   pennant on the castle where he lands, just before the last checkpoint.

The beach below has two gems of its own. Wade through, or turn back for
another go at the rocks. After a miss, Henry can stand under the spring,
jump straight up through it and steer right as he bounces. The spring only
fires when he steps or lands on top. Landing on it again gives another bounce.
The finished castle here is scenery. The spade and the mound are still near
the start.

For a first playtest, let Henry choose his own path. Does he spot the change
in jump length? Can he see the castle before takeoff and find a way back up
after a miss?

## Build a sandcastle (#186)

Run down the first dune and look for the glint on the spade beside the
red bucket, before the first snorkelling slime. The handle catches the
light from either direction and holds it steady with reduced motion.
Look for the castle with a pink shell and blue flag in a thought bubble.
Tapping that picture has no effect. Stand beside the mound and the picture
gives way to **Build**. Walk away and it returns until the first wall goes up.

Press **E** or **D-pad Up**, or tap **Build** or the pile. Let go while
Henry scoops up the sand. The wall rises with a [sound cue](AUDIO.md).
Reduced motion shows the wall right away.

- Aim the turret with **Left/Right** or the stick. The gold marks show
  where it fits. **Space**, **Enter** or a face button puts it there.
- Use **Up** to choose the next picture. Try a fan or spiral shell, then
  a forked, triangular or star flag. Each can sit on a wall or turret.
- On a tablet, tap a picture, tap or drag over the wall, then tap **Place**.
- **Down** or **Undo** takes back the last change. Pick a different spot
  and place again. A different flag or shell replaces the one at that spot.
- Leave with **Exit**, **Escape** or **Start**, even with just the wall.
  The beach shows your confirmed pieces. Use **Decorate** to continue.

The [spade](https://github.com/auleewilliams/TinyTurboTrails/issues/186)
and [decorations](https://github.com/auleewilliams/TinyTurboTrails/issues/293)
are optional in both modes. The prompt appears on the beach within 46
world pixels of the centre. Walking past, jumping through or holding the
opener on approach leaves it alone. The trail, moving platforms and Race
clock wait while you build. Pause or focus loss also stops the activity.
No points, pickups or shortcut. Keep the castle through recovery and
**Find more letters**. A new outing or reload restores the mound.

### Playtest

Run down the dune. Tap the picture before you reach the spade, then walk
past, turn around and build from the other side. Try a miss. Put a
turret and flag on the left and a shell in the middle. Leave with another
piece floating, then reopen and move the flag to the right. Check the
actual beach from both sides. Repeat with reduced motion and sound off.
Recover at a flag, retrace for a letter and replay to check what survives.
On a controller and on the iPad, let Henry play without directions first.
Does he spot the spade, work out how to use it and recognise what he made?

## Coverage purpose ledger at the time of #223

This section records the original rework. The later snorkel encounters use
the shared patrol and squash tests again, alongside Cove route and camera tests.

The configured suite has 570 native identities: 546 of the original 549 remain,
three obsolete Cove patrol identities are explicitly retired, and 24 new Cove
identities are added. The applicable live-slime cases retain their original
45-second limits, atlas, patrol, movement and Pause assertions. No viewport,
engine, retry, guard or assertion policy is weakened. Configured discovery is
separate from local execution and coordinator-owned full CI.

| Existing identity / fixture | Disposition and preserved purpose |
| --- | --- |
| `cove trail renders its material, completes and replays` | Reanchor sand probe x420→560 and water x1000→1750, retain 176/143 caps, actual completion, final Map default and same-trail Replay. Pause observes the actual frozen status after Cove retires its creature. |
| `all-trail spelling cove: input-only missing-letter retrace, manual assembly and session sticker` | Explicit Cove route dispatch using the existing bounded input protocol. Retain 426/320/1366 captures, actual finish, partial assembly, controller/native focus, generated art/glyph guards, re-entry, Map/session and reload checks. |
| `all six trail previews show cached gameplay and the map requests no story artwork` | Retained for all six destinations; added an actual cached Cove source-canvas/stone/framing witness. |
| `compact HUD renderer fixture: cove identity marks and real glyph clearance` | Retained with the complete manual-strip import graph, runtime missing-dependency guard, actual assets and glyph bounds. Authored section labels take priority over the old checkpoint-derived names. |
| `landmark labels: renderer fixture cove clears real art, paths, frames, badges and Henry in every completion state` | Retained in every engine, including complete transitive renderer dependencies and missing-dependency guard. |
| `cove uses the common slime atlas, patrols and pauses in play` | Explicitly retire the three obsolete Cove-only identities listed below: Cove has no live slimes. The existing Plains case and every other applicable trail's live atlas/patrol/Pause case retain their purpose. The shared atlas case still checks all six accessory cells, including Cove's snorkel. |
| `controller damage rumble is independent of audio and stops on pause, focus loss and disconnect` | Unchanged Plains orchard fixture: real movement/health contact, duration 100 ms, strong .55 / weak .3, mute independence, Pause/focus/disconnect and neutral polling. |
| Shared Pause/native focus/held confirmation/neutral input and all-six selection cases | Retained unchanged; focused native selection records actual executed identities separately. |
| `cove-exploration.test.ts` original six-spring/six-CP and fixed-coordinate low-find fixtures | Replaced stale layout expectations with stable 42 IDs, firm start + three CP, unchanged short materials, no-jump bypass/replay at three cadences, both low finds and all rewards in one journey, every real union-edge miss in both directions/cadences, bank exits/rejoins/retries, spring count/negative control and retained recovery. Original source/tests and raw baseline observations are retained outside the checkout. |
| `biome-gameplay.test.ts` moving-creature Pause/replay case | Reanchor to the existing Plains orchard slime after Cove retires its slimes. Keep real patrol advance, frozen clock and reset position. Other Cove checks retain actual finish/replay and now collect all 42 through its explicit discovery route. |
| `all-trails-education.test.ts`, `feedback.test.ts`, `overworld.test.ts`, `biomes.test.ts` | Reanchor Cove shelf input, authored sections, initial vertical camera y222, three checkpoints and retired patrols. Preserve the other trails' cases. |

The exact retired native rows all have file `browser.spec.ts` and title
`cove uses the common slime atlas, patrols and pauses in play`:

| Project | Retired identity |
| --- | --- |
| Chromium | `fbeac1b2decfba2c3acd-f225d9625761fba70150` |
| Firefox | `fbeac1b2decfba2c3acd-75eb8ba0732653421dcd` |
| WebKit | `fbeac1b2decfba2c3acd-ad68afb4705f847c076a` |

The external identity audit requires exactly the original set minus these three,
plus the same 24 additions. It rejects any other removal, substitution, extra
identity or duplicate. Earlier 573/zero-removal claims are superseded historical
records. Their Cove-labelled Plains alias passes do not prove Cove behavior.

The full unit purpose delta is 1837 to 1855: 1824 original identities retained,
13 retired or reanchored, and 31 new or replacement identities. Nine former
`cove-exploration.test.ts` layout fixtures (two low-find approaches, paired low
finds, six-bonus spring route, old no-jump finish, individual reachability,
six-checkpoint/spring/slime totals, reward recovery and third-pool geometry) are
replaced by the current route, reachability, union-edge miss/retry, checkpoint,
material, spring-count and recovery assertions described above. The other four
conditional Cove-only retirements have these explicit purpose mappings:

| Retired conditional unit purpose | Applicable retained or replacement purpose |
| --- | --- |
| `interactions.test.ts`: airborne/swept crossings at every SANDY COVE flag | Approved grounded Cove activation replaces airborne activation; `cove-exploration.test.ts` checks actual activation, earlier reactivation and zero-motion recovery. The other applicable trails retain walking/jumping/swept checkpoint crossings. |
| `obstacle-pass-through.test.ts`: SANDY COVE slime-side damage, knockback, flash and protection | No Cove actor remains; the same conditional test keeps actual live-slime trails and all its damage/protection assertions. |
| `slime-squash-scenes.test.ts`: SANDY COVE adventure/preview soft squish | No Cove actor remains; applicable trails retain scene/preview soft-squish, no reward/damage assertions and the shared audio scoring check. |
| `slimes.test.ts`: SANDY COVE common speed, safe patrol and no bounce | No Cove patrol remains; applicable live-slime trails retain speed/safe-bound/no-bounce checks, with global reversal/contact/reset tests and the six-cell atlas/snorkel coverage retained. |

The 31 additions/replacements comprise 21 Cove exploration cases, five Cove
finish/return cases, three Cove route cases, one authored HUD-section case and
one distinct stone-top renderer case. The source-bound complete unit identity
delta is preserved externally in `m8-223-author-primary-readback/unit-identity-delta.json`.

The three manual-strip fixture groups remain: builder/word overlays (movement,
education, tile/loader, interface kit and menu/education overlays); compact HUD
(camera, platforms, movement, education, interface kit, HUD, scenery/assets,
trail presentation, weather, materials and renderer); map labels (the same world
renderer graph plus Henry/animation, rewards and overworld). Their existing
synthetic dependency guards and native glyph/asset checks remain active.

New native Cove journeys cover native/narrow lower travel, all-four/A-only/N-only
actual-finish return and manual SAND assembly, full unarmed trigger-band travel,
standard-controller completion, cached preview, and all 42 gem discoveries.
Simulation tests additionally cover misses past every actual platform edge,
standing and water-reduced takeoffs, cadence variation and recovery retention.

## Evidence and remaining acceptance

Raw baseline, RED/GREEN, failed/interrupted attempts, source/bundle/PNG bindings,
configured identity inventories and executed native JSON live in the task's
external `m8-223-evidence` directory. The worker handoff distinguishes exact
revisions, configured versus executed cases, and historical versus final runs.
The 75 native executions on 9bcde2a, six on ba3b2af, and coordinator's 81 on
ba3b2af remain historical executions on those revisions. The bounded honesty
correction records its fresh affected-scope execution separately in
`m8-223-honesty-fix-evidence`; it does not relabel old runs as current-head proof.
Existing dated certification/waiver worksheets are not rewritten.

Automated completion and visual inspection do not establish owner enjoyment,
clarity, enjoyable wade duration, child or physical-controller acceptance,
hardware/native Safari behavior, or assistive-technology acceptance. Those
owner/manual gates remain open, together with coordinator-owned independent
review, full CI artifact reconciliation, freshness and merge decisions.
