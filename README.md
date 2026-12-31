<p align="center"><img src="assets/source/title/tiny-turbo-trails-v2.png" alt="Tiny Turbo Trails: Henry in his hard hat beside a grassy trail, with gold and blue title lettering" width="640"></p>

# Tiny Turbo Trails

A forgiving, illustrated platform game for Henry. Explore six open trails:
Plains, Quarry Run, Treetop Timbers, Sunset Site, Frost Ridge and Sandy Cove.
Choose a landmark on the overworld, collect gems and reach the finish.
Plains, Quarry Run, Treetop Timbers and Sunset Site each have three optional
gold stars. On Plains, tap Jump at the daisies on the first hill, then hold
Jump for the [longer arc](docs/PLAINS-PLAYTEST.md#two-running-jumps) on the final climb.
Look for a butterfly perched on each patch. Jump back through the flowers
after the gems are gone to see the flock again.
Try riding the Sunset crane and jumping between the high beams.
On Frost Ridge, [push the snowball](docs/frost-ridge-222.md#roll-a-snowman)
after the first flag and follow it downhill. Jump as the long ice slide flattens to grab two gems on
the [snow shelf](docs/frost-ridge-222.md#jump-out-of-the-ice-bowl).
On Sandy Cove, [hop across the bay](docs/sandy-cove-223.md#jump-across-sheltered-bay)
and ride the spring through three gems to the sandcastle, or wade there along the beach.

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
not open. Stop the local server with Ctrl+C. An adult sets this up for local play.

Both `/` and `/?scene=adventure` open on the title screen. Choose **Play** to
visit Patchwork Vale. Plains is selected first and all six trails are open.
Move left or right along the dotted road, or tap a stop. The little green bus
follows your choice. Leaving a trail takes you straight back to its map stop.

**Explore** is the default. Press Up for Explore or Down for **Race**, then
Space, Enter or a face button to start. You can also click or tap the arrows to
see each mode's details, or choose **Explore** or **Race** to set off.

Henry rides the bus for five seconds, then hops out at his trail's shelter.
Choose **Skip** to get there straight away. The sticker book and **Next trail**
use the same ride. **Again**, **Start again** and checkpoint recovery are
instant. If your device requests reduced motion, you go straight to the trail.
The Race clock starts when you can move Henry.

In Race, each gem earns 100 points, each squashed slime 200 and each star 1,000.
Finish quickly for a [time bonus](docs/plains-adventure.md#race-mode).
The timer counts up and you can always finish. The Race map and results show
your **Best time** for each trail, even offline. Checkpoint flags compare
first visits with that run. In Race, turn on **Ghost** in Settings to race
a translucent replay. Reloading clears your times, turns Ghost off and
returns you to Explore.

Each trail has **This week** and **All time** top 10s. Choose **Top 10** on
the Race map or results screen. The week starts on Monday at 00:00 UTC.
A qualifying finish opens three letter slots after Henry cheers. Type three
letters and press Enter, or use the arrows and **Post score**. Choose **Skip**
to leave the boards unchanged. Each set of initials keeps its best score on
each board. The earlier score wins a tie.

Posted initials, points and time are public. The service also saves the trail,
pickup and slime counts, submission date and scoring version. It stores no
accounts or IP addresses. Explore sends no score requests. If the service is
unavailable, Race still shows your result.

Local development and preview share a playtest database at
`~/.local/share/tiny-turbo-trails/playtest.sqlite`. Set `SCORES_DB=:memory:`
to try the game with a temporary board. See [deployment](docs/DEPLOYMENT.md)
for Docker, Cloudflare Tunnel, backups and moderation.

## Controls

Play on a desktop or laptop with a keyboard or standard controller. Click or
tap menus, the sticker book, the [Quarry minecart](docs/QUARRY-PLAYTEST.md#try-the-minecart)
and the optional [Sandy Cove sandcastle](docs/sandy-cove-223.md#build-a-sandcastle-186).
The game fits the full 426×240 picture inside the window or fullscreen safe area.
The **Pause** button sits at the right end of the in-game bar.

Open **Settings** on the title screen or use the gear on the map or results.
Escape or Start also opens Settings from any of these screens. During
a trail, choose **Pause → Settings**. **Sound**, **Controller rumble** and
**Touch buttons** are independent. Changes take effect immediately and last
until reload. **Done** takes you back to the screen you came from.

Touch buttons appear automatically on touch-capable devices. Use `/?touch=1`
to try them with a mouse or `/?touch=0` to start with them off. Hold a direction
at bottom left and **Jump** at bottom right together to run and jump. Holding
Jump longer takes Henry higher. The buttons hide in menus and activities.
Pausing, changing focus or resizing releases held touches. Thumbs can cover low
landings in the corners.

Tablet controls are experimental. The target is a 13-inch iPad Air in landscape
with Safari. Physical iPad usability and performance checks are pending. Phone
support and portrait-specific controls are deferred. See the [device and
browser policy](docs/REQUIREMENTS.md#supported-devices-and-input).

| Action | Keyboard | Standard controller | Pointer |
| --- | --- | --- | --- |
| Open the map from the title | Space or Enter on Play | Face button on Play | Play |
| Open Stickers on the title or map | E | Left bumper | Stickers |
| View Explore / Race details | Up / Down | D-pad or stick up / down | Up / down arrows beside the modes |
| Start the selected trail | Space or Enter | Any face button | Explore or Race |
| Skip the bus ride | Space or Enter | Any face button | Skip |
| Race Top 10 | L | Right bumper | Top 10 |
| Initials | Type A–Z, or arrows, then Enter | Left/right for slot, up/down for letter, face button to post | Arrows and Post score |
| Skip initials / close Top 10 | Escape | Start | Skip / Back |
| This week / All time | Left/right | D-pad / left stick | Board buttons |
| Choose a trail on the map or in the sticker book | Left/Right or A/D | D-pad / stick left or right | Click or tap a place or sticker |
| Choose a finish action | Arrows or Tab | D-pad / stick | Click or tap the button |
| Choose Play this trail or Back in the book | Up/Down | D-pad / stick up or down | Click or tap the button |
| Confirm a menu action | Space or Enter | Any face button | Action button |
| Move | Left/Right or A/D | D-pad / left stick | Hold ◀ / ▶ on tablet |
| Jump | Space | Any face button | Hold Jump on tablet |
| Open the Quarry minecart or [Sunset yard crane](docs/SUNSET-SCAFFOLDS.md#stack-blocks-in-the-lower-yard) | E | D-pad Up | Tap the prompt or toy |
| Aim, then tip, pick up or place | Left/Right, Space or Enter | Stick or D-pad, then a face button | Tap or drag, then the gold action |
| Return a loose block or undo the last placement | Down | D-pad Down | Undo |
| Leave a station | Escape | Start | Exit |
| Roll the Frost Ridge snowball | E | D-pad Up | Tap Push, the ball or Roll again |
| Build or decorate a [Sandy Cove castle](docs/sandy-cove-223.md#build-a-sandcastle-186) | E | D-pad Up | Tap Build, Decorate or the pile |
| Choose a turret, shell or flag, then aim and place as above | Up | Stick or D-pad Up | Tap a picture |
| Pause / resume a trail | Escape | Start | Pause / Resume |
| Open Settings on the map or results | Escape | Start | Gear |
| Choose a pause or settings action | Arrows or Tab, then Space or Enter | D-pad or stick, then a face button | Click or tap the action |
| Back / cancel | Escape | Start | Done, Cancel or Stay |
| Toggle sound | M or Settings → Sound | Settings → Sound | Settings → Sound |
| Toggle rumble or touch | Settings | Settings | Settings |
| Return to the map during a trail | T while paused, then T again to leave | Pause → Map → Leave | Pause → Map → Leave |

At a station, release the opening controls before aiming. The trail and Race
clock wait until you leave. The on-screen **Pause** button also pauses the toy.

**Pause** offers **Resume**, **Start again**, **Settings** and **Map**.
**Start again** asks first. Confirm to start at the beginning with full health,
no gems, stars or checkpoints, and a fresh clock and score in Race.
Stickers and best totals stay with you. **Map** asks
before leaving. **Cancel** and **Stay** return to Pause with the run intact.
Gold marks the current choice. The switch labels show which settings are on.

### Finishing a trail

Finishing in Explore or Race earns the trail's sticker immediately, even
with no pickups or an offline leaderboard. Each trail counts once per page.
Look for **Sticker earned!** as Henry cheers beside the arch. With reduced
motion he holds a victory pose. On replays you'll see the sticker and trail
name. **Next trail** starts the next outing in the same mode. **Again** starts
this trail over. **Map** takes you back to its flag. On Sandy Cove, the last
trail, Map is the large first choice.

### Sticker book

Open **Stickers** on the title screen or map. Each trail starts as a
silhouette. Finish it to see the sticker in colour on the map and in the book.
Choose any picture to see its trail and best gem and star counts. **Play this trail**
uses the last mode you chose on the map, initially Explore. **Back** returns
to the screen where you opened the book.

Checkpoint recovery keeps gems and stars. Starting a new run clears them.
The Explore card shows the trail sticker and your best gem and star totals
from completed runs. A replay with fewer pickups keeps
your earlier best for each kind. Reloading clears progress, settings and the
last initials you used. The game never saves to browser storage. See the
[adventure guide](docs/plains-adventure.md).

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
and does not certify later features. The [trail milestone record](https://github.com/auleewilliams/TinyTurboTrails/blob/52b5997d21eb3d6b5cf226d12168f659c9b13ca5/docs/evidence/trail-milestone/README.md)
retains its earlier scope. The [Henry / Patchwork Vale milestone](https://github.com/auleewilliams/TinyTurboTrails/blob/52b5997d21eb3d6b5cf226d12168f659c9b13ca5/docs/evidence/henry-patchwork-vale/README.md)
records the celebration and the since-retired illustrated opening. The current
[exploration premise and owner-led checklist](docs/patchwork-vale-story.md) follow #195.
