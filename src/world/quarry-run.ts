import type { MovingPlatform } from '../game/platforms';
import type { LevelData, WorldEntity } from './level';
import { SLIME_SPEED } from './slimes';

// Between the first two gems, on the walk from the rim to the upper workings.
export const MINECART_LEVER = { x: 375, y: 140, support: 'quarry-rim', label: 'Minecart' } as const;

/** Permanent one-way rock shelves above the single continuous quarry floor. */
function shelf(id: string, x: number, y: number, width: number): MovingPlatform {
  return { id, from: { x, y }, to: { x, y }, width, seconds: 1 };
}
const checkpoints = [
  { id: 'quarry-checkpoint-upper', x: 450, y: 420 },
  { id: 'quarry-checkpoint-mine', x: 450, y: 700 },
  { id: 'quarry-checkpoint-floor', x: 450, y: 980 },
];
const platforms: readonly MovingPlatform[] = [
  shelf('quarry-rim', 160, 140, 360),
  shelf('quarry-terrace-1', 440, 210, 140),
  shelf('quarry-terrace-2', 280, 280, 240),
  shelf('quarry-star-upper', 600, 280, 160),
  shelf('quarry-terrace-3', 180, 350, 180),
  shelf('quarry-upper', 160, 420, 400),
  shelf('quarry-b-upper-dock', 664, 420, 60),
  // Two open drops. Leave the exit to terrace 7 clear between the mine and dock.
  shelf('quarry-terrace-5', 452, 560, 240),
  shelf('quarry-mine', 160, 700, 400),
  shelf('quarry-terrace-7', 420, 770, 180),
  shelf('quarry-terrace-8', 280, 840, 260),
  shelf('quarry-star-lower', 600, 840, 160),
  shelf('quarry-terrace-9', 180, 910, 200),
  // One-way catch bridges overlap the shafts so an absent carriage costs a local drop.
  // Riding support retains the carriage through these bridges in both directions;
  // the phase/timestep suite verifies that handoff rather than assuming clearance.
  ...[164, 234, 304, 374, 444, 724, 794, 864, 934].flatMap(y => [
    shelf(`quarry-left-outer-${y}`, 0, y, 112),
    ...y === 374 ? [] : [shelf(`quarry-left-inner-${y}`, 112, y, 112)],
  ]),
  { id: 'quarry-lift-a', from: { x: 64, y: 140 }, to: { x: 64, y: 420 }, width: 96, seconds: 4, pause: 1.5 },
  { id: 'quarry-lift-b', from: { x: 724, y: 420 }, to: { x: 724, y: 700 }, width: 96, seconds: 4, pause: 1.5 },
  { id: 'quarry-lift-c', from: { x: 64, y: 700 }, to: { x: 64, y: 980 }, width: 96, seconds: 4, pause: 1.5 },
  // At equal height, the first matching support carries the player. Board B
  // even while it is parked flush with this permanent landing.
  shelf('quarry-b-lower-dock', 640, 700, 180),
];
const gems: readonly (readonly [number, number])[] = [
  [340,122], [410,122], [490,122], [550,192], [470,192],
  [450,262], [370,262], [310,262], [630,262], [700,262],
  [220,332], [320,332], [270,402], [470,402], [535,402],
  [586,440], [591,487], [550,682], [566,542], [436,551],
  [397,594], [365,638], [300,682], [500,682], [734,682],
  [540,752], [500,752], [480,822], [380,822], [310,822],
  [630,822], [710,822], [240,892], [330,892], [280,962], [500,962], [570,962],
];

export const QUARRY_RUN: LevelData = {
  id: 'quarry', name: 'QUARRY RUN', atlas: 'plains',
  theme: {
    slimeAccessory: 'miner', material: 'stone',
    weather: { kind: 'dust', count: 20, color: '#d7c2a650', drift: 2, fall: 1, sway: 3 },
    backdrop: { row: 0, support: '#4b535860' },
    sky: '#657b8c', ground: '#59616a', edge: '#b1c77d',
    parallax: [],
  },
  width: 820, height: 1080, minX: 0, maxX: 820,
  start: { x: 300, y: 140 },
  finish: { x: 680, y: 980, asset: 'finish-arch', supportOnly: true },
  dropView: { start: 420, end: 560, lead: 52, transition: 70 },
  retrace: { x: 470, y: 980 }, progressAxis: 'y', checkpointActivation: 'grounded',
  surfaces: [{ x1: 0, x2: 820, y1: 980, y2: 980 }],
  checkpoints, platforms, landingBands: [{ x: 450, width: 100 }],
  entities: [
    // Short jump encounters on permanent shelves, clear of flags, docks and lift handoffs.
    ...[
      { id: 'quarry-slime-upper', supportId: 'quarry-terrace-2', x: 390, y: 280, minX: 350, maxX: 430 },
      { id: 'quarry-slime-middle', supportId: 'quarry-terrace-5', x: 504, y: 560, minX: 500, maxX: 526 },
      { id: 'quarry-slime-lower', supportId: 'quarry-terrace-8', x: 400, y: 840, minX: 360, maxX: 440 },
    ].map(({ id, supportId, x, y, minX, maxX }): WorldEntity => ({
      id, kind: 'slime', asset: 'slime', layer: 'world', x, y,
      patrol: { supportId, minX, maxX, speed: SLIME_SPEED },
    })),
    ...gems.map(([x, y], index): WorldEntity => ({
      id: index < 31 ? `quarry-gem-${String(index + 1).padStart(3, '0')}` : `quarry-bonus-${String(index - 30).padStart(3, '0')}`,
      kind: 'gem', asset: 'gem', layer: 'world', x, y,
    })),
    ...[[660,262], [694,402], [660,822]].map(([x,y], index): WorldEntity => ({
      id: `quarry-special-${index + 1}`, kind: 'special', asset: 'special', layer: 'world', x, y,
    })),
    ...checkpoints.map(point => ({ ...point, kind: 'checkpoint' as const, asset: 'checkpoint', layer: 'world' as const })),
  ],
};
