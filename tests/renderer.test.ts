import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { drawAsset, drawPlatforms, drawGem, drawLandingBands, drawSurfaceGrip, drawWorld } from '../src/world/renderer';
import type { WorldAsset, WorldAssets } from '../src/world/assets';
import type { HenryAssets } from '../src/art/henry';
import type { GameAudio } from '../src/core/audio';
import { HUD_COLORS, HUD_PLAQUES } from '../src/game/hud';
import { AdventureScene } from '../src/game/adventure-scene';
import { Sandcastle } from '../src/game/castle-builder';
import { MovementPreviewScene } from '../src/game/movement-preview';
import { GameplayPreviewScene } from '../src/game/gameplay-preview';
import { createPlayer, surfaceY } from '../src/game/movement';
import { damagePlayer, type RunState } from '../src/game/interactions';
import { Camera } from '../src/world/camera';
import { PLAINS_LEVEL } from '../src/world/level';
import { LEVELS, QUARRY_RUN, TREETOP_TIMBERS, SUNSET_SITE, FROST_RIDGE, SANDY_COVE } from '../src/world/levels';
import { drawTrailBackdrop } from '../src/world/trail-presentation';
import { drawAmbientWeather } from '../src/world/ambient-weather';
import { platformBodyAt } from '../src/game/platforms';

const manifest = JSON.parse(readFileSync(new URL('../public/assets/plains/manifest.json', import.meta.url), 'utf8'));
const timberManifest = JSON.parse(readFileSync(new URL('../public/assets/timbers/manifest.json', import.meta.url), 'utf8'));

it.each(['tree', 'slime', 'flowers', 'bush', 'stone', 'cave'] as WorldAsset[])(
  'anchors the visible base of %s, excluding atlas padding', (asset) => {
    for (const scale of [1, 2]) {
      const drawImage = vi.fn();
      const assets: WorldAssets = { atlas: {} as HTMLImageElement, gems: {} as HTMLImageElement, manifest };
      drawAsset({ drawImage } as unknown as CanvasRenderingContext2D, assets, asset, 300, 180, scale);
      const call = drawImage.mock.calls[0];
      // All six cells end on row 43; rows 44–47 are transparent.
      expect(call[5]).toBe(300 - 24 * scale);
      expect(call[6] + 44 * scale).toBe(180);
    }
  },
);

it.each([1, 2])('anchors the checkpoint post and visible base at its world position at scale %s', (scale) => {
  const drawImage = vi.fn();
  const assets: WorldAssets = { atlas: {} as HTMLImageElement, gems: {} as HTMLImageElement, manifest };
  drawAsset({ drawImage } as unknown as CanvasRenderingContext2D, assets, 'checkpoint', 570, 158, scale);
  // The post is centered at x=20; opaque artwork ends at y=44 in its 48px cell.
  expect(drawImage).toHaveBeenCalledWith(assets.atlas, 144, 96, 48, 48,
    570 - 20 * scale, 158 - 44 * scale, 48 * scale, 48 * scale);
});

it('keeps the bottom-center anchor for assets without an override', () => {
  const drawImage = vi.fn();
  const assets: WorldAssets = { atlas: {} as HTMLImageElement, gems: {} as HTMLImageElement, manifest };
  drawAsset({ drawImage } as unknown as CanvasRenderingContext2D, assets, 'gem', 150, 150);
  expect(drawImage).toHaveBeenCalledWith(assets.atlas, 0, 96, 48, 48, 126, 102, 48, 48);
});

interface DrawnText { text: string; x: number; y: number; textAlign: CanvasTextAlign }
interface FilledRect { x: number; y: number; width: number; height: number; fillStyle: CanvasRenderingContext2D['fillStyle'] }

function recordingContext(): { ctx: CanvasRenderingContext2D; images: unknown[][]; texts: DrawnText[]; rects: FilledRect[]; moves: number[][] } {
  const images: unknown[][] = [];
  const texts: DrawnText[] = [];
  const rects: FilledRect[] = [];
  const moves: number[][] = [];
  const noop = (): void => {};
  const ctx = {
    fillStyle: '', strokeStyle: '', lineWidth: 0, font: '', textAlign: 'left' as CanvasTextAlign,
    fillRect: (x: number, y: number, width: number, height: number) => {
      rects.push({ x, y, width, height, fillStyle: ctx.fillStyle });
    },
    rect: noop, arc: noop, clip: noop, beginPath: noop, moveTo: (x: number, y: number) => { moves.push([x, y]); }, lineTo: noop, closePath: noop, fill: noop, stroke: noop,
    strokeRect: noop, strokeText: noop,
    measureText: (text: string) => ({ width: text.length * 6 }),
    translate: noop, transform: noop, scale: noop, rotate: noop, save: noop, restore: noop,
    drawImage: (...args: unknown[]) => { images.push(args); },
    fillText: (text: string, x: number, y: number) => { texts.push({ text, x, y, textAlign: ctx.textAlign }); },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, images, texts, rects, moves };
}

const floorManifest = JSON.parse(readFileSync(new URL('../public/assets/quarry/floor-v1/manifest.json', import.meta.url), 'utf8'));
const floorImage = { naturalWidth: 820, naturalHeight: 107 } as HTMLImageElement;
const frostGroundManifest = JSON.parse(readFileSync(new URL('../public/assets/frost/ground-ice-v1/manifest.json', import.meta.url), 'utf8'));
afterEach(() => vi.unstubAllGlobals());
function prepareFrostCanvas(): void {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => recordingContext().ctx }) });
}
const worldAssets: WorldAssets = { frostGround: { manifest: frostGroundManifest, terrain: { src: '/assets/frost/ground-ice-v1/terrain.png', naturalWidth: 440, naturalHeight: 440 } as HTMLImageElement, ice: { src: '/assets/frost/ground-ice-v1/ice.png', naturalWidth: 8, naturalHeight: 8 } as HTMLImageElement }, quarryFloor: { manifest: floorManifest, image: floorImage }, atlas: {} as HTMLImageElement, gems: {} as HTMLImageElement, manifest, slimes: {} as HTMLImageElement };

it('lights the planted spade before reach, holds the light still with reduced motion and retires it at the first wall', () => {
  const level = { ...SANDY_COVE, theme: { ...SANDY_COVE.theme, weather: undefined } };
  const pile = level.entities.find(e => e.kind === 'sand-pile')!;
  const camera = Camera.forLevel(level);
  camera.update(pile.x - 140, pile.y - 34);
  const assets = { ...worldAssets, sandcastle: {} as HTMLImageElement, castlePieces: {} as HTMLImageElement };
  const light = (seconds: number, reduced = false, castle?: Sandcastle) => {
    const { ctx, rects } = recordingContext();
    drawWorld(ctx, assets, level, camera, e => e === pile, e => ({ ...e, castle }), [], seconds, reduced);
    return rects;
  };
  const wall = new Sandcastle();
  expect(light(0)).not.toEqual(light(0.4));
  expect(light(0, true)).toEqual(light(0.4, true));
  expect(light(0, true)).not.toEqual(light(0, true, wall));
  expect(light(0, false, wall)).toEqual(light(0.4, false, wall));
});

it('hides stationary Timbers path markers while preserving actual moving-platform cues', () => {
  const fixed = TREETOP_TIMBERS.platforms![0];
  for (const [id, moving, markers] of [['timbers', false, false], ['timbers', true, true], ['site', false, true]] as const) {
    const platform = { ...fixed, to: moving ? { x: fixed.from.x + 100, y: fixed.from.y } : fixed.to };
    const { ctx, rects } = recordingContext();
    drawPlatforms(ctx, { ...TREETOP_TIMBERS, id, platforms: [platform] }, { x: 20.25, y: 700.5 }, [platformBodyAt(platform, 0)]);
    expect(rects.some(rect => rect.fillStyle === '#ffffff66')).toBe(markers);
  }
});

it('draws Timbers bushes from the reused scenery sheet on their branch planes without adding its background', () => {
  const sceneryManifest = JSON.parse(readFileSync(new URL('../public/assets/plains/scenery/manifest.json', import.meta.url), 'utf8'));
  expect(timberManifest.scenery).toBe('../plains/scenery/manifest.json');
  const foreground = {} as HTMLImageElement, background = {} as HTMLImageElement;
  const assets = { ...worldAssets, manifest: timberManifest, scenery: { foreground, background, manifest: sceneryManifest } };
  const camera = new Camera({ width: 426, height: 240, worldWidth: 820, worldHeight: 1180 });
  const { ctx, images } = recordingContext();
  drawWorld(ctx, assets, TREETOP_TIMBERS, camera);
  const bushes = TREETOP_TIMBERS.entities.filter(entity => entity.asset === 'bush');
  expect(images.filter(call => call[0] === foreground)).toEqual(bushes.map(bush => [foreground,
    201.25, 101.25, 70, 51.25, bush.x - camera.position.x - 22, bush.y - camera.position.y - 32, 44, 32]));
  expect(images.some(call => call[0] === background)).toBe(false);
});

it.each(LEVELS)('$name renders terrain landing bands without text boards or posts', level => {
  prepareFrostCanvas();
  const positions = level.id === 'plains' ? [700, 810] : level.id === 'quarry' ? [350, 450]
    : level.id === 'timbers' ? [900, 1100, 1820, 3320] : [level.start.x];
  for (const x of positions) {
    const offset = { x: x - 213, y: 0 };
    const { ctx, texts, rects } = recordingContext();
    drawLandingBands(ctx, level, offset);
    expect(texts).toEqual([]);
    const expected = (level.landingBands ?? []).flatMap(band => {
      const screenX = Math.round(band.x - offset.x);
      if (screenX < -180 || screenX > 606) return [];
      const dashes: FilledRect[] = [];
      for (let px = band.x - band.width / 2; px <= band.x + band.width / 2; px += 12) {
        dashes.push({ x: Math.round(px - offset.x), y: Math.round(surfaceY(level, px)) + 2,
          width: 7, height: 3, fillStyle: '#ffda75' });
      }
      return dashes;
    });
    // Every drawn rectangle is an existing gold terrain dash: no boards/posts.
    expect(rects).toEqual(expected);
    const world = recordingContext();
    drawWorld(world.ctx, worldAssets, level, { position: offset } as Camera);
    expect(world.texts).toEqual([]);
    expect(world.rects.some(rect => rect.fillStyle === '#10252c' && (rect.height === 15 || rect.height === 33))).toBe(false);
  }
});

it.each([SUNSET_SITE, FROST_RIDGE, SANDY_COVE])('pans $name without seams, repeated hills or a duplicate sun', level => {
  prepareFrostCanvas();
  const panorama = { naturalWidth: 720, naturalHeight: 240 } as HTMLImageElement;
  const assets = { ...worldAssets, panorama };
  const span = level.width - 426;
  const positions = [-40, 0, 0.25, span / 2, span, span + 40, span / 2, 0];
  const crops: number[] = [];
  for (const x of positions) {
    const { ctx, images, rects } = recordingContext();
    drawWorld(ctx, assets, level, { position: { x, y: 0 } } as Camera);
    const backgrounds = images.filter(call => call[0] === panorama);
    expect(backgrounds).toHaveLength(1);
    const [, sx, sy, sw, sh, dx, dy, dw, dh] = backgrounds[0] as [HTMLImageElement, ...number[]];
    expect([sy, sw, sh, dx, dy, dw, dh]).toEqual([0, 426, 240, 0, 0, 426, 240]);
    expect(sx).toBeGreaterThanOrEqual(0);
    expect(sx + sw).toBeLessThanOrEqual(720);
    expect(images.some(call => call[0] === assets.atlas && call[1] === 96 && call[2] === 144 && Number(call[7]) > 48)).toBe(false);
    if (level.theme.sun) expect(rects.some(rect => rect.fillStyle === level.theme.sun!.color)).toBe(false);
    crops.push(sx);
  }
  expect(crops).toEqual([0, 0, 294 * (0.25 / span), 147, 294, 294, 147, 0]);
});

it('keeps a panorama crop finite and inside the image for a viewport-wide custom route', () => {
  const { ctx, images } = recordingContext();
  const panorama = { naturalWidth: 300, naturalHeight: 240 } as HTMLImageElement;
  drawTrailBackdrop(ctx, { ...worldAssets, panorama }, { ...FROST_RIDGE, width: 426 }, { x: 0, y: 0 });
  expect(images[0].slice(1)).toEqual([0, 0, 300, 300 * 240 / 426, 0, 0, 426, 240]);
});

const sceneryAssets = {
  ...worldAssets,
  scenery: {
    background: {} as HTMLImageElement,
    foreground: {} as HTMLImageElement,
    manifest: JSON.parse(readFileSync(new URL('../public/assets/plains/scenery/manifest.json', import.meta.url), 'utf8')),
  },
};
const worldMap = (plains: WorldAssets, timbers: WorldAssets = plains, site: WorldAssets = plains) => ({ plains, timbers, site, frost: plains, cove: plains });

it('pans the plains background within its source bounds over the entire route', () => {
  const crops: number[] = [];
  for (const x of [0, (PLAINS_LEVEL.width - 426) / 2, PLAINS_LEVEL.width - 426]) {
    const { ctx, images } = recordingContext();
    drawWorld(ctx, sceneryAssets, PLAINS_LEVEL, { position: { x, y: 0 } } as Camera);
    const background = images.find((call) => call[0] === sceneryAssets.scenery.background);
    expect(background).toBeDefined();
    const [, sx, sy, sw, sh, dx, dy, dw, dh] = background as number[];
    expect(sx).toBeGreaterThanOrEqual(0);
    expect(sx + sw).toBeLessThanOrEqual(sceneryAssets.scenery.manifest.background.width);
    expect(sy + sh).toBeLessThanOrEqual(sceneryAssets.scenery.manifest.background.height);
    expect([dx, dy, dw, dh]).toEqual([0, 0, 426, 240]);
    expect(sw / sh).toBeCloseTo(426 / 240);
    crops.push(sx);
  }
  expect(crops[1]).toBeGreaterThan(crops[0]);
  expect(crops[2]).toBeGreaterThan(crops[1]);
});

it('uses new art only for Plains decoration, keeping hazards distinct and Quarry scenery unchanged', () => {
  const { ctx, images } = recordingContext();
  const camera = new Camera({ width: 426, height: 240, worldWidth: PLAINS_LEVEL.width, worldHeight: 240 });
  const hazardFixture = { ...PLAINS_LEVEL, entities: [...PLAINS_LEVEL.entities, { id: 'fixture-stone', kind: 'hazard' as const, x: 1045, y: surfaceY(PLAINS_LEVEL, 1045), asset: 'stone', layer: 'world' as const }] };
  drawWorld(ctx, sceneryAssets, hazardFixture, camera);
  const treeSourceX = sceneryAssets.scenery.manifest.foreground.sprites['oak-round'].source.x;
  const trees = images.filter((call) => call[0] === sceneryAssets.scenery.foreground && call[1] === treeSourceX);
  expect(trees.length).toBeGreaterThan(0);
  const tree = trees.find((call) => Number(call[5]) > 400)!;
  expect(Number(tree[6]) + Number(tree[8])).toBe(surfaceY(PLAINS_LEVEL, 2100));
  const hazard = images.find((call) => call[0] === worldAssets.atlas && call[5] === 1045 - 24);
  expect(hazard).toBeDefined();
  expect(images.indexOf(tree)).toBeLessThan(images.indexOf(hazard!));
  const quarry = recordingContext();
  drawWorld(quarry.ctx, sceneryAssets, QUARRY_RUN, camera);
  expect(quarry.images.every((call) => call[0] === floorImage || call[0] === worldAssets.atlas || call[0] === worldAssets.slimes || call[0] === worldAssets.gems)).toBe(true);
});

it('selects a backdrop and parallax fallback entirely from theme metadata', () => {
  const backdrop = {} as HTMLImageElement;
  Object.defineProperties(backdrop, { naturalWidth: { value: 720 }, naturalHeight: { value: 480 } });
  const themed = recordingContext();
  drawWorld(themed.ctx, { ...worldAssets, backdrops: backdrop }, {
    ...QUARRY_RUN, id: 'future-trail', theme: { ...QUARRY_RUN.theme, backdrop: { row: 1, support: '#12345678' } },
  }, { position: { x: 0, y: 0 } } as Camera);
  const backdropCall = themed.images.find((call) => call[0] === backdrop)!;
  expect(backdropCall[2]).toBe(240);
  expect(themed.rects.some((rect) => rect.fillStyle === '#12345678')).toBe(true);
  expect(themed.images[0][0]).toBe(backdrop);

  const fallback = recordingContext();
  drawWorld(fallback.ctx, worldAssets, {
    ...QUARRY_RUN, id: 'another-future-trail', theme: { ...QUARRY_RUN.theme, backdrop: undefined, parallax: [{ asset: 'cave', x: 180, y: 70, scale: 3 }] },
  }, { position: { x: 0, y: 0 } } as Camera);
  expect(fallback.images[0][0]).toBe(worldAssets.atlas);
  expect(Number(fallback.images[0][7])).toBeGreaterThan(48);
});

it('fills joined slopes without interior edges and preserves gaps between ground contours', () => {
  const { ctx } = recordingContext();
  const fills: number[][][] = [];
  let path: number[][] = [];
  ctx.beginPath = () => { path = []; };
  ctx.moveTo = ctx.lineTo = (x, y) => { path.push([x, y]); };
  ctx.fill = () => { fills.push(path); };
  const level = { ...PLAINS_LEVEL, entities: [], surfaces: [
    { x1: 0, y1: 198, x2: 220, y2: 198 },
    { x1: 220, y1: 198, x2: 360, y2: 158 },
    { x1: 400, y1: 158, x2: 650, y2: 158 },
  ] };
  const camera = new Camera({ width: 426, height: 240, worldWidth: level.width, worldHeight: level.height });
  camera.update(250.25, 132);
  drawWorld(ctx, worldAssets, level, camera);
  expect(fills).toEqual([
    [[-0.25, 198], [219.75, 198], [359.75, 158], [359.75, 240], [-0.25, 240]],
    [[399.75, 158], [649.75, 158], [649.75, 240], [399.75, 240]],
  ]);
});

it('uses the level theme for sky, terrain and parallax placement', () => {
  const { ctx, images } = recordingContext();
  const fills: CanvasRenderingContext2D['fillStyle'][] = [];
  ctx.fillRect = () => { fills.push(ctx.fillStyle); };
  ctx.fill = () => { fills.push(ctx.fillStyle); };
  const level = { ...PLAINS_LEVEL, theme: {
    sky: '#010203', ground: '#040506', edge: '#070809',
    parallax: [{ asset: 'cave' as WorldAsset, x: 90, y: 55, scale: 2 }],
  }};
  drawWorld(ctx, worldAssets, level, new Camera({ width: 426, height: 240, worldWidth: level.width, worldHeight: level.height }));
  expect(fills[0]).toBe('#010203');
  expect(fills).toContain('#040506');
  expect(images[0][5]).toBe(42);
  expect(images[0][6]).toBe(-33);
});

it('draws the roots and real timber branch tops without stone slab art', () => {
  const assets: WorldAssets = { atlas: {} as HTMLImageElement, gems: {} as HTMLImageElement, manifest: timberManifest };
  const { ctx, images, rects } = recordingContext();
  const platforms = TREETOP_TIMBERS.platforms!.map(platform => platformBodyAt(platform, 0));
  drawWorld(ctx, assets, TREETOP_TIMBERS, { position: { x: 0, y: 940 } } as Camera,
    undefined, undefined, platforms);
  expect(images.some(call => call[0] === assets.atlas && call[1] === 0 && call[2] === 0)).toBe(true);
  expect(images.some(call => call[0] === assets.atlas && call[1] === 4 * timberManifest.cellSize && call[2] === timberManifest.cellSize)).toBe(false);
  expect(rects.some(rect => rect.x === 240 && rect.y === 80 && rect.width === 200
    && rect.fillStyle === TREETOP_TIMBERS.theme.edge)).toBe(true);
});

it('aligns lookout and Star 3 catch wood tops to their collision bodies', () => {
  const assets: WorldAssets = { atlas: {} as HTMLImageElement, gems: {} as HTMLImageElement, manifest: timberManifest };
  const platforms = TREETOP_TIMBERS.platforms!.map(platform => platformBodyAt(platform, 0));
  for (const [offsetY, x, worldY, width] of [[0, 250, 180, 340], [270, 40, 360, 200]]) {
    const { ctx, rects } = recordingContext();
    drawWorld(ctx, assets, TREETOP_TIMBERS, { position: { x: 0, y: offsetY } } as Camera,
      undefined, undefined, platforms);
    expect(rects.some(rect => rect.x === x && rect.y === worldY - offsetY
      && rect.width === width && rect.fillStyle === TREETOP_TIMBERS.theme.edge)).toBe(true);
  }
});

it.each([
  { name: 'flat', y1: 180, y2: 180 },
  { name: 'ascending', y1: 180, y2: 166 },
  { name: 'descending', y1: 166, y2: 180 },
])('keeps partial $name tiles inside their surface and aligned at its endpoint', ({ y1, y2 }) => {
  const { ctx, images } = recordingContext();
  const translate = vi.fn();
  ctx.translate = translate;
  const assets: WorldAssets = { atlas: {} as HTMLImageElement, gems: {} as HTMLImageElement, manifest: timberManifest };
  const level = { ...TREETOP_TIMBERS, minX: 0, maxX: 300, width: 300,
    theme: { ...TREETOP_TIMBERS.theme, parallax: [] }, entities: [],
    surfaces: [{ x1: 100, x2: 170, y1, y2 }],
  };
  drawWorld(ctx, assets, level, { position: { x: 0, y: 0 } } as Camera);
  const tiles = images.filter((call) => call[2] === 0);
  expect(tiles).toHaveLength(2);
  const last = tiles[1];
  expect(last[7]).toBe(22);
  const descending = y2 > y1;
  if (descending) expect(translate).toHaveBeenLastCalledWith(170, 0);
  else expect(Number(last[5]) + Number(last[7])).toBe(170);
  const topAtEnd = y1 === y2 ? 24 : descending ? 30 : 11;
  expect(Number(last[6]) + topAtEnd * Number(last[8]) / 48).toBeCloseTo(y2, 5);
});

it('mirrors textured ramp cells when the terrain descends to the right', () => {
  const { ctx } = recordingContext();
  const scale = vi.fn();
  ctx.scale = scale;
  const level = { ...PLAINS_LEVEL, minX: 0, maxX: 144, width: 144,
    theme: { ...PLAINS_LEVEL.theme, material: 'wood' as const, scenery: false },
    surfaces: [{ x1: 0, y1: 150, x2: 144, y2: 198 }],
  };
  drawWorld(ctx, worldAssets, level, new Camera({ width: 426, height: 240, worldWidth: 144, worldHeight: 240 }));
  expect(scale).toHaveBeenCalledWith(-1, 1);
});

it('draws back, world and front entities in layer order without a scenery pack', () => {
  const { ctx } = recordingContext();
  const order: string[] = [];
  ctx.drawImage = (...args: unknown[]) => {
    if (args[0] === worldAssets.gems) { order.push('gem'); return; }
    const cell = Number(args[1]) / 48 + Number(args[2]) / 48 * 4;
    if (cell === 6 || cell === 15) order.push(cell === 6 ? 'back' : 'front');
  };
  const level = { ...PLAINS_LEVEL, theme: { ...PLAINS_LEVEL.theme, scenery: false }, entities: [
    { id: 'world', kind: 'gem' as const, x: 100, y: 150, asset: 'gem', layer: 'world' as const },
    { id: 'front', kind: 'decoration' as const, x: 110, y: 150, asset: 'bush', layer: 'front' as const },
    { id: 'back', kind: 'decoration' as const, x: 120, y: 150, asset: 'tree', layer: 'back' as const },
  ] };
  drawWorld(ctx, worldAssets, level, new Camera({ width: 426, height: 240, worldWidth: level.width, worldHeight: level.height }));
  expect(order).toEqual(['back', 'gem', 'front']);
});

const henryAssets = {
  atlas: {} as HTMLImageElement,
  manifest: JSON.parse(readFileSync(new URL('../public/assets/henry/manifest.json', import.meta.url), 'utf8')),
} as HenryAssets;
const silentAudio: GameAudio = {
  unlock: async () => {}, setMuted: () => {}, setSuspended: () => {}, startMusic: () => {},
  play: () => {}, stop: () => {}, dispose: () => {},
};

function quarryScene(): AdventureScene {
  const rollout = JSON.parse(readFileSync(new URL('../public/assets/quarry/rollout-v1/manifest.json', import.meta.url), 'utf8'));
  const quarryAssets = { ...worldAssets, minecart: {} as HTMLImageElement,
    quarryRollout: { manifest: rollout, images: Object.fromEntries(Object.keys(rollout.platforms).map(id => [id, {} as HTMLImageElement])) } };
  const scene = new AdventureScene({} as HTMLImageElement, henryAssets, worldMap(quarryAssets), silentAudio, QUARRY_RUN);
  scene.startSelected();
  return scene;
}

it('shows the current control at the lever and keeps the picture non-interactive', () => {
  const scene = quarryScene();
  const labels = (source: 'controller' | 'keyboard' | 'touch') => {
    scene.update(1 / 60, { ...start, jumpPressed: false, source });
    const { ctx, texts } = recordingContext();
    scene.render(ctx);
    return texts.map(label => label.text);
  };
  expect(labels('keyboard')).not.toContain('Minecart');
  for (let i = 0; i < 20; i++) scene.update(1 / 60, { ...start, jumpPressed: false, horizontal: 1 });
  expect(labels('keyboard')).toEqual(expect.arrayContaining(['E', 'Minecart']));
  expect(labels('controller')).toEqual(expect.arrayContaining(['D-UP', 'Minecart']));
  const touch = labels('touch');
  expect(touch).toContain('Minecart');
  expect(touch).not.toContain('D-UP');
  expect(scene.inStation).toBe(false);
});

it('uses the run clock for weather, freezes it on pause and resets it on replay', () => {
  const scene = quarryScene();
  const run = (scene as unknown as { run: RunState }).run;
  run.seconds = 37.5;
  const sample = () => {
    const { ctx, rects } = recordingContext(); scene.render(ctx);
    return rects.filter(rect => rect.fillStyle === QUARRY_RUN.theme.weather!.color);
  };
  const expected = recordingContext();
  const initialCamera = (scene as unknown as { camera: Camera }).camera.position;
  drawAmbientWeather(expected.ctx, QUARRY_RUN.theme.weather, initialCamera, 37.5);
  const before = sample(); expect(before).toEqual(expected.rects);
  const screens = (scene as unknown as { screens: { pause(): void; resume(): void; complete(gems: number): void } }).screens;
  screens.pause();
  scene.update(5, { horizontal: 0, jumpHeld: false, jumpPressed: false, pausePressed: false, mutePressed: false });
  expect(sample()).toEqual(before);
  // Return to playing solely to reach the public replay action.
  screens.resume(); screens.complete(0); scene.activateFinish('Again');
  const initial = recordingContext();
  drawAmbientWeather(initial.ctx, QUARRY_RUN.theme.weather,
    (scene as unknown as { camera: Camera }).camera.position, 0);
  expect(sample()).toEqual(initial.rects);
  expect(sample()).not.toEqual(before);
});

it('renders the selected level with its own world atlas', () => {
  const timberAssets: WorldAssets = { atlas: {} as HTMLImageElement, gems: {} as HTMLImageElement, manifest };
  const scene = new AdventureScene({} as HTMLImageElement, henryAssets, worldMap(sceneryAssets, timberAssets), silentAudio, PLAINS_LEVEL);
  const neutral = { horizontal: 0, jumpHeld: false, jumpPressed: false, pausePressed: false, mutePressed: false };
  scene.confirmSelection();
  for (let index = 0; index < 2; index++) {
    scene.update(1 / 60, { ...neutral, horizontal: 1 });
    scene.update(1 / 60, neutral);
  }
  expect(scene.selectedLevelName).toBe(TREETOP_TIMBERS.name);
  scene.update(1 / 60, { ...neutral, jumpPressed: true });
  const { ctx, images } = recordingContext();
  scene.render(ctx);
  expect(images.some((call) => call[0] === timberAssets.atlas)).toBe(true);
  expect(images.some((call) => call[0] === sceneryAssets.atlas)).toBe(false);
});
const gem = PLAINS_LEVEL.entities.find((entity) => entity.id === 'gem-001')!;
const otherGem = PLAINS_LEVEL.entities.find((entity) => entity.id === 'gem-002')!;
const start = { horizontal: 0, jumpHeld: false, jumpPressed: true, pausePressed: false, mutePressed: false };

it('draws low foreground plants after Henry in both playable scenes', () => {
  const adventure = new AdventureScene({} as HTMLImageElement, henryAssets, worldMap(sceneryAssets), silentAudio, PLAINS_LEVEL);
  adventure.enter();
  adventure.startSelected();
  const preview = new GameplayPreviewScene(henryAssets, sceneryAssets, silentAudio, PLAINS_LEVEL);
  for (const scene of [adventure, preview]) {
    // Move the rendering fixture to a surviving low tuft, rather than assuming
    // the start has foreground decoration. No gameplay claim is made here.
    (scene as unknown as { player: { x: number }; camera: Camera }).player.x = 800;
    (scene as unknown as { camera: Camera }).camera.update(800, 170);
    const { ctx, images } = recordingContext();
    scene.render(ctx);
    const henryIndex = images.findIndex((call) => call[0] === henryAssets.atlas);
    expect(henryIndex).toBeGreaterThan(0);
    expect(images.slice(henryIndex + 1).some((call) => call[0] === sceneryAssets.scenery.foreground)).toBe(true);
  }
});

it('omits entities the run has consumed and keeps the rest', () => {
  const { ctx, images } = recordingContext();
  const camera = new Camera({ width: 426, height: 240, worldWidth: PLAINS_LEVEL.width, worldHeight: PLAINS_LEVEL.height });
  drawWorld(ctx, worldAssets, PLAINS_LEVEL, camera, (entity) => entity.id !== gem.id);
  const drawnAt = (x: number, y: number): boolean =>
    images.some(call => call[0] === worldAssets.gems && call[5] === Math.round(x) - 16 && call[6] === Math.round(y) - 24);
  expect(drawnAt(gem.x, gem.y)).toBe(false);
  expect(drawnAt(otherGem.x, otherGem.y)).toBe(true);
});

it('draws every entity when a scene supplies no run state', () => {
  const { ctx, images, rects } = recordingContext();
  const camera = new Camera({ width: 426, height: 240, worldWidth: PLAINS_LEVEL.width, worldHeight: PLAINS_LEVEL.height });
  drawWorld(ctx, worldAssets, PLAINS_LEVEL, camera);
  // Stars use geometry; gems and other entities use their sprite atlases.
  expect(images).toHaveLength(PLAINS_LEVEL.entities.filter(entity => entity.kind !== 'special').length + 3);
  for (const star of PLAINS_LEVEL.entities.filter(entity => entity.kind === 'special')) {
    expect(rects.some(rect => rect.fillStyle === '#fff7d6' && rect.x === Math.round(star.x) - 2)).toBe(true);
  }
});

it('draws crumbling ledges as stone tiles with deterministic warning cracks', () => {
  const ledge = {
    id: 'test-ledge', kind: 'crumbling-ledge' as const, x: 200, y: 120,
    width: 72, asset: 'stone', layer: 'world' as const,
  };
  const level = {
    ...PLAINS_LEVEL,
    theme: { ...PLAINS_LEVEL.theme, parallax: [] },
    entities: [ledge],
  };
  const camera = new Camera({ width: 426, height: 240, worldWidth: level.width, worldHeight: level.height });
  const stable = recordingContext();
  let stableStrokes = 0;
  stable.ctx.stroke = () => { stableStrokes++; };
  drawWorld(stable.ctx, worldAssets, level, camera);
  const stableTiles = stable.images.filter((call) => call[7] === 24);
  expect(stableTiles.map((call) => call[5])).toEqual([164, 188, 212]);

  const warning = recordingContext();
  let crackStrokes = 0;
  warning.ctx.stroke = () => { crackStrokes++; };
  drawWorld(warning.ctx, worldAssets, level, camera, () => true,
    (entity) => ({ x: entity.x, y: entity.y, warningProgress: 0.75 }));
  const warningTiles = warning.images.filter((call) => call[7] === 24);
  expect(warningTiles.map((call) => call[5])).not.toEqual(stableTiles.map((call) => call[5]));
  expect(crackStrokes - stableStrokes).toBe(2);

  const crumbled = recordingContext();
  drawWorld(crumbled.ctx, worldAssets, level, camera, () => false);
  expect(crumbled.images.filter((call) => call[7] === 24)).toEqual([]);
});

it('keeps Jump above the meadow gems through pickup feedback and clears the hint on takeoff', () => {
  const scene = new AdventureScene({} as HTMLImageElement, henryAssets, worldMap(sceneryAssets), silentAudio, PLAINS_LEVEL);
  scene.startSelected();
  const flowers = PLAINS_LEVEL.entities.find(entity => entity.asset === 'flowers')!;
  for (let frame = 0; frame < 120 && scene.playerX < flowers.x; frame++) {
    scene.update(1 / 60, { ...start, horizontal: 1, jumpPressed: false });
  }
  const approach = recordingContext();
  scene.render(approach.ctx);
  expect(approach.texts.some(label => label.text === '+1')).toBe(true);
  const hint = approach.texts.find(label => label.text === 'Jump')!;
  const arc = approach.images.filter(call => call[0] === sceneryAssets.gems && Number(call[5]) > 0 && Number(call[5]) < 426);
  expect(arc).toHaveLength(3);
  expect(hint.y).toBeLessThan(Math.min(...arc.map(call => Number(call[6]))));
  scene.update(1 / 60, { ...start, horizontal: 1, jumpHeld: true });
  const airborne = recordingContext();
  scene.render(airborne.ctx);
  expect(airborne.texts.some(label => label.text === 'Jump')).toBe(false);
});

it('stops drawing a gem once the adventure collects it', () => {
  const scene = new AdventureScene({} as HTMLImageElement, henryAssets, worldMap(worldAssets), silentAudio, PLAINS_LEVEL);
  scene.enter();
  scene.startSelected();
  const before = recordingContext();
  scene.render(before.ctx);
  const gemCalls = (images: unknown[][]): number =>
    images.filter(call => call[0] === worldAssets.gems && call[5] === Math.round(gem.x) - 16 && call[6] === Math.round(gem.y) - 24).length;
  expect(gemCalls(before.images)).toBe(1);
  Object.assign(scene, { player: createPlayer(gem.x, PLAINS_LEVEL) });
  (scene as unknown as { player: { y: number } }).player.y = gem.y - 34;
  scene.update(1 / 60, { ...start, jumpPressed: false });
  const after = recordingContext();
  scene.render(after.ctx);
  expect(gemCalls(after.images)).toBe(0);
});

it.each([
  { name: 'original atlas', assets: worldAssets },
  { name: 'generated scenery', assets: sceneryAssets },
])('draws the runtime slime position with $name', ({ assets }) => {
  const scene = new AdventureScene({} as HTMLImageElement, henryAssets, worldMap(assets), silentAudio, PLAINS_LEVEL);
  scene.enter();
  scene.startSelected();
  const slime = PLAINS_LEVEL.entities.find((entity) => entity.patrol)!;
  const patrol = slime.patrol!;
  for (let step = 0; step < 60; step++) scene.update(1 / 60, { ...start, jumpPressed: false });
  const { ctx, images } = recordingContext();
  scene.render(ctx);
  // The camera is still at x=0 while Henry stands at the start, so drawn X is world X.
  const drawnX = images.filter((call) => call[0] === assets.slimes && call[1] === 0 && call[2] === 0)
    .map((call) => (call[5] as number) + 24);
  expect(drawnX).not.toContain(slime.x);
  expect(drawnX.some((x) => x > slime.x && x <= patrol.maxX)).toBe(true);
});

it('keeps the HUD left-aligned even after a centered overlay ran', () => {
  const scene = new AdventureScene({} as HTMLImageElement, henryAssets, worldMap(worldAssets), silentAudio, PLAINS_LEVEL);
  scene.enter();
  scene.startSelected();
  const { ctx, texts } = recordingContext();
  ctx.textAlign = 'center';
  scene.render(ctx);
  expect(texts).not.toHaveLength(0);
  const count = texts.find(({ text }) => text === '0')!;
  expect(count.textAlign).toBe('left');
  expect(count.x).toBeGreaterThan(HUD_PLAQUES.health.x);
  expect(count.x).toBeLessThan(HUD_PLAQUES.health.x + HUD_PLAQUES.health.width);
});

// Group adjacent heart pixels into pips, independent of the shape or placement of the row.
function healthPips(rects: FilledRect[]): FilledRect[] {
  const panel = HUD_PLAQUES.health;
  const ink = new Set<string>([HUD_COLORS.full, HUD_COLORS.empty, HUD_COLORS.hit]);
  const pixels = rects.filter(({ x, y, fillStyle, width, height }) =>
    x >= panel.x && x < panel.x + panel.width && y >= panel.y && y < panel.y + panel.height
    && width === 1 && height === 1 && ink.has(String(fillStyle))).sort((a, b) => a.x - b.x);
  return pixels.filter((pixel, index) => !index || pixels[index - 1].x + 1 < pixel.x);
}

function renderedHealthPips(scene: AdventureScene | GameplayPreviewScene, health: number, healthFlashSeconds = 0): FilledRect[] {
  if (scene instanceof AdventureScene) scene.startSelected();
  const run = (scene as unknown as { run: RunState }).run;
  run.health = health;
  run.healthFlashPip = healthFlashSeconds > 0 ? health : null;
  run.healthFlashSeconds = healthFlashSeconds;
  const { ctx, rects } = recordingContext();
  scene.render(ctx);
  return healthPips(rects);
}

it.each([
  ['adventure', () => new AdventureScene({} as HTMLImageElement, henryAssets, worldMap(worldAssets), silentAudio, PLAINS_LEVEL)],
  ['gameplay preview', () => new GameplayPreviewScene(henryAssets, worldAssets, silentAudio, PLAINS_LEVEL)],
] as const)('draws three readable health pips in the %s HUD', (_name, createScene) => {
  const full = renderedHealthPips(createScene(), 3);
  expect(full).toHaveLength(3);
  expect(new Set(full.map(({ fillStyle }) => fillStyle))).toEqual(new Set(['#ff5d5d']));

  const damaged = renderedHealthPips(createScene(), 1);
  expect(damaged.map(({ fillStyle }) => fillStyle)).toEqual(['#ff5d5d', '#31434a', '#31434a']);
});

it('briefly highlights the pip most recently lost', () => {
  const pips = renderedHealthPips(new AdventureScene({} as HTMLImageElement, henryAssets, worldMap(worldAssets), silentAudio, PLAINS_LEVEL), 2, 0.2);
  expect(pips.map(({ fillStyle }) => fillStyle)).toEqual(['#ff5d5d', '#ff5d5d', '#ffda75']);
});

it('briefly highlights the final lost pip after lethal damage refills health', () => {
  const scene = new AdventureScene({} as HTMLImageElement, henryAssets, worldMap(worldAssets), silentAudio, PLAINS_LEVEL);
  scene.startSelected();
  const state = scene as unknown as { player: ReturnType<typeof createPlayer>; run: RunState };
  state.run.health = 1;
  damagePlayer(state.run, state.player, 1, [], PLAINS_LEVEL);

  const { ctx, rects } = recordingContext();
  scene.render(ctx);
  const pips = healthPips(rects);
  expect(pips.map(({ fillStyle }) => fillStyle)).toEqual(['#ffda75', '#ff5d5d', '#ff5d5d']);
});

it('draws the title actions and then the selected trail on the map', () => {
  const scene = new AdventureScene({} as HTMLImageElement, henryAssets, worldMap(worldAssets), silentAudio, PLAINS_LEVEL);
  const { ctx, texts } = recordingContext();
  scene.render(ctx);
  expect(texts.map(({ text }) => text)).toEqual(expect.arrayContaining(['Play', 'Stickers', 'Settings']));
  scene.confirmSelection();
  texts.length = 0;
  scene.render(ctx);
  expect(texts.map(({ text }) => text)).toEqual(expect.arrayContaining(['Plains', 'Explore', 'Race']));
});

it('draws each slab in the level palette and telegraphs its whole path', () => {
  const { ctx } = recordingContext();
  const rects: { style: string; args: number[] }[] = [];
  ctx.fillRect = (...args: number[]) => { rects.push({ style: String(ctx.fillStyle), args }); };
  const platform = { id: 'ferry', from: { x: 600, y: 150 }, to: { x: 700, y: 120 }, width: 48, seconds: 2 };
  const level = { ...PLAINS_LEVEL, platforms: [platform] };
  const camera = new Camera({ width: 426, height: 240, worldWidth: level.width, worldHeight: level.height });
  const body = platformBodyAt(platform, 1);
  drawWorld(ctx, worldAssets, level, camera, () => true, (entity) => entity, [body]);
  expect(rects).toContainEqual({ style: level.theme.ground, args: [body.x, body.y, body.width, body.height] });
  expect(rects).toContainEqual({ style: level.theme.edge, args: [body.x, body.y, body.width, 3] });
  const path = rects.filter((rect) => rect.style === '#ffffff66');
  // Pips along the path plus a marker at each end.
  expect(path.length).toBeGreaterThan(4);
  expect(path.map((rect) => rect.args[0]).some((x) => x <= platform.from.x + platform.width / 2)).toBe(true);
  expect(path.map((rect) => rect.args[0]).some((x) => x >= platform.to.x + platform.width / 2 - 4)).toBe(true);
});


it('marks slippery slopes with a bright band and strokes, and grippy ground with grains', () => {
  const low = recordingContext();
  const strokes: unknown[] = [];
  low.ctx.stroke = () => { strokes.push(low.ctx.strokeStyle); };
  drawSurfaceGrip(low.ctx, { x1: 10, x2: 90, y1: 100, y2: 140, friction: 0.6 }, { x: 10, y: 20 });
  expect(strokes).toContain('#80dbea');
  expect(low.rects.length).toBeGreaterThan(0);
  expect(low.rects[0].width).toBeGreaterThan(low.rects[0].height);
  expect(low.rects[0].y).toBeGreaterThan(80);
  const high = recordingContext();
  drawSurfaceGrip(high.ctx, { x1: 0, x2: 80, y1: 100, y2: 100, friction: 1.4 }, { x: 0, y: 0 });
  expect(high.rects.length).toBeGreaterThan(0);
  expect(high.rects[0].width).toBe(high.rects[0].height);
  for (const friction of [undefined, 1]) {
    const normal = recordingContext();
    drawSurfaceGrip(normal.ctx, { x1: 0, x2: 80, y1: 100, y2: 100, friction }, { x: 0, y: 0 });
    expect(normal.rects).toHaveLength(0);
  }
});


it('keeps friction preview labels readable after the centered loading screen', () => {
  const { ctx, texts } = recordingContext();
  ctx.textAlign = 'center';
  new MovementPreviewScene(henryAssets).render(ctx);
  expect(texts.find(({ text }) => text === 'SLIPPERY 0.6')?.textAlign).toBe('left');
  expect(texts.find(({ text }) => text === 'GRIPPY 1.4')?.textAlign).toBe('left');
});


it.each(LEVELS)('draws $name gems from the shared sprite with a bottom-center anchor', (level) => {
  const drawImage = vi.fn();
  const ctx = { drawImage } as unknown as CanvasRenderingContext2D;
  drawGem(ctx, worldAssets.gems, 100.25, 150.25, level.atlas);
  const cell = level.atlas === 'cove' ? 2 : level.atlas === 'frost' ? 1 : 0;
  expect(drawImage).toHaveBeenCalledExactlyOnceWith(worldAssets.gems, cell * 32, 0, 32, 24, 84, 126, 32, 24);
});

it('distinguishes Cove permanent stone tops from sandy terrain at the actual collision plane',()=>{
  const {ctx,rects}=recordingContext();
  const bodies=SANDY_COVE.platforms!.map(p=>platformBodyAt(p,0));
  drawPlatforms(ctx,SANDY_COVE,{x:1600,y:220},bodies);
  for(const body of bodies) {
    expect(rects).toContainEqual(expect.objectContaining({fillStyle:'#87979b',x:body.x-1600,y:body.y-220,width:body.width,height:body.height}));
    expect(rects).toContainEqual(expect.objectContaining({fillStyle:'#e3e6ce',x:body.x-1600,y:body.y-220,width:body.width,height:3}));
  }
});

it('requires the rollout kit for Quarry bodies instead of silently drawing legacy slabs', () => {
  // Fixture contract: loadWorldAssetMap supplies all three Quarry kits. The existing
  // strict rollout throw is intentional; atlas-only fixture assets are incomplete.
  const rim = QUARRY_RUN.platforms!.find(p => p.id === 'quarry-rim')!;
  const level = { ...QUARRY_RUN, platforms: [rim] }, body = platformBodyAt(rim, 0);
  const { ctx, images, rects } = recordingContext();
  expect(() => drawPlatforms(ctx, level, { x: .25, y: .5 }, [body], worldAssets)).toThrow('Missing Quarry rollout kit: quarry-rim');
  expect(images).toEqual([]);
  expect(rects.some(rect => rect.width === rim.width && rect.height === body.height)).toBe(false);
  const manifest = JSON.parse(readFileSync(new URL('../public/assets/quarry/rollout-v1/manifest.json', import.meta.url), 'utf8'));
  const image = {} as HTMLImageElement;
  expect(() => drawPlatforms(ctx, level, { x: .25, y: .5 }, [body], { ...worldAssets, quarryRollout: { manifest, images: {} } })).toThrow();
  images.length = 0;
  drawPlatforms(ctx, level, { x: .25, y: .5 }, [body], { ...worldAssets, quarryRollout: { manifest, images: { 'quarry-rim': image } } });
  expect(images).toEqual([[image, body.x - .25, body.y - .5]]);
});
