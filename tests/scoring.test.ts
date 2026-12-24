import { expect, it } from 'vitest';
import { activateCheckpoint, collectGem, collectSpecial, createRun, damagePlayer, recoverFromFall, stepEntities, tickRun } from '../src/game/interactions';
import { createPlayer } from '../src/game/movement';
import { formatRunTime, scoreRun } from '../src/game/scoring';
import { PLAINS_LEVEL } from '../src/world/level';
import { LEVELS } from '../src/world/levels';

it.each(['fall', 'lost hearts'])('keeps each pickup and stomp worth points exactly once after recovery from %s', recovery => {
  const level = PLAINS_LEVEL;
  const run = createRun(level);
  const player = createPlayer(level.start.x, level);
  const gem = level.entities.find(entity => entity.kind === 'gem')!;
  const star = level.entities.find(entity => entity.kind === 'special')!;
  const slime = level.entities.find(entity => entity.kind === 'slime')!;
  const score = () => scoreRun(level.id, run, false);
  const stomp = () => {
    Object.assign(player, { x: slime.x, y: slime.y - 53, vy: 200, onGround: false });
    stepEntities(run, level, player, 1 / 60, [], { x: slime.x, y: slime.y - 56 });
  };
  collectGem(run, gem.id, []);
  expect(score().total).toBe(100);
  collectSpecial(run, star.id, []);
  expect(score().total).toBe(1100);
  stomp();
  expect(score()).toMatchObject({ gems: 1, stars: 1, slimes: 1, total: 1300, timeBonus: 0 });

  activateCheckpoint(run, level.checkpoints[0].id, []);
  if (recovery === 'fall') recoverFromFall(run, player, [], level);
  else {
    run.health = 1;
    damagePlayer(run, player, 1, [], level);
  }
  expect(player.x).toBe(level.checkpoints[0].x);
  expect(score().total).toBe(1300);
  expect(collectGem(run, gem.id, [])).toBe(false);
  expect(collectSpecial(run, star.id, [])).toBe(false);
  stomp();
  expect(score().total).toBe(1300);
});

it('uses completed simulation tenths for both the clock and the finish bonus, down to zero', () => {
  const run = createRun(PLAINS_LEVEL);
  collectGem(run, PLAINS_LEVEL.entities.find(entity => entity.kind === 'gem')!.id, []);
  const finish = () => scoreRun(PLAINS_LEVEL.id, run, true);
  for (let frame = 0; frame < 6; frame++) tickRun(run, 1 / 60);
  expect(finish()).toMatchObject({ elapsedTenths: 1, timeBonus: 1199, total: 1299 });
  run.seconds = 119.99;
  expect(formatRunTime(finish().elapsedTenths)).toBe('1:59.9');
  expect(finish().timeBonus).toBe(1);
  run.seconds = 120;
  expect(formatRunTime(finish().elapsedTenths)).toBe('2:00.0');
  expect(finish().timeBonus).toBe(0);
  run.seconds = 3600;
  expect(finish()).toMatchObject({ timeBonus: 0, total: 100 });
});

it('offers a trail-specific bonus on every route, only at the finish', () => {
  const bonuses = LEVELS.map(level => {
    const run = createRun(level);
    run.seconds = 30;
    expect(scoreRun(level.id, run, false).total).toBe(0);
    const result = scoreRun(level.id, run, true);
    expect(result.total).toBeGreaterThan(0);
    return result.timeBonus;
  });
  expect(new Set(bonuses).size).toBeGreaterThan(1);
});
