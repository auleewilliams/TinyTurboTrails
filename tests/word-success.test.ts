import { textContext } from './text-context';
import { expect, it } from 'vitest';
import { EducationSession, TRAIL_WORDS } from '../src/game/education';
import { EducationOverlay } from '../src/game/education-overlay';
import { AdventureScene } from '../src/game/adventure-scene';
import { SilentAudio } from '../src/core/audio';
import { LEVELS } from '../src/world/levels';

const neutral = { horizontal: 0, jumpHeld: false, jumpPressed: false, pausePressed: false, mutePressed: false };

it.each(TRAIL_WORDS)('$word completion selects only Done, replaces placement prompts and rearms held confirmation', config => {
  const session = new EducationSession(); session.selectTrail(config.id);
  config.pickups.forEach(pickup => session.collect(pickup.id));
  const overlay = new EducationOverlay(session); overlay.showAssembly(() => {});
  overlay.update(neutral);
  for (let left = 4; left > 0; left--) {
    const tiles = overlay.targets.filter(target => target.label.startsWith('Letter '));
    expect(tiles).toHaveLength(left);
    expect(new Set(tiles.map(tile => tile.label)).size).toBe(left);
    tiles[0].action();
    if (left > 1) expect(overlay.targets.at(-1)!.label).toBe('Later');
  }
  expect(overlay.targets.map(target => [target.label, target.selected])).toEqual([['Done', true]]);
  expect(overlay.title).toBe(`Completed ${config.word}`);
  expect(overlay.description).toContain(session.wordProgress);
  const text: string[] = [];
  const ctx = textContext(value => text.push(value));
  overlay.draw(ctx);
  expect(text).toContain('Word complete!'); expect(text).toContain('Done');
  for (const letter of new Set(config.word)) {
    expect(text.filter(glyph => glyph === letter)).toHaveLength([...config.word].filter(glyph => glyph === letter).length);
  }
  expect(text).toContain(`${config.word} sticker earned!`);
  expect(text).not.toContain('Pick a letter');
  expect(session.stickers).toEqual([`${config.name} ${config.word}`]);
  for (let frame = 0; frame < 12; frame++) overlay.update({ ...neutral, jumpHeld: true, jumpPressed: true });
  expect(overlay.open).toBe(true);
  overlay.update(neutral); overlay.update({ ...neutral, jumpHeld: true, jumpPressed: true });
  expect(overlay.open).toBe(false);
  overlay.showAssembly(() => {});
  expect(overlay.targets.map(target => [target.label, target.selected])).toEqual([['Done', true]]);
  overlay.update({ ...neutral, jumpHeld: true, jumpPressed: true }); expect(overlay.open).toBe(true);
  overlay.update(neutral); overlay.update({ ...neutral, jumpPressed: true }); expect(overlay.open).toBe(false);
  expect(session.stickers).toHaveLength(1); expect(session.letterCount).toBe(4);
});

it.each(LEVELS.map((level, index) => ({ level, index })))('$level.id Done returns to the same results with the onward default and frozen run', ({ level, index }) => {
  const scene = new AdventureScene({} as never, {} as never, Object.fromEntries(LEVELS.map(item => [item.atlas, {} as never])), new SilentAudio(), level);
  scene.startSelected();
  const live = scene as unknown as { player: { x: number; y: number }; run: unknown };
  live.player.x = level.finish.x; live.player.y = level.finish.y - 34; scene.update(1 / 60, neutral);
  scene.activateFinish('Build');
  const before = JSON.stringify(live.run);
  for (const pickup of scene.education.pickups) scene.education.collect(pickup.id);
  for (const tile of scene.education.pile) scene.education.place(tile.id);
  scene.update(90, { ...neutral, horizontal: 1, jumpHeld: true });
  expect(JSON.stringify(live.run)).toBe(before);
  scene.menuTargets.find(target => target.label === 'Done')!.action();
  const expected = index < LEVELS.length - 1 ? 'Next trail' : 'Map';
  expect(scene.menuTargets.find(target => target.selected)!.label).toBe(expected);
  expect(scene.selectedLevelName).toBe(level.name); expect(scene.screenState).toBe('finish');
  scene.activateFinish('Build');
  expect(scene.educationOverlay.open).toBe(false);
  expect(scene.menuTargets.map(target => target.label)).not.toContain('Build');
  scene.menuTargets.find(target => target.selected)!.action();
  expect(scene.screenState).toBe(index < LEVELS.length - 1 ? 'playing' : 'map');
  expect(scene.selectedLevelName).toBe(LEVELS[Math.min(index + 1, LEVELS.length - 1)].name);
  expect(scene.education.progressFor(level.id).wordProgress).toBe([...TRAIL_WORDS[index].word].join(' '));
  expect(scene.education.stickers).toHaveLength(1);
});
