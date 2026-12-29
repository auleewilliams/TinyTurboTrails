import { expect, it, vi } from 'vitest';
import manifest from '../public/assets/henry/manifest.json';
import type { Feedback } from '../src/game/feedback';
import type { RaceAttempt } from '../src/game/race-timing';
import { ghostAt } from '../src/game/race-ghost';
import { drawGhost } from '../src/art/ghost';
import { textContext } from './text-context';
import type { Camera } from '../src/world/camera';
import { AdventureScene } from '../src/game/adventure-scene';
import type { GameAudio } from '../src/core/audio';
import { TREETOP_TIMBERS } from '../src/world/levels';
import type { Player } from '../src/game/movement';
import { entityState, MAX_HEALTH, type RunState } from '../src/game/interactions';
import { CUSHION_X, PORCH, TreehouseVisit } from '../src/game/treehouse';

const neutral = { horizontal: 0, jumpPressed: false, jumpHeld: false, pausePressed: false, mutePressed: false };
const audio = { unlock: async () => {}, setMuted() {}, setSuspended() {}, startMusic() {}, play() {}, stop() {}, dispose() {} };

function pilot(play: GameAudio['play'] = audio.play, mode: 'Explore' | 'Race' = 'Explore') {
  const scene = new AdventureScene({} as HTMLImageElement, {} as never,
    { timbers: {} as never, plains: {} as never, quarry: {} as never,
      site: {} as never, frost: {} as never, cove: {} as never }, { ...audio, play }, TREETOP_TIMBERS);
  scene.startSelected(mode);
  const { player, run } = scene as unknown as { player: Player; run: RunState };
  const tick = (horizontal = 0, jumpPressed = false, jumpHeld = false) =>
    scene.update(1 / 60, { ...neutral, horizontal, jumpPressed, jumpHeld });
  function walk(x: number, limit = 180): void {
    for (let frame = 0; frame < limit; frame++) {
      const projected = player.x + Math.sign(player.vx) * player.vx ** 2 / 2400;
      if (Math.abs(player.x - x) < 4 && Math.abs(player.vx) < 20) return;
      tick(projected < x - 3 ? 1 : projected > x + 3 ? -1 : 0);
    }
    throw new Error(`walk stalled at ${player.x.toFixed(1)}, ${player.y.toFixed(1)}, target ${x}`);
  }
  function jump(y: number, x: number, heldFrames = 30): void {
    const from = player.y + 34;
    for (let frame = 0; frame < 100; frame++) {
      const projected = player.x + Math.sign(player.vx) * player.vx ** 2 / 2400;
      const horizontal = projected < x - 4 ? 1 : projected > x + 4 ? -1 : 0;
      tick(horizontal, frame === 0, frame < heldFrames);
      if (frame > 8 && player.onGround) {
        if (Math.abs(player.y + 34 - y) < 1) return;
        if (Math.abs(player.y + 34 - from) < 1) throw new Error(`jump missed ${y} from ${from} at x=${player.x.toFixed(1)}`);
      }
    }
    throw new Error(`jump stalled at x=${player.x.toFixed(1)} y=${(player.y + 34).toFixed(1)} aiming ${x},${y}`);
  }
  function drop(edge: number, direction: -1 | 1, y: number, targetX: number): void {
    walk(edge - direction * 24);
    let airborne = false;
    for (let frame = 0; frame < 100; frame++) {
      const projected = player.x + Math.sign(player.vx) * player.vx ** 2 / 2400;
      const horizontal = airborne ? projected < targetX - 4 ? 1 : projected > targetX + 4 ? -1 : 0 : direction;
      tick(horizontal);
      airborne ||= !player.onGround;
      if (airborne && player.onGround) {
        if (Math.abs(player.y + 34 - y) < 1) return;
        throw new Error(`drop at edge ${edge} landed ${(player.y + 34).toFixed(1)}, x=${player.x.toFixed(1)} instead of ${y}`);
      }
    }
    throw new Error(`drop stalled at edge ${edge}, x=${player.x.toFixed(1)} y=${(player.y + 34).toFixed(1)}`);
  }
  return { scene, player, run, tick, walk, jump, drop };
}

function toMiddle(route: ReturnType<typeof pilot>): void {
  const { player, tick, walk, jump } = route;
  for (let i = 0; i < 17; i++) tick(1);
  expect(player.x).toBeLessThan(155);
  jump(1020, 260);
  walk(385); jump(960, 385); jump(900, 385);
  walk(500);
  for (const y of [840, 780, 720, 660]) jump(y, 500);
}

function climbRight(route: ReturnType<typeof pilot>): void {
  toMiddle(route);
  const { walk, jump } = route;
  walk(400);
  for (const y of [600, 540, 480, 420, 360, 300, 240, 180]) jump(y, 400);
}

function jumpToReturn(route: ReturnType<typeof pilot>): void {
  // Stay airborne over the bounded arch and land on the outer return bough.
  route.walk(510);
  route.jump(240, 650);
  expect(route.player.platformId).toBe('timber-return-240');
  expect(route.scene.session.results.size).toBe(0);
}

it('reaches the lookout through the right fork with ordinary input and no spring', () => {
  const route = pilot();
  const { scene, tick } = route;
  climbRight(route);
  expect(scene.screenState).toBe('playing');
  for (let i = 0; i < 80 && scene.screenState === 'playing'; i++) tick(1);
  expect(scene.screenState).toBe('finish');
});

it.each([8, 30])('squashes all three slimes from their own boughs with a %i-frame jump', heldFrames => {
  const { walk, jump, run, player, scene, tick } = pilot();
  function squash(id: string, approach: number): void {
    const slime = TREETOP_TIMBERS.entities.find(entity => entity.id === id)!;
    const state = entityState(run, id)!;
    walk(approach);
    expect(player.y + 34).toBe(slime.y);
    expect(state.squashed).toBeFalsy();
    // Hold the direction from takeoff to contact without steering in midair.
    const direction = Math.sign(slime.x - player.x);
    for (let frame = 0; frame < 60 && !state.squashed; frame++) {
      tick(direction, frame === 0, frame < heldFrames);
      if (player.onGround) break;
    }
    expect(state.squashed, id).toBe(true);
    expect(player.vy).toBeLessThan(0);
    for (let frame = 0; frame < 60 && !player.onGround; frame++) tick();
    expect(player.onGround).toBe(true);
    expect(player.y + 34).toBe(slime.y);
    expect(run.health).toBe(MAX_HEALTH);
  }

  walk(270); jump(1020, 270);
  walk(385); jump(960, 385); jump(900, 385);
  squash('timber-slime-1', 300);
  walk(340); jump(840, 340); jump(780, 340);
  walk(430); jump(720, 440); jump(660, 440);
  walk(400); jump(600, 400); jump(540, 400);
  squash('timber-slime-2', 400);
  walk(400); jump(480, 400); jump(420, 400);
  squash('timber-slime-3', 365);
  walk(400);
  for (const y of [360, 300, 240, 180]) jump(y, 400);
  for (let i = 0; i < 80 && scene.screenState === 'playing'; i++) tick(1);
  expect(scene.screenState).toBe('finish');
});

it('keeps the lower finish-X crossing inert and gives a standing, short-held jump a broad landing', () => {
  const lower = pilot();
  lower.walk(600);
  expect(lower.scene.screenState).toBe('playing');
  expect(lower.player.y + 34).toBe(1080);
  const route = pilot();
  route.walk(270); route.jump(1020, 270);
  route.walk(385);
  expect(Math.abs(route.player.vx)).toBeLessThan(20);
  route.jump(960, 385, 8);
  expect(route.player.y + 34).toBe(960);
  expect(route.scene.screenState).toBe('playing');
});

it('takes the outer descent before finishing with all gems, stars and hearts', () => {
  const route = pilot();
  const { scene, player, tick, walk, jump, drop, run } = route;
  toMiddle(route);
  // Take the right-hand gems on the way up. Save the spring for the second climb.
  walk(400); jump(600, 400); walk(360); walk(425);
  jump(540, 400); jump(480, 400); walk(300); walk(400);
  for (const y of [420, 360, 300, 240, 180]) jump(y, 400);
  jumpToReturn(route);
  drop(570, -1, 300, 540);
  drop(660, 1, 360, 690);
  drop(580, -1, 420, 540);
  walk(300);
  walk(510);
  expect(run.checkpointId).toBe('timber-checkpoint-canopy');
  drop(620, 1, 480, 650);
  drop(580, -1, 540, 540);
  drop(660, 1, 600, 690);
  drop(580, -1, 660, 540);
  walk(425);
  expect(run.checkpointId).toBe('timber-checkpoint-middle');
  walk(570);
  drop(620, 1, 720, 650);
  drop(580, -1, 780, 540);
  drop(660, 1, 840, 690);
  drop(470, -1, 900, 440);
  walk(270);
  walk(510);
  expect(run.checkpointId).toBe('timber-checkpoint-fork');
  drop(620, 1, 960, 650);
  drop(620, -1, 1020, 580);
  for (let i = 0; i < 100 && player.y + 34 < 1080; i++) tick(-1);
  expect(player.y + 34).toBe(1080);
  walk(220);
  expect(scene.specialTotal).toBe(0);
  expect(run.health).toBe(MAX_HEALTH);
  expect(scene.session.results.has('timbers')).toBe(false);
  // Revisit the side branches, including the low catch past the first slime.
  walk(270); jump(1020, 270);
  walk(255); jump(960, 175); walk(115);
  expect(scene.specialTotal).toBe(1);
  drop(210, 1, 1020, 270);
  walk(410); jump(960, 410); walk(500); jump(900, 500); walk(540);
  walk(300); jump(900, 200); walk(220); jump(840, 140);
  drop(160, 1, 900, 215);
  walk(350); jump(840, 350); jump(780, 350); walk(320); walk(550);
  walk(440); jump(720, 440); walk(490); jump(660, 490);
  walk(425);
  expect(run.checkpointId).toBe('timber-checkpoint-middle');
  // Collect the catch gem past the balcony and bounce again after the star is gone.
  walk(80);
  expect(scene.specialTotal).toBe(2);
  walk(365); walk(175); walk(205);
  jump(480, 205); jump(420, 205); jump(420, 300);
  walk(500);
  expect(run.checkpointId).toBe('timber-checkpoint-canopy');
  walk(400);
  for (const y of [360, 300]) jump(y, 400);
  walk(245); jump(300, 150); walk(110);
  expect(scene.specialTotal).toBe(3);
  drop(200, 1, 360, 230); jump(300, 280);
  walk(400); jump(240, 400); walk(440); jump(180, 440);
  for (let i = 0; i < 80 && scene.screenState === 'playing'; i++) tick(1);
  expect(scene.screenState).toBe('finish');
  expect(scene.specialTotal).toBe(3);
  expect(run.collectedGems.size).toBe(run.gemTotal);
  expect(run.health).toBe(MAX_HEALTH);
  expect(scene.session.results.has('timbers')).toBe(true);
});

it('catches a wrong-end return walk-off on the next visible outer bough', () => {
  const route = pilot();
  climbRight(route);
  jumpToReturn(route);
  route.drop(740, 1, 300, 780);
  expect(route.player.y + 34).toBe(300);
  route.drop(700, -1, 360, 680);
  expect(route.player.y + 34).toBe(360);
});

it('climbs the left fork and visits the low and upper side stars with local catches', () => {
  const route = pilot();
  const { scene, player, tick, walk, jump, drop } = route;
  for (let i = 0; i < 17; i++) tick(1);
  jump(1020, 260);
  walk(255); jump(960, 175); walk(115);
  expect(scene.specialTotal).toBe(1);
  drop(210, 1, 1020, 270);
  walk(385); jump(960, 385); jump(900, 385);
  walk(340); jump(840, 340); jump(780, 340);
  walk(430); jump(720, 440); jump(660, 440);
  walk(400);
  for (const y of [600, 540, 480, 420, 360, 300]) jump(y, 400);
  walk(245); jump(300, 150); walk(110);
  expect(scene.specialTotal).toBe(2);
  drop(200, 1, 360, 230);
  jump(300, 280);
  expect(player.x).toBeGreaterThan(225);
  walk(400); jump(240, 400); jump(180, 400);
  for (let i = 0; i < 80 && scene.screenState === 'playing'; i++) tick(1);
  expect(scene.screenState).toBe('finish');
});

it('cheers once over the balcony and puts the boots down before the same landing with motion reduced', () => {
  function shortcut(reducedMotion: boolean) {
    vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion }));
    const cues: string[] = [];
    const route = pilot(effect => cues.push(effect), 'Race');
    const { scene, player, run, tick } = route;
    const { feedback, camera, race } = scene as unknown as { feedback: Feedback; camera: Camera; race: RaceAttempt };
    toMiddle(route);
    cues.length = 0;
    let posing = false, sequences = 0, bootsReady = false;
    const poses = new Set<number>();
    for (let frame = 0; frame < 120 && player.platformId !== 'timber-spring-reward'; frame++) {
      tick(-1);
      const pose = feedback.springFrame(manifest, player, camera.position.y, reducedMotion);
      if (pose !== undefined) {
        if (!posing) sequences++;
        poses.add(pose);
      } else if (posing && !player.onGround && player.vy > 0) bootsReady = true;
      posing = pose !== undefined;
    }
    expect(player.platformId).toBe('timber-spring-reward');
    expect(sequences).toBe(reducedMotion ? 0 : 1);
    if (!reducedMotion) {
      expect(poses.size).toBeGreaterThan(1);
      expect(manifest.animations.celebrate.frames.some(id => poses.has(id))).toBe(true);
      expect(bootsReady).toBe(true);
      // Between samples the ghost holds the cheer, unless motion is now reduced.
      const trace = race.recorder.trace!;
      const apex = trace.find(sample => sample.springPose === 'cheer')!;
      const replay = ghostAt(trace, apex.seconds + 1 / 60)!;
      const ctx = textContext();
      const draw = vi.fn();
      ctx.drawImage = draw;
      const art = { manifest, atlas: {} as HTMLImageElement };
      drawGhost(ctx, art, replay, camera.position);
      drawGhost(ctx, art, replay, camera.position, true);
      const cheers = manifest.animations.celebrate.frames.map(id => manifest.frames[id]);
      const drawn = draw.mock.calls.map(([, x, y]) => cheers.some(frame => frame.x === x && frame.y === y));
      expect(drawn).toEqual([true, false]);
    }
    expect(cues.filter(cue => ['spring', 'sweep', 'star'].includes(cue))).toEqual(['spring', 'sweep', 'star']);
    return { player, camera: camera.position, time: run.seconds, gems: run.collectedGems, stars: run.collectedSpecials };
  }
  try { expect(shortcut(true)).toEqual(shortcut(false)); }
  finally { vi.unstubAllGlobals(); }
});

it('retries the shortcut without Jump after running off the balcony and after missing it', () => {
  const route = pilot();
  const { scene, player, tick, walk, run } = route;
  toMiddle(route);
  function runLeftToBalcony(releaseOnLaunch = false): void {
    expect(player.platformId).toBe('timber-middle');
    for (let frame = 0; frame < 120 && player.platformId !== 'timber-spring-reward'; frame++) {
      tick(releaseOnLaunch && !player.onGround ? 0 : -1);
    }
    expect(player.platformId).toBe('timber-spring-reward');
    expect(scene.specialTotal).toBe(1);
    expect(run.health).toBe(MAX_HEALTH);
  }
  runLeftToBalcony();
  expect(run.collectedGems).toContain('timber-gem-023');
  expect(run.collectedGems).toContain('timber-gem-024');
  walk(60);
  expect(player.y + 34).toBe(600);
  // Drop back onto the spring, then steer into the gap between the two
  // landings. The middle bough should offer an immediate, harmless retry.
  walk(285);
  for (let frame = 0; frame < 30 && player.vy >= 0; frame++) tick();
  expect(player.vy).toBeLessThan(0);
  walk(315);
  for (let frame = 0; frame < 60 && !player.onGround; frame++) tick();
  expect(player.platformId).toBe('timber-middle');
  expect(run.health).toBe(MAX_HEALTH);
  walk(365);
  runLeftToBalcony(true);
});

function visitTreehouse(route: ReturnType<typeof pilot>): void {
  const { scene, tick, walk, jump } = route;
  toMiddle(route);
  walk(425); walk(185);
  jump(480, 155);
  expect(scene.inTreehouse).toBe(false);
  for (let i = 0; i < 60 && !scene.inTreehouse; i++) tick(-1);
  expect(scene.treehouseRoom).toBe('bell');
  tick();
}

it('rings a tune, turns back from the lookout and takes the old exit to continue the climb', () => {
  const notes: number[] = [];
  const route = pilot((effect, pitch = 0) => { if (effect === 'bell') notes.push(pitch); });
  const { scene, tick, walk, jump, player, run } = route;
  visitTreehouse(route);
  const progress = () => ({
    checkpoint: run.checkpointId, hearts: run.health, gems: [...run.collectedGems],
    stars: scene.specialTotal, time: run.seconds,
  });
  const before = progress();
  expect(before).toMatchObject({ checkpoint: 'timber-checkpoint-middle', stars: 1, hearts: MAX_HEALTH });
  for (let i = 0; i < 90 && !notes.length; i++) tick(-1);
  for (let i = 0; i < 60; i++) tick();
  expect(notes).toHaveLength(1);
  tick(0, true, true);
  for (let i = 0; i < 60; i++) tick(0, false, true);
  expect(notes).toHaveLength(2);
  expect(notes[1]).not.toBe(notes[0]);

  // Holding across either doorway must not commit to the next one.
  for (let i = 0; i < 180; i++) tick(-1);
  expect(scene.treehouseRoom).toBe('lookout');
  for (let i = 0; i < 150; i++) tick(1);
  expect(scene.treehouseRoom).toBe('bell');
  tick();
  for (let i = 0; i < 120 && scene.inTreehouse; i++) tick(1);
  expect(scene.inTreehouse).toBe(false);
  expect(player.onGround).toBe(true);
  expect(player.platformId).toBe('timber-spring');
  expect(progress()).toEqual(before);
  for (let i = 0; i < 60; i++) tick(1);
  expect(player.x).toBe(PORCH.returnX);
  tick();
  walk(205); jump(420, 205);
  expect(player.platformId).toBe('timber-canopy');
});

it('waits through the slide in Race, lands safely even holding Left, and can ride again', () => {
  const route = pilot(undefined, 'Race');
  const { scene, tick, player, run } = route;
  visitTreehouse(route);
  const before = scene.competitiveScore;
  expect(before).toMatchObject({ stars: 1, finished: false });
  const time = run.seconds;
  function startRide(): void {
    for (let i = 0; i < 180 && scene.treehouseRoom === 'bell'; i++) tick(-1);
    expect(scene.treehouseRoom).toBe('lookout');
    tick();
    for (let i = 0; i < 120 && scene.treehouseRoom === 'lookout'; i++) tick(-1);
    expect(scene.treehouseRoom).toBe('slide');
  }
  startRide();
  for (let i = 0; i < 40; i++) tick(-1);
  expect(scene.treehouseRoom).toBe('slide');
  for (let i = 0; i < 90 && scene.inTreehouse; i++) tick(-1, i === 0, true);
  expect(scene.inTreehouse).toBe(false);
  expect(run.seconds).toBe(time);
  expect(scene.competitiveScore).toEqual(before);
  expect(run).toMatchObject({ checkpointId: 'timber-checkpoint-middle', health: MAX_HEALTH });
  for (let i = 0; i < 90; i++) tick(-1, false, true);
  expect(run.seconds).toBeGreaterThan(time);
  expect(scene.inTreehouse).toBe(false);
  expect(player).toMatchObject({ x: PORCH.returnX, vx: 0, onGround: true, platformId: PORCH.support });
  tick();
  for (let i = 0; i < 60 && !scene.inTreehouse; i++) tick(-1);
  expect(scene.treehouseRoom).toBe('bell');
  tick();
  startRide();
  scene.restartTrail();
  expect(scene.inTreehouse).toBe(false);
  expect(scene.playerX).toBe(TREETOP_TIMBERS.start.x);
  expect(scene.competitiveScore?.total).toBe(0);
});

it('accepts a running jump, an immediate exit and another visit, then resets on leaving the trail', () => {
  const route = pilot();
  const { scene, tick, walk, player } = route;
  toMiddle(route);
  walk(425);
  for (let i = 0; i < 120 && player.platformId !== 'timber-spring-reward'; i++) tick(-1);
  tick(-1, true, true);
  for (let i = 0; i < 60 && !scene.inTreehouse; i++) tick(-1, false, true);
  expect(scene.inTreehouse).toBe(true);
  for (let i = 0; i < 30 && scene.inTreehouse; i++) tick(1);
  expect(scene.inTreehouse).toBe(false);
  for (let i = 0; i < 60 && !scene.inTreehouse; i++) tick(-1);
  expect(scene.inTreehouse).toBe(true);
  for (let i = 0; i < 150; i++) tick(-1);
  expect(scene.treehouseRoom).toBe('bell');
  tick();
  for (let i = 0; i < 150 && scene.treehouseRoom === 'bell'; i++) tick(-1);
  expect(scene.treehouseRoom).toBe('lookout');
  scene.returnToTrails();
  scene.startSelected();
  expect(scene.inTreehouse).toBe(false);
  expect(scene.specialTotal).toBe(0);
  expect(scene.playerX).toBe(TREETOP_TIMBERS.start.x);
});

it('rings only once on an early leap and lets Henry walk all the way back out', () => {
  const visit = new TreehouseVisit();
  const cadence = [0.016, 0.032, 0.012, 0.008];
  let frame = 0;
  const move = (horizontal: number, jumpPressed = false, jumpHeld = false) =>
    visit.step(cadence[frame++ % cadence.length], { horizontal, jumpPressed, jumpHeld });
  while (frame < 60 && visit.player.x > CUSHION_X + 70) move(-1);
  // Jump from the floor before reaching the cushion, then brake over it.
  expect(move(-1, true, true)).toBe('jump');
  for (let i = 0; i < 90; i++) move(visit.player.x > CUSHION_X + 20 ? -1 : 0, false, true);
  expect(visit.rings).toBe(1);
  expect(visit.player.onGround).toBe(true);
  for (let i = 0; i < 60 && visit.player.x > CUSHION_X - 65; i++) move(-1);
  expect(visit.player.x).toBeLessThan(CUSHION_X);
  let exited = false;
  for (let i = 0; i < 150 && !exited; i++) exited = move(1) === 'exit';
  expect(exited).toBe(true);
  expect(visit.rings).toBe(1);
});
