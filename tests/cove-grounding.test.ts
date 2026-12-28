import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { createRequire } from 'node:module';
const { decodePng } = createRequire(import.meta.url)('../scripts/spelling-stickers.mjs') as {
  decodePng(bytes: Uint8Array): { width: number; height: number; data: Uint8Array };
};
import { SANDY_COVE } from '../src/world/sandy-cove';
import { surfaceAt, surfaceY } from '../src/game/movement';
import { drawAsset } from '../src/world/renderer';
import { CASTLE_SETTLED_SECONDS, drawSandcastle } from '../src/world/sandcastle';
import type { WorldAssets, WorldAsset } from '../src/world/assets';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url));
const manifest = JSON.parse(read('public/assets/cove/manifest.json').toString());
const atlas = decodePng(read('public/assets/cove/environment.png'));
const castle = decodePng(read('public/assets/cove/sandcastle.png'));

/** Broad opaque base, not the lowest stray pixel. Restrict to the bottom six rows,
 * then take the lowest row with >=12 opaque columns and >=half the widest base row. */
function base(sheet: typeof atlas, sx: number, sy: number, sw: number, sh: number) {
  const rows = Array.from({ length: sh }, (_, y) => ({ y, xs: Array.from({ length: sw }, (_, x) => x)
    .filter(x => sheet.data[((sy + y) * sheet.width + sx + x) * 4 + 3] >= 128) }));
  const bottom = [...rows].reverse().find(r => r.xs.length)!.y, band = rows.slice(Math.max(0, bottom - 5), bottom + 1);
  const width = Math.max(...band.map(r => r.xs.length));
  return [...band].reverse().find(r => r.xs.length >= 12 && r.xs.length >= width / 2)!;
}
function renderedBase(asset: string, x: number, y: number, scale = 1) {
  const calls: number[][] = [];
  const ctx = { drawImage(_image: unknown, ...args: number[]) { calls.push(args); } } as unknown as CanvasRenderingContext2D;
  const sheet = asset === 'sandcastle' ? castle : atlas;
  if (asset === 'sandcastle') drawSandcastle(ctx, sheet as unknown as HTMLImageElement, 0, y, CASTLE_SETTLED_SECONDS, false);
  else drawAsset(ctx, { atlas, manifest } as unknown as WorldAssets, asset as WorldAsset, 0, y, scale);
  const [sx, sy, sw, sh, dx, dy, dw, dh] = calls[0];
  const row = base(sheet, sx, sy, sw, sh);
  return { row, edge: dy + (row.y + 1) * dh / sh, xs: row.xs.map(column => x + dx + (column + .5) * dw / sw) };
}

it('grounds palms, stones and the headland castle on dry flat banks', () => {
  const decorations = SANDY_COVE.entities.filter(e => e.kind === 'decoration');
  for (const e of decorations) {
    const contact = renderedBase(e.asset, e.x, e.y), surface = surfaceAt(SANDY_COVE, e.x);
    expect(contact.row.xs.length, e.id).toBeGreaterThanOrEqual(12);
    expect(surface.y1, `${e.id} flat surface`).toBe(surface.y2);
    expect(surface.material, e.id).not.toBe('water');
    expect(Math.min(...contact.xs) - surface.x1, `${e.id} left join margin`).toBeGreaterThanOrEqual(8);
    expect(surface.x2 - Math.max(...contact.xs), `${e.id} right join margin`).toBeGreaterThanOrEqual(8);
    for (const x of contact.xs) expect(contact.edge, `${e.id} opaque base at ${x}`).toBe(surfaceY(SANDY_COVE, x));
    for (const gem of SANDY_COVE.entities.filter(item => item.kind === 'gem')) expect(Math.abs(e.x - gem.x), `${e.id} clear of ${gem.id}`).toBeGreaterThanOrEqual(24);
    expect(e.x < 950 || e.x > 1140, `${e.id} outside hollow interaction/underpass`).toBe(true);
  }
});

it('uses actual broad opaque bases for Cove contact anchors, retaining already grounded spring and finish', () => {
  for (const asset of ['stone', 'tree', 'checkpoint', 'spring', 'finish-arch']) {
    const contact = renderedBase(asset, 100, 200, asset === 'finish-arch' ? 2 : 1);
    expect(contact.edge, `${asset} broad base contact`).toBe(200);
  }
  const hm = JSON.parse(read('public/assets/henry/manifest.json').toString()), henry = decodePng(read(`public/assets/henry/${hm.image}`));
  for (const index of [...hm.animations.idle.frames, ...hm.animations.run.frames]) {
    const frame = hm.frames[index];
    const feet = Array.from({ length: 48 }, (_, x) => x).filter(x => henry.data[((frame.y + hm.anchor.y - 1) * henry.width + frame.x + x) * 4 + 3] >= 128);
    expect(feet.length, `Henry grounded frame ${index}`).toBeGreaterThanOrEqual(4);
  }
  const kit = JSON.parse(read('public/assets/cove/terrain-kit/manifest.json').toString()), image = decodePng(read('public/assets/cove/terrain-kit/atlas.png'));
  for (const [name, p] of Object.entries(kit.platforms) as [string, { x: number; y: number; width: number }][]) {
    for (let x = 0; x < p.width; x++) expect(image.data[(p.y * image.width + p.x + x) * 4 + 3], `${name} visible collision top`).toBe(255);
  }
});
