import { expect, it } from 'vitest';
import { createPlayer } from '../src/game/movement';
import { createRun, stepEntities } from '../src/game/interactions';
import { hasFixedSupport } from '../src/world/level';
import { TREETOP_TIMBERS } from '../src/world/levels';

const level = TREETOP_TIMBERS;
const gems = level.entities.filter(entity => entity.kind === 'gem');
const stars = level.entities.filter(entity => entity.kind === 'special');

it('places all 33 gem identities above real root or branch support', () => {
  expect(gems).toHaveLength(33);
  expect(new Set(gems.map(gem => gem.id)).size).toBe(33);
  for (const gem of gems) {
    expect(hasFixedSupport(level, { x: gem.x, y: gem.y + 18 }), gem.id).toBe(true);
    // Local contact fixture. Whole-route input, including both forks, is in timbers-route.test.ts.
    const player = createPlayer(gem.x, level, gem.y + 18);
    const run = createRun(level);
    stepEntities(run, level, player, 1 / 60, []);
    expect(run.collectedGems.has(gem.id), gem.id).toBe(true);
  }
});

it('supports each star and catches a run off the left of its bough', () => {
  for (const star of stars) {
    const top = star.y + 25;
    expect(hasFixedSupport(level, { x: star.x, y: top })).toBe(true);
    const branch = level.platforms!.find(platform => platform.from.y === top
      && platform.from.x <= star.x && platform.from.x + platform.width >= star.x)!;
    if (branch.from.x === level.minX) continue;
    expect(level.platforms!.some(platform => platform.from.x === level.minX
      && platform.from.x + platform.width >= branch.from.x
      && platform.from.y > top && platform.from.y <= top + 60), star.id).toBe(true);
  }
});

it('separates every star silhouette and contact from all 33 gem identities', () => {
  for (const star of stars) {
    for (const gem of gems) if (Math.abs(gem.y - star.y) <= 28) {
      expect(Math.abs(gem.x - star.x), `${star.id} and ${gem.id}`).toBeGreaterThanOrEqual(45);
    }
    // Local contact fixture for the star alone; route input is tested elsewhere.
    const player = createPlayer(star.x, level, star.y);
    const run = createRun(level);
    stepEntities(run, level, player, 1 / 60, []);
    expect(run.collectedSpecials, star.id).toContain(star.id);
    expect(run.collectedGems, star.id).toEqual(new Set());
  }
});
