import type { MovingPlatform } from '../game/platforms';
import type { LevelData, WorldEntity } from './level';

function bough(id: string, left: number, right: number, y: number): MovingPlatform {
  return { id: `timber-${id}`, from: { x: left, y }, to: { x: left, y }, width: right - left, seconds: 1 };
}

// Top faces are authored with the return at the same time as the ascent. The
// zigzag uses the opposite end of each bough; no top needs drop-through input.
const platforms: readonly MovingPlatform[] = [
  bough('low-1', 240, 440, 1020),
  bough('low-2', 360, 560, 960),
  // Catch a continued leftward run after the first slime bounce.
  bough('star-1', 40, 210, 960),
  bough('fork', 170, 620, 900),
  // Leave the drop to the first slime open between the left catch and fork.
  bough('fork-left-1', 280, 420, 840),
  bough('fork-right-1', 470, 640, 840),
  bough('fork-left-2', 260, 470, 780),
  bough('fork-right-2', 420, 620, 780),
  bough('shared', 360, 540, 720),
  bough('middle', 40, 620, 660),
  // Two paths share the original branch artwork. The wide left bough at
  // 600 catches overruns and drops Henry just past the spring for a retry.
  // Both paths meet at 480, leaving the drop onto the second slime open.
  bough('spring', 55, 205, 480),
  bough('approach-1', 40, 260, 600),
  bough('approach-2', 340, 580, 540),
  bough('spring-reward', 135, 295, 540),
  bough('spring-catch', 325, 475, 600),
  bough('approach-3', 205, 425, 480),
  bough('canopy', 180, 620, 420),
  bough('upper-1', 330, 550, 360),
  bough('star-3-catch', 40, 240, 360),
  bough('upper-2', 230, 450, 300),
  bough('star-3', 60, 200, 300),
  bough('upper-3', 350, 530, 240),
  bough('lookout', 250, 590, 180),
  ...[
    [240, 570, 740], [300, 520, 660], [360, 580, 740],
    [480, 580, 740], [540, 520, 660], [600, 580, 740],
    [720, 580, 740], [780, 520, 660], [840, 580, 740],
    // The low y960 bough ends at 560; this separate return starts at 620,
    // leaving 60px for a full-body left walk-off onto the y1020 return.
    [960, 620, 740], [1020, 520, 660],
  ].map(([y, left, right]) => bough(`return-${y}`, left, right, y)),
  // Outer wrong-end walk-offs land here, then feed back into the zigzag.
  ...[300, 420, 540, 660, 780, 900, 1020].map(y => bough(`outer-catch-${y}`, 700, 820, y)),
  bough('middle-left-catch', 40, 290, 720),
  bough('middle-left-catch-2', 40, 250, 780),
  bough('middle-left-catch-3', 40, 160, 840),
];

const checkpoints = [
  { id: 'timber-checkpoint-fork', x: 510, y: 900 },
  { id: 'timber-checkpoint-middle', x: 425, y: 660 },
  { id: 'timber-checkpoint-canopy', x: 500, y: 420 },
];

// Support heights, not terrain heights: all thirty-three remain local to a
// branch approach or landing and retain stable collectible IDs.
const gemPlaces: readonly (readonly [number, number])[] = [
  [260, 1080], [330, 1020], [410, 1020], [410, 960], [500, 960],
  [185, 960], [320, 900], [370, 900], [540, 900],
  [140, 840], [350, 840], [530, 840], [320, 780], [440, 780], [550, 780],
  [440, 720], [490, 720], [190, 480], [350, 660], [500, 660],
  // Run left through the two gems on the launch arc into the balcony star.
  [360, 600], [425, 600], [250, 600], [232, 540],
  [395, 540], [95, 600], [300, 480], [405, 480],
  [210, 420], [410, 420], [400, 360], [320, 300], [440, 240],
];

const entities: WorldEntity[] = [
  // Reused round bushes sit on branch tops, behind Henry and collectibles.
  ...[[300, 1020], [590, 900], [90, 840], [590, 780],
    [570, 660], [620, 540], [590, 420], [275, 180]].map(([x, y], index) => ({
    id: `timber-bush-${index + 1}`, kind: 'decoration' as const,
    x, y, asset: 'bush', layer: 'back' as const,
  })),
  // Each hop sits under a gap in the tier above so a normal jump from
  // the same bough can reach the slime on the way down.
  ...[[200, 900], [500, 540], [265, 420]].map(([x, y], index) => ({
    id: `timber-slime-${index + 1}`, kind: 'slime' as const,
    x, y, asset: 'slime', layer: 'world' as const,
    bounce: { amplitude: 6, seconds: 2 },
  })),
  ...gemPlaces.map(([x, supportY], index) => ({
    id: `timber-gem-${String(index + 1).padStart(3, '0')}`, kind: 'gem' as const,
    x, y: supportY - 18, asset: 'gem', layer: 'world' as const,
  })),
  ...[[115, 960], [185, 540], [110, 300]].map(([x, supportY], index) => ({
    id: `timbers-special-${index + 1}`, kind: 'special' as const, x,
    y: supportY - 25, asset: 'special', layer: 'world' as const,
  })),
  { id: 'timber-spring-1', kind: 'spring', x: 285, y: 660, asset: 'spring', layer: 'world', stepSpring: true },
  ...checkpoints.map(point => ({ ...point, kind: 'checkpoint' as const, asset: 'checkpoint', layer: 'world' as const })),
];

export const TREETOP_TIMBERS: LevelData = {
  id: 'timbers', name: 'TREETOP TIMBERS', atlas: 'timbers',
  gemArcs: [['timber-gem-023', 'timber-gem-024']],
  theme: {
    slimeAccessory: 'leaf', material: 'wood',
    weather: { kind: 'leaves', count: 14, color: '#b5a05b80', drift: 6, fall: 8, sway: 10 },
    backdrop: { row: 1, support: '#60443260' },
    sky: '#d97667', ground: '#704126', edge: '#e6a04b', parallax: [],
  },
  // Outer left boughs/catches begin at x40. The play bound meets their wood
  // tops, so a held-left miss cannot slip through an unguarded 40px sky strip.
  width: 820, height: 1180, minX: 40, maxX: 820,
  start: { x: 100, y: 1080 },
  finish: { x: 530, y: 180, asset: 'finish-arch', supportOnly: true, boundedWidth: 46, rearmBelowY: 240, rearmLeftX: 300 },
  retrace: { x: 440, y: 180 }, progressAxis: 'y', checkpointActivation: 'grounded',
  forkView: { centerX: 330, baseY: 660, balconyY: 540, exitX: 580 },
  surfaces: [{ x1: 40, x2: 820, y1: 1080, y2: 1080 }],
  checkpoints, platforms, entities,
  landingBands: [{ x: 330, width: 120 }, { x: 270, width: 150 }, { x: 440, width: 140 }],
};
