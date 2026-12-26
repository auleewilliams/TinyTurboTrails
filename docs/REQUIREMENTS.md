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
Final climb, with 33 gems, three optional stars, four existing HILL identities,
four grounded checkpoints and one existing spring. Its shorter draft has **not
verified the 3–5 minute human exploratory target**. Owner measurement and a
subsequent explicit length/target decision remain required; code completion does
not waive that decision or establish fun/clarity acceptance. Do not pad it with
repeated flats. See [the current Plains worksheet](PLAINS-PLAYTEST.md). Quarry Run descends four resting levels on permanent staggered terraces, with
three alternating vertical lifts for the return trip and a floor-only finish.
Two deeper drops in the middle chamber reveal the next landing before takeoff.
The main descent needs no lift ride or reward collection. See the
[Quarry worksheet](QUARRY-PLAYTEST.md). Treetop Timbers climbs one giant tree
from roots to a lookout through two optional forks and a shared middle bough.
Permanent timber branches provide the descent and local catches. The main climb
uses ordinary jumps. A spring at the middle flag skips two hops to the star
balcony, with a catch one branch below for another try. An optional treehouse
above the star lets Henry bounce, ring a bell and return to the same branch
with all trail progress intact. Each forest slime has
room for a short or held jump from its own branch. See the
[Timbers worksheet](TIMBERS-ASCENT.md). Sunset Site climbs a scaffold, crosses high girders, descends through a frame into
a lower yard, then climbs a taller tower to the highest rooftop. Four fixed-deck
checkpoints and permanent catches support the return for optional BEAM letters.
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
Frost Ridge introduces clearly marked flat ice patches with reduced ground
acceleration and braking, normal top speed, and safe snow runouts. Sandy Cove
uses soft sand and harmless shallow water to slow running, with sparse patrolling
snorkel slimes on firm ground retaining familiar slime contact damage. Both new
trails have six checkpoints and optional spring-launched bonus gems; their main
routes remain forgiving, with short slime patrols to jump over. Moving platforms are drawn from
the level's own theme colors.

## Supported devices and input

Stable support remains desktop/laptop, as agreed in
[the owner decision for #215](https://github.com/auleewilliams/TinyTurboTrails/issues/215#issuecomment-6402075594).
Gameplay uses the existing keyboard or standard-controller move/jump bindings.
Pointer input operates menus, Pause/settings, word-building and the Sandy Cove spade.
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
  checkpoints, points and time. Keep letters, word placements, stickers and
  completed session bests. A Race restart gets a new scorable run.
- **Map** asks “Leave this trail?” with Stay selected. Leave returns to the
  selected trail on the map. T while paused opens this check and a second T
  confirms. Cancelling either check returns to Pause with the run intact.
- **Settings** has separate switches for Sound, Controller rumble and Touch
  buttons, a controls reminder and Done. Apply changes immediately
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

Run progress and separate cosmetic completion badges exist only in memory. Checkpoint retries
preserve collected gems and special stars. Current health is also memory-only and resets on
respawn, replay and level selection. Replay, reload or closing the page starts a
fresh run. Level changes also clear special stars. Do not persist checkpoints,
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
focus loss stop the clock. Hearts, unlimited retries, movement, letter collection
and word building work in both modes.

At the first finish, add a nonnegative time bonus and lock the counts, time,
bonus and total. Show the breakdown alongside the celebration and usual actions.
**Find more letters** can resume exploration without changing that result.
Start again, Replay, Next trail and fresh starts from the map reset scoring and timing.
The [initial values](plains-adventure.md#race-mode) are for playtesting.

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
submission date and scoring version. Limit requests by IP in memory only.
When the API is unavailable, show **Leaderboard unavailable** and preserve
normal play and results. The owner manages entries and backups on the server.
See [deployment](DEPLOYMENT.md) for storage, restoration and moderation.

## Gameplay clarity and forgiving recovery

Checkpoint flags activate within a local region that covers walking, jumps and
spring arcs, including crossings between simulation steps. Activation never heals;
recovery still refills health and retains gems. A checked gold flag remains at the
active checkpoint, with one brief burst, “Checkpoint reached!” and the existing
sound when activation changes. Replay and level selection clear this state.

The in-game bar uses one row throughout a trail, including the treehouse.
Three hearts share a panel with the gem total and the trail's own gem icon.
Empty hearts keep their outlines and a lost heart flashes briefly. Show the
star panel only on trails with stars, then the progress ribbon, four-letter
pouch and Pause. Race time and points sit immediately below the ribbon.
Keep location and checkpoint notices clear of the bar, clock and Henry.
Show friendly area names on approach and give checkpoint feedback priority.
Brief movement and jump hints follow the current device and disappear once
learned or timed out. Fall back to keyboard cues on controller disconnect.

Gem pickups sparkle with “+1” in Explore and show earned points during scoring.
Meaningful landings use the shipped dust art. Springs compress and release on
their existing launch event. Damage brightens Henry's
sprite and fades it during protection, preserving his silhouette. Presentation
has bounded counts and lifetimes, freezes on pause, clears on replay/level changes,
and reduces nonessential motion with the system preference. Effects never change
simulation, pickup counts, health rules or sound timing. No progress is persisted.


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
  its arrow or press Explore or Race to start that trail immediately.
- The bottom card shows the full trail name and sticker. Explore shows
  the letters found and the best gem and star counts from completed runs,
  tracked independently for this page session. Show zero before the first
  finish and omit stars for trails without them. Race shows the time bonus
  window and Top 10. A flag on a place name marks completion, even with
  zero pickups. Results never gate access or affect simulation.
- Stickers (E or left bumper) and Settings (Escape or Start) are available
  from title and map and return to their opener. Keep names, Henry, flags,
  card and controls legible at 426 × 240, 320 px wide and desktop sizes.
- Leaving or finishing a trail and choosing Map returns to the selected
  place and mode. Hold input across a transition without activating another
  screen. New runs reset gameplay and presentation state.

Finish shows results first and offers Next trail (except on the last trail),
Map, Build your word and Replay. Next trail is the default, or Map on the
final trail. Rendered labels, accessible names and input targets match.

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
Henry, hazards, pickups and terrain/material cues at 426 x 240. Map previews use
the same backgrounds. Ship these panoramas at native draw height and keep their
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
recovery preserve them. Replay, level changes and page reload create fresh star
state. Three star icons in the bar and a separate finish result show
progress even at zero. Replay, Next trail and Map retain their behavior.
All progress remains in memory, with deterministic simulation and project-local
art/provenance. Automated reachability and visual checks do not establish Henry's
understanding or enjoyment; no child playtest is claimed for this milestone.


## Henry's celebration and Patchwork Vale exploration (#119, #195)

The [story reference](patchwork-vale-story.md) defines Henry Turbo as an
explorer of Patchwork Vale. Each of the six trails is an independent outing:
choose a place, explore, discover collectibles and celebrate reaching the end.
There is no crisis, gathering, mission, overall ending or completion obligation,
and the game promises no quests, repairs or new progression. Letters, stickers,
the treehouse and the sandcastle remain optional and never gate completion.

The title leads straight to the map. There is no opening picture story, story
replay, reunion picture or story-only key or controller binding.

Every trail, Plains included, finishes with its own landmark, Henry's cheer, the
**Another trail explored!** message and ordinary results. Every trail uses Henry's non-looping eight
celebration poses over about 1.2 seconds, then holds victory. A bounded sparkle
burst ends within two seconds. Reduced motion shows still victory and static
sparkles immediately. A dedicated timer resets on finish/run reset, advances
while menu input waits for release, and freezes on pause/focus loss. Finish
actions remain usable immediately; results and controls stay clear at 426×240
and 320×240. Existing gameplay frames and deterministic simulation are preserved.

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

## Optional construction in Sandy Cove (#186)

At one [marked sand pile](sandy-cove-223.md#build-a-sandcastle-186), Henry can
use the supplied spade with E, standard D-pad Up or a tap to dig and build a
sandcastle. Both states are walk-through scenery. Building changes no score,
collectible, enemy or route. The castle survives recovery and retracing for
letters. Each new run starts with the pile.

## Optional spelling across all six trails (#189)

The owner has removed maths from PR #190. The activity spot, sign/prompt,
questions, answer controls and number-leaf reward are absent, not hidden or
feature-flagged. The deferred design is tracked in
[issue #193](https://github.com/auleewilliams/TinyTurboTrails/issues/193).

Use one shared activity with independent per-trail bags, partial assembly and
stickers: Plains HILL, Quarry Run ROCK, Treetop Timbers TREE, Sunset Site BEAM,
Frost Ridge SNOW and Sandy Cove SAND. Preserve Timbers' accepted positions and
identities; Timbers' positions move to supported tree boughs while both Es in TREE and both Ls in HILL have independent identities and
cannot be credited or used twice. Letter progress survives
checkpoint/health/pit recovery, replay, map return and trail changes in memory;
reload clears it. No browser storage, new gates or changes to gems/stars/totals.

The pouch displays each collected letter at its own word position, including
repeated letters. Announce the collected count. Pickups work in any order.
The tile flies to the pouch or fades where it was caught with reduced motion. Collection never fills the
word or awards a sticker. Finishing shows the ordinary celebration and results;
only the deliberate Build your word action opens the optional activity, and skipping it
keeps completion and every collected letter. In the activity,
the current trail word is shown above four spaces, with a mixed pile containing
only actual collected letters. Pointer drag/drop and keyboard/controller
select/place build the word manually without typing. Either repeated identity can occupy either
matching space, once only. Wrong/occupied/outside placements roll back without loss.
Only correct manual assembly earns that trail’s themed sticker, once per trail
per session. Letters and stickers never cross-award between trails. Completion immediately
shows WORD COMPLETE!, the unobscured target and assembled word, the existing
trail sticker centered below the tiles, and its success message. Its only action
is Done, with that exact visible label and accessible name, selected and natively
focused on completion and completed-word reentry. Done returns to the same trail
results with Next trail (Map on the final trail) selected and focused. Placement
instructions become a completion prompt. The still reward presentation is clear
without animation or delay, including reduced motion. Held final placement
Enter/Space/repeats/key release or controller confirmation cannot activate Done;
a fresh confirmation acts once. Reentry, replay, map and trail switching retain
letters, assembled words and exactly one sticker per completed trail.

When letters are missing, Find more letters closes the activity and puts Henry
beside the finish in the same completed run. Preserve letters, gems, stars,
checkpoint, squashed slimes and other run state. Henry retraces the existing
trail himself; no missing-letter teleport, restart, substitute letters or terrain
changes. The finish latch rearms after leaving the finish area and allows another
crossing. Correct partial placements remain. Incomplete Leave activity exposes ordinary
finish choices. The overlay freezes deterministic simulation and clears held
input/focus and clock debt at its boundary.

The accessible collection on the title and map shows all six trail stickers
via keyboard, pointer and standard controller. Preserve focus safety, held-input guards and
normal pause/navigation. Retain all-six-trail finish grounding and the interim
harmless/pass-through static props (#191), without added markings or altered
slime damage/squash behaviour. The owner-approved builder-kit pouch and wooden
letter tiles are shared across all six trails. Each trail's reward uses its own
generated sticker in the approved Sunset style (#194): Plains grassy hills,
Quarry Run rock, Treetop Timbers tree, Sunset Site hard hat and beam, Frost Ridge
snow-capped mountain and Sandy Cove sandcastle, without baked lettering. Letters
remain separately rendered, with clear focus/held markers.
No merge or deployment is
authorised; owner/child and physical-controller acceptance remain manual.
