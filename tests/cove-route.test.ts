import { expect, it } from 'vitest';
import { SANDY_COVE } from '../src/world/sandy-cove';
import { hasFixedSupport, validateLevel } from '../src/world/level';
import { surfaceAt } from '../src/game/movement';
import { covePilot, COVE_LOWER, jumpAcrossBay, walk, jump } from './cove-pilot';

it('connects compact dunes, two island pools and the lower bay to the viewpoint without optional jumps', () => {
  expect(SANDY_COVE.width).toBeLessThanOrEqual(4400);
  expect(()=>validateLevel(SANDY_COVE)).not.toThrow();
  const route=covePilot();
  route.run(COVE_LOWER);
  expect(route.scene.screenState).toBe('finish');
  expect(route.events.filter(e=>['spring','damage','recover'].includes(e.type))).toEqual([]);
  expect(route.events.filter(e=>e.type==='checkpoint')).toHaveLength(3);
  expect(route.supports.size).toBe(0);
  expect(route.runState.health).toBe(3);
  expect(hasFixedSupport(SANDY_COVE,SANDY_COVE.start)).toBe(true);
  expect(surfaceAt(SANDY_COVE,SANDY_COVE.start.x).material).toBeUndefined();
});

it('keeps optional A above the hollow underpass and reaches every permanent pool and bay support', () => {
  const route=covePilot();
  route.run([walk(1040)]);
  expect(route.scene.education.hasLetter('cove-letter-a')).toBe(false);
  route.run([jump(1040,297)]);
  expect(route.player.platformId).toBe('cove-hollow-shelf');
  expect(route.scene.education.hasLetter('cove-letter-a')).toBe(true);
  route.run([walk(1320),walk(1690),jump(1750,283),walk(2070),walk(2210),jump(2260,285),walk(2300),jump(2395,284),walk(2800),walk(2940),jump(3020,272),walk(3060),jump(3170,260),walk(3270),jump(3390,272)]);
  expect([...route.supports]).toEqual(expect.arrayContaining(['cove-hollow-shelf','cove-pool-stone-1','cove-pool-stone-2','cove-pool-stone-3','cove-bay-ledge-1','cove-bay-ledge-2','cove-bay-ledge-3']));
  expect(route.events.filter(e=>['damage','recover','spring'].includes(e.type))).toEqual([]);
});

it('runs onto the spring with Jump released and collects three gems before landing at the castle', () => {
  const spring = SANDY_COVE.entities.find(e => e.kind === 'spring')!;
  const castle = SANDY_COVE.entities.find(e => e.kind === 'decoration' && e.asset === 'sandcastle')!;
  expect(hasFixedSupport(SANDY_COVE, spring)).toBe(true);
  const route = covePilot([0.01, 0.022, 0.016]);
  const { player, tick, events } = route;
  route.run([walk(2810)]);
  jumpAcrossBay(route);
  for (let f = 0; f < 100 && !events.some(e => e.type === 'spring'); f++) tick(1);
  expect(route.supportOrder).toEqual(['cove-bay-ledge-1', 'cove-bay-ledge-2', 'cove-bay-ledge-3']);
  expect(player.vy).toBeLessThan(0);
  const launch = events.length;
  for (let f = 0; f < 100 && !player.onGround; f++) tick(1);
  expect(events.filter(e => e.type === 'spring')).toHaveLength(1);
  expect(events.slice(launch).filter(e => e.type === 'gem')).toHaveLength(3);
  expect(player.onGround).toBe(true);
  expect(player.platformId).toBeNull();
  expect(player.y + 34).toBe(castle.y);
  expect(Math.abs(player.x - castle.x)).toBeLessThan(36);
  expect(route.scene.menuTargets.some(t => t.label === 'Build a sandcastle')).toBe(false);
});
