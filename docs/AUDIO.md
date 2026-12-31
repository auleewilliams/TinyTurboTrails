# Retro audio

Web Audio synthesizes the music and gameplay effects locally. The bus uses a
pre-mixed stereo file made from the owner's original Brickwork Trails effects.
Music scores live in `src/core/music.ts`, effect scores and their mix
levels in `src/core/audio-effects.ts`, and scheduling in `retro-audio.ts`.

| Level ID | Composition | BPM | Character |
| --- | --- | --- | --- |
| plains | Meadow morning | 132 | Bouncy square lead, light triangle bass |
| quarry | Pebble parade | 108 | Rounded triangle lead, syncopated low stone pulse |
| timbers | Canopy caper | 120 | Short woody plucks, grouped canopy runs |
| sunset | Golden girders | 126 | Warm sawtooth groove, quiet metallic sine accents |
| frost | Snowlight glide | 92 | Long clear sine phrases, spacious low accompaniment |
| cove | Tidepool holiday | 100 | Sunny sine melody, buoyant offbeat bass/percussion |

Each score has four independently authored two-bar phrases and a second pass
with quiet answering plucks: sixteen bars total (29–42 seconds). Melodies,
rests, bass progressions, percussion patterns and lead envelopes vary by level.
The score reader wraps exactly at 128 eighth-note steps. Oscillators fade to zero
before stopping; scheduling uses the audio clock through loop boundaries.

## Preview

Run `npm run dev` and open `/?audio`. Choose a Level soundtrack, then click Start music or any effect button.
Changing the selection auditions it immediately; Start music restarts that score.
M mutes or unmutes all audio. In the preview, Escape or Start opens Settings.
The native Sound toggle is pressed when sound is on. Controller rumble has a
separate toggle. During a trail, Escape or Start opens Pause, where Settings
is also available. Leaving the window pauses audio. Native menu keyboard
gestures still unlock audio without reaching gameplay input.
Stop audio cancels the loop and every scheduled voice; Start music restarts it.
The regular foundation preview also starts music after a supported keyboard,
controller or canvas pointer interaction. Browser policy may require a keyboard
or pointer interaction even when playing with a controller.

## Bus ride

The first game interaction can preload the [five-second mix](../public/assets/trail-bus/ride.wav).
It contains the moving engine, one automatic double toot, air brakes, doors,
idle and departure. See the [source and cue notes](../assets/source/trail-bus/PROVENANCE.md).
The mix plays at its authored level directly into the existing audio context.
The oscillator gain below applies to synthesized voices only.

Only an active ride can start the buffer. If decoding or unlocking finishes
late, the buffer joins at the current picture. Mute and pause disconnect it.
On return the sound resumes at the active ride time. Skipping or arriving
stops it before the trail music starts. A silent browser still plays the
animation and never has to wait for audio.

## Gameplay integration

`RetroAudio` implements `GameAudio` in `src/core/audio.ts`. `unlock()` must be
called directly from an interaction handler; construction never creates an
AudioContext. `startMusic(trackId)` records intent and can precede unlocking. Call
`play(effect)` only when the corresponding gameplay event is accepted.

The foundation already owns focus/pause/mute and calls `stop()` before scene
changes. The title and map are silent. Arriving at a trail, choosing Again or
confirming Start again starts the selected trail's track from the beginning.
Checkpoint recovery keeps the current track playing. Unknown custom level IDs
fall back to Plains. Unit tests
require explicit score coverage for every registered playable level.
Stop old scene audio before playing the completion cue. Dispose on teardown.
Mute and pause clear active/future notes; resume starts scheduling again without
replaying effects or catching up an old backlog. Voices have short envelopes and
are capped at 24 (oldest voice is removed when full). The master gain is 0.075;
with maximum voice gain 0.48, even 24 aligned peaks sum to 0.864, below clipping. Natural completion releases
both oscillator and gain nodes.

The `/?scene=gameplay` and `/?scene=adventure` previews now wire accepted jump,
gem, checkpoint, spring and damage events to these effects. Title screens have no composition. Finish stops music before its one-shot cue. Reaching the finish plays the `complete` effect once;
the effect also remains available through the preview and interface.

In `/?audio`, compare **gem**, **sweep** and **star** over the Plains track.
Ordinary gems keep their two sine tones. The last new gem in a one-jump arc
plays a 305 ms rising chirp instead. A new gold star plays a 520 ms chime
with alternating triangle and sine tones. When pickups coincide, a star
takes priority, followed by a sweep. A simultaneous flag still shows the
checkpoint notice. The same unlock, mute, pause and voice limits apply.

Footsteps and landing thumps are also wired in both gameplay scenes. A footstep
is a 35ms triangle sweep from 180 to 70Hz at voice gain 0.045; a landing is a
95ms sine sweep from 110 to 45Hz at gain 0.075.
Footsteps accumulate 48px strides from existing horizontal velocity: 80px/s
walking gives about 1.67 steps/s; full-speed 220px/s running gives about 4.58.
Only grounded movement counts, with a 12px/s deadband. Stationary platform rides
and wall contact stay silent; walking on a platform uses relative velocity even
when its carry opposes Henry. Jumping, spring launches, damage, recovery, idle
and new trails reset partial strides. There are no footstep timers or new
simulation fields. Paused simulation advances neither cadence nor impacts.

Landing audio and the dust puff share exactly the same predicate: Henry was
airborne, is now grounded, and his previous downward velocity exceeded 180px/s.
Small contacts and standing still emit neither. Recovery from a pit does not
create a landing cue. Both new effects use the normal unlock, mute, focus-loss
suspension, voice cap and node cleanup paths. Surface timbres remain uniform.

The Quarry cart plays a single soft `rattle` as the load reaches a hopper.
Four short falling impacts use the existing effect mixer and mute switch.
A missed tip is silent. Try the sound on `/?audio`.

The Sandy Cove spade plays `sandcastle` once when Henry starts digging. Two
short triangle sweeps lead into a rising pair of sine notes at gain 0.22.
The cue shares the usual mute and pause controls and is available in `/?audio`.

## Verification (2026-09-14)

- `npm test`: 48 tests pass, including 9 audio tests for lazy unlock, rejected API
  operations, mute, pause, bounded voices, maximum burst amplitude, looping, scene stop and disposal races.
- `npm run build`: typecheck and production bundle pass.
- Hosted browser audio and adventure-fallback checks pass in Chromium, Firefox and
  WebKit; the full hosted suite reports 53 of 54 checks passed in run
  [34902763600](https://github.com/auleewilliams/TinyTurboTrails/actions/runs/34902763600).
  Firefox real audio is skipped
  when a separate native-context probe cannot start its clock; this host also
  reproduced the failure on a minimal button-only page, outside the game.
- WebKit could not launch locally because required shared libraries are absent.
  No actual macOS Safari, prior major versions, speakers/headphones or physical
  controller listening checks have been performed. Musical balance and hardware
  listening review remain pending.

The browser lifecycle test uses real AudioContext with a test-only oscillator
counter. It explicitly reports a skip when the independent native audio-device
probe cannot run; that skip is not evidence of audio playback compatibility.

## Issue #108 validation

See [evidence and listening notes](https://github.com/auleewilliams/TinyTurboTrails/blob/52b5997d21eb3d6b5cf226d12168f659c9b13ca5/docs/evidence/issue-108/README.md). Unit coverage
checks all registry IDs, exact score wrapping, repeated transitions, three loops
per score, menu silence, checkpoint continuity and no catch-up burst.
Browser integration checks preview selection, first-click effects, selected-level
start and pause/resume; native device tests remain separate.

Music voice gain is at most 0.25 versus effect gain 0.48. The unchanged 24-voice
cap and 0.075 master bound summed peaks below 0.864, including busy effects.
This is a numerical headroom guarantee, not proof of perceived loudness or
intelligibility. On 2026-09-20 the user confirmed the listening check was complete
and reported that the tracks "sound great." Hardware and Henry's individual
response were not specified. Hosted CI passed with 122 browser checks and one
native-audio skip; see the evidence notes for details.

## Issue #131 validation

See [rendered samples, measurements and validation](https://github.com/auleewilliams/TinyTurboTrails/blob/52b5997d21eb3d6b5cf226d12168f659c9b13ca5/docs/evidence/issue-131/README.md).
Across all six twelve-second music mixes, the movement component is 18.23–20.52dB
below music RMS. Isolated footstep and landing peaks are respectively 21.04dB
and 17.09dB below the gem cue. The largest measured mix peak is 0.03922 of full
scale; the existing worst-case voice bound remains 0.864. These are waveform
measurements, with review WAVs linked in the evidence; physical-speaker listening
for these new cues has not been performed.

## Slime squish (#142)

The accepted `squash` event plays once per simulation step, even when several
slimes flatten together, and never repeats for an already flattened slime. The
135ms score is a 230→65Hz sine sweep followed by a 130→200Hz triangle rebound,
at voice gain 0.12 (below the 0.48 reward/damage cues). It uses the existing
unlock, mute, suspension, voice cap and cleanup paths. Audition the `squash`
button at `/?audio`. Successful squash contacts do not also play a terrain
landing thump. Neither mode adds a separate reward sound for a squash. The quiet rounded score
and automated lifecycle checks do not substitute for owner listening review.
