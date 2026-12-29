import { textContext } from './text-context';
import { expect, it } from 'vitest';
import { AdventureScene } from '../src/game/adventure-scene';
import { SilentAudio } from '../src/core/audio';
import { LEVELS, TREETOP_TIMBERS } from '../src/world/levels';

const neutral = { horizontal: 0, jumpHeld: false, jumpPressed: false, pausePressed: false, mutePressed: false };
function openMap(index: number) {
  const scene = new AdventureScene({} as never, {} as never,
    Object.fromEntries(LEVELS.map(level => [level.atlas, {} as never])), new SilentAudio(), LEVELS[index]);
  scene.confirmSelection();
  return scene;
}

it('browses all six stickers without changing the map and plays the chosen trail in the current mode', () => {
  const scene = openMap(LEVELS.indexOf(TREETOP_TIMBERS));
  scene.moveSelection(0, 1);
  scene.handleMenuInput({ ...neutral, stickersPressed: true });
  expect(scene.menuTargets.filter(target => target.pressed !== undefined)).toHaveLength(6);
  expect(scene.stickerBook.description).toContain('Treetop Timbers');
  scene.handleMenuInput({ ...neutral, jumpPressed: true, jumpHeld: true });
  expect(scene.stickerBook.open).toBe(true);
  scene.handleMenuInput(neutral);
  scene.handleMenuInput({ ...neutral, horizontal: 1, source: 'controller' });
  expect(scene.stickerBook.description).toContain('Sunset Site');
  expect(scene.selectedLevelName).toBe(TREETOP_TIMBERS.name);
  scene.handleMenuInput({ ...neutral, source: 'controller', jumpPressed: true });
  expect(scene.stickerBook.open).toBe(false);
  expect(scene.screenState).toBe('playing');
  expect(scene.playMode).toBe('Race');
  expect(scene.selectedLevelName).toBe('SUNSET SITE');
  expect(scene.competitiveScore?.total).toBe(0);
});

it('can go back to the title from the book and start Explore straight from a sticker', () => {
  const scene = new AdventureScene({} as never, {} as never,
    Object.fromEntries(LEVELS.map(level => [level.atlas, {} as never])), new SilentAudio(), LEVELS[0]);
  const press = (label: string) => scene.menuTargets.find(target => target.label === label)!.action();
  press('Stickers'); press('Back');
  expect(scene.screenState).toBe('title');
  press('Stickers'); press('Sandy Cove');
  expect(scene.menuTargets.find(target => target.selected)?.label).toBe('Play this trail');
  scene.confirmSelection();
  expect(scene.screenState).toBe('playing');
  expect(scene.selectedLevelName).toBe('SANDY COVE');
  expect(scene.playMode).toBe('Explore');
});

it('the book shows the selected trail’s progress, and Back leaves the original map selection intact', () => {
  const scene = openMap(0);
  scene.session.mark(LEVELS[0], 12, 2);
  scene.session.mark(LEVELS[0], 7, 1);
  scene.menuTargets.find(target => target.label === 'Stickers')!.action();
  expect(scene.stickerBook.description).toContain('1/6 stickers');
  expect(scene.stickerBook.description).toContain('Sticker in book');
  const texts: string[] = [];
  scene.stickerBook.draw(textContext(value => texts.push(value)));
  expect(texts).toEqual(expect.arrayContaining(['Plains', '1 of 6', 'Best', '12/' + LEVELS[0].entities.filter(e => e.kind === 'gem').length]));
  scene.menuTargets.find(target => target.label === 'Treetop Timbers')!.action();
  expect(scene.stickerBook.description).toContain('Ready to explore');
  scene.menuTargets.find(target => target.label === 'Back')!.action();
  expect(scene.selectedLevelName).toBe(LEVELS[0].name);
  expect(scene.screenState).toBe('map');
});
