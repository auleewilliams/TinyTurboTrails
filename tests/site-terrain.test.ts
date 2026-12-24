import { afterEach, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { SUNSET_SITE } from '../src/world/sunset-site';
import { platformBodiesAt } from '../src/game/platforms';
import { drawPlatforms, drawPlatformPath } from '../src/world/renderer';
import type { WorldAssets } from '../src/world/assets';
import { drawSitePlatform, loadSiteTerrain, validateSiteLayout, validateSiteTerrain, type SiteTerrainManifest, type SiteTerrainAssets } from '../src/world/site-terrain';

const manifest = JSON.parse(readFileSync(new URL('../public/assets/site/steel-v1/manifest.json', import.meta.url), 'utf8')) as SiteTerrainManifest;
afterEach(() => vi.unstubAllGlobals());

function fixture(): SiteTerrainAssets {
  const runs = new Map<string, { run: SiteTerrainManifest['runs'][number]; image: HTMLImageElement }>();
  for (const run of manifest.runs) {
    const image = { src: run.image } as HTMLImageElement;
    for (const id of run.supportIds) runs.set(id, { run, image });
  }
  return { manifest: structuredClone(manifest), runs, ferry: { src: 'ferry.png' } as HTMLImageElement, ground: {} as HTMLImageElement };
}

it('covers every approved fixed support exactly once and refuses missing/duplicate or foreign entries', () => {
  expect(() => validateSiteTerrain(manifest)).not.toThrow();
  for (const mutate of [
    (m: SiteTerrainManifest) => m.runs[0].supportIds.push(m.runs[0].id),
    (m: SiteTerrainManifest) => { m.runs[0].supportIds = []; },
    (m: SiteTerrainManifest) => { m.runs[0].image = '../environment.png'; },
    (m: SiteTerrainManifest) => { m.ferry.width = 97; },
    (m: SiteTerrainManifest) => { m.ground.to = 980; },
  ]) {
    const changed = structuredClone(manifest); mutate(changed);
    expect(() => validateSiteTerrain(changed)).toThrow();
  }
});

it('checks the artwork bounds against unique authored supports, including the joined crane deck', () => {
  expect(() => validateSiteLayout(fixture(), SUNSET_SITE)).not.toThrow();
  for (const kind of ['missing', 'duplicate', 'width', 'top', 'gap', 'foreign']) {
    const level = structuredClone(SUNSET_SITE), platforms = [...level.platforms!];
    const i = platforms.findIndex(p => p.id === 'site-crane-catch');
    if (kind === 'missing') platforms.splice(i, 1);
    if (kind === 'duplicate') platforms.push(platforms[i]);
    if (kind === 'width') platforms[i].width++;
    if (kind === 'top') { platforms[i].from.y++; platforms[i].to.y++; }
    if (kind === 'gap') { platforms[i].from.x++; platforms[i].to.x++; }
    if (kind === 'foreign') level.id = 'plains';
    level.platforms = platforms;
    expect(() => validateSiteLayout(fixture(), level), kind).toThrow();
  }
});

it('draws joined steel once per run and preserves moving-body position at fractional cameras', () => {
  const kit = fixture(), calls: unknown[][] = [];
  const ctx = { save() {}, restore() {}, imageSmoothingEnabled: true, drawImage(...args: unknown[]) { calls.push(args); } } as unknown as CanvasRenderingContext2D;
  const offset = { x: 105.25, y: 74.5 }, bodies = platformBodiesAt(SUNSET_SITE.platforms, 1.9);
  for (const body of bodies) drawSitePlatform(ctx, kit, SUNSET_SITE, body, offset);
  expect(calls).toHaveLength(manifest.runs.length + 1);
  const long = calls.find(args => args[7] === 1740)!;
  expect(long.slice(5)).toEqual([160 - offset.x, 380 - offset.y, 1740, 18]);
  const ferry = bodies.find(p => p.id === 'site-crane-ferry')!;
  expect(calls.find(args => args[0] === kit.ferry)?.slice(5)).toEqual([ferry.x - offset.x, ferry.y - offset.y, 96, 18]);
});

it('omits all Sunset path markers while preserving fixed and moving markers on other trails', () => {
  const marks: number[][] = [], images: unknown[][] = [];
  const ctx = {
    save() {}, restore() {}, imageSmoothingEnabled: true,
    fillRect(...args: number[]) { marks.push(args); },
    drawImage(...args: unknown[]) { images.push(args); },
  } as unknown as CanvasRenderingContext2D;
  const offset = { x: 105.25, y: 74.5 };
  drawPlatforms(ctx, SUNSET_SITE, offset, platformBodiesAt(SUNSET_SITE.platforms, 1.9), { siteTerrain: fixture() } as WorldAssets);
  expect(marks).toEqual([]);
  expect(images).toHaveLength(manifest.runs.length + 1);

  // The same fixed and moving supports still draw their full paths outside Sunset.
  for (const platform of SUNSET_SITE.platforms!) drawPlatformPath(ctx, platform, offset);
  const expected = marks.splice(0);
  expect(expected.length).toBeGreaterThan(0);
  drawPlatforms(ctx, { ...SUNSET_SITE, id: 'cove' }, offset, []);
  expect(marks).toEqual(expected);
});

it('requires every declared image and retries after a failed or wrong-sized image', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => manifest })));
  let failure = '', wrongSize = false;
  class FakeImage {
    naturalWidth = 0;
    naturalHeight = 0;
    onload = (): void => {};
    onerror = (): void => {};
    set src(url: string) {
      const name = url.split('/').at(-1)!;
      const spec = manifest.runs.find(r => r.image === name);
      this.naturalWidth = spec?.width ?? (name === 'ferry.png' ? 96 : 3120);
      this.naturalHeight = name === 'ground-full.png' ? 1064 : 18;
      if (wrongSize && name === failure) this.naturalWidth++;
      queueMicrotask(name === failure && !wrongSize ? this.onerror : this.onload);
    }
  }
  vi.stubGlobal('Image', FakeImage);
  for (const name of [...manifest.runs.map(r => r.image), 'ferry.png', 'ground-full.png']) {
    failure = name; wrongSize = false;
    await expect(loadSiteTerrain('/assets/site/', 'steel-v1/manifest.json')).rejects.toThrow('Could not load');
    wrongSize = true;
    await expect(loadSiteTerrain('/assets/site/', 'steel-v1/manifest.json')).rejects.toThrow('dimensions');
    failure = ''; wrongSize = false;
    expect((await loadSiteTerrain('/assets/site/', 'steel-v1/manifest.json'))!.runs.size).toBe(SUNSET_SITE.platforms!.length - 1);
  }
});
