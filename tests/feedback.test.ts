import { expect, it, vi } from 'vitest';
import { Feedback, MAX_EFFECTS } from '../src/game/feedback';
import manifest from '../public/assets/henry/manifest.json';
import { HudPresentation, TRAIL_RIBBON, areaName, drawTrailRibbon, trailPosition } from '../src/game/hud';
import { FROST_RIDGE, LEVELS } from '../src/world/levels';
import { PLAINS_LEVEL } from '../src/world/level';
import { activateCheckpoint, createRun, recoverFromFall, stepEntities, type RunEvent } from '../src/game/interactions';
import { createPlayer, DEFAULT_MOVEMENT, simulatePlayer, surfaceY } from '../src/game/movement';
import { scoreRun } from '../src/game/scoring';
import { frostPilot, travel } from './frost-pilot';

it('consumes one gem/checkpoint/spring event per contact and expires bounded effects', () => {
  const feedback = new Feedback();
  const run = createRun(PLAINS_LEVEL);
  const gem = PLAINS_LEVEL.entities.find((entity) => entity.kind === 'gem')!;
  const player = createPlayer(gem.x, PLAINS_LEVEL);
  player.y = gem.y - 34;
  for (let index = 0; index < 10; index++) {
    const events: Parameters<Feedback['consume']>[0][number][] = [];
    stepEntities(run, PLAINS_LEVEL, player, 1 / 60, events);
    feedback.consume(events, PLAINS_LEVEL);
  }
  expect(feedback.effects.filter((effect) => effect.kind === 'gem')).toHaveLength(1);
  feedback.consume([{ type: 'checkpoint', entityId: PLAINS_LEVEL.checkpoints[0].id }], PLAINS_LEVEL);
  expect(feedback.checkpointSeconds).toBe(2);
  for (let index = 0; index < 100; index++) feedback.add('landing', index, 180);
  expect(feedback.effects).toHaveLength(MAX_EFFECTS);
  feedback.tick(1);
  expect(feedback.effects).toHaveLength(0);
  expect(feedback.checkpointSeconds).toBe(1);
  feedback.clear();
  expect(feedback.checkpointSeconds).toBe(0);
});

it('compresses and releases only the launched spring, with a motion-free alternative', () => {
  const feedback = new Feedback();
  feedback.add('spring', 100, 180, 'spring');
  expect(feedback.springScale('spring', false)).toBeLessThan(1);
  expect(feedback.springScale('other', false)).toBe(1);
  expect(feedback.springScale('spring', true)).toBe(1);
  feedback.tick(0.15);
  expect(feedback.springScale('spring', false)).toBeGreaterThan(1);
  feedback.tick(0.2);
  expect(feedback.springScale('spring', false)).toBe(1);
});

it('leaves low spring bounces and ordinary jumps alone and cancels a trick on interruption', () => {
  const spring = PLAINS_LEVEL.entities.find(entity => entity.kind === 'spring')!;
  function firstTrick(useSpring: boolean, held: boolean) {
    const feedback = new Feedback(), player = createPlayer(spring.x, PLAINS_LEVEL);
    const run = createRun(PLAINS_LEVEL);
    const pose = () => feedback.springFrame(manifest, player, 0, false);
    for (let frame = 0; frame < 60; frame++) {
      const previousVelocityY = player.vy;
      const events: RunEvent[] = [];
      simulatePlayer(player, { horizontal: 0, jumpPressed: !useSpring && frame === 0, jumpHeld: held }, PLAINS_LEVEL, 1 / 60);
      if (useSpring && frame === 0) stepEntities(run, PLAINS_LEVEL, player, 1 / 60, events);
      feedback.consume(events, PLAINS_LEVEL, undefined, { player, previousVelocityY });
      if (pose() !== undefined) return { feedback, player, pose };
      if (player.onGround) break;
    }
  }
  expect(firstTrick(false, true)).toBeUndefined();
  expect(firstTrick(true, false)).toBeUndefined();
  const { feedback, player, pose } = firstTrick(true, true)!;
  expect(feedback.springFrame(manifest, player, player.y, false)).toBeUndefined();
  feedback.clear();
  expect(pose()).toBeUndefined();

  const interruptions: RunEvent[][] = [[], [{ type: 'squash', entityId: 'slime-003' }], [{ type: 'damage' }], [{ type: 'recover' }]];
  for (const events of interruptions) {
    const { feedback, player, pose } = firstTrick(true, true)!;
    // An early landing has no entity event. Walking off again must not revive the pose.
    const next = events.length ? player : { ...player, onGround: true, vy: 0 };
    feedback.consume(events, PLAINS_LEVEL, undefined, { player: next, previousVelocityY: player.vy });
    expect(pose()).toBeUndefined();
  }
});

const neutral = { horizontal: 0, jumpPressed: false, jumpHeld: false, pausePressed: false, mutePressed: false };
it('teaches movement then jump briefly, switches device text, and clears learned hints', () => {
  const hud = new HudPresentation();
  hud.update(1 / 60, neutral, PLAINS_LEVEL, 50);
  expect(hud.hint).toBe('Move');
  hud.update(1 / 60, { ...neutral, horizontal: 1, source: 'controller' }, PLAINS_LEVEL, 52);
  expect(hud).toMatchObject({ hint: 'Jump', source: 'controller' });
  hud.update(1 / 60, { ...neutral, horizontal: 1, source: 'keyboard' }, PLAINS_LEVEL, 55);
  expect(hud).toMatchObject({ hint: 'Jump', source: 'keyboard' });
  hud.update(1 / 60, neutral, PLAINS_LEVEL, 55, true);
  expect(hud.hint).toBe('');
  hud.update(1 / 60, { ...neutral, jumpPressed: true }, PLAINS_LEVEL, 55);
  expect(hud.hint).toBe('');
  const idle = new HudPresentation();
  for (let index = 0; index < 300; index++) idle.update(1 / 60, neutral, PLAINS_LEVEL, 50);
  expect(idle.hint).toBe('');
  for (let index = 0; index < 300; index++) idle.update(1 / 60, neutral, PLAINS_LEVEL, 50);
  expect(idle.hint).toBe('');
});

it.each(LEVELS)('names every $name area without internal identifiers and expires location text', (level) => {
  const hud = new HudPresentation();
  if (level.id === 'cove') {
    for(const section of level.sections!) {
      hud.update(1/60,neutral,level,section.x,false,surfaceY(level,section.x));
      expect(hud.location).toBe(section.name);
      expect(hud.location).not.toMatch(/checkpoint|-/);
      hud.update(3,neutral,level,section.x,false,surfaceY(level,section.x));
      expect(hud.locationSeconds).toBe(0);
    }
    return;
  }
  if (level.id === 'frost') {
    const areas = [[1, 'FIRST SLIDE'], [701, 'FIR CLIMB'], [1401, 'ICE BOWL'],
      [2801, 'HIGH LEDGES'], [3451, 'UPPER GLIDE'], [4201, 'SNOWY SUMMIT']] as const;
    for (const [x, name] of areas) {
      hud.update(1 / 60, neutral, level, x, false, surfaceY(level, x));
      expect(hud.location).toBe(name);
      expect(hud.location).not.toMatch(/checkpoint|-/);
      hud.update(3, neutral, level, x, false, surfaceY(level, x));
      expect(hud.locationSeconds).toBe(0);
    }
    return;
  }
  level.checkpoints.forEach((checkpoint, index) => {
    const name = areaName(level, index);
    expect(name).not.toBe(level.name);
    expect(name).not.toMatch(/checkpoint|-/);
    hud.update(1 / 60, neutral, level, checkpoint.x - 100, false, checkpoint.y);
    expect(hud.location).toBe(name);
    hud.update(3, neutral, level, checkpoint.x - 100, false, checkpoint.y);
    expect(hud.locationSeconds).toBe(0);
  });
});

it('keeps simulation untouched when presenting events and clears every pending effect', () => {
  const feedback = new Feedback();
  const run = createRun(PLAINS_LEVEL);
  const before = structuredClone(run);
  feedback.consume([
    { type: 'gem', entityId: 'gem-001' }, { type: 'spring', entityId: 'spring-001' },
    { type: 'checkpoint', entityId: PLAINS_LEVEL.checkpoints[0].id },
  ], PLAINS_LEVEL);
  expect(feedback.effects.map((effect) => effect.kind)).toEqual(['gem', 'spring', 'checkpoint']);
  expect(run).toEqual(before);
  feedback.clear();
  expect(feedback.effects).toEqual([]);
  expect(feedback.checkpointSeconds).toBe(0);
});

it.each(LEVELS.filter(level => level.progressAxis !== 'y'))('maps $name progress from the real start to the exact finish trigger', level => {
  expect(trailPosition(level, level.start.x - 100)).toBe(0);
  expect(trailPosition(level, level.start.x)).toBe(0);
  expect(trailPosition(level, (level.start.x + level.finish.x) / 2)).toBe(0.5);
  expect(trailPosition(level, level.finish.x - 0.01)).toBeLessThan(1);
  expect(trailPosition(level, level.finish.x)).toBe(1);
  expect(trailPosition(level, level.finish.x + 100)).toBe(1);
  const progress = new HudPresentation().progress(level, level.start.x);
  expect(progress.checkpoints.map(point => point.id)).toEqual(level.checkpoints.map(point => point.id));
  progress.checkpoints.forEach((point, index) => {
    expect(point.position).toBe(trailPosition(level, level.checkpoints[index].x));
    expect(point.activated).toBe(false);
  });
});

it.each(LEVELS)('fills only activated $name checkpoints and preserves them through backtracking and recovery', level => {
  const hud = new HudPresentation();
  const run = createRun(level);
  const player = createPlayer(level.start.x, level);
  const checkpoint = level.checkpoints[1];
  const events: RunEvent[] = [];
  // A position beyond a checkpoint is not proof that Henry touched its flag.
  expect(hud.progress(level, level.finish.x).checkpoints.every(point => !point.activated)).toBe(true);
  activateCheckpoint(run, checkpoint.id, events);
  const before = structuredClone(run);
  hud.consume(events);
  hud.consume(events); // repeated activation cannot create another tick
  expect(run).toEqual(before);
  expect(hud.progress(level, level.start.x).checkpoints.filter(point => point.activated).map(point => point.id)).toEqual([checkpoint.id]);
  recoverFromFall(run, player, events, level);
  hud.consume(events);
  const recovered = hud.progress(level, player.x);
  expect(recovered.position).toBe(trailPosition(level, checkpoint.x));
  expect(recovered.checkpoints.filter(point => point.activated).map(point => point.id)).toEqual([checkpoint.id]);
  // Returning to an earlier flag changes recovery but must not erase the later fill.
  const earlierEvents: RunEvent[] = [];
  activateCheckpoint(run, level.checkpoints[0].id, earlierEvents);
  hud.consume(earlierEvents);
  recoverFromFall(run, player, earlierEvents, level);
  hud.consume(earlierEvents);
  expect(hud.progress(level, player.x).checkpoints.filter(point => point.activated).map(point => point.id))
    .toEqual([level.checkpoints[0].id, checkpoint.id]);
  expect(hud.progress(level, player.x).position).toBe(trailPosition(level, level.checkpoints[0].x));
  // Replay, map selection and next all construct a new presentation with the new run.
  const fresh = new HudPresentation().progress(level, level.start.x);
  expect(fresh.position).toBe(0);
  expect(fresh.checkpoints.every(point => !point.activated)).toBe(true);
});

function hudDrawing(): { ctx: CanvasRenderingContext2D; rects: number[][]; texts: string[] } {
  const rects: number[][] = [];
  const texts: string[] = [];
  const ctx = {
    save() {}, restore() {}, strokeRect() {}, strokeText() {},
    fillRect: (...rect: number[]) => rects.push(rect),
    fillText: (text: string) => texts.push(text),
    measureText: (text: string) => ({ width: text.length * 6 }),
  } as unknown as CanvasRenderingContext2D;
  return { ctx, rects, texts };
}

function trailMarks(feedback: Feedback, x: number, y: number): number[][] {
  const { ctx, rects } = hudDrawing();
  feedback.trail.draw(ctx, { x: x - 200, y: y - 150 });
  return rects;
}

it('draws only fast descents in either direction, then fades or clears the last strokes', () => {
  const feedback = new Feedback();
  const camera = { x: 900, y: 0 };
  const run = (x: number, vx: number, onGround = true) => {
    const player = { ...createPlayer(x, PLAINS_LEVEL), vx, onGround };
    feedback.trail.step(1 / 60, PLAINS_LEVEL, { x: x - vx / 60, vx }, player, { ...camera }, false);
    return trailMarks(feedback, player.x, player.y);
  };
  expect(run(1140, 65)).toHaveLength(0);
  expect(run(1140, -210)).toHaveLength(0);
  const downhill = run(1140, 210);
  expect(downhill.length).toBeGreaterThan(0);
  expect(downhill.every(([x]) => x < 200)).toBe(true);
  expect(run(1140, 210, false).length).toBeGreaterThan(0);
  for (let i = 0; i < 12; i++) run(1140, 210, false);
  expect(run(1140, 210, false)).toHaveLength(0);
  const reverse = run(920, -210);
  expect(reverse.length).toBeGreaterThan(0);
  expect(reverse.every(([x]) => x > 200)).toBe(true);
  feedback.consume([{ type: 'recover' }], PLAINS_LEVEL);
  expect(run(920, 0)).toHaveLength(0);
  run(920, -210);
  camera.x -= 150;
  expect(run(920, -210)).toHaveLength(0);
  run(920, -210);
  feedback.clear();
  expect(run(920, 0)).toHaveLength(0);
});

it('fans snow behind the moving boots on ice, with a larger puff when braking', () => {
  const slide = (vx: number, previousSpeed: number, platformId: string | null = null, onGround = true, x = 2220) => {
    const feedback = new Feedback();
    const player = { ...createPlayer(x, FROST_RIDGE), vx, facing: -1 as const, platformId, onGround };
    const camera = { x: 2000, y: 410 };
    feedback.trail.step(1 / 60, FROST_RIDGE, { x: x - vx / 60, vx: previousSpeed }, player, camera, false);
    return trailMarks(feedback, player.x, player.y + DEFAULT_MOVEMENT.height);
  };
  const gentle = slide(180, 180);
  const skid = slide(180, 190);
  expect(gentle.length).toBeGreaterThan(0);
  expect(skid.length).toBeGreaterThan(gentle.length);
  expect(skid.every(([x, y]) => x < 200 && y < 150 && y > 140)).toBe(true);
  const left = slide(-100, -100);
  expect(left.length).toBeGreaterThan(0);
  expect(left.every(([x]) => x > 200)).toBe(true);
  expect(slide(0, 0)).toHaveLength(0);
  expect(slide(210, 210, null, false)).toHaveLength(0);
  expect(slide(210, 210, 'frost-return-4')).toHaveLength(0);
  expect(slide(210, 210, null, true, 2400)).toHaveLength(0);
});

it('keeps the same ice bowl jump, shelf, clock and pickups at an irregular cadence with motion reduced', () => {
  function cross(reducedMotion: boolean) {
    vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion }));
    const route = frostPilot([0.016, 0.032, 0.024]);
    route.run([travel(2220, 1)]);
    const { feedback } = route.scene as unknown as { feedback: Feedback };
    const marks = () => trailMarks(feedback, route.player.x, route.player.y);
    expect(marks().length > 0).toBe(!reducedMotion);
    for (let i = 0; i < 15; i++) route.tick(1, i === 0, true);
    expect(marks()).toHaveLength(0);
    route.run([travel(2440, 1)]);
    expect(route.supports.has('frost-return-4')).toBe(true);
    return { landing: route.player, gems: route.runState.collectedGems, seconds: route.runState.seconds };
  }
  try { expect(cross(true)).toEqual(cross(false)); }
  finally { vi.unstubAllGlobals(); }
});

it('shows point labels at pickups and the live slime position only while scoring', () => {
  const feedback = new Feedback();
  const entities = ['gem', 'special', 'slime'].map((kind, index) => ({
    ...PLAINS_LEVEL.entities.find(entity => entity.kind === kind)!, x: 50 + index * 100, y: 120,
  }));
  const level = { ...PLAINS_LEVEL, entities };
  const run = createRun(level);
  const events: RunEvent[] = [
    { type: 'gem', entityId: entities[0].id },
    { type: 'special', entityId: entities[1].id },
    { type: 'squash', entityId: entities[2].id },
  ];
  const slime = run.entities[2];
  slime.x += 15;
  const labels = () => {
    const drawing = hudDrawing();
    feedback.draw(drawing.ctx, {} as never, { x: 0, y: 0 }, true);
    return drawing.texts;
  };
  feedback.consume(events, level);
  expect(labels()).toEqual(['+1', '+1 STAR']);
  feedback.clear();
  feedback.consume(events, level, run);
  expect(feedback.effects.at(-1)).toMatchObject({ kind: 'squash', x: slime.x, y: slime.y });
  expect(labels()).toEqual(['+100', '+1000', '+200']);
});

it('shows points and tenths in the Competitive ribbon and marks the first finish as final', () => {
  const run = createRun(PLAINS_LEVEL);
  run.seconds = 65.5;
  const progress = new HudPresentation().progress(PLAINS_LEVEL, PLAINS_LEVEL.start.x);
  const render = (finished: boolean) => {
    const drawing = hudDrawing();
    drawTrailRibbon(drawing.ctx, progress, { score: scoreRun(PLAINS_LEVEL.id, run, finished) });
    return drawing.texts;
  };
  expect(render(false)).toEqual(['1:05.5', '0']);
  expect(render(true)).toEqual(['1:05.5', 'Final 545']);
});

it('keeps Henry short of the finish flag until the finish threshold, including pixel rounding', () => {
  for (const [x, expected] of [[PLAINS_LEVEL.finish.x - 0.01, TRAIL_RIBBON.finishX - 1], [PLAINS_LEVEL.finish.x, TRAIL_RIBBON.finishX]]) {
    const drawing = hudDrawing();
    drawTrailRibbon(drawing.ctx, new HudPresentation().progress(PLAINS_LEVEL, x));
    const pointer = drawing.rects.at(-1)!;
    expect(pointer[0]).toBe(expected);
  }
});
