import { afterEach, expect, it, vi } from 'vitest';
import { CompletionCelebration, celebrationJump, celebrationSparkles } from '../src/game/celebration';
import { AdventureScene } from '../src/game/adventure-scene';
import { SimulationClock } from '../src/core/clock';
import { LEVELS } from '../src/world/levels';
import manifest from '../public/assets/henry/manifest.json';
import type { HenryManifest } from '../src/art/henry';
import type { Player } from '../src/game/movement';
import type { RunState } from '../src/game/interactions';

const neutral = { horizontal: 0, jumpHeld: false, jumpPressed: false, pausePressed: false, mutePressed: false };
const audio = { unlock: async () => {}, setMuted() {}, setSuspended() {}, startMusic: vi.fn(), play: vi.fn(), stop() {}, dispose() {} };
const worlds = Object.fromEntries(LEVELS.map(level => [level.atlas, {} as never]));
const rumble = { play: vi.fn(), stop: vi.fn(), setGameplay() {}, setSuspended() {}, setEnabled() {} };
const stickers = Object.fromEntries(LEVELS.map(level => [level.id, {} as HTMLImageElement]));
const make = () => new AdventureScene({} as never, { manifest, atlas: {} } as never, worlds, audio, LEVELS[0],
  {} as never, rumble as never, stickers);
type Live = { celebration: CompletionCelebration; player: Player; run: RunState };
const finish = (scene: AdventureScene, index = 0) => {
  (scene as unknown as Live).player.x = LEVELS[index].finish.x;
  (scene as unknown as Live).player.y = LEVELS[index].finish.y - 34;
  scene.update(1 / 60, neutral);
};
afterEach(() => vi.unstubAllGlobals());

it('plays all eight poses once in 1.2 seconds and holds victory indefinitely', () => {
  const celebration = new CompletionCelebration();
  const seen: number[] = [];
  for (let i = 0; i < 8; i++) { celebration.seconds = i * 0.15 + 0.001; seen.push(celebration.frame(manifest as HenryManifest, false)); }
  expect(seen).toEqual([16, 17, 18, 19, 20, 21, 22, 23]);
  celebration.update(1000);
  expect(celebration.frame(manifest as HenryManifest, false)).toBe(23);
  expect(celebrationJump(0)).toBe(0); expect(celebrationJump(0.525)).toBe(-8);
  expect(celebrationJump(0.75)).toBe(0);
  expect(celebrationSparkles(0.3)).toEqual([]);
  expect(celebrationSparkles(0.6)).toHaveLength(5);
  expect(celebrationSparkles(2)).toEqual([]);
});

it('reduced motion immediately holds victory and fixed sparkles', () => {
  const celebration = new CompletionCelebration();
  for (const time of [0, 0.3, 0.6, 1.2, 30]) {
    celebration.seconds = time;
    expect(celebration.frame(manifest as HenryManifest, true)).toBe(23);
    expect(celebrationJump(time, true)).toBe(0);
    expect(celebrationSparkles(time, true)).toEqual(celebrationSparkles(0, true));
  }
});

it('shows each matching sticker, cheers on replay and fills one book without duplicate awards', () => {
  const scene = make();
  const live = scene as unknown as Live;
  scene.startSelected();
  LEVELS.forEach((level, index) => {
    expect(live.celebration.seconds).toBe(0);
    finish(scene, index);
    const first = finishRecording(scene);
    expect(first.images.some(draw => draw.image === stickers[level.id])).toBe(true);
    expect(first.text).toContain('Sticker earned!');
    expect(scene.stickerAnnouncement).toContain('Sticker earned!');
    const simulationTime = live.run.seconds;
    scene.update(0.6, { ...neutral, jumpHeld: true, horizontal: 1 });
    expect(live.celebration.seconds).toBe(0.6);
    expect(scene.screenState).toBe('finish');
    scene.update(2, neutral);
    expect(live.run.seconds).toBe(simulationTime);
    expect(finishRecording(scene).text).not.toContain('Sticker earned!');

    scene.activateFinish('Again');
    expect(scene.stickerAnnouncement).toBe('');
    finish(scene, index);
    expect(live.celebration.seconds).toBe(0);
    const replay = finishRecording(scene);
    expect(replay.images.some(draw => draw.image === stickers[level.id])).toBe(true);
    expect(replay.text).not.toContain('Sticker earned!');
    expect(scene.stickerAnnouncement).toBe('');
    expect(scene.session.results.size).toBe(index + 1);
    scene.confirmSelection();
  });
  expect(scene.screenState).toBe('map');
  expect(scene.menuTargets.find(target => target.label === 'Stickers')?.description).toContain('6 of 6');
  scene.handleMenuInput({ ...neutral, stickersPressed: true });
  expect(scene.stickerBook.description).toContain('6/6 stickers');
});

it('pause/focus clock suspension freezes finish time without a catch-up jump', () => {
  const scene = make(); scene.startSelected(); finish(scene);
  const clock = new SimulationClock(); const update = (seconds: number) => scene.update(seconds, neutral);
  clock.advance(0, update); clock.advance(100, update);
  const before = (scene as unknown as Live).celebration.seconds;
  clock.setPaused(true); clock.advance(10000, update);
  expect((scene as unknown as Live).celebration.seconds).toBe(before);
  clock.setPaused(false); clock.advance(20000, update);
  expect((scene as unknown as Live).celebration.seconds).toBe(before);
  clock.advance(20017, update);
  expect((scene as unknown as Live).celebration.seconds).toBeCloseTo(before + 1 / 60);
});

/** Records every image destination and live text on the finish screen. */
function finishRecording(scene: AdventureScene) {
  const images: { image: unknown; rect: number[] }[] = [], text: string[] = [];
  const state: Record<string, unknown> = { fillStyle: '#000', font: '10px monospace' };
  const ctx = new Proxy(state, { get: (target, key) => {
    if (key === 'drawImage') return (image: unknown, ...args: number[]) => images.push({ image, rect: args.slice(-4) });
    if (key === 'measureText') return (value: string) => ({ width: value.length * 6 });
    if (key === 'fillText') return (value: string) => text.push(value);
    return Reflect.get(target, key) ?? (() => {});
  }, set: (target, key, value) => Reflect.set(target, key, value) }) as unknown as CanvasRenderingContext2D;
  (scene as unknown as { drawFinish(ctx: CanvasRenderingContext2D): void }).drawFinish(ctx);
  return { images, text };
}

it('requires a fresh confirmation after Play and leaves the trail clock stopped on both menus', () => {
  const scene = make(); const live = scene as unknown as Live;
  expect(scene.screenState).toBe('title');
  expect(scene.menuTargets.map(target => target.label)).toEqual(['Play', 'Stickers', 'Settings']);
  expect(scene.menuTargets.find(target => target.selected)?.label).toBe('Play');
  scene.update(500, neutral);
  expect(scene.screenState).toBe('title');
  scene.update(1 / 60, { ...neutral, jumpPressed: true, jumpHeld: true });
  scene.update(1, { ...neutral, jumpHeld: true });
  expect(scene.screenState).toBe('map');
  expect(scene.playMode).toBe('Explore');
  expect(scene.selectedLevelName).toBe(LEVELS[0].name);
  expect(live.run.seconds).toBe(0);
  scene.update(1 / 60, neutral);
  scene.update(1 / 60, { ...neutral, jumpPressed: true });
  expect(scene.screenState).toBe('playing');
  expect(scene.competitiveScore).toBeUndefined();
});

it('shows double-size Henry alongside the results and the prize card', () => {
  const scene = make(); scene.startSelected(); finish(scene);
  const { images, text } = finishRecording(scene);
  const henry = (scene as unknown as { henry: { atlas: unknown } }).henry.atlas;
  const cheer = images.filter(draw => draw.image === henry);
  expect(cheer).toHaveLength(1);
  const [, , width, height] = cheer[0].rect;
  expect(width).toBe(2 * manifest.frames[0].width);
  expect(height).toBe(2 * manifest.frames[0].height);
  expect(text).toEqual(expect.arrayContaining(['Trail complete!', 'Sticker earned!', 'Next trail']));
});
