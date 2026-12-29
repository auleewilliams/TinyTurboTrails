import { afterEach, expect, it, vi } from 'vitest';
import { loadWorldAssetMap, loadWorldAssets, WORLD_ASSETS } from '../src/world/assets';
import { readFileSync } from 'node:fs';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('rejects missing or invalid production Sunset kit declarations before loading any images', async () => {
  const manifest = JSON.parse(readFileSync(new URL('../public/assets/site/manifest.json', import.meta.url), 'utf8'));
  const Image = vi.fn(); vi.stubGlobal('Image', Image);
  for (const siteTerrain of [undefined, null, '', 'other/manifest.json']) {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ ...manifest, siteTerrain }) })));
    await expect(loadWorldAssets('site')).rejects.toThrow('required Sunset steel declaration');
  }
  expect(Image).not.toHaveBeenCalled();
});

it('ships a complete grounded construction atlas for Sunset Site', () => {
  const site = JSON.parse(readFileSync(new URL('../public/assets/site/manifest.json', import.meta.url), 'utf8'));
  expect(site.image).toBe('environment.png');
  expect(site.siteTerrain).toBe('steel-v1/manifest.json');
  expect(site.cellSize).toBe(48);
  expect(Object.keys(site.assets).sort()).toEqual([...WORLD_ASSETS].sort());
  expect(Object.values(site.assets).sort((a, b) => Number(a) - Number(b))).toEqual(
    Array.from({ length: 16 }, (_, index) => index),
  );
  expect(site).not.toHaveProperty('terrainTops');
  for (const asset of ['stone', 'cave', 'tree', 'flowers', 'spring', 'slime', 'checkpoint', 'finish-arch', 'bush']) {
    expect(site.anchors[asset], asset).toEqual({ x: 24, y: 44 });
  }
});

it('loads world metadata and its atlas from the requested directory', async () => {
  const requests: string[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    requests.push(url);
    return { ok: true, json: async () => ({
      image: 'environment.png', cellSize: 48,
      assets: Object.fromEntries([
        'terrain-flat', 'terrain-left', 'terrain-right', 'terrain-ramp', 'stone', 'cave', 'tree', 'flowers',
        'gem', 'spring', 'slime', 'checkpoint', 'finish-arch', 'dust', 'hills', 'bush',
      ].map((asset, index) => [asset, index])),
    }) };
  }));
  class FakeImage {
    onload = (): void => {};
    onerror = (): void => {};
    set src(url: string) { requests.push(url); queueMicrotask(this.onload); }
  }
  vi.stubGlobal('Image', FakeImage);

  await loadWorldAssets('quarry');

  expect(requests).toEqual([
    '/assets/quarry/manifest.json',
    '/assets/quarry/environment.png',
    '/assets/trails/materials.png', '/assets/trails/backdrops.webp', '/assets/slimes/slimes.png', '/assets/gems/gems.png',
  ]);
});

it('loads each requested world atlas once', async () => {
  const requests: string[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    requests.push(url);
    if (url.endsWith('/quarry/floor-v1/manifest.json')) return { ok: true, json: async () => JSON.parse(readFileSync(new URL('../public/assets/quarry/floor-v1/manifest.json', import.meta.url), 'utf8')) };
    if (url.endsWith('/quarry/rollout-v1/manifest.json')) return { ok: true, json: async () => JSON.parse(readFileSync(new URL('../public/assets/quarry/rollout-v1/manifest.json', import.meta.url), 'utf8')) };
    if (url.endsWith('/quarry/representative-v1/manifest.json')) return { ok: true, json: async () => JSON.parse(readFileSync(new URL('../public/assets/quarry/representative-v1/manifest.json', import.meta.url), 'utf8')) };
    if (url.endsWith('/quarry/whole-ledges-v1/manifest.json')) return { ok: true, json: async () => JSON.parse(readFileSync(new URL('../public/assets/quarry/whole-ledges-v1/manifest.json', import.meta.url), 'utf8')) };
    if (url.endsWith('/terrain-kit-v1/manifest.json')) return { ok: true, json: async () => JSON.parse(readFileSync(new URL('../public/assets/timbers/terrain-kit-v1/manifest.json', import.meta.url), 'utf8')) };
    if (url.endsWith('/tree-v1/manifest.json')) return { ok: true, json: async () => JSON.parse(readFileSync(new URL('../public/assets/timbers/tree-v1/manifest.json', import.meta.url), 'utf8')) };
    return { ok: true, json: async () => ({
      image: 'environment.png', cellSize: 48,
      ...(url === '/assets/timbers/manifest.json' ? { timbersTree: 'tree-v1/manifest.json', timbersKit: 'terrain-kit-v1/manifest.json' } : {}),
      assets: Object.fromEntries([
        'terrain-flat', 'terrain-left', 'terrain-right', 'terrain-ramp', 'stone', 'cave', 'tree', 'flowers',
        'gem', 'spring', 'slime', 'checkpoint', 'finish-arch', 'dust', 'hills', 'bush',
      ].map((asset, index) => [asset, index])),
    }) };
  }));
  class FakeImage {
    naturalWidth = 576; naturalHeight = 960;
    onload = (): void => {};
    onerror = (): void => {};
    set src(url: string) {
      requests.push(url);
      if (url.includes('/quarry/floor-v1/')) { this.naturalWidth = 820; this.naturalHeight = 107; }
      if (url.includes('/quarry/rollout-v1/')) { const m = JSON.parse(readFileSync(new URL('../public/assets/quarry/rollout-v1/manifest.json', import.meta.url), 'utf8')); const p = Object.values(m.platforms).find(p => url.endsWith((p as { image: string }).image)) as { width: number; height: number }; this.naturalWidth = p.width; this.naturalHeight = p.height; }
      if (url.includes('/quarry/representative-v1/')) { const w = Number(url.match(/-(\d+)\.png/)![1]); this.naturalWidth = w; this.naturalHeight = w === 60 ? 12 : w === 96 ? 17 : 24; }
      if (url.includes('/quarry/whole-ledges-v1/')) {
        this.naturalWidth = Number(url.match(/shelf-(\d+)/)![1]); this.naturalHeight = this.naturalWidth === 400 ? 45 : this.naturalWidth === 240 ? 37 : 32;
      }
      if (url.includes('/terrain-kit-v1/')) {
        this.naturalWidth = url.endsWith('ground.png') ? 780 : Number(url.match(/branch-(\d+)/)![1]);
        this.naturalHeight = url.endsWith('ground.png') ? 100 : 17;
      }
      queueMicrotask(this.onload);
    }
  }
  vi.stubGlobal('Image', FakeImage);

  const worlds = await loadWorldAssetMap(['plains', 'timbers', 'plains']);

  expect(Object.keys(worlds)).toEqual(['plains', 'timbers']);
  expect(worlds.timbers.timbersTree).toBeDefined();
  expect(worlds.timbers.treehouse).toBeDefined();
  expect(worlds.plains.treehouse).toBeUndefined();
  expect(worlds.plains.gems).toBe(worlds.timbers.gems);
  expect(new Set(requests).size).toBe(requests.length);
  const kit = JSON.parse(readFileSync(new URL('../public/assets/timbers/terrain-kit-v1/manifest.json', import.meta.url), 'utf8'));
  expect([...requests].sort()).toEqual([
    '/assets/plains/manifest.json', '/assets/timbers/manifest.json',
    '/assets/plains/environment.png', '/assets/plains/butterflies.png', '/assets/timbers/environment.png',
    '/assets/quarry/minecart.png', '/assets/quarry/floor-v1/manifest.json', '/assets/quarry/floor-v1/floor-820.png',
    '/assets/quarry/rollout-v1/manifest.json', ...['shelf-360.png', 'rock-140.png', 'shelf-240.png', 'star-160.png', 'shelf-180.png', 'shelf-260.png', 'shelf-200.png', 'rock-112.png', 'carriage-96.png'].map(file => '/assets/quarry/rollout-v1/' + file),
    '/assets/quarry/representative-v1/manifest.json', '/assets/quarry/representative-v1/dock-60.png', '/assets/quarry/representative-v1/carriage-96.png',
    '/assets/quarry/whole-ledges-v1/manifest.json', '/assets/quarry/whole-ledges-v1/shelf-400.png', '/assets/quarry/whole-ledges-v1/shelf-240.png',
    '/assets/timbers/tree-v1/manifest.json', '/assets/timbers/tree-v1/tree.png',
    '/assets/timbers/treehouse/atlas.webp', '/assets/timbers/treehouse/lookout.webp',
    '/assets/timbers/terrain-kit-v1/manifest.json', '/assets/timbers/terrain-kit-v1/ground.png',
    ...[...new Set(Object.values(kit.platforms).map((piece) => (piece as { image: string }).image))].map(image => `/assets/timbers/terrain-kit-v1/${image}`),
  ].sort());
});

it('reports generic metadata errors without naming Plains', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false })));

  await expect(loadWorldAssets('quarry')).rejects.toThrow('world asset metadata');
  await expect(loadWorldAssets('quarry')).rejects.not.toThrow(/Plains/);
});

it('treats shared decorative sheets as optional while keeping the atlas required', async () => {
  vi.resetModules();
  const { loadWorldAssets: loadFreshWorldAssets } = await import('../src/world/assets');
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({
    image: 'environment.png', cellSize: 48,
    assets: Object.fromEntries(WORLD_ASSETS.map((asset, index) => [asset, index])),
  }) })));
  class FakeImage {
    onload = (): void => {};
    onerror = (): void => {};
    set src(url: string) { queueMicrotask(url.includes('/trails/') ? this.onerror : this.onload); }
  }
  vi.stubGlobal('Image', FakeImage);
  const loaded = await loadFreshWorldAssets('optional-presentation');
  expect(loaded.atlas).toBeInstanceOf(FakeImage);
  expect(loaded.slimes).toBeInstanceOf(FakeImage);
  expect(loaded.gems).toBeInstanceOf(FakeImage);
  expect(loaded.materials).toBeUndefined();
  expect(loaded.backdrops).toBeUndefined();
});

it('loads the optional scenery pack declared by the atlas and propagates image failures', async () => {
  const world = JSON.parse(readFileSync(new URL('../public/assets/plains/manifest.json', import.meta.url), 'utf8'));
  const scenery = JSON.parse(readFileSync(new URL('../public/assets/plains/scenery/manifest.json', import.meta.url), 'utf8'));
  world.scenery = 'scenery/manifest.json';
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({ ok: true, json: async () =>
    url.endsWith('/scenery/manifest.json') ? scenery : world })));
  let fail = false;
  class FakeImage {
    onload = (): void => {};
    onerror = (): void => {};
    naturalWidth = 80;
    naturalHeight = 16;
    set src(url: string) { if (url.endsWith('/soil.png')) { this.naturalWidth = 64; this.naturalHeight = 64; } queueMicrotask(fail && url.endsWith('/foreground.png') ? this.onerror : this.onload); }
  }
  vi.stubGlobal('Image', FakeImage);
  const loaded = await loadWorldAssets();
  expect(loaded).toHaveProperty('scenery.manifest.foreground.sprites.oak-round');
  fail = true;
  await expect(loadWorldAssets()).rejects.toThrow(/scenery/i);
});

it.each(['site', 'frost', 'cove'])('loads the %s panorama and can retry a failed image', async (directory) => {
  const world = JSON.parse(readFileSync(new URL(`../public/assets/${directory}/manifest.json`, import.meta.url), 'utf8'));
  const bytes = readFileSync(new URL(`../public/assets/${directory}/${world.panorama}`, import.meta.url));
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([720, 240]);
  const requests: string[] = [];
  let fail = true;
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({ ok: true, json: async () => url.endsWith('/ground-ice-v1/manifest.json') ? JSON.parse(readFileSync(new URL('../public/assets/frost/ground-ice-v1/manifest.json', import.meta.url), 'utf8')) : url.endsWith('/ledge-trial-v1/manifest.json')
    ? JSON.parse(readFileSync(new URL('../public/assets/frost/ledge-trial-v1/manifest.json', import.meta.url), 'utf8')) : url.endsWith('/steel-v1/manifest.json')
    ? JSON.parse(readFileSync(new URL('../public/assets/site/steel-v1/manifest.json', import.meta.url), 'utf8')) : url.endsWith('/materials/manifest.json')
    ? JSON.parse(readFileSync(new URL('../public/assets/cove/materials/manifest.json', import.meta.url), 'utf8')) : url.endsWith('/terrain-kit/manifest.json')
    ? JSON.parse(readFileSync(new URL('../public/assets/cove/terrain-kit/manifest.json', import.meta.url), 'utf8')) : world })));
  class FakeImage {
    naturalWidth = 512;
    naturalHeight = 256;
    onload = (): void => {};
    onerror = (): void => {};
    set src(url: string) {
      requests.push(url);
      if ((url.includes('/site/steel-v1/') || url.includes('/frost/ledge-trial-v1/') || url.includes('/frost/ground-ice-v1/')) && url.endsWith('.png')) {
        const bytes = readFileSync(new URL('../public' + url, import.meta.url));
        this.naturalWidth = bytes.readUInt32BE(16); this.naturalHeight = bytes.readUInt32BE(20);
      }
      if (url.endsWith('/materials/atlas.png')) this.naturalHeight = 160;
      if (url.endsWith('/bay1-b-v1/platform.png')) { this.naturalWidth = 140; this.naturalHeight = 30; }
      if (url.endsWith('/bay2-whole-v1/platform.png')) { this.naturalWidth = 160; this.naturalHeight = 35; }
      if (url.endsWith('/whole-three-v1/hollow.png')) { this.naturalWidth = 140; this.naturalHeight = 30; }
      if (url.endsWith('/remaining-two-v1/pool3.png')) { this.naturalWidth = 90; this.naturalHeight = 18; }
      if (url.endsWith('/bay3-b-v1/platform.png')) { this.naturalWidth = 180; this.naturalHeight = 30; }
      if (url.endsWith('/whole-three-v1/pool2.png')) { this.naturalWidth = 90; this.naturalHeight = 18; }
      if (url.endsWith('/whole-three-v1/pool1.png')) { this.naturalWidth = 100; this.naturalHeight = 22; }
      if (url.endsWith('/terrain-kit/ground.png')) { this.naturalWidth = 4200; this.naturalHeight = 480; }
      queueMicrotask(fail && url.endsWith('/background.png') ? this.onerror : this.onload);
    }
  }
  vi.stubGlobal('Image', FakeImage);
  await expect(loadWorldAssets(directory)).rejects.toThrow('Could not load trail panorama');
  fail = false;
  const loaded = await loadWorldAssets(directory);
  expect(loaded.panorama).toBeInstanceOf(FakeImage);
  expect(requests.filter(url => url === `/assets/${directory}/background.png`)).toHaveLength(2);
});

it('requires declared Cove kit metadata and pixels, validates dimensions and retries failures', async () => {
  const world = JSON.parse(readFileSync(new URL('../public/assets/cove/manifest.json', import.meta.url), 'utf8'));
  world.terrainKit = 'terrain-kit/manifest.json';
  const kit = JSON.parse(readFileSync(new URL('../public/assets/cove/terrain-kit/manifest.json', import.meta.url), 'utf8'));
  let failImage = true, failGround = false, failMetadata = false, wrongSize = false, failBay1 = false, wrongBay1 = false, failBay2 = false, wrongBay2 = false, remainingMode = "";
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({
    ok: !(failMetadata && url.endsWith('/terrain-kit/manifest.json')),
    json: async () => url.endsWith('/materials/manifest.json') ? JSON.parse(readFileSync(new URL('../public/assets/cove/materials/manifest.json', import.meta.url), 'utf8')) : url.endsWith('/terrain-kit/manifest.json') ? kit : world,
  })));
  class FakeImage {
    naturalWidth = 512;
    naturalHeight = 256;
    onload = (): void => {};
    onerror = (): void => {};
    set src(url: string) {
      if (url.endsWith('/materials/atlas.png')) this.naturalHeight = 160;
      if (url.endsWith('/bay1-b-v1/platform.png')) { this.naturalWidth = 140; this.naturalHeight = 30; }
      if (url.endsWith('/bay2-whole-v1/platform.png')) { this.naturalWidth = 160; this.naturalHeight = 35; }
      if (url.endsWith('/whole-three-v1/hollow.png')) { this.naturalWidth = 140; this.naturalHeight = 30; }
      if (url.endsWith('/remaining-two-v1/pool3.png')) { this.naturalWidth = 90; this.naturalHeight = 18; }
      if (url.endsWith('/bay3-b-v1/platform.png')) { this.naturalWidth = 180; this.naturalHeight = 30; }
      if (url.endsWith('/whole-three-v1/pool2.png')) { this.naturalWidth = 90; this.naturalHeight = 18; }
      if (url.endsWith('/whole-three-v1/pool1.png')) { this.naturalWidth = 100; this.naturalHeight = 22; }
      if (url.endsWith('/terrain-kit/ground.png')) { this.naturalWidth = 4200; this.naturalHeight = 480; }
      if (wrongSize && url.endsWith('/terrain-kit/atlas.png')) this.naturalWidth = 255;
      if (wrongBay1 && url.endsWith('/bay1-b-v1/platform.png')) this.naturalWidth = 139;
      if (wrongBay2 && url.endsWith('/bay2-whole-v1/platform.png')) this.naturalWidth = 159;
      if (remainingMode === 'wrong-pool1' && url.endsWith('/whole-three-v1/pool1.png')) this.naturalHeight--;
      if (remainingMode === 'fail-pool1' && url.endsWith('/whole-three-v1/pool1.png')) { queueMicrotask(()=>this.onerror()); return; }
      if (remainingMode === 'wrong-pool2' && url.endsWith('/whole-three-v1/pool2.png')) this.naturalHeight--;
      if (remainingMode === 'fail-pool2' && url.endsWith('/whole-three-v1/pool2.png')) { queueMicrotask(()=>this.onerror()); return; }
      if (remainingMode === 'wrong-bay3' && url.endsWith('/bay3-b-v1/platform.png')) this.naturalWidth--;
      if (remainingMode === 'fail-bay3' && url.endsWith('/bay3-b-v1/platform.png')) { queueMicrotask(()=>this.onerror()); return; }
      if (remainingMode === 'wrong-hollow' && url.endsWith('/whole-three-v1/hollow.png')) this.naturalWidth--;
      if (remainingMode === 'wrong-pool3' && url.endsWith('/remaining-two-v1/pool3.png')) this.naturalHeight--;
      if ((remainingMode === 'fail-hollow' && url.endsWith('/whole-three-v1/hollow.png')) || (remainingMode === 'fail-pool3' && url.endsWith('/remaining-two-v1/pool3.png'))) { queueMicrotask(() => this.onerror()); return; }
      queueMicrotask(() => ((failImage && url.endsWith('/terrain-kit/atlas.png')) || (failGround && url.endsWith('/terrain-kit/ground.png')) || (failBay1 && url.endsWith('/bay1-b-v1/platform.png')) || (failBay2 && url.endsWith('/bay2-whole-v1/platform.png'))) ? this.onerror() : this.onload());
    }
  }
  vi.stubGlobal('Image', FakeImage);
  await expect(loadWorldAssets('cove')).rejects.toThrow(/Cove terrain/i);
  failImage = false; failGround = true;
  await expect(loadWorldAssets('cove')).rejects.toThrow(/Cove terrain/i);
  failGround = false; failMetadata = true;
  await expect(loadWorldAssets('cove')).rejects.toThrow(/Cove terrain/i);
  failMetadata = false; wrongSize = true;
  await expect(loadWorldAssets('cove')).rejects.toThrow(/Cove terrain/i);
  wrongSize = false; failBay1 = true;
  await expect(loadWorldAssets('cove')).rejects.toThrow(/Cove terrain/i);
  failBay1 = false; wrongBay1 = true;
  await expect(loadWorldAssets('cove')).rejects.toThrow(/Cove terrain/i);
  wrongBay1 = false; failBay2 = true;
  await expect(loadWorldAssets('cove')).rejects.toThrow(/Cove terrain/i);
  failBay2 = false; wrongBay2 = true;
  await expect(loadWorldAssets('cove')).rejects.toThrow(/Cove terrain/i);
  wrongBay2 = false;
  for (const mode of ['fail-hollow','wrong-hollow','fail-pool3','wrong-pool3','fail-bay3','wrong-bay3','fail-pool2','wrong-pool2','fail-pool1','wrong-pool1']) { remainingMode = mode; await expect(loadWorldAssets('cove')).rejects.toThrow(/Cove terrain/i); remainingMode = ""; const recovered = await loadWorldAssets('cove'); expect(recovered).toHaveProperty('coveTerrain.pool3B'); expect(recovered).toHaveProperty('coveTerrain.pool2B'); for(const field of ['bay1','bay2','bay3','hollowB','pool1B','pool2B','pool3B']) expect(recovered).toHaveProperty('coveTerrain.'+field); }
  expect(await loadWorldAssets('cove')).toHaveProperty('coveTerrain.manifest.pieces.stone-thin-left');
  kit.pieces['stone-thin-left'].height = 12;
  await expect(loadWorldAssets('cove')).rejects.toThrow(/Cove terrain/i);
});

it('requires declared Cove material metadata and image, rejects bad rectangles/dimensions and retries without stale failures', async () => {
  const world = JSON.parse(readFileSync(new URL('../public/assets/cove/manifest.json', import.meta.url), 'utf8'));
  const terrain = JSON.parse(readFileSync(new URL('../public/assets/cove/terrain-kit/manifest.json', import.meta.url), 'utf8'));
  const original = JSON.parse(readFileSync(new URL('../public/assets/cove/materials/manifest.json', import.meta.url), 'utf8'));
  let mode = 'metadata', attempts = 0, kit = structuredClone(original);
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url.endsWith('/materials/manifest.json')) attempts++;
    return { ok: !(mode === 'metadata' && url.endsWith('/materials/manifest.json')), json: async () =>
      url.endsWith('/materials/manifest.json') ? kit : url.endsWith('/terrain-kit/manifest.json') ? terrain : world };
  }));
  class FakeImage {
    naturalWidth = 512; naturalHeight = 256;
    onload = (): void => {}; onerror = (): void => {};
    set src(url: string) {
      if (url.endsWith('/bay1-b-v1/platform.png')) { this.naturalWidth = 140; this.naturalHeight = 30; }
      if (url.endsWith('/bay2-whole-v1/platform.png')) { this.naturalWidth = 160; this.naturalHeight = 35; }
      if (url.endsWith('/whole-three-v1/hollow.png')) { this.naturalWidth = 140; this.naturalHeight = 30; }
      if (url.endsWith('/remaining-two-v1/pool3.png')) { this.naturalWidth = 90; this.naturalHeight = 18; }
      if (url.endsWith('/bay3-b-v1/platform.png')) { this.naturalWidth = 180; this.naturalHeight = 30; }
      if (url.endsWith('/whole-three-v1/pool2.png')) { this.naturalWidth = 90; this.naturalHeight = 18; }
      if (url.endsWith('/whole-three-v1/pool1.png')) { this.naturalWidth = 100; this.naturalHeight = 22; }
      if (url.endsWith('/terrain-kit/ground.png')) { this.naturalWidth = 4200; this.naturalHeight = 480; }
      if (url.endsWith('/materials/atlas.png')) { this.naturalWidth = mode === 'size' ? 511 : 512; this.naturalHeight = 160; }
      queueMicrotask(() => mode === 'image' && url.endsWith('/materials/atlas.png') ? this.onerror() : this.onload());
    }
  }
  vi.stubGlobal('Image', FakeImage);
  for (const fail of ['metadata', 'image', 'size', 'rect', 'extra']) {
    mode = fail; kit = structuredClone(original);
    if (fail === 'rect') kit.bands[0].base.width++;
    if (fail === 'extra') kit.extra = true;
    await expect(loadWorldAssets('cove')).rejects.toThrow(/Cove material/i);
    mode = 'ok'; kit = structuredClone(original);
    const loaded = await loadWorldAssets('cove');
    expect(loaded.coveMaterials?.manifest).toEqual(original);
    expect(loaded.coveMaterials?.image).toBeInstanceOf(FakeImage);
  }
  expect(attempts).toBe(10);
});

it('requires declared Plains grass dimensions and propagates failure for ordinary loading Retry', async () => {
  const manifest = JSON.parse(readFileSync(new URL('../public/assets/plains/manifest.json', import.meta.url), 'utf8'));
  delete manifest.scenery;
  let wrongSize = true, missing = false;
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => manifest })));
  class ImageProbe {
    naturalWidth = 80;
    naturalHeight = 16;
    onload = (): void => {};
    onerror = (): void => {};
    set src(url: string) {
      if (url.endsWith('/soil.png')) { this.naturalWidth = 64; this.naturalHeight = 64; }
      if (url.endsWith('/grass.png')) {
        if (wrongSize) this.naturalWidth = 79;
        if (missing) { queueMicrotask(this.onerror); return; }
      }
      queueMicrotask(this.onload);
    }
  }
  vi.stubGlobal('Image', ImageProbe);
  await expect(loadWorldAssets('plains')).rejects.toThrow(/contour image dimensions/);
  wrongSize = false; missing = true;
  await expect(loadWorldAssets('plains')).rejects.toThrow(/Plains contour grass/);
  missing = false;
  expect((await loadWorldAssets('plains')).plainsContour?.image.naturalWidth).toBe(80);
  await expect(loadWorldAssets('cove')).rejects.toThrow(/Plains contour declaration/);
});
