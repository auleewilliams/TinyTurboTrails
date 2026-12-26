# Adventure, overworld and run lifecycle

Open `/` or `/?scene=adventure`. All six registered trails are unlocked in a
stable order: Plains, Quarry Run, Treetop Timbers, Sunset Site, Frost Ridge,
Sandy Cove. The dotted path is a selector, not a free-roaming map.

Left/Right, A/D, D-pad or the left stick selects one destination per input edge.
Henry moves beside its landmark without delaying selection. Space or a standard
controller face button starts it. Clicking a landmark selects it; Play starts it.
Native buttons provide accessible names and Tab/Enter operation. Active input
prompts fall back to keyboard after controller disconnect. See the
[control table](../README.md#controls).

Each landmark has a short map label: Plains, Quarry, Timbers, Sunset, Frost or
Cove. The selected panel and native buttons retain the full trail names.
Small cream backings separate the text from the meadow and bridge the dotted
segment beneath Timbers. Landmark targets include their labels. Henry travels
along clear rows and landmark columns so cross-row choices cannot cover text;
selection and Play act immediately, independently of his cosmetic travel.
See [label evidence](evidence/issue-213/README.md) for actual-art checks and captures.

The selected destination shows a cached representative render of its environment.
Preview rendering never advances gameplay or consumes input. The local fonts, world, map and
title assets load before play. Failures offer **Retry loading**.
The approved title artwork is preserved without distortion.

## Runs and completion

Each run begins with three hearts, no gems and no checkpoint. Checkpoints do not
heal; damage removes a heart, and losing all hearts or falling recovers to the
latest checkpoint with health refilled and gems retained. See
[interaction rules](gameplay-interactions.md) and [movement](gameplay-movement.md).

The finish shows GEMS collected/total, with a matching star result
only on trails that offer stars, and Henry's celebration. Totals come from the
trail's entities. No activity opens over it. It offers these actions, in order:

- **Next trail:** immediately starts the next registered trail; absent at Sandy Cove.
- **Map:** returns to the map with the completed destination selected
  and a brief, nonblocking completion message.
- **Build your word:** opens the optional word activity over the frozen results.
- **Replay:** immediately starts a fresh run of the same trail.

Left/Right selects a finish action; Space or a face button confirms it. Buttons
also accept pointer/Tab/Enter. Input must return to neutral after arriving at
the finish or map before another keyboard/controller confirmation is accepted.
Next trail is initially selected; Sandy Cove, the final trail, selects Map and
never wraps to a new progression. Leaving the word activity reselects that default
and again waits for neutral input.

New runs reset player, camera, health, checkpoint, collectibles, platforms,
entity animation, effects and HUD hints together. Cosmetic session badges and
best gem/star counts live outside run state. Completing a trail records each
kind's best count independently; a worse replay never lowers it. The selected
trail's map panel shows symbol-and-count results beneath its preview. Unvisited
trails have no result placeholder, and trails without stars have no star result.
Accessible landmark descriptions include the same session counts. Reload clears
these badges and counts. Posted Competitive scores stay on the server.

## Competitive mode

Choose **Competitive** on the map, or press Down arrow or D-pad down to switch
modes. Every trail starts with zero points and a fresh clock. The panel beneath the
progress ribbon shows elapsed minutes, seconds and tenths beside your points. Pause or
switch away from the game to stop the clock. Returning to the map keeps the
mode for this page session. Reloading selects Casual again.

Each gem earns **100 points**, each squashed slime **200** and each gold star
**1,000**. Each one counts once, even after returning to a checkpoint. Letters
and stickers are optional. Reaching the finish adds one bonus point for each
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

The first finish locks the result. **Find more letters** keeps that final score
and time on screen while Henry explores. More pickups can still improve the
map's gem and star counts. **Replay** starts a new attempt.

If you qualify for the weekly or all-time top 10, enter three initials after
the celebration. Type them or use left/right to choose a slot and up/down to
change the letter. Touch players can tap the arrows on each tile. **Post score**
shares your initials, points and time. **Skip** returns to the results. If those
initials already have an equal or higher score on both boards, keep that score
or pick other letters. The game remembers the last initials for this page only.

Use **Scores** on the Competitive map or results to see the selected trail.
Each board ranks the best score per set of initials, with earlier ties first.
**This week** starts on Monday at midnight UTC. If you miss the cutoff, the
results show how many more points you needed. You can finish and replay even
when the leaderboard is unavailable.

## Trails

| Trail | Recognizable place and gameplay |
| --- | --- |
| Plains | Meadow rollers, big downhill, orchard bumps, spring hill and final climb |
| Quarry Run | Four quarry workings, staggered terraces, three vertical return lifts; floor finish |
| Treetop Timbers | Roots, two fork choices, a middle bough and canopy climb to a lookout; permanent branch return |
| Sunset Site | Construction equipment, gravel, girders and an optional crane ferry |
| Frost Ridge | Snowy mountain, authored ice patches and safe snow runouts |
| Sandy Cove | Palms, an optional [sandcastle](sandy-cove-223.md#build-a-sandcastle-186), shallow water and patrolling snorkel slimes |

All retain forgiving, deterministic routes. Target human play duration is 3–5
minutes with exploration; automated traversal speed does not establish this.
The approved compact Plains #218 pilot has not verified that target. Its owner
measurement and length/target decision remain open in [the current worksheet](PLAINS-PLAYTEST.md).
Art material choices never change collision geometry or movement tuning.

## Pause, audio and motion

Use Pause at the top right, Escape or Start to stop play. Resume continues the
run. Start again asks before resetting the trail, including the Competitive
clock and points. Collected letters and session bests stay. Map asks before
abandoning the run. Stay and Cancel return to Pause. T opens the leave check
and pressing T again confirms it.

Choose Settings for sound, controller rumble, touch buttons and a short controls
reminder. The gear, Escape and Start open Settings from the map and results.
Done goes back one screen. M toggles sound. Losing focus pauses the simulation
and audio and clears held input. A deliberate pause stays in effect when you
return. Each trail has its own local synthesized score. Music stops at the
finish and resets on Replay or Next trail. See [audio](AUDIO.md) for unlock
and silent fallback.

Reduced motion removes nonessential map travel and the celebration jump and sparkle travel, alongside
the existing gameplay effect reductions. Selection remains obvious through an
outline, Henry's position, accessible button state and the named preview.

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

The page starts, and reloads, on the unrestricted trail map with Plains
selected; there is no opening picture story. Plains is described as **Over
grassy hills**. Like every trail, it finishes with its landmark, Henry's cheer,
**Another trail explored!** and the ordinary results.

Henry crouches, jumps, cheers and lands once before holding victory. Results
and Next trail / Map / Build your word / Replay remain available throughout.
Opening Settings or losing focus freezes the sequence. Reduced motion uses still victory and fixed
sparkles. Replays and new trails reset celebration and run state. See
[story and owner checklist](patchwork-vale-story.md).
