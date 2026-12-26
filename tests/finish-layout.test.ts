import { expect, it } from 'vitest';
import { finishChoices } from '../src/game/reward-result';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../src/core/viewport';
import { createRun, startNewRun } from '../src/game/interactions';
import { LEVELS } from '../src/world/levels';

it.each([
  { race: false, last: false, canBuild: true },
  { race: true, last: false, canBuild: true },
  { race: true, last: true, canBuild: false },
])('keeps results actions distinct with a single large default (%o)', ({ race, last, canBuild }) => {
  const choices = finishChoices(race, last, canBuild);
  const primary = choices[0];
  expect(primary.label).toBe(last ? 'Map' : 'Next trail');
  expect(choices.filter(action => action.label === 'Map')).toHaveLength(1);
  expect(primary.height).toBeGreaterThan(choices.find(action => action.label === 'Again')!.height);
  choices.forEach((choice, i) => {
    expect(choice.x).toBeGreaterThanOrEqual(0);
    expect(choice.y).toBeGreaterThanOrEqual(0);
    expect(choice.x + choice.width).toBeLessThanOrEqual(LOGICAL_WIDTH);
    expect(choice.y + choice.height).toBeLessThanOrEqual(LOGICAL_HEIGHT);
    for (const other of choices.slice(i + 1)) {
      expect(choice.x + choice.width <= other.x || other.x + other.width <= choice.x ||
        choice.y + choice.height <= other.y || other.y + other.height <= choice.y).toBe(true);
    }
  });
});

it('restores the gem total from the trail data when restarting', () => {
  const level = LEVELS[0];
  const run = createRun(level);
  run.gemTotal = 0;
  startNewRun(run, level);
  expect(run.gemTotal).toBe(level.entities.filter(entity => entity.kind === 'gem').length);
});
