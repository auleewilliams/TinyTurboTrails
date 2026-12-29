import { expect, it, vi } from 'vitest';
import { loadStickers } from '../src/art/stickers';
import { LEVELS } from '../src/world/levels';

const requested: string[] = [];
const sizes = new Map<string, [number, number]>();
const failures = new Set<string>();
vi.mock('../src/art/henry', () => ({ loadImage: async (url: string) => {
  requested.push(url);
  const name = url.split('/').at(-1)!;
  if (failures.has(name)) throw new Error(`Could not load ${url}`);
  const [naturalWidth, naturalHeight] = sizes.get(name) ?? [56, 56];
  return { name, naturalWidth, naturalHeight };
} }));

const stickerFiles = LEVELS.map(level => `${level.id}-sticker.png`);

it('requires every trail sticker with its native size, without a partial fallback', async () => {
  requested.length = 0;
  const loaded = await loadStickers();
  expect(requested.map(url => url.split('/').at(-1))).toEqual(stickerFiles);
  expect(requested.every(url => url.endsWith(`assets/spelling/${url.split('/').at(-1)}`))).toBe(true);
  expect(Object.keys(loaded)).toEqual(LEVELS.map(level => level.id));
  for (const level of LEVELS) expect(loaded[level.id]).toMatchObject({ name: `${level.id}-sticker.png` });
  const name = stickerFiles[0];
  failures.add(name);
  await expect(loadStickers()).rejects.toThrow(name);
  failures.delete(name);
  sizes.set(name, [56, 55]);
  await expect(loadStickers()).rejects.toThrow('Invalid sticker dimensions');
  sizes.delete(name);
  await expect(loadStickers()).resolves.toBeDefined();
});
