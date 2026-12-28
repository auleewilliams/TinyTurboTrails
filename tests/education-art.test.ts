import { expect, it, vi } from 'vitest';
import { loadSpellingAssets, type SpellingAssets } from '../src/art/spelling';
import { EducationSession, TRAIL_WORDS } from '../src/game/education';
import { LEVELS } from '../src/world/levels';
import { TrailSession } from '../src/game/overworld';
import { EducationOverlay } from '../src/game/education-overlay';

const requested: string[] = [];
const sizes = new Map<string, [number, number]>();
const failures = new Set<string>();
vi.mock('../src/art/henry', () => ({ loadImage: async (url: string) => {
  requested.push(url);
  const name = url.split('/').at(-1)!;
  if (failures.has(name)) throw new Error(`Could not load ${url}`);
  const [naturalWidth, naturalHeight] = sizes.get(name) ?? (name === 'pouch.png' ? [28, 28] : name === 'tile.png' ? [42, 32] : [56, 56]);
  return { name, naturalWidth, naturalHeight };
} }));

const stickerFiles = TRAIL_WORDS.map(config => `${config.id}-sticker.png`);

it('requires every trail sticker with its native size, without a partial fallback', async () => {
  requested.length = 0;
  const loaded = await loadSpellingAssets();
  expect(requested.map(url => url.split('/').at(-1))).toEqual(['pouch.png', 'tile.png', ...stickerFiles]);
  expect(requested.every(url => url.endsWith(`assets/spelling/${url.split('/').at(-1)}`))).toBe(true);
  expect(Object.keys(loaded.stickers)).toEqual(TRAIL_WORDS.map(config => config.id));
  for (const config of TRAIL_WORDS) expect(loaded.stickers[config.id]).toMatchObject({ name: `${config.id}-sticker.png` });
  for (const name of stickerFiles) {
    failures.add(name);
    await expect(loadSpellingAssets()).rejects.toThrow(name);
    failures.delete(name);
    sizes.set(name, [56, 55]);
    await expect(loadSpellingAssets()).rejects.toThrow('Invalid spelling artwork dimensions');
    sizes.delete(name);
  }
  await expect(loadSpellingAssets()).resolves.toBeDefined();
});

const stickers = Object.fromEntries(TRAIL_WORDS.map(config => [config.id, { trail: config.id }]));
const artwork = { pouch: {}, tile: {}, stickers } as unknown as SpellingAssets;

function recordingContext() {
  const images: { image: unknown; operation: string }[] = [];
  const glyphs: string[] = [];
  const state = { globalCompositeOperation: 'source-over' };
  const stack: typeof state[] = [];
  const ctx = new Proxy(state, {
    get: (target, key) => {
      if (key === 'save') return () => stack.push({ ...target });
      if (key === 'restore') return () => Object.assign(target, stack.pop());
      if (key === 'drawImage') return (image: unknown) => images.push({ image, operation: target.globalCompositeOperation });
      if (key === 'measureText') return (value: string) => ({ width: value.length * 6 });
      if (key === 'fillText') return (text: string) => glyphs.push(text);
      return Reflect.get(target, key) ?? (() => {});
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, images, glyphs };
}

it.each(TRAIL_WORDS)('renders $word from separate glyphs and preserves independent tiles and reward rules', config => {
  const session = new EducationSession(); session.selectTrail(config.id);
  session.pickups.forEach(pickup => session.collect(pickup.id));
  const trails = new TrailSession();
  const overlay = new EducationOverlay(session, artwork, undefined, trails); overlay.showAssembly(() => {});
  const before = JSON.stringify(session);
  const mixed = recordingContext(); overlay.draw(mixed.ctx);
  expect(mixed.images.filter(call => call.image === artwork.tile)).toHaveLength(4);
  for (const letter of new Set(config.word)) {
    // One guide glyph and one independent usable tile per occurrence.
    expect(mixed.glyphs.filter(glyph => glyph === letter)).toHaveLength([...config.word].filter(glyph => glyph === letter).length * 2);
  }
  expect(JSON.stringify(session)).toBe(before);
  expect(mixed.images).toContainEqual({ image: stickers[config.id], operation: 'destination-out' });
  session.pickups.forEach(pickup => session.place(pickup.id));
  expect(trails.results.size).toBe(0);
  trails.mark(LEVELS.find(level => level.id === config.id)!, 0, 0);
  const earned = recordingContext(); overlay.draw(earned.ctx);
  expect(earned.images.filter(call => call.image === artwork.tile)).toHaveLength(4);
  expect(earned.images).toContainEqual({ image: stickers[config.id], operation: 'source-over' });
  overlay.showStickers('map', TRAIL_WORDS.indexOf(config), () => {});
  const book = recordingContext(); overlay.draw(book.ctx);
  // The left page and selected right page both reveal the earned artwork.
  expect(book.images.filter(call => call.operation === 'source-over').map(call => call.image))
    .toEqual([stickers[config.id], stickers[config.id]]);
  expect(book.images.filter(call => call.operation === 'destination-out')).toHaveLength(TRAIL_WORDS.length - 1);
  expect(trails.results.size).toBe(1);
});
