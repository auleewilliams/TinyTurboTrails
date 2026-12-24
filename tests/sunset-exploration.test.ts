import { expect, it } from 'vitest';
import { platformPhase } from '../src/game/platforms';
import { SUNSET_SITE } from '../src/world/levels';
import { hasFixedSupport } from '../src/world/level';
import { ALL_RETURN, MAIN_ROUTE, FIRST_CLIMB, REASCENT, sunsetPilot, walk, jump, drop, DOWN_FINAL, UP_DESCENT, BACK_FIRST, CROSS_DESCENT, FINAL_CLIMB } from './sunset-pilot';

it('keeps all 62 gem identities and places each within reach of permanent support', () => {
  const gems = SUNSET_SITE.entities.filter(entity => entity.kind === 'gem');
  expect(gems.map(gem => gem.id)).toEqual([
    ...Array.from({ length: 56 }, (_, index) => `site-gem-${String(index + 1).padStart(3, '0')}`),
    ...Array.from({ length: 6 }, (_, index) => `site-bonus-${String(index + 1).padStart(3, '0')}`),
  ]);
  for (const gem of gems) {
    const reachable = [16, 18].some(rise => hasFixedSupport(SUNSET_SITE, { x: gem.x, y: gem.y + rise }));
    expect(reachable, gem.id).toBe(true);
  }
});

it('earns the quiet yard gems on foot and preserves them through the real return', () => {
  const route = sunsetPilot(); route.run(MAIN_ROUTE);
  for (const id of ['site-gem-030', 'site-gem-031', 'site-gem-032', 'site-gem-033']) expect(route.runState.collectedGems.has(id), id).toBe(true);
  const earned = new Set(route.runState.collectedGems);
  route.scene.activateFinish('Build your word');
  route.scene.menuTargets.find(target => target.label === 'Find more letters')!.action();
  route.run(ALL_RETURN);
  route.run([walk(400), walk(350)]);
  route.run(REASCENT);
  for (const id of earned) expect(route.runState.collectedGems.has(id), id).toBe(true);
  expect(route.scene.screenState).toBe('finish');
});

type Route = ReturnType<typeof sunsetPilot>;

function runningJump(route: Route, takeoff: number, hold: number, direction: 1 | -1 = 1): void {
  for (let frame = 0; frame < 120 && (takeoff - route.player.x) * direction > 0; frame++) route.tick(direction);
  expect(route.player.onGround).toBe(true);
  let elapsed = 0;
  do {
    elapsed += route.tick(direction, elapsed === 0, elapsed < hold);
  } while (!route.player.onGround && elapsed < 1);
  expect(route.player.onGround).toBe(true);
}

function rideCrane(route: Route): void {
  const ferry = SUNSET_SITE.platforms!.find(p => p.id === 'site-crane-ferry')!;
  const waitForDock = (progress: number) => {
    for (let frame = 0; frame < 360; frame++) {
      if (platformPhase(ferry, route.runState.seconds).progress === progress) return;
      route.tick();
    }
    throw new Error('Crane never reached its dock');
  };
  waitForDock(0);
  route.run([walk(ferry.from.x + ferry.width / 2)]);
  expect(route.player.platformId).toBe(ferry.id);
  waitForDock(1);
  expect(route.player.platformId).toBe(ferry.id);
  expect(route.scene.specialTotal).toBe(1);
}

it('returns for BEAM, stomps all three slimes and collects all 62 gems and three stars in one run', () => {
  const route = sunsetPilot(); route.run(MAIN_ROUTE);
  route.scene.activateFinish('Build your word');
  route.scene.menuTargets.find(target => target.label === 'Find more letters')!.action();
  expect(route.scene.specialTotal).toBe(0);
  route.run([walk(3110), walk(2930), ...DOWN_FINAL.slice(0, 1), walk(2840), ...DOWN_FINAL.slice(1),
    ...UP_DESCENT.slice(0, 2), walk(2060), ...UP_DESCENT.slice(2),
    // Run off the B ledge, bounce on the first slime and land at the bonus gem.
    ...BACK_FIRST, walk(580), walk(460), jump(400, 440), walk(350),
    walk(275), jump(275, 380), jump(300, 320), walk(430)]);
  rideCrane(route);
  runningJump(route, 774, 0.15);
  expect(route.player.platformId).toBe('site-high-span');
  runningJump(route, 1088, 0.25);
  expect(route.player.platformId).toBe('site-high-runout');
  runningJump(route, 1390, 0.18);
  expect(route.player.platformId).toBe('site-high-runout');
  route.run([walk(1880),
    // Turn back past E for the mirrored drop, then explore the catch below.
    drop(1900, 1, 1940, 440), walk(1670), drop(1620, -1, 1570, 560), walk(1840),
    jump(1840, 500), walk(2030), ...CROSS_DESCENT.slice(5),
    ...FINAL_CLIMB.slice(0, 7), walk(2870), walk(2690), jump(2690, 380), walk(2600),
    drop(2560, -1, 2520, 440), walk(2540), jump(2590, 380), walk(2690), jump(2720, 320),
    walk(2810), jump(2810, 260), walk(2890), jump(2820, 200), walk(2840), jump(2850, 140), { kind: 'finish' }]);
  expect(route.scene.screenState).toBe('finish');
  expect(route.scene.education.letterCount).toBe(4);
  expect(route.scene.specialTotal).toBe(3);
  expect(route.events.filter(event => event.type === 'squash').map(event => event.entityId))
    .toEqual(['site-slime-1', 'site-slime-2', 'site-slime-3']);
  expect(route.events.filter(event => ['damage', 'recover'].includes(event.type))).toEqual([]);
  const missing = SUNSET_SITE.entities.filter(entity => entity.kind === 'gem' && !route.runState.collectedGems.has(entity.id));
  expect(missing.map(entity => [entity.id, entity.x, entity.y + 18])).toEqual([]);
});

it('lets Henry turn back for a short stomp after bumping the high slime', () => {
  const route = sunsetPilot([0.016, 0.032, 0.024]);
  const rejoin = SUNSET_SITE.entities.find(entity => entity.id === 'site-gem-020')!;
  route.run([...FIRST_CLIMB.slice(0, -2), walk(rejoin.x), jump(rejoin.x, 320)]);
  expect(route.runState.health).toBe(3);
  route.run([walk(1390), walk(1660)]);
  expect(route.runState.health).toBe(2);
  runningJump(route, 1630, 0.08, -1);
  expect(route.events).toContainEqual({ type: 'squash', entityId: 'site-slime-2' });
  expect(route.player.platformId).toBe('site-high-runout');
  expect(route.runState.health).toBe(2);
  expect(route.events.some(event => event.type === 'recover')).toBe(false);
});

it.each([
  ['site-far-dock', 'site-high-span'],
  ['site-high-span', 'site-high-runout'],
])('catches an early jump from %s and lets Henry retry from the same beam', (from, to) => {
  const route = sunsetPilot([0.016, 0.032, 0.024]);
  const beam = SUNSET_SITE.platforms!.find(p => p.id === from)!;
  const edge = beam.from.x + beam.width;
  route.run([...FIRST_CLIMB.slice(0, -2), walk(edge - 96), jump(edge - 96, beam.from.y)]);
  expect(route.player.platformId).toBe(from);
  runningJump(route, edge - 60, 0.05);
  expect(route.player.platformId).toBe('site-crane-catch');
  const missedAt = route.runState.seconds;
  // Turn around on landing and jump back up without stopping for a run-up.
  for (let frame = 0; frame < 70 && route.player.x > edge; frame++) route.tick(-1);
  route.run([jump(edge - 65, beam.from.y)]);
  expect(route.player.platformId).toBe(from);
  expect(route.runState.seconds - missedAt).toBeLessThan(2);
  runningJump(route, edge - 20, 0.2);
  expect(route.player.platformId).toBe(to);
  expect(route.events.filter(event => ['damage', 'recover'].includes(event.type))).toEqual([]);
});
