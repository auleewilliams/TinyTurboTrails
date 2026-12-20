<p align="center"><img src="assets/source/title/tiny-turbo-trails-v2.png" alt="Tiny Turbo Trails: Henry in his hard hat beside a grassy trail, with gold and blue title lettering" width="640"></p>

# Tiny Turbo Trails

A forgiving, illustrated platform game for Henry. Explore six open trails:
Plains, Quarry Run, Treetop Timbers, Sunset Site, Frost Ridge and Sandy Cove.
Choose a landmark on the overworld, collect gems and reach the finish.
Plains, Quarry Run, Treetop Timbers and Sunset Site each have three optional
gold stars. Try riding the Sunset crane and jumping between the high beams.

## Published release

[v0.1.0 — First playable six-trail release](https://github.com/auleewilliams/TinyTurboTrails/releases/tag/v0.1.0)
is pinned to commit `bee0f7d402395af8d9ed7a4693e6739d9f905607`.
The release notes link exact-commit test evidence, the verified container digest,
remaining manual-check limitations and the process for future releases. This is
an early playable milestone, not a claim that development is finished; newer
`main` changes are not part of the published tag. See the
[documentation index](docs/README.md) for current guidance and historical records.

## Play locally

Use Node.js 22.13 or newer for built-in SQLite. On Node 22.12 set
`NODE_OPTIONS=--experimental-sqlite` first.

```sh
npm ci
npm run play
```

This starts Vite and opens the game. Use the URL it prints if the browser does
not open. Both `/` and `/?scene=adventure` start on the trail map with Plains selected.
Henry explores Patchwork Vale: choose any of the six open trails and play.
Stop the local server with Ctrl+C. An adult sets this up for local play.

**Casual** is the default. Choose **Competitive** on the map to play a timed
trail. Each gem earns 100 points, each squashed slime 200 and each star 1,000.
Finish quickly for a [time bonus](docs/plains-adventure.md#competitive-mode).
The timer counts up and you can always finish. Reloading returns you to Casual.

Each trail has **This week** and **All time** top 10s. Choose **Scores** on
the Competitive map or results screen. The week starts on Monday at 00:00 UTC.
A qualifying finish opens three letter slots after Henry cheers. Type three
letters and press Enter, or use the arrows and **Post score**. Choose **Skip**
to leave the boards unchanged. Each set of initials keeps its best score on
each board. The earlier score wins a tie.

Posted initials, points and time are public. The service also saves the trail,
pickup and slime counts, submission date and scoring version. It stores no
accounts or IP addresses. Casual sends no score requests. If the service is
unavailable, Competitive still shows your result.

Local development and preview share a playtest database at
`~/.local/share/tiny-turbo-trails/playtest.sqlite`. Set `SCORES_DB=:memory:`
to try the game with a temporary board. See [deployment](docs/DEPLOYMENT.md)
for Docker, Cloudflare Tunnel, backups and moderation.

## Controls

Desktop/laptop play is supported using a keyboard or standard controller.
An experimental tablet touch prototype targets a 13-inch iPad Air in landscape,
with Safari as the initial browser. Physical iPad usability and performance have
not yet been validated; phone support and a portrait-specific redesign are deferred.
Pointer input supports menus, Pause/settings, word-building and the optional
[Sandy Cove sandcastle](docs/sandy-cove-223.md#build-a-sandcastle-186). Resizable desktop
windows and fullscreen preserve the 426×240 camera's proportions. See the
[device and browser policy](docs/REQUIREMENTS.md#supported-devices-and-input).

The adventure automatically shows touch controls on touch-capable devices. Open
`/?touch=1` to try them with a mouse on desktop, or `/?touch=0` to start with them
off. The **Touch: on/off** button changes the session's choice. Hold **◀ / ▶** to
move and **Jump** to jump higher; movement and jump work together. Translucent illustrated controls sit
inside the camera’s bottom corners: movement at left and Jump at right. The full
camera uses its largest uniform safe-area fit; no footer is reserved. Controls
deliberately cover small corner areas, and thumbs can obscure landings. They
disappear in menus, activities and Pause. The bottom-centre stays unobstructed,
including by Pause and Touch. Utilities use the existing lower-right letterbox when it fits; otherwise they dock at
upper-right, below the HUD during play and in the top strip for menus/activities. Pause,
focus loss and resizing release held touch controls. No choice is persisted.
See [tablet mockups and verification](docs/evidence/issue-251/README.md).

| Action | Keyboard | Standard controller | Pointer |
| --- | --- | --- | --- |
| Change mode on the map | Down arrow | D-pad down | Casual / Competitive |
| Competitive scores | L | Right bumper | Scores |
| Initials | Type A–Z, or arrows, then Enter | Left/right for slot, up/down for letter, face button to post | Arrows and Post score |
| Skip initials / close scores | Escape | Start | Skip / Back |
| This week / All time | Left/right | D-pad / left stick | Board buttons |
| Choose trail / finish action | Left/Right or A/D | D-pad / left stick | Click landmark / action |
| Play / confirm | Space; Tab and Enter on buttons | Any face button | Play / action button |
| Move | Left/Right or A/D | D-pad / left stick | Experimental tablet: hold ◀ / ▶ |
| Jump | Space | Any face button | Experimental tablet: hold Jump |
| Build a sandcastle beside the spade in Sandy Cove | E | D-pad Up | Tap Build or the pile |
| Pause / resume | Escape; Tab + Enter/Space on Pause / Resume | Start | Pause / Resume button |
| Sound on/off | M; pause-menu Sound button | Choose Sound while paused, then a face button | Pause → Sound |
| Rumble on/off | Pause-menu Controller rumble button | Choose Rumble while paused, then a face button | Pause → Rumble |

Pause also offers settings on the map, results and diagnostic previews. Sound and rumble are independent, session-only choices; On/Off text reports their state while the gold plank marks menu selection. Return to Trails appears only during a live run and asks for confirmation before resetting it. Keyboard keycaps and a neutral four-position controller cue retain the existing bindings.

Henry celebrates each finish with a jump and cheer (a still pose with reduced motion).
Results come first. The usual actions are Next trail, Map,
Build your word and Replay, matching their accessible names. Next trail is selected and starts the next registered trail;
on Sandy Cove, the final trail, Map is selected instead (there is no wrap-around). Map returns to the map, Build your word
opens the optional word activity, and Replay starts the same trail fresh. Correct manual word assembly shows the completed word, its earned trail sticker and a focused Done button. Done returns to results with Next trail (or Map) selected and focused. Incomplete work still offers Leave activity and, when needed, Find more letters. Checkpoint recovery retains gems and special
stars; replay, changing trails and reload clear the run's stars. Completion
badges and each trail's best gem/star results last for this page session only;
the selected trail's map panel shows those results. Replaying with fewer pickups
keeps the earlier best for each kind. Reloading clears all
session results and the last initials you used. The game never saves to browser
storage. See the [adventure guide](docs/plains-adventure.md).

## Develop

```sh
npm run dev           # Local server without opening a browser
npm test              # Vitest regression suite
npm run typecheck
npm run build         # Game in dist/ and score service in dist-server/
npm run preview       # Serve the production bundle after building
npx playwright install --with-deps chromium firefox webkit
npm run test:browser  # Production-build browser checks
```

### Run and debug in VS Code

After `npm ci`, open the repository folder in VS Code with Node.js 22.13 or newer
on PATH and Google Chrome installed. Select **Tiny Turbo Trails (Vite + Chrome)**
in Run and Debug, then press **F5**. VS Code starts Vite and opens the adventure
in a Chrome debug session once the server is ready. Set breakpoints in `src/` to
debug the game; Vite keeps hot reload enabled. The actual URL is in the Debug
Console, including a different port if 5173 is already busy.

To finish, stop the **Tiny Turbo Trails (Vite + Chrome)** server session in the
debug toolbar; this also stops its Chrome debug session. No separate terminal
command or task is needed.

Asset-processing tests also require Python 3 (`python` on Windows, `python3`
elsewhere). The static bundle needs an HTTP server; opening `index.html` as a
local file is unsupported. No credentials or runtime generation are needed.

[Documentation index](docs/README.md) · [Requirements](docs/REQUIREMENTS.md) ·
[Art and provenance](docs/art/README.md) · [Audio](docs/AUDIO.md) ·
[Security policy](SECURITY.md)

The [2026-09-17 certification](docs/RELEASE-VERIFICATION-2026-09-17.md) is historical
and does not certify later features. The [trail milestone record](docs/evidence/trail-milestone/README.md)
retains its earlier scope. The [Henry / Patchwork Vale milestone](docs/evidence/henry-patchwork-vale/README.md)
records the celebration and the since-retired illustrated opening. The current
[exploration premise and owner-led checklist](docs/patchwork-vale-story.md) follow #195.
