# TinyTurboTrails — agreed requirements

This file is the canonical statement of the agreed requirements for the current game. Historical release evidence is scoped to its dated commit.

**Changing a requirement means editing this file** — not an issue body. Keeping a
single source avoids duplicated guidance drifting apart.

## Audience

Henry, age six, with some experience playing Sonic. Keep the game forgiving and
readable at speed.

## Character and art direction

Henry is a detailed pixel-art child with brown hair, a yellow hard hat, bright
safety vest, and work boots, in an original Minecraft-inspired blocky world. He
is a detailed child in a blocky world — not a cuboid Minecraft avatar.

## Current scope

Six desktop-browser levels selected from a illustrated overworld: Plains,
Quarry Run, Treetop Timbers, Sunset Site, Frost Ridge and Sandy Cove. All routes target roughly
3–5 minutes of exploratory play, with momentum, slopes and springs.
Plains #218 is the owner-approved first compact pilot: a 4300×240 continuous
soil route through Meadow rollers, Big downhill, Orchard bumps, Spring hill and
Final climb, with 33 gems, three optional stars,
four grounded checkpoints and one existing spring. A running tap at the meadow
daisies collects three gems. Holding Jump at the daisies on the final climb
collects four and lands Henry on grass. Both arcs have continuous grass
underneath for walking through or turning back.

A perched butterfly marks each of those two takeoffs. A jump from or
through the patch in either direction lifts three butterflies. They follow
briefly behind Henry, drift away and settle. Keep the landing, gem shapes
and pickup cues clear. Walking through or staying put never repeats the
effect. Leave and return to try again, even with the gems gone. Reduced
motion changes the perched poses. Use ordinary trail time, award nothing
and clear flights on recovery and new outings.

The **3–5 minute target for human exploration remains unverified**. The owner
still needs to time a playthrough, assess fun and clarity, and decide whether
to change the length or the target. Avoid padding the route with repeated
flats. See [the current Plains worksheet](PLAINS-PLAYTEST.md).

Quarry Run descends four resting levels on permanent staggered terraces, with
three alternating vertical lifts for the return trip and a floor-only finish.
Two deeper drops in the middle chamber reveal the next landing before takeoff.
The main descent needs no lift ride or reward collection. See the
[Quarry worksheet](QUARRY-PLAYTEST.md). Treetop Timbers climbs one giant tree
from roots to a lookout through two optional forks and a shared middle bough.
Permanent timber branches provide the descent and local catches. The main climb
uses ordinary jumps. A spring at the middle flag skips two hops to the star
balcony, with a catch one branch below for another try. An optional treehouse
above the star lets Henry bounce, ring a bell and walk left into a second
room. Walk right to go back or take the red slide to the same branch as the
ordinary exit. Each doorway waits for a fresh direction. The outside world
and Race clock wait through both rooms and the pausable ride. Both exits
preserve progress and give no reward or shortcut. Reduced motion goes
straight to a still arrival cue. Each forest slime has
room for a short or held jump from its own branch. See the
[Timbers worksheet](TIMBERS-ASCENT.md). Sunset Site climbs a scaffold, crosses high girders, descends through a frame into
a lower yard, then climbs a taller tower to the highest rooftop. Four fixed-deck
checkpoints and permanent catches let Henry turn back for missed rewards.
Sunset has 62 gems and three optional stars. Ride the crane through the first
star and jump across two gaps for the others. The lower girder catches misses
and stays walkable in both directions without waiting for the crane.
See the [Sunset scaffold worksheet](SUNSET-SCAFFOLDS.md). Keyboard
and standard-controller support.
Henry starts each run with three visible hearts. Each unblocked slime contact
removes one pip; losing the last pip returns him to the latest
checkpoint, or the level start, and refills all three. Pit recovery also refills
health without costing a pip, while activating a checkpoint does not heal him.

**Interim obstacle decision (#191):** every static obstacle prop across all six
trails behaves like pass-through scenery: no damage, knockback, damage flash,
invulnerability, rumble, blocking or standable top. Keep the existing artwork
(including original yellow/black sawhorse stripes), placements and rendering
layers; the legacy `hazard` authoring tag does not imply damage. No new ground
footprints/brackets are wanted. Slime contact/squash rules, pits, terrain, springs,
checkpoints and moving platforms remain unchanged. Whether any props should
later become solid, standable or damaging is deferred owner-led discussion, not
approved implementation.

Quarry Run reuses the Plains atlas; Treetop Timbers and Sunset Site each ship a
project-local 16-cell atlas. Frost Ridge and Sandy Cove each ship their own 16-cell atlas.
Frost Ridge has three ice slides with reduced ground acceleration and braking,
normal top speed and safe snow runouts. At the bottom of the long slide,
Henry can [jump onto a snow shelf](frost-ridge-222.md#jump-out-of-the-ice-bowl)
for two of the trail's 39 gems. Sliding underneath stays safe and leaves
both gems available on the way back.

On snow beyond the first patrol, [push a snowball](frost-ridge-222.md#roll-a-snowman)
with E, D-pad Up or a tap. It grows on the existing ice slope and becomes
a smiling snowman beyond the shelf. Both are harmless scenery. The usual
trail clock, controls, camera, points and grip continue unchanged. The
reveal works off screen and survives recovery. A fresh push at the top
starts a single new roll. A fresh outing restores the little ball. With
reduced motion, show successive still sizes and the finished snowman.

Sandy Cove uses soft sand and harmless shallow water to slow running.
Henry can walk under the snorkelling slimes on their rocks. In
[Sheltered bay](sandy-cove-223.md#jump-across-sheltered-bay), a short hop and
a longer jump lead to a spring. Running right onto it carries Henry through
three gems to the sandcastle on the headland. He can also wade there,
turn back and retry from below. Both routes reach the last checkpoint.

Frost Ridge and Sandy Cove each have three checkpoints and optional gems
to collect on a spring bounce. Their main routes remain forgiving, with short
slime patrols. Moving platforms are drawn from the level's own theme colors.

## Supported devices and input

Stable support remains desktop/laptop, as agreed in
[the owner decision for #215](https://github.com/auleewilliams/TinyTurboTrails/issues/215#issuecomment-6402075594).
Gameplay uses the existing keyboard or standard-controller move/jump bindings.
Pointer input operates menus, Pause/settings, the sticker book, the Quarry lever,
the Sunset yard crane, the Sandy Cove spade and the Frost Ridge snowball.
The experimental touch controls below add tablet movement and jumping; pointer
menus alone do not establish phone/tablet gameplay support.

Issue #251 authorizes an experimental tablet touch prototype, initially targeting
the 13-inch iPad Air in landscape with Safari as the proposed browser. Left/right
and held-jump controls overlay the bottom-left and bottom-right of the unchanged
camera, using the existing illustrated buttons with translucent backgrounds and
opaque icons. Keep the bottom centre clear. Anchor the buttons to the game
rectangle on every resize. Hide them on menus, during activities and while
paused. Release touches on pause, resize, focus loss or lost pointer capture.
Enable them by default on coarse pointers, allow `?touch=1` and `?touch=0`
to set the initial choice, and expose the session toggle in Settings.
Corner and thumb occlusion is deliberate; low landings and recovery visibility,
especially on vertical trails, require native observation.
This does not establish physical iPad acceptance or expand the stable supported
device matrix. Phone support and mobile-specific portrait redesign remain deferred.
Narrow or tall desktop windows remain layout
checks, not phone/tablet acceptance. Keep the existing aspect-preserving camera,
resizing and fullscreen behavior; this decision adds no minimum screen resolution
or orientation lock. See [desktop check guidance](BROWSER-REPORTING.md#desktop-support-check-guidance)
for applicable checks and reporting limits.

## Target browsers

Current stable desktop Chrome, Firefox and Safari (Safari on macOS), plus the
immediately preceding major version of each. Bundled Playwright engines are automated coverage, not evidence that the installed version matrix or Safari on macOS was tested.

## Viewport presentation

Fit the entire 426×240 camera uniformly inside the safe area in both desktop
and touch modes. Use the largest fitting scale, including fractional scales.
Centre any remaining margins and use the dark panel colour there. Keep the
complete picture and its native hit targets aligned on resize and in fullscreen.
No space is reserved for controls outside the game. The visible Pause button
has a native button over it with a target of at least 44 CSS pixels in each
dimension where space allows.

Use the packaged Jersey 10 face for game and interface text, including loading,
touch and score dialogs. Use 19 logical pixels for ordinary canvas text, 38 for
large titles and Silkscreen at 8 for key labels. Load the local fonts before
drawing text. A required file failure offers **Retry loading**. Keep the font
licences with the assets. Gold button artwork marks the selected action.
Keyboard, controller and touch cues follow the current input device. Keep
status announcements available to assistive technology.

## Pause and Settings

During play, Pause, Escape or controller Start opens **Resume**, **Start again**,
**Settings** and **Map** in a vertical list. Focus Resume on entry. Use arrow
keys, Tab, a D-pad or a stick to move, and Space, Enter or a face button to
select. Buttons also accept clicks and taps. Escape or Start backs out one
screen. On resume, restore focus to the game and ignore held menu input.

- **Start again** asks “Start this trail again?” with Cancel selected. Confirming
  starts the same trail in the same mode with full health and fresh pickups,
  checkpoints, points and time. Keep stickers and session bests. A Race restart gets a new scorable run.
- **Map** asks “Leave this trail?” with Stay selected. Leave returns to the
  selected trail on the map. T while paused opens this check and a second T
  confirms. Cancelling either check returns to Pause with the run intact.
- **Settings** has separate switches for Sound, Controller rumble and Touch
  buttons, a controls reminder and Done. Race adds a **Ghost** switch.
  Apply changes immediately
  and reset them on reload. M still toggles sound. On the map and results,
  the gear, Escape and Start open Settings directly. Done returns to the
  originating screen and restores its selection.

## Out of scope

Mining, building, crafting, loops, charged dashes, additional biome artwork
beyond the shipped trail presentation, phone-specific touch support, player
accounts and persistent adventure progress are out of scope. The game supports
LAN and public hosting through the same nginx endpoint.

## Asset generation

Illustrated assets use the built-in image generator. No API key, no paid API
workflow, no exact image-model requirement, and no runtime generation
dependency — the shipped game never calls an image generator.

## Progress and persistence

Each valid finish in Explore or Race immediately records the trail's sticker
and completion together (#295). This one page-session record also holds the
best gem and star counts independently. A replay can improve either count
without awarding another sticker. Pickups, discoveries, time, points,
connectivity and initials have no bearing on the award. Leaving or restarting
before the arch earns nothing. Reload clears all six trails' records.

Run progress exists only in memory. Checkpoint retries
preserve collected gems and special stars. Current health is also memory-only and resets on
respawn, replay and level selection. Choosing Again starts a fresh run.
Level changes also clear special stars. Do not persist checkpoints,
gems, stars or health in browser storage.
Only posted Race results persist on the server. Initials for the next
prompt and the mode selection last for the current page. Do not use browser
storage for either.

## Race mode (#280)

Start in **Explore** on each page load. Explore has no score or timer. Keep
the chosen mode across replays, returns to the map and trail changes. The
#285 names refer to the same scoring rules, board history and service as #280.

Each Race run covers one trail. Show elapsed simulation time and earned
points during play. Count each gem, star and squashed slime once per run.
Checkpoint recovery keeps these points. Mistakes cost time only. Pause and
focus loss stop the clock. Hearts, unlimited retries, movement and collectibles
work in both modes.

At the finish, add a nonnegative time bonus and lock the counts, time,
bonus and total. Show the breakdown alongside the celebration and usual actions.
Henry can turn back for missed rewards until he finishes. Each finish ends that run.
Start again, Again, Next trail and fresh starts from the map or sticker book
reset scoring and timing.
The [initial values](plains-adventure.md#race-mode) are for playtesting.

Keep each trail's fastest completed Race in page memory (#307, #308). Use the
first locked finish time in displayed tenths. Show **Best time** on that
trail's Race card and results. Keep the earlier run on a tie. Only beating
a previous time earns **New record!**, the time saved, one announcement and
a short finish accent. Keep the callout readable with reduced motion and mute.
The sticker, initials and controls stay available. Times survive mode changes,
replays and map visits until reload, independent of points and network access.

For each Race, compare first checkpoint activations with that same trail's
fastest completed run at the start (#309). Use the displayed clock tenths
and match flags by ID. After the confirmation, briefly show the time ahead
or behind, or **Same time**, in the same space. Missing and revisited flags
get the normal confirmation alone. Returns still move the recovery point.
Keep the first visits together with their finish, including when a faster
run skips flags. Pause freezes the notice. A new run clears it.

In Race settings, **Ghost** starts Off on every page load (#310). Keep the
choice across trails and allow changes during a run. After opt-in, show a
translucent Henry behind the live player only when the same fastest finish
used for comparisons has a replay. Use world coordinates, the live camera
and the Race clock. Respect pause, focus loss and time spent in side rooms
or activities. Interpolate ordinary movement and skip gaps, room transitions
and recoveries. Replay big spring poses with the same HUD clearance and
current reduced-motion setting as Henry. Hide the replay outside the camera,
inside the treehouse or an activity, and at the end of either run. It has
no gameplay, camera, sound or rumble effects.

Keep one bounded replay per trail plus the current attempt, only in memory.
Discard abandoned attempts. A run longer than ten minutes can set a time
and splits but has no replay. Never substitute a previous or slower outing.

Each trail has two independent top 10s, **This week** and **All time**. Weeks
begin Monday at 00:00 UTC. Rank the best score per set of initials separately
for each period, highest first, with earlier submissions winning ties.
Show **Top 10** on the Race map and results. Open it with L, the right bumper,
a click or a tap. Closing it returns to the originating screen. Explore makes
no score requests.

After the celebration, offer three uppercase A–Z slots only to runs that can
place on at least one board. Others see the points needed to qualify. Support
direct typing, keyboard and controller arrows, touch arrows for each letter,
confirmation and **Skip**. Prefill the last initials used on this page. If a
previous result already matches or beats the score on both boards, offer to
keep it or choose other letters. Reject blocked initials on the server and
allow another choice. Recheck the cutoff when the player posts.

Use a single-use run token. Check counts against the current trail and elapsed
time against plausible minimum and server wall time. Recompute points with
the shared rules. Store only the trail, initials, total, counts, elapsed time,
submission date and scoring version. Limit requests, active runs and daily
saves by visitor address in memory only. A visitor can save five scores per
trail per UTC day; after that, a qualifying run shows **5 scores saved today.
Try again tomorrow** instead of asking for initials.
When the API is unavailable, show **Leaderboard unavailable** and preserve
normal play and results. The owner manages entries and backups on the server.
See [deployment](DEPLOYMENT.md) for storage, restoration and moderation.

## Gameplay clarity and forgiving recovery

Checkpoint flags activate within a local region that covers walking, jumps and
spring arcs, including crossings between simulation steps. Activation never heals;
recovery still refills health and retains gems. A checked gold flag remains at the
active checkpoint, with one brief burst, “Checkpoint reached!” and the existing
sound when activation changes. A new run clears this state.

The in-game bar uses one row throughout a trail, including the treehouse.
Three hearts share a panel with the gem total and the trail's own gem icon.
Empty hearts keep their outlines and a lost heart flashes briefly. Show the
star panel only on trails with stars, then extend the progress ribbon to
the Pause button. Race time and points sit immediately below the ribbon.
In the bell room, align the clock with the right edge of the ribbon to
keep the bell visible.
Keep location and checkpoint notices clear of the bar, clock and Henry.
Show friendly area names on approach and give checkpoint feedback priority.
Brief movement and jump hints follow the current device and disappear once
learned or timed out. In the Plains meadow, keep the Jump hint above the
first arc while the ground gems sparkle. Fall back to keyboard cues on
controller disconnect.

Gem pickups sparkle with “+1” in Explore and show earned points during scoring.
Draw the bursts behind Henry so his face stays visible through a row of gems.
When one jump or spring flight collects every new gem in a
[marked arc](gameplay-movement.md#one-jump-gem-sweeps), trace the arc once
with a sparkle and one rising chirp. Count takeoff and landing contacts in
either direction. Walking, separate launches, a slime bounce, damage and
recovery cannot join partial sweeps. Each gem keeps its usual value.

Give each new gold star a short chime and a fan of gold stars behind Henry.
Keep its HUD pip, rumble and Explore or Race value. If a flag or gem coincides,
play the star cue once and preserve the checkpoint notice and all awards.
With reduced motion, hold the highlights still. Both cues respect Sound,
pause and focus. Neither adds a bonus or delays play.

Meaningful landings use the shipped dust art. Springs compress and release on
their existing launch event. With at least 100 pixels of rise and room below
the HUD, Henry tucks and cheers once near the top of a spring flight. Show
his boots again before landing. Ordinary jumps, short bounces, slime stomps,
the treehouse cushion and reduced motion keep their usual airborne poses.
Damage, recovery or landing ends the trick immediately.

Damage brightens Henry's sprite and fades it during protection, preserving
his silhouette. Limit the count and lifetime of effects, freeze them on
pause, clear them on replay or level changes and reduce nonessential motion
with the system preference. Effects never change simulation, pickup counts,
health rules or sound timing. No progress is persisted.


### Per-level soundtrack (#108)

Every registered playable level selects an original local synthesized score by
stable level ID. Scores must differ in melody, rhythm and instrumentation. Start
and replay select/reset the appropriate score, checkpoints preserve musical
progress, and finish stops music before the existing completion cue. Title/menu
compositions are out of scope. Preview every score at `/?audio`. Preserve unlock,
mute, pause/focus, silent fallback and bounded scheduler/voice lifecycle.
Automated checks and headroom measurements supplement a human listening review
of mood, repetition and effect intelligibility; see `docs/AUDIO.md`.

## Title, trail map and navigation (#285)

Both `/` and `/?scene=adventure` open and reload on the title screen. This
replaces the direct map start from #195. Show the logo and Henry running in
Plains. Reduced motion holds Henry still. Offer **Play**, **Stickers** and
**Settings** with Play selected first. Play opens the map at Plains.

- Follow one illustrated path from left to right through Plains, Quarry,
  Timbers, Sunset, Frost and Cove. All six stay open. Left/Right, A/D,
  D-pad or stick moves one stop at a time and stops at the ends. Clicking
  or tapping a place selects it. Keep each native button aligned with
  its stone and label, and use the full trail name for accessibility.
- Up selects **Explore** and Down selects **Race**. Start the selected mode
  with Space, Enter or a face button. Pointer users can inspect a mode with
  its arrow or press Explore or Race to set off for that trail.
- Show the full name on the bottom card. The card and the Stickers button
  show the selected trail's silhouette until completion, then its sticker in
  colour. The button counts distinct completed trails. Explore shows
  the best gem and star counts from completed runs,
  tracked independently for this page session. Show zero before the first
  finish and omit stars for trails without them. Race shows the time bonus
  window and Top 10. A flag on a place name marks completion, even with
  zero pickups. Results never gate access or affect simulation.
- Stickers (E or left bumper) and Settings (Escape or Start) are available
  from title and map and return to their opener. Keep names, the bus, flags,
  card and controls legible at 426 × 240, 320 px wide and desktop sizes.
- Leaving or finishing a trail and choosing Map returns to the selected
  place and mode. Hold input across a transition without activating another
  screen. New runs reset gameplay and presentation state.

## The trail bus (#325, #326, #327)

Show the miniature cream and green bus on the dotted map route. A new
selection can reverse the bus mid-trip. The map card always describes the
chosen destination. Players can confirm while the bus is moving.

From the map, **Play this trail** or **Next trail**, show a five-second ride
in the selected mode. Henry rides past scenery from the departure and
destination trails. The bus stops at the destination's shelter, Henry hops
down and the bus pulls away. Show the trail name, sticker and **Skip**.
Accept a tap, click, fresh Space, Enter or controller face button to skip.
Keep retries and checkpoint recovery instant. Reduced motion places the
map bus directly at the stop and bypasses the ride.

The [bus effects](AUDIO.md#bus-ride) follow the picture. Mute silences
them and focus loss pauses travel. Start gameplay, music and any Race
clock and leaderboard run only when the player gains control.

## Trail results and rewards (#286, #297)

Show **Trail complete!** first on every trail. Keep the actual trail visible
with Henry cheering at double size beside the finish arch. The main panel
shows the results and a single large, selected action. **Next trail** takes
the bus to the next stop in the current mode. **Again** restarts the same
trail and **Map** returns to its stop. On Sandy Cove, **Map** takes the
primary position and **Again** remains below it.

- Both modes show the full-colour sticker on a paper card from the first
  results frame. Briefly show **Sticker earned!** during the first cheer,
  then the trail name. Replays show the sticker and name immediately.
  Announce each new sticker and its trail once, independently of score
  updates. Reduced motion keeps the sticker and victory pose still.
- Explore shows the gem count and total, plus star icons on trails with stars.
- Race shows the run's gem, star and slime counts and points, time
  and bonus, and total score. Omit unavailable categories. Put **Top 10** above
  the primary action. Place the prize below Henry and the leaderboard
  message below the prize. Keep the controls available during the cheer
  and the qualifying initials flow afterward.
- Match the native buttons to the visible labels and targets. Accept arrows,
  Tab, Space, Enter, D-pad, stick, face buttons, click and tap. A held input
  must never confirm an action on a new screen. Check results and the
  sticker book at 426 × 240, 320 px wide and desktop sizes.

## Running and sliding (#298, #299)

At a brisk downhill run, show short tapered streaks behind Henry in either
direction. On Frost Ridge ice, use a small fan of snow at his boots instead.
Braking or turning kicks up a stronger puff in the direction of the skid.
Use actual travel and terrain contact. Stop emitting when he leaves the
surface, stands still or rides a platform. Let existing marks fade quickly.

Keep Henry, landings, pickups and the Race display clear. Pause freezes the
effects. Recovery, room changes, camera jumps and new runs clear them.
Reduced motion disables both. These cues change no movement, controls,
collision, camera, timing or rewards in either mode.

## Trail scenery

Every route has a quiet material fill and illustrated contour edge, including
Plains soil, Quarry stone, Timbers wood, construction gravel,
Frost snow over rock and Cove sand. Grip cues derive independently from authored
friction and draw above decorative materials. Quarry and Timbers add continuous
backgrounds with supported landmarks. Timbers' scenic trunk and stems sit behind
Henry and do not become collision walls. Decorative art updates preserve collisions,
anchors and movement; optional challenge additions follow the rules below.
Respect reduced motion and loading/error/retry.

Sunset Site, Frost Ridge and Sandy Cove also have dedicated illustrated panoramas
(#139). They pan within image bounds across the full route without repeating the
old enlarged skyline cells. Background contrast must preserve readability of
Henry, hazards, pickups and terrain/material cues at 426 x 240. Ship these panoramas at native draw height and keep their
original images, prompts and reproducible packaging in the source tree.

The gameplay atlas, Henry sprite sheet, declared scenery packs and dedicated
panoramas are required:
their failure keeps the existing Retry flow. Shared terrain materials and trail
backdrops are decorative enhancements; if either fails to load, trails remain
playable using their solid theme colors, contour edges and ordinary parallax.

The parent-led landmark/navigation check with Henry remains a separate acceptance
step; automated tests cannot satisfy it. Current controls live in the adventure guide.

## Optional signature challenges (#93)

Plains, Quarry Run, Treetop Timbers and Sunset Site each contain three gold
stars, visually distinct from ordinary gems. Plains rewards controlled movement
down a slope. Quarry offers two side shelves and a fixed lift approach. Timbers
has a low left branch, an optional spring branch and an upper left canopy branch.
Sunset rewards a crane ride and two running jumps above a safe lower girder.
All use existing movement and one-way platform systems.
Stars and challenges never gate completion, require new controls, or require
precise timing. Misses land on ordinary terrain or use existing checkpoint
recovery. Other trails have no star requirement and no empty star HUD.

Count stars separately from gems, once per stable entity ID. Both pit and health
recovery preserve them. New runs and page reloads create fresh star
state. Three star icons in the bar and a separate finish result show
progress even at zero.
All progress remains in memory, with deterministic simulation and project-local
art/provenance. Automated reachability and visual checks do not establish Henry's
understanding or enjoyment; no child playtest is claimed for this milestone.


## Henry's celebration and Patchwork Vale exploration (#119, #195)

The [story reference](patchwork-vale-story.md) defines Henry Turbo as an
explorer of Patchwork Vale. Each of the six trails is an independent outing:
choose a place, explore, discover collectibles and celebrate reaching the end.
There is no crisis, gathering, mission, overall ending or completion obligation,
and the game promises no quests, repairs or new progression. Gems, stars, the
treehouse and the sandcastle remain optional and never gate completion.

The title leads straight to the map. There is no opening picture story, story
replay, reunion picture or story-only key or controller binding.

Play Henry's eight celebration poses once over about 1.2 seconds, then hold
victory. End sparkles and confetti within two seconds. Reduced motion shows
still victory and fixed sparkles immediately, without moving confetti. The
celebration resets on finish and on a new run. It advances while controls
wait for release and freezes on pause or focus loss.
Finish actions remain available throughout the cheer.

No inventory, vehicles, dialogue system, persistent saves or quest mechanics are
introduced. Child comprehension and celebration readability remain a documented
parent-led follow-up, not an automated acceptance claim.

All six trails share lavender slimes with a common body, size, speed and short,
edge-safe patrols. Accessories vary by trail; see `gameplay-interactions.md`.

## Slime squashing (#142)

Falling onto a slime from above squashes it without damage, with forgiving top
edges. Unsquashed side/underneath contact still hurts. A squash gives one small,
fixed-height automatic bounce, unaffected by holding or releasing jump and
preserving sideways motion. Sequential squashes use the same impulse, never a
growing bounce. Simultaneous top contacts flatten together with one bounce and
one soft playful squish; successful squashes take priority over same-step damage.

Slimes stay visibly flattened, harmless, nonblocking and stationary on the ground,
with recognisable accessories and a quick squash animation. They cannot trigger
another bounce or sound. Explore gives no reward or popup. In Race, a
first squash shows the points earned. Neither mode adds a collectible. Both pit
and health checkpoint recovery retain flattened state for the current run;
restart, replay, map re-entry and starting another trail restore upright slimes.
All state remains in memory. Slime interactions are independent of the Sandy Cove
spade and require no weapon or special mode. Exact bounce/edge tuning and child-facing readability
remain owner playtest decisions; implementation values are documented in
`gameplay-interactions.md` rather than treated as approved requirements.

## Discoveries on the trail

In Explore and Race, show [one local invitation](gameplay-interactions.md#discovery-cues)
at a time. A picture suggests a result before Henry can use a station.
An arrow can suggest a jump, a walk through the door or a downhill roll.
Only show an action button within reach and follow the current input device.
Keep pictures out of the hit targets. Give Henry, gems, landings, checkpoint
feedback and touch controls priority. All cues must work silently, stay
still with reduced motion and work independently of the HUD layout.

Leave every discovery optional. Passing by never opens a station, chooses
a target, places a piece or pushes the ball. Keep the existing jump and
walk-in gestures. None of these activities grants points, time, speed,
transport, pickups or required progress.

## Optional trail stations

In Explore and Race, open a nearby station from safe ground with E, D-pad Up
or a tap. Release the controls, steer with arrows, D-pad or stick and confirm
with Space, Enter or a face button. A tap or drag aims without confirming.
Use the gold action button to confirm. Exit, Escape or Start leaves the
activity at any time. Pause with the on-screen button. Focus loss and Pause
freeze the activity too.

The outside trail, platform phases and Race clock wait together. Return to
the same support with held controls released, progress intact and no extra
points, time bonus, pickups, speed or transport. No countdown, penalty or
required progression. Each new outing resets these toys.

- [Quarry Run](QUARRY-PLAYTEST.md#try-the-minecart) has a toy minecart on
  the starting rim. Steer above a star or heart hopper and tip the load.
  A miss keeps the rocks. Show the last filled hopper on the rim for this
  outing. Offer another load after each delivery. This
  exception allows the toy without adding vehicles to the route or mining.
- [Sunset Site](SUNSET-SCAFFOLDS.md#stack-blocks-in-the-lower-yard) has
  a separate toy crane on the lower yard deck. Pick up a patterned block,
  choose either base and place it. A miss keeps the load. Undo a placement
  or start again after stacking three. Confirmed blocks survive leaving and
  recovery, loose loads return to the pile. This exception adds no inventory
  or general building system and leaves the ferry above the girders alone.

## Optional construction in Sandy Cove (#186)

At one [marked sand pile](sandy-cove-223.md#build-a-sandcastle-186), a glint on
the spade is visible from either direction before Henry can build. A small
castle picture above it shows what he can make. Keep the picture still and
the glint steady with reduced motion. Replace the picture with **Build**
within grounded reach. Only a fresh action there opens the station. Leave
without building to see the picture again. Build shows the scoop and rising
wall and retires both the picture and glint.
Choose and place turrets, two kinds of shells and three distinct flags on
the wall or towers. Preview supported positions, confirm each piece and
allow undo. Decorate reopens the confirmed design. Repeated confirmation
in place changes nothing. The walk-through beach castle survives recovery
and backtracking, with no score, collectible, enemy or route change.
Each new run starts with the pile. The finished castle on the headland is a
separate landmark and has no Build prompt.

## Sticker book (#286, #296, #297)

Open the book from the title or map. The left page shows the earned count
and all six stickers. The right page shows the chosen trail's name, a larger
illustration, best gems and stars where available. Use silhouettes on both
pages until earned. Use the same session progress as the map. Left and right
browse the trails. Up and down choose **Play this trail** or **Back**.
Support direct selection by pointer and Tab. Play this trail uses the last
map mode, initially Explore. Back restores the opener and its selection.

Use the six existing 56 × 56 trail stickers. Tile the [paper artwork](../assets/source/interface/PROVENANCE.md#reward-paper-for-286)
behind the prize and the two book pages, preserving corners and edge detail.
Keep the original art, prompts and preparation records with the assets.
Load stickers by trail ID. A missing or invalid illustration uses the normal
loading error and Retry path. Only Race initials use the wooden backing.

The finish reward replaces the retired spelling activity (#296). There are
no trail letters, pouch, assembly controls or trips back from results.
The deferred maths activity remains tracked in
[issue #193](https://github.com/auleewilliams/TinyTurboTrails/issues/193).
