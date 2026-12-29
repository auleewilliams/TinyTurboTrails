import { expect, it, vi } from 'vitest';
import manifest from '../public/assets/henry/manifest.json';
import { drawGhost } from '../src/art/ghost';
import { SilentAudio } from '../src/core/audio';
import { SimulationClock } from '../src/core/clock';
import { AdventureScene } from '../src/game/adventure-scene';
import type { RunState } from '../src/game/interactions';
import { createPlayer, DEFAULT_MOVEMENT, type Player } from '../src/game/movement';
import { ghostAt, GhostRecorder } from '../src/game/race-ghost';
import { RaceAttempt, type RaceRecord } from '../src/game/race-timing';
import { PORCH } from '../src/game/treehouse';
import { LEVELS, TREETOP_TIMBERS } from '../src/world/levels';
import { textContext } from './text-context';

const neutral = { horizontal: 0, jumpHeld: false, jumpPressed: false, pausePressed: false, mutePressed: false };
const right = { ...neutral, horizontal: 1 };
const henry = { manifest, atlas: {} as HTMLImageElement };
const worlds = Object.fromEntries(LEVELS.map(level => [level.atlas, {} as never]));
function race(level = LEVELS[0]) {
  const scene = new AdventureScene({} as never, henry, worlds, new SilentAudio(), level);
  scene.startSelected('Race');
  return scene;
}

it('replays a completed Plains Race at the same game time without moving or scoring for the live runner', () => {
  const scene = race();
  let referenceX = 0;
  for (let frame = 1; frame <= 1500 && scene.screenState === 'playing'; frame++) {
    scene.update(1 / 60, right);
    if (frame === 60) referenceX = scene.playerX;
  }
  expect(scene.screenState).toBe('finish');
  scene.activateFinish('Again');
  expect(scene.ghostEnabled).toBe(false);
  expect(scene.ghostPose).toBeUndefined();

  const replay = (enabled: boolean, cadence: number[]) => {
    scene.restartTrail();
    scene.ghostEnabled = enabled;
    const clock = new SimulationClock();
    let now = 0, ticks = 0, frame = 0;
    // Take a different route through the meadow.
    const step = (dt: number) => scene.update(dt, ticks++ < 30 ? neutral : right);
    const advance = (ms: number) => {
      const end = now + ms;
      clock.advance(now, step);
      while (now < end) {
        now = Math.min(end, now + cadence[frame++ % cadence.length]);
        clock.advance(now, step);
      }
    };
    advance(1000);
    const pose = scene.ghostPose;
    expect(pose?.x).toBe(enabled ? referenceX : undefined);
    expect(scene.playerX).toBeLessThan(referenceX);
    clock.setPaused(true);
    advance(5000);
    expect(scene.ghostPose).toEqual(pose);
    clock.setPaused(false);
    advance(4000);
    return { x: scene.playerX, y: scene.playerY, score: scene.competitiveScore, pose: scene.ghostPose };
  };
  const steady = replay(true, [1000 / 60]);
  expect(replay(true, [7, 42, 19, 32])).toEqual(steady);
  expect(replay(false, [1000 / 60])).toEqual({ ...steady, pose: undefined });
});

it('interpolates a run but never bridges a recovery, camera gap or finish', () => {
  const recorder = new GhostRecorder();
  const player = createPlayer(200, LEVELS[0]);
  Object.assign(player, { vx: -120, facing: -1 });
  recorder.capture(0, player, 0);
  player.x -= 12;
  recorder.capture(0.1, player, 0.1);
  recorder.interrupt();
  player.x += 20;
  recorder.capture(0.2, player, 0.2, { hurt: true });
  player.x += 600;
  recorder.capture(0.3, player, 0.3);
  recorder.capture(0.4, player, 0.4);
  const trace = recorder.trace;
  expect(ghostAt(trace, 0.05)).toMatchObject({ x: 194, facing: -1, animation: 'run' });
  expect(ghostAt(trace, 0.15)).toBeUndefined();
  expect(ghostAt(trace, 0.2)).toMatchObject({ x: 208, animation: 'fall' });
  expect(ghostAt(trace, 0.25)).toBeUndefined();
  expect(ghostAt(trace, 0.4)).toBeUndefined();
  const ctx = textContext();
  ctx.drawImage = vi.fn();
  const pose = ghostAt(trace, 0.3)!;
  drawGhost(ctx, henry, pose, { x: 0, y: 0 });
  expect(ctx.drawImage).not.toHaveBeenCalled();
  drawGhost(ctx, henry, pose, { x: player.x - 150, y: 0 });
  expect(ctx.drawImage).toHaveBeenCalledOnce();
});

it('leaves the trail clock outside the treehouse and skips the step back onto the porch', () => {
  const scene = race(TREETOP_TIMBERS);
  const live = scene as unknown as { player: Player; run: RunState };
  const visit = () => {
    Object.assign(live.player, createPlayer(PORCH.x, TREETOP_TIMBERS, PORCH.y), { platformId: PORCH.support });
    scene.update(0.1, { ...neutral, horizontal: -1 });
    expect(scene.inTreehouse).toBe(true);
    expect(scene.ghostPose).toBeUndefined();
    const seconds = live.run.seconds;
    for (let i = 0; i < 90; i++) scene.update(1 / 60, neutral);
    for (let i = 0; i < 60 && scene.inTreehouse; i++) scene.update(1 / 60, right);
    expect(scene.inTreehouse).toBe(false);
    expect(live.run.seconds).toBe(seconds);
  };
  visit();
  scene.update(0.1, neutral);
  const { x, y } = TREETOP_TIMBERS.finish;
  Object.assign(live.player, { x, y: y - DEFAULT_MOVEMENT.height, platformId: null });
  scene.update(0.1, neutral);
  expect(scene.screenState).toBe('finish');
  scene.activateFinish('Again');
  scene.ghostEnabled = true;
  visit();
  expect(scene.ghostPose?.x).toBeLessThan(PORCH.returnX);
  scene.update(0.05, neutral);
  expect(scene.ghostPose).toBeUndefined();
  scene.update(0.05, neutral);
  expect(scene.ghostPose?.x).toBeCloseTo(PORCH.returnX);
});

it('keeps the earlier trace on ties and drops stale playback when the fastest run lacks a trace', () => {
  const records = new Map<string, RaceRecord>();
  const finish = (x: number, ticks: number) => {
    const race = new RaceAttempt('plains', records);
    const player = createPlayer(x, LEVELS[0]);
    for (let tick = 0; tick <= ticks; tick++) race.recorder.capture(tick / 10, player, tick / 10);
    return race.finish(ticks).best;
  };
  const first = finish(100, 4);
  expect(ghostAt(first.trace, 0.1)?.x).toBe(100);
  expect(finish(130, 4)).toBe(first);
  expect(finish(140, 5)).toBe(first);
  const saved = finish(150, 3);
  expect(ghostAt(saved.trace, 0.1)?.x).toBe(150);
  const fast = new RaceAttempt('plains', records);
  fast.checkpoint('first', 0);
  fast.finish(2);
  expect(fast.reference).toBe(saved);
  const next = new RaceAttempt('plains', records);
  expect(next.reference?.trace).toBeUndefined();
  next.checkpoint('first', 0.1);
  expect(next.comparison).toBe('0.1s behind');
  expect(new RaceAttempt('quarry', records).reference).toBeUndefined();
});

it('discards an overlong recording without losing the best time or first checkpoint visit', () => {
  const records = new Map<string, RaceRecord>();
  const long = new RaceAttempt('plains', records);
  const player = createPlayer(100, LEVELS[0]);
  long.checkpoint('first', 15);
  for (let tick = 0; tick <= 6010; tick++) long.recorder.capture(tick / 10, player, tick / 10);
  const best = long.finish(6010).best;
  expect(best.trace).toBeUndefined();
  expect(best.elapsedTenths).toBe(6010);
  expect(best.splits.get('first')).toBe(150);
});
