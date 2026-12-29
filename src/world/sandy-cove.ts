import type { MovingPlatform } from '../game/platforms';
import { surfaceY, type Surface, type Terrain } from '../game/movement';
import type { LevelData, WorldEntity } from './level';
import { SLIME_SPEED } from './slimes';

const width = 4200;
// A continuous, reversible shoreline. Only the explicitly marked short patches slow walking.
const contour: readonly (readonly [number, number])[] = [
  [0, 360], [75, 360], [105, 360], [120, 360], [220, 312], [380, 312],
  [500, 352], [520, 352], [600, 352], [620, 352], [740, 304], [840, 304],
  [940, 368], [1100, 368], [1220, 320], [1400, 320],
  [1620, 320], [1660, 344], [1860, 344], [1900, 320], [2160, 320],
  [2200, 344], [2500, 344], [2560, 320], [2800, 320],
  [2920, 320], [3000, 344], [3040, 344], [3220, 344], [3480, 344],
  [3600, 296], [3740, 296], [3820, 248], [3900, 248], [3980, 200], [width, 200],
];
const sandStarts = new Set([75, 520]);
const waterStarts = new Set([1660, 2200, 3040]);
const terrain: Terrain = {
  minX: 0, maxX: width - 18, // Leave room for Henry's outstretched arms at the viewpoint.
  surfaces: contour.slice(1).map(([x2, y2], index): Surface => {
    const [x1, y1] = contour[index];
    return { x1, x2, y1, y2,
      ...(sandStarts.has(x1) ? { material: 'sand' as const, speedMultiplier: 0.8 } : {}),
      ...(waterStarts.has(x1) ? { material: 'water' as const, speedMultiplier: 0.65 } : {}),
    };
  }),
};
const checkpoints = [1320, 2070, 3706].map((x, index) => ({
  id: `cove-checkpoint-${index + 1}`, x, y: surfaceY(terrain, x),
}));
function grounded(kind: WorldEntity['kind'], asset: string, x: number, index: number): WorldEntity {
  return { id: `cove-${kind}-${index + 1}`, kind, asset, x, y: surfaceY(terrain, x),
    layer: kind === 'decoration' ? 'back' : 'world' };
}
// Single coordinates follow the beach. Pairs trace the optional route above it.
const gems: readonly (number | readonly [number, number])[] = [
  100, 180, 260, 330, 450, 550, 680, 780, 900, 1140, 1260, 1360,
  1480, 1590, 1660, [1750, 265], 1850, 1950, 2050, 2150, [2260, 267], [2420, 266], 2530, 2640,
  2760, 2870, [3040, 254], [3100, 212], 3160, [3310, 196], [3375, 224], 3576,
  3750, 3895, 3990, 4090,
];
const springX = 3450;
const castleX = 3646;

// Each rock sits above a beach gem. Leave a clear walk underneath and room
// on either end to climb up, turn around and take another jump.
const snorkelRocks = [780, 1480, 2760].map((x, index): MovingPlatform => {
  const width = 140;
  const top = { x: x - width / 2, y: surfaceY(terrain, x) - 54 };
  return { id: `cove-snorkel-rock-${index + 1}`, from: top, to: top, width, seconds: 1 };
});

const platforms: readonly MovingPlatform[] = [
  ['cove-hollow-shelf', 980, 297, 140],
  ['cove-pool-stone-1', 1700, 283, 100],
  ['cove-pool-stone-2', 2230, 285, 90],
  ['cove-pool-stone-3', 2380, 284, 90],
  // A short hop over the water, then a longer jump to the spring ledge.
  ['cove-bay-ledge-1', 2935, 272, 140],
  ['cove-bay-ledge-2', 3120, 260, 160],
  ['cove-bay-ledge-3', 3378, 272, 180],
].map(([id, x, y, width]) => ({ id: id as string, from: { x: x as number, y: y as number },
  to: { x: x as number, y: y as number }, width: width as number, seconds: 1 }));

export const SANDY_COVE: LevelData = {
  id: 'cove', name: 'SANDY COVE', atlas: 'cove',
  gemArcs: [
    ['cove-bonus-4', 'cove-gem-30', 'cove-gem-31'],
    ['cove-bonus-3', 'cove-bonus-5', 'cove-bonus-6'],
  ],
  width, height: 480, ...terrain,
  start: { x: 60, y: 360 },
  finish: { x: 4140, y: 200, asset: 'finish-arch', supportOnly: true,
    rearmBelowY: 250, rearmLeftX: 3960 },
  retrace: { x: 4030, y: 200 }, verticalCamera: true, cameraLead: 45,
  // Frame the rocks below the HUD and give a returning player the same run-up.
  crossingView: { left: 360, right: 3180, descentX: 3050, deckY: 292, catchY: 420 },
  springView: { startX: 2800, springX, landingX: castleX, landingY: surfaceY(terrain, castleX) },
  checkpointActivation: 'grounded',
  sections: [
    { x: 0, name: 'Beach dunes' }, { x: 900, name: 'Palm hollow' },
    { x: 1400, name: 'Island pools' }, { x: 2800, name: 'Sheltered bay' },
    { x: 3740, name: 'Beach viewpoint' },
  ],
  theme: {
    slimeAccessory: 'snorkel', material: 'sand',
    weather: { kind: 'spray', count: 18, color: '#dbf9ff70', drift: 8, fall: -5, sway: 3 },
    sky: '#a9e8ec', ground: '#eacb85', edge: '#87603c',
    parallax: [150, 700, 1240, 1800, 2320].map((x) => ({ asset: 'hills', x, y: 110, scale: 3 })),
  },
  checkpoints, platforms: [...platforms, ...snorkelRocks],
  entities: [
    // Leave both sides of the mound walkable and every pickup in front of it.
    { ...grounded('sand-pile', 'sandcastle', 590, 0), layer: 'back' },
    { id: 'cove-spring-1', kind: 'spring', asset: 'spring', x: springX, y: 272, layer: 'world', stepSpring: true },
    ...snorkelRocks.map((rock, index): WorldEntity => {
      const x = rock.from.x + rock.width / 2;
      return { id: `cove-slime-${index + 1}`, kind: 'slime', asset: 'slime', layer: 'world', x, y: rock.from.y,
        patrol: { supportId: rock.id, jumpThrough: true, minX: x - 14, maxX: x + 14, speed: SLIME_SPEED } };
    }),
    ...gems.map((position, index): WorldEntity => {
      const [x, y] = typeof position === 'number' ? [position, surfaceY(terrain, position) - 18] : position;
      return { id: `cove-gem-${index + 1}`, kind: 'gem', asset: 'gem', x, y, layer: 'world' };
    }),
    // The middle ledge's gem marks takeoff. The other three bay bonuses
    // follow one forward bounce all the way to the headland.
    ...[[1065, 279], [950, 318], [3465, 220], [3240, 242], [3556, 196], [3592, 230]]
      .map(([x, y], index): WorldEntity => ({ id: `cove-bonus-${index + 1}`, kind: 'gem', asset: 'gem', x, y, layer: 'world' })),
    ...([
      [295, 'stone'], [820, 'tree'], [1295, 'tree'], [1510, 'tree'], [1990, 'stone'],
      [2685, 'tree'], [2830, 'tree'], [castleX, 'sandcastle'], [4050, 'stone'],
    ] as const).map(([x, asset], index) => grounded('decoration', asset, x, index)),
    ...checkpoints.map((checkpoint): WorldEntity => ({ ...checkpoint, kind: 'checkpoint', asset: 'checkpoint', layer: 'world' })),
  ],
};
