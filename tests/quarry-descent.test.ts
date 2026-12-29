import { QUARRY_B_DETOUR, QUARRY_DESCENT, QUARRY_RETURN, QUARRY_STARS, type QuarryWaypoint } from './quarry-route';
import { expect, it } from 'vitest';
import { AdventureScene } from '../src/game/adventure-scene';
import { SilentAudio } from '../src/core/audio';
import { createPlayer, DEFAULT_MOVEMENT, type Player } from '../src/game/movement';
import type { PlayMode } from '../src/game/overworld';
import { textContext } from './text-context';
import { recoverFromFall, type RunState } from '../src/game/interactions';
import { LEVELS, QUARRY_RUN } from '../src/world/levels';
import { hasFixedSupport, validateLevel } from '../src/world/level';
import { platformBodiesAt, platformSpeed } from '../src/game/platforms';

it('authors four fixed Quarry levels, a continuous floor, three alternating vertical lifts and optional rewards', () => {
  expect(QUARRY_RUN.progressAxis).toBe('y');
  expect(QUARRY_RUN.start.y).toBe(140);
  expect(QUARRY_RUN.finish).toMatchObject({ y: 980, supportOnly: true });
  expect(QUARRY_RUN.checkpoints.map(p => p.y)).toEqual([420, 700, 980]);
  expect(QUARRY_RUN.surfaces).toEqual([{ x1: 0, x2: QUARRY_RUN.width, y1: 980, y2: 980 }]);
  expect(QUARRY_RUN.entities.filter(p => p.kind === 'gem')).toHaveLength(37);
  expect(QUARRY_RUN.entities.filter(p => p.kind === 'special')).toHaveLength(3);
  const lifts = QUARRY_RUN.platforms!.filter(p => platformSpeed(p) > 0);
  expect(lifts.map(p => p.id)).toEqual(['quarry-lift-a', 'quarry-lift-b', 'quarry-lift-c']);
  expect(lifts.map(p => [p.from.y, p.to.y])).toEqual([[140, 420], [420, 700], [700, 980]]);
  for (const lift of lifts) { expect(lift.width).toBe(96); expect(lift.pause).toBe(1.5); expect(lift.from.x).toBe(lift.to.x); }
  expect(lifts[1].from.x).toBeGreaterThan(lifts[0].from.x);
  expect(lifts[2].from.x).toBe(lifts[0].from.x);
  for (const point of [QUARRY_RUN.start, ...QUARRY_RUN.checkpoints, QUARRY_RUN.finish]) expect(hasFixedSupport(QUARRY_RUN, point)).toBe(true);
  expect(() => validateLevel(QUARRY_RUN)).not.toThrow();
});

const neutral = { horizontal: 0, jumpPressed: false, jumpHeld: false, pausePressed: false, mutePressed: false };
function createScene(mode: PlayMode = 'Explore') {
  const scene = new AdventureScene({} as never, {} as never, Object.fromEntries(LEVELS.map(l => [l.atlas, {} as never])), new SilentAudio(), QUARRY_RUN);
  scene.startSelected(mode);
  return { scene, live: scene as unknown as {
    player: Player; run: RunState; events: { type: string }[]; platforms: ReturnType<typeof platformBodiesAt>;
  } };
}
function drive(scene: AdventureScene, route: QuarryWaypoint[]) {
  const live = scene as unknown as { player: Player; run: RunState; events: { type: string }[] };
  const supports: string[] = [];
  for (const target of route) {
    let elapsed = 0, jumped = false, reached = false;
    for (; elapsed < 900 && scene.screenState === 'playing'; elapsed++) {
      const p = live.player;
      const stop = p.x + Math.sign(p.vx) * p.vx ** 2 / 2400;
      const horizontal = stop < target.x - 3 ? 1 : stop > target.x + 3 ? -1 : 0;
      const jump = Boolean(target.jump && !jumped && p.onGround);
      if (jump) jumped = true;
      scene.update(1 / 60, { ...neutral, horizontal, jumpPressed: jump, jumpHeld: Boolean(target.jump && elapsed < 24) });
      if (p.platformId && p.platformId !== supports.at(-1)) supports.push(p.platformId);
      expect(live.events.some(e => e.type === 'recover'), target.tag).toBe(false);
      const dock = target.waitFor;
      const deck = dock && platformBodiesAt(QUARRY_RUN.platforms, live.run.seconds).find(p => p.id === dock.id)!;
      if (Math.abs(p.x - target.x) < 7 && Math.abs(p.y + 34 - target.y) < 1 && p.onGround
        && (!target.jump || elapsed > 24) && (!dock || (Math.abs(deck!.y - dock.y) < 0.1 && deck!.vy === 0))) { reached = true; break; }
    }
    expect(reached, `${target.tag}: x=${live.player.x}, feet=${live.player.y + 34}`).toBe(true);
  }
  return supports;
}

it('compares first visits against one whole Race while returns still move the recovery flag', () => {
  const { scene, live } = createScene('Race');
  const [upper, mine, floor] = QUARRY_RUN.checkpoints;
  const arrive = ({ x, y }: { x: number; y: number }, seconds: number) => {
    Object.assign(live.player, createPlayer(x, QUARRY_RUN, y));
    live.run.seconds = seconds - 1 / 60;
    scene.update(1 / 60, neutral);
  };
  const flag = (point: typeof upper, seconds: number, notice = 'Checkpoint reached!') => {
    arrive(point, seconds);
    expect(live.run.checkpointId).toBe(point.id);
    expect(scene.checkpointNotice).toBe('Checkpoint reached!');
    for (let frame = 0; frame < 54; frame++) scene.update(1 / 60, neutral);
    const text: string[] = [];
    scene.drawHud(textContext(value => text.push(value)));
    expect(text).toContain(notice);
  };
  const replay = (seconds: number) => {
    arrive(QUARRY_RUN.finish, seconds);
    expect(scene.screenState).toBe('finish');
    scene.activateFinish('Again');
    expect(scene.checkpointNotice).toBe('');
  };

  flag(upper, 5);
  flag(mine, 10);
  flag(upper, 15);
  replay(30);

  flag(upper, 4.2, '0.8s ahead');
  flag(mine, 10.5, '0.5s behind');
  flag(upper, 13);
  recoverFromFall(live.run, live.player, [], QUARRY_RUN);
  expect(live.player).toMatchObject({ x: upper.x, y: upper.y - DEFAULT_MOVEMENT.height });
  flag(floor, 20);
  replay(31);

  // The slower finish's quicker upper split and extra floor visit do not carry over.
  flag(upper, 5.08, 'Same time');
  flag(floor, 17);
  replay(25);

  // This faster reference skipped the mine, but reached the floor.
  flag(mine, 10);
  flag(floor, 16.9, '0.1s ahead');
  scene.restartTrail();
  expect(scene.checkpointNotice).toBe('');
  scene.returnToTrails();
  scene.startSelected('Explore');
  flag(floor, 12);
});

it('takes two deep drops through the miner shelf between the upper and mine flags', () => {
  const { scene, live } = createScene();
  drive(scene, QUARRY_DESCENT.slice(0, 4));
  expect(live.run.checkpointId).toBe('quarry-checkpoint-upper');
  const health = live.run.health;
  const supports = drive(scene, QUARRY_DESCENT.slice(4, 6));
  expect(supports).toEqual(['quarry-upper', 'quarry-terrace-5', 'quarry-mine']);
  expect(live.run.checkpointId).toBe('quarry-checkpoint-mine');
  expect(live.run.health).toBe(health);
});

it('can jump to the second star and back without a lift, with a safe landing for an early jump', () => {
  const { scene, live } = createScene();
  drive(scene, QUARRY_DESCENT.slice(0, 4));
  const detour = drive(scene, QUARRY_B_DETOUR);
  expect(detour).toEqual(['quarry-upper', 'quarry-b-upper-dock', 'quarry-upper']);
  expect([...live.run.collectedSpecials]).toEqual(['quarry-special-2']);
  const miss = drive(scene, [
    { x: 500, y: 420, tag: 'early takeoff' },
    { x: 614, y: 560, jump: true, tag: 'short of the dock' },
  ]);
  expect(miss).toEqual(['quarry-upper', 'quarry-terrace-5']);
  drive(scene, QUARRY_DESCENT.slice(5, 6));
  expect(live.run.checkpointId).toBe('quarry-checkpoint-mine');
  expect(scene.specialTotal).toBe(1);
});

it('descends through every broad terrace with actual inputs, without a star or lift ride', () => {
  const { scene, live } = createScene();
  const supports = drive(scene, QUARRY_DESCENT);
  expect(supports.filter(id => id.startsWith('quarry-lift-'))).toEqual([]);
  expect(scene.specialTotal).toBe(0);
  expect(live.run.checkpointId).toBe(QUARRY_RUN.checkpoints[2].id);
  for (let i = 0; i < 120 && scene.screenState === 'playing'; i++) scene.update(1 / 60, { ...neutral, horizontal: 1 });
  expect(scene.screenState).toBe('finish');
});

it('rides lifts C, B and A before the arch, then descends for three stars and a sticker', () => {
  const { scene, live } = createScene();
  const run = live.run;
  drive(scene, QUARRY_DESCENT);
  const supports = drive(scene, QUARRY_RETURN);
  expect(supports.filter(id => id.startsWith('quarry-lift-'))).toEqual(['quarry-lift-c', 'quarry-lift-b', 'quarry-lift-a']);
  expect(live.run.checkpointId).toBe(QUARRY_RUN.checkpoints[0].id);
  expect(scene.session.results.has('quarry')).toBe(false);
  expect(live.run).toBe(run);
  drive(scene, QUARRY_STARS);
  expect(scene.specialTotal).toBe(3);
  for (let i = 0; i < 120 && scene.screenState === 'playing'; i++) scene.update(1 / 60, { ...neutral, horizontal: 1 });
  expect(scene.screenState).toBe('finish');
  expect(live.run).toBe(run);
  expect(scene.session.results.get('quarry')?.stars).toBe(3);
  scene.activateFinish('Again');
  expect(scene.playerY + 34).toBe(140);
  expect(scene.specialTotal).toBe(0);
});

it('lets Henry choose both hoppers on the rim while the Race, replay and return lifts wait', () => {
  const { scene, live } = createScene('Race');
  drive(scene, QUARRY_DESCENT);
  for (let i = 0; i < 120 && scene.screenState === 'playing'; i++) scene.update(1 / 60, { ...neutral, horizontal: 1 });
  expect(scene.screenState).toBe('finish');
  scene.activateFinish('Again');
  scene.ghostEnabled = true;
  expect(scene.discoveryDescription).toContain('full hopper');
  expect(scene.menuTargets).toHaveLength(0);
  scene.handleMenuInput({ ...neutral, activityPressed: true });
  expect(scene.inStation).toBe(false);
  for (let i = 0; i < 20; i++) scene.update(1 / 60, { ...neutral, horizontal: 1 });
  expect(scene.discoveryDescription).toContain('Minecart with');
  const snapshot = () => ({
    x: scene.playerX, time: live.run.seconds, score: scene.competitiveScore, health: live.run.health,
    ghost: scene.ghostPose, lifts: live.platforms.filter(body => body.id.startsWith('quarry-lift-')).map(body => body.y),
  });
  const before = snapshot();
  expect(before.ghost?.x).toBeCloseTo(before.x);
  const advance = (frames: number) => {
    for (let i = 0; i < frames; i++) scene.update(1 / 60, neutral);
  };
  const press = (label: string) => scene.menuTargets.find(target => target.label === label)!.action();
  press('Minecart');
  expect(scene.ghostPose).toBeUndefined();
  advance(40);
  scene.handleMenuInput({ ...neutral, activityHeld: true, horizontal: 1, jumpPressed: true });
  expect(scene.stationDescription).toContain('Choose a hopper');
  scene.handleMenuInput(neutral);
  press('Tip');
  expect(scene.stationDescription).toContain('A little more');
  scene.handleMenuInput({ ...neutral, horizontal: -1 });
  advance(30);
  scene.handleMenuInput({ ...neutral, jumpPressed: true });
  advance(54);
  expect(scene.stationDescription).toContain('Star hopper filled');
  press('Another load');
  advance(40);
  scene.aimStation(310, 160);
  press('Tip');
  advance(54);
  expect(scene.stationDescription).toContain('Heart hopper filled');
  press('Exit');
  expect(snapshot()).toEqual(before);
  expect(scene.playerVelocityX).toBe(0);
  scene.update(1 / 60, { ...neutral, jumpPressed: true });
  expect(scene.ghostPose!.x).toBeGreaterThan(before.x);
  expect(scene.menuTargets).toHaveLength(0);
  expect(live.run.seconds).toBeGreaterThan(before.time);
  for (let i = 0; i < 42; i++) scene.update(1 / 60, { ...neutral, horizontal: -1 });
  expect(scene.discoveryDescription).toBe('');
  scene.restartTrail();
  expect(scene.discoveryDescription).toContain('full hopper');
});
