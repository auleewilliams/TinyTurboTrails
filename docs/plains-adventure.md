# Adventure, overworld and run lifecycle

Open `/` or `/?scene=adventure`. The title shows Henry running through Plains.
With reduced motion he stands still. **Play** is selected first. Choose it to
open the map, or use **Stickers** or **Settings** and return to the title.

Plains, Quarry Run, Treetop Timbers, Sunset Site, Frost Ridge and Sandy Cove
are open from the start. Press Left/Right or A/D, use the D-pad or left stick,
or tap a stop to select it. The bus follows the dotted road in either direction.
You can confirm before it reaches the stop. The map uses short place names.
The card and native buttons use full trail names.

Up selects **Explore**, Down selects **Race**. Space, Enter or a controller
face button starts the selected trail. Click or tap an arrow to inspect a
mode, or press its name to begin. E or the left bumper opens Stickers.
Escape or Start opens Settings. Closing either screen returns to its opener.
Native buttons support Tab and Enter. Controller hints revert to keyboard hints
after disconnect. See the [control table](../README.md#controls).

The [illustrated map](../assets/source/overworld/PROVENANCE.md) replaces the
grid and cached scenes. Local fonts, world, map and title assets load before
play. A missing required file offers **Retry loading**.

## Riding the bus

Choosing a mode on the map, **Play this trail** in the book or **Next trail**
at the finish starts a five-second ride. The first trip leaves from Plains.
Later trips leave from the last trail Henry played. Each trail has a
[different shelter](../assets/source/trail-bus/PROVENANCE.md). The bus
slows down, Henry hops onto the kerb and the bus pulls away behind him.

Click or tap **Skip**, or press Space, Enter or any controller face button
again to arrive early. Holding the first press keeps Henry on the bus.
The game clears held controls on arrival. Losing focus freezes the ride
and silences its effects. Reduced motion or unavailable bus art takes Henry
straight to the trail. A missing audio file leaves the ride silent.

## Runs and completion

Each run begins with three hearts, no gems and no checkpoint. Checkpoints do not
heal; damage removes a heart, and losing all hearts or falling recovers to the
latest checkpoint with health refilled and gems retained. See
[interaction rules](gameplay-interactions.md) and [movement](gameplay-movement.md).

At the finish, Henry cheers beside the arch and you earn that trail's sticker.
Explore and Race share one collection until you reload. Even a finish with
no pickups or points counts, and you can leave right away without posting a
score. Both modes show the sticker on a paper card. **Sticker earned!**
appears briefly on your first finish. After that, the card shows the
trail name next to your sticker.

Explore shows the gems you collected out of the trail total and stars where
available. Race shows how each pickup, slime and time bonus contributed to
your score. Leaderboard messages appear below the sticker. You can choose
an action while Henry is still cheering.

**Next trail** is selected first. It takes Henry to the next stop in the
same mode. **Again** restarts this trail instantly. **Map** returns to its flag.
On Sandy Cove, the last trail, Map becomes the large first choice.

Move between actions with arrows, Tab, the D-pad or stick. Press Space,
Enter or a face button to choose. You can also click or tap a button.
Release a held control before confirming on a new screen.

### Sticker book

Choose **Stickers** on the title or map. Browse with Left and Right or
select a sticker or silhouette. The right page shows the trail, its sticker
and best gem and star counts. Up and Down switch between **Play this
trail** and **Back**. Playing uses the last mode you chose on the map, or
Explore if you haven't chosen one. Back leaves your original selection intact.

New runs reset player, camera, health, checkpoint, collectibles, platforms,
entity animation, effects and HUD hints together. Each finish records the
best gem and star counts independently. The Explore card shows them beside
the sticker for that trail. Before a first finish the counts
are zero. Trails without stars omit them. Accessible place descriptions include
session results. Reload clears the flags, counts and stickers.
Posted Race scores stay on the server.

## Race mode

Choose **Race** on the map or press Down and confirm. Every trail starts with
zero points and a fresh clock. Both the clock and the request to start a
leaderboard run wait for control to pass to the player. The panel beneath the progress ribbon shows
elapsed minutes, seconds and tenths beside your points. Pause or
switch away from the game to stop the clock. Returning to the map keeps the
mode for this page session. Reloading selects Explore again.

Finish a Race to set a **Best time** for that trail on its map card and
results. Beat it by at least a tenth to see **New record!** and the time
you saved. A tie keeps your earlier run. You can set a record with fewer
points, offline or after skipping initials. Reloading clears your times.

On a replay, the first visit to a checkpoint can show **0.8s ahead**,
**0.5s behind** or **Same time** just after **Checkpoint reached!**.
The comparison is with that flag on your fastest finish. If either run
skips a flag, there's no comparison. You can still go back to change your
recovery point without changing the first time you reached it.

To race your fastest finish, choose **Race** and open **Settings** from
the map, results or pause menu. Turn on **Ghost**. A translucent Henry
replays that run when he is in view. He waits when the clock stops and
disappears when his run ends. Only you can collect rewards. Switch him off
at any time and the best time and checkpoint comparisons still work.

The switch starts **Off** on each page load. The game keeps your choice
across trails. It can replay up to ten minutes per trail. A longer finish
still counts for your best time and checkpoint comparisons.

Each gem earns **100 points**, each squashed slime **200** and each gold star
**1,000**. Each one counts once, even after returning to a checkpoint.
Stickers add no points. Reaching the finish adds one bonus point for each
tenth of a second left in the trail's bonus window. You can keep playing after
the bonus reaches zero without losing any points.

| Trail | Bonus reaches zero at | Starting bonus |
| --- | ---: | ---: |
| Plains | 2:00 | 1,200 |
| Quarry Run | 1:30 | 900 |
| Treetop Timbers | 1:30 | 900 |
| Sunset Site | 3:00 | 1,800 |
| Frost Ridge | 3:30 | 2,100 |
| Sandy Cove | 2:30 | 1,500 |

These are starting values for playtesting. The windows allow roughly six times
the duration of a simulated direct route, rounded up to the next 30 seconds.
For example, finishing Plains in 0:45.0 adds 750 points.

Turn back for any missed pickups before reaching the arch. Crossing it
locks your score and time. **Again** starts a new attempt.

If you qualify for the weekly or all-time top 10, enter three initials after
the celebration. Type them or use left/right to choose a slot and up/down to
change the letter. Touch players can tap the arrows on each tile. **Post score**
shares your initials, points and time. **Skip** returns to the results. If those
initials already have an equal or higher score on both boards, keep that score
or pick other letters. The game remembers the last initials for this page only.

Use **Top 10** on the Race map or results to see the selected trail.
Each board ranks the best score per set of initials, with earlier ties first.
**This week** starts on Monday at midnight UTC. If you miss the cutoff, the
results show how many more points you needed. You can finish and replay even
when the leaderboard is unavailable.

## Trails

| Trail | Recognizable place and gameplay |
| --- | --- |
| Plains | [Two running jumps](PLAINS-PLAYTEST.md#two-running-jumps) over the meadow and final climb, with a big downhill, orchard bumps and spring hill in between |
| Quarry Run | Four quarry workings, staggered terraces, three vertical return lifts; floor finish |
| Treetop Timbers | Roots, two fork choices, a middle bough and canopy climb to a lookout; permanent branch return |
| Sunset Site | Construction equipment, gravel, girders and an optional crane ferry |
| Frost Ridge | Three ice slides, a [snow shelf with two gems](frost-ridge-222.md#jump-out-of-the-ice-bowl) and a safe way underneath |
| Sandy Cove | [Build a sandcastle](sandy-cove-223.md#build-a-sandcastle-186), pass the snorkelling slimes, then [hop across the bay](sandy-cove-223.md#jump-across-sheltered-bay) or wade to the headland |

All retain forgiving, deterministic routes. Target human play duration is 3–5
minutes with exploration; automated traversal speed does not establish this.
The approved compact Plains #218 pilot has not verified that target. Its owner
measurement and length/target decision remain open in [the current worksheet](PLAINS-PLAYTEST.md).
Art material choices never change collision geometry or movement tuning.

## Pause, audio and motion

Use Pause at the top right, Escape or Start to stop play. Resume continues the
run. Start again asks before resetting the trail, including the Race
clock and points. Stickers and session bests stay. Map asks before
abandoning the run. Stay and Cancel return to Pause. T opens the leave check
and pressing T again confirms it.

Choose Settings for sound, controller rumble, touch buttons and a short controls
reminder. The gear, Escape and Start open Settings from the map and results.
Done goes back one screen. M toggles sound. Losing focus pauses the simulation
and audio and clears held input. A deliberate pause stays in effect when you
return. Each trail has its own local synthesized score. Music stops at the
finish and resets on Again or Next trail. See [audio](AUDIO.md) for unlock
and silent fallback.

Reduced motion sets the bus directly on the chosen stop and skips the ride,
the celebration jump and moving sparkles. The gold pointer and label, bus,
accessible button state and named preview identify the current selection.

The parent-led [Henry usability worksheet](evidence/trail-milestone/HENRY-CHECK.md)
is separate from automated acceptance and remains pending until reported.

## Optional stars

Plains, Quarry Run, Treetop Timbers and Sunset Site each offer three optional gold stars.
Follow the gold stars; the gold ground markings show safe return/landing areas.
The in-level text signboards and posts were removed in #170.
Use the same move and jump controls. Checkpoint recovery
retains stars, while replay, changing trails and reload clear them. Other trails
continue without stars. See [routes and rules](signature-challenges.md).


## Patchwork Vale map and finish

Play opens the unrestricted trail map with Plains selected. At each finish,
Henry crouches, jumps, cheers and lands once before holding victory at double
size. The results stay available throughout. Settings and focus loss freeze the sequence. Reduced motion shows still victory and
fixed sparkles without moving confetti. See the
[story and owner checklist](patchwork-vale-story.md).
