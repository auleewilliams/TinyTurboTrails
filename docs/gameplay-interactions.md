# Run interactions — issue #5

`src/game/interactions.ts` owns the first release's in-memory run state. Stable
level entity IDs are the identity boundary: each gem is collected once, the
entity is inactive for the remainder of the run, and checkpoint recovery keeps
the collected-gem set. `startNewRun` restores every entity and clears the
checkpoint, protection timer and collected set; nothing is written to browser
storage or a server.

Damage gives Henry a short knockback and one second of invulnerability. Repeated
contact during that window is ignored, so a slime cannot create a
damage trap. Spring activation delegates to the movement launch response and
preserves horizontal speed. Each continuous contact emits one launch/event; both
gameplay scenes report separation to rearm the spring. Contact state is per spring
and clears on recovery or a new run. Again resets the camera and immediately starts the same trail. Fall recovery places Henry at the latest checkpoint
or the start, clears both velocities and gives a short safe-protection window.

On the [Timbers middle bough](TIMBERS-ASCENT.md#the-middle-fork) and the
[Sandy Cove spring ledge](sandy-cove-223.md#jump-across-sheltered-bay), Henry
can jump up through the spring from below. Walking or landing on top gives
a full bounce even with Jump released. He can steer during the flight.
Other springs keep their usual contact and jump-release behaviour.

All six trails use the same lavender slime body. Patrolling slimes walk at
36 world pixels per second. Plains slimes wear straw hats, Quarry slimes wear
miner helmets and Timbers slimes wear leaf caps. Look for hard hats at Sunset
Site, bobble hats on Frost Ridge and snorkel masks in Sandy Cove.

`withSlimePatrols` clips ground patrols to connected walkable terrain and
keeps them clear of checkpoints, springs and marked landing bands. Quarry,
[Sunset Site](SUNSET-SCAFFOLDS.md#three-optional-stomps) and Sandy Cove bind patrols
to fixed shelves instead. Each patrol keeps the center of the 32-pixel body
at least 20 pixels from either edge. Timbers slimes hop in place.

The run owns each slime's position and direction. `advancePatrols` walks between
its bounds, reverses at each end, and follows its terrain or fixed shelf. The
per-frame delta is clamped so a long frame cannot teleport a slime past Henry.
Both gameplay scenes use `stepEntities`: patrols move before contact resolution.
Pausing freezes movement; `startNewRun` restores authored positions and directions.

### Slime squash (#142)

Falling feet sweep across the slime's top before ordinary damage resolves. Both
scenes use the path Henry actually travelled in each movement step, including
where he stopped on the ground or a platform.
The same post-patrol live position is used for rendering, tops and ordinary contacts.
Top-edge overlap includes Henry's 9px half-width, the 16px body half-width and
4px extra horizontal forgiveness (29px centre separation). The top is 20px above
the ground anchor; the legacy damage window's 8px overlap above that plane does
not hurt descending feet before they can land. Side and underneath contacts
normally cause damage. High-speed falls that terrain has already stopped can still
squash when the pre-movement feet crossed the top.

The three [Sandy Cove](sandy-cove-223.md#route-and-recovery) rock patrols opt
into `jumpThrough`. Henry can jump up through a snorkelling slime just as he
can jump through its rock. A tap that clears only the rock also counts as a
stomp if Henry lands within the same 29px reach. This help applies only when
he takes off below the rock. Walking into a slime on the rock still costs a
heart, and Henry can try a fresh jump as soon as he lands.

First swept impact wins; tied tops (within 1e-8 of the step fraction) squash
together, ordered by stable entity ID. One fixed 260px/s upward impulse is applied,
with no horizontal velocity write. Any successful squash suppresses damage for
that simulation step only, including mixed unsquashed contacts; there is no new
invulnerability timer. Sequential squashes reset to the same impulse. Unlike
normal jumps, automatic squash arcs ignore jump-release extra gravity. Launch
clears coyote time, buffered jump and platform carry. Landing, ordinary jumps,
variable-height springs, damage and recovery leave the automatic-bounce mode.

Flattened state is separate from `active`: the sprite stays visible while contacts
and patrols ignore it. Run-owned presentation reaches the final pose in 0.16s,
compressing the existing complete costume to 40% height and 120% width at its
ground anchor. Reduced motion shows the final pose immediately. Rendering never
advances timers. Both scenes emit one quiet squish per successful step, even
for tied contacts. Only Race awards points for each squashed slime
and shows them at its position. Pit and health recovery keep flattened state.
Every fresh run recreates all entities.

These numeric values are provisional, not owner-approved tuning. The continuous
physics apex is about 22.5px above contact, versus 86.7px for a held normal jump;
fixed-step integration is slightly lower. Owner playtesting must judge bounce
feel, edge forgiveness, accessory readability and sound balance. No physical
controller or child playtest is claimed by automated coverage. The
[Sandy Cove spade](sandy-cove-223.md#build-a-sandcastle-186) has no effect
on slimes. Artwork provenance and the
reproducible atlas processor remain in `assets/source/slimes/PROVENANCE.md`.

Trail contacts emit small events (`gem`, `special`, `checkpoint`, `damage`,
`spring`, `squash` or `recover`). The `/?scene=gameplay` preview consumes those events to
exercise the HUD-facing path and maps them to local synthesized audio. The
preview uses the Plains level and generated atlases; the complete map, pause/result screens and finish handling are available at `/`.

Unit tests cover stable identity, checkpoint preservation, reset semantics,
invulnerability, knockback, spring momentum, patrol bounds and safe recovery.
Chromium and Firefox smoke checks exercise the local gameplay preview; physical
controller and full manual route checks remain release verification.

## Interim static obstacle props (#191)

Static obstacle props use the legacy `hazard` authoring tag but, like decorative
trees and bushes, have no contact effect. They do not damage, knock back, flash,
start protection, play damage sound/rumble, block Henry or provide standable tops.
Their IDs, coordinates, artwork, layer and availability remain unchanged. The
shared `stepEntities` resolver is the only former static-prop damage path; terrain
and platform collision never used these props. All six trails share this rule.
Slimes follow the [squash and damage rules](#slime-squash-142).
No solid-obstacle design is implemented; #191 holds the deferred discussion.

## Clarity and recovery (#89–#91)

Finish sprite anchors exclude measured transparent/fringe padding; on Cove's
sloped exit only finish artwork follows the terrain plane, with upright pillars.
See the [PR #190 finish-grounding evidence](evidence/issue-189/visual-clarity/README.md).

Checkpoint contact is separate from pickup contact: sweep Henry's feet from the
pre-movement to post-movement position against ±28px horizontally and from 192px
above to 28px below the planted flag. The 192px allowance covers the 128px spring
apex plus nearby terrain rises. Segment clipping rejects diagonal near misses;
recovery teleports are never swept. The active flag gains a checked gold pennant,
a short burst and a two-second message only when the checkpoint changes. Health
is not refilled on activation. All six registered levels use this rule.

`Feedback` owns at most 24 effects. Pickup and point labels last 0.65s,
checkpoint bursts 0.8s, spring compression/release and dust 0.3s. Dust only
starts when an airborne player lands with prior downward velocity above 180px/s.
The shipped level dust cell is reused. Damage uses the existing health flash and
one-second invulnerability timers; brightness is clipped to sprite alpha and the
protection pulse never fully hides Henry. Reduced motion removes dust expansion,
sparkle travel and spring deformation and uses steady translucent protection.
No new illustrated assets, audio triggers or collision behavior are introduced.

`HudPresentation` tracks area approach labels separately from checkpoint activation.
Movement teaching lasts at most three seconds; jump teaching lasts at most four
seconds after moving, ending immediately on a jump. Device labels follow standard
controller actions or keyboard presses, with a keyboard fallback on disconnect.
Settings shows the controls and separate switches for Sound, Controller rumble
and Touch buttons. Open it from Pause or the gear on the map or results. Pause also
offers Start again and Map, each with a confirmation. Render calls alone cannot
advance any effect, teaching timer or location label.

## Discovery cues

The scenery shows an idea, the live controls show what works here and the
result shows what Henry did. The [canvas cue](../src/world/discovery.ts)
and accessible description use the same choice in
[AdventureScene](../src/game/adventure-scene.ts). Pictures have no input
handlers. The actual entrance, aiming and confirmation rules stay separate.

| Trail | Before reaching it | Gesture and result |
| --- | --- | --- |
| [Quarry Run](QUARRY-PLAYTEST.md#try-the-minecart) | A full hopper over the lever | Open Minecart, steer and tip. The rim shows the last bin filled. |
| [Sunset Site](SUNSET-SCAFFOLDS.md#stack-blocks-in-the-lower-yard) | A striped block under a hook | Open Crane, pick up and place. The yard shows both stacks as built. |
| [Sandy Cove](sandy-cove-223.md#build-a-sandcastle-186) | A castle above the shining spade | Build, aim and place. Decorate returns to the confirmed design. |
| [Plains](PLAINS-PLAYTEST.md#butterflies-at-the-daisies) | A perched butterfly and a jump cue | Jump through the flowers. Leave the patch before another flock can lift. |
| [Frost Ridge](frost-ridge-222.md#roll-a-snowman) | A glint and downhill arrow at the ball | Push once to start the roll. Look for the snowman on the runout. |
| [Treetop Timbers](TIMBERS-ASCENT.md#a-treehouse-above-the-star) | A lit door, with an arrow only on its bough | Walk in. Both exits return to the porch and clear the arrow. |

At the levers, spade and snowball, the real action takes over from the
picture or arrow. Use E, D-pad Up or a tap. Walking away before trying
restores the invitation. Leave room for the first Plains Jump lesson and
keep all markers below notices and clear of the corner controls. No cue
reads the pouch or changes the trail clock, rewards or collision.
Reduced motion freezes reflections. Restart restores the initial scenery.

## Crumbling ledges

The crumbling-ledge runtime remains available; Quarry's current descent uses
permanent shelves instead. Explicit ledge fixtures exercise the existing contract.
Crumbling ledges are one-way platforms above ordinary terrain.
First landing starts a deterministic 0.75-second warning; leaving does not stop
the countdown. Warning shake/cracks increase before collision and visibility
disappear. Recovery restores ledges while retaining gems; a fresh run resets all
entity state. Decorative material markings never use these warning animations.
Validation checks positive width, full-span in-bounds ground and at least 36px
clearance at left/center/right, with no checkpoint or required spring overlap.
Rendering reads run-owned phases and never advances timers.

## Optional special stars (#93)

[Signature challenges](signature-challenges.md) documents the original three trails,
approaches, safe returns, separate once-only star counter, checkpoint retention
and fresh-run resets. The `special` pickup event plays the existing sound.
Its 0.65s sparkle shows `+1 STAR` in Explore and the points earned during scoring.
Stars never gate the finish.

## Optional six-trail spelling (#189)

Maths is deferred to [issue #193](https://github.com/auleewilliams/TinyTurboTrails/issues/193).
There is no maths sign, question generator, answer control or number-leaf
sticker. E and standard D-pad Up at the [trail stations](REQUIREMENTS.md#optional-trail-stations)
operate the nearby toy. These controls are independent of spelling.

`EducationSession` belongs to `AdventureScene`, outside `RunState`. Its collected
IDs, correct placements and earned stickers are independent for each trail and
survive recovery, replay, map return and trail switching. Reload starts empty,
with no browser storage.

Shared `TRAIL_WORDS` configuration assigns Plains HILL, Quarry ROCK, Timbers TREE,
Sunset BEAM, Frost SNOW and Cove SAND. Each trail has four stable pickup IDs.
`supportY` gives the explicit fixed-deck height for Quarry, Timbers and Sunset;
other pickups use terrain height. Rendering, contact and collection effects share
`letterSupportY`. Sunset places B on the first intermediate girder, A on the far
fixed crane dock, E on the descent and M beneath the roof. Contact accepts ±22px
horizontally and ±24px between Henry's
centre and a point 20px above ground. The bag count increases once per stable ID,
with a 0.65-second letter flight toward the bag. With reduced motion, the tile
fades at the pickup. Collection never fills word spaces or earns rewards. These optional
objects do not alter level entities, totals or physics.

The pouch shows each collected letter in its word position. Repeated Es and Ls
have separate pickup IDs. The pouch keeps showing each letter after you place it
and when you restart the trail. Hearts show full, empty and recently hit states
beside the trail's gem and count. Trails with stars have three star icons.
On other trails, the progress ribbon fills the space.

The top ribbon shows Henry's position, activated checkpoints and the finish.
In [Race mode](plains-adventure.md#race-mode) the score and run
clock sit just below it. This panel moves aside for high jumps. Location and
checkpoint notices choose a side clear of Henry and the panel.
Scoring uses the run's collected IDs, squashed entities
and simulation time. The first finish freezes those values and the bonus
even when **Find more letters** resumes the world clock.

### Word prize and sticker book (#286)

Finishing marks the trail complete and opens results. In Explore, choose
**Build** on the paper prize card. In Race, choose **Word** beside Top 10.
The activity shows four guided spaces and the collected, unplaced tiles in
a mixed order. Each repeated L or E has its own numbered native button.
Choosing a tile immediately fills the first matching open space. Use a click,
tap, arrows or Tab and Enter/Space, or the D-pad and a face button. Focus is
marked by a frame and caret. The status region reports the assembled word.

**Later** saves partial placements in memory. The fourth placement instantly
reveals the full-colour sticker beside the completed word. **Done** is the
only action. It receives focus immediately and waits for a fresh press.
A held key or controller button cannot place the next tile or activate Done.
Each trail earns one sticker, and its results no longer offer the activity.
The sticker also appears on the map and in the book. The shared pouch,
wooden tiles and six [sticker images](art/README.md#approved-builder-kit-spelling-artwork-194)
load through the required artwork and Retry flow.

On Frost Ridge and Sandy Cove, walking through the arch finishes the trail.
Jumping over it starts the celebration as soon as Henry lands at the arch's
height, even at the far edge of the trail.

**Find more letters** appears while any pickup is missing. It closes the
activity and puts Henry back on solid ground at the trail's return spot.
The default spot is 28px before the finish. Henry keeps the same `RunState`,
progress and result. The finish stays inactive until he leaves the finish
area. On Frost Ridge and Sandy Cove he can safely walk past the arch again
before heading back down the trail.

Finishing again shows results. Later, Done or Escape/Start also returns
to results with Next trail (or Map on the last trail) selected. The input
simulations cover retracing all six trails to find missed letters.

Open **Stickers** from the title or map with its button, E or the left bumper.
The book opens on the currently selected trail. Its left page has six stickers
in two rows, including silhouettes for unearned stickers. The right page
shows the selected sticker, collected letters, best gem count and stars
where applicable. Left and Right browse. Up and Down select **Play this
trail** or **Back**. Select a sticker directly by tapping, clicking or
using Tab. Play this trail uses the mode last chosen on the map. Back,
Escape, Start, E or the left bumper returns to the original screen without
changing its selection.

The shared overlay revision boundary stops simulation, animation, timers, audio
and rumble before clock advancement. Closing clears time debt and held actions;
revision counts every entry/exit, including between rendered frames. Rendering
never advances state. Finish grounding and harmless static props/slime contact
remain unchanged. Automated input does not establish child comprehension,
enjoyment or physical-controller ergonomics; those remain owner-led acceptance.
