import { animationFrame } from '../art/animation';
import type { HenryAssets } from '../art/henry';
import type { InterfaceKit } from '../art/interface-kit';
import { drawMenuChoice } from './menu-choice';
import { drawFacingSprite } from '../art/sprite';
import type { InputSource } from '../core/input';
import type { WorldAssets } from '../world/assets';
import { Camera } from '../world/camera';
import { PLAINS_LEVEL, type LevelData } from '../world/level';
import { drawWorld } from '../world/renderer';
import { surfaceY, type Facing } from './movement';

export const TITLE_BUTTONS = [
  { label: 'Play', x: 300, y: 72, width: 114, height: 30 },
  { label: 'Stickers', x: 300, y: 108, width: 114, height: 26 },
  { label: 'Settings', x: 300, y: 140, width: 114, height: 26 },
] as const;

// A single quiet stretch of Plains. The logo and controls stay above Henry's running lane.
const titlePlains: LevelData = {
  ...PLAINS_LEVEL, width: 426, maxX: 426, landingBands: [],
  entities: [{ id: 'stone', kind: 'decoration', x: 339, y: 208, asset: 'stone', layer: 'back' }],
  surfaces: [
    { x1: 0, x2: 82, y1: 194, y2: 208 },
    { x1: 82, x2: 350, y1: 208, y2: 208 },
    { x1: 350, x2: 426, y1: 208, y2: 190 },
  ],
};
const titleCamera = Camera.forLevel(titlePlains);

export function drawMenuHenry(ctx: CanvasRenderingContext2D, henry: HenryAssets,
  x: number, feet: number, seconds: number, running: boolean, facing: Facing): void {
  const { anchor, animations, frames } = henry.manifest;
  const frame = frames[animationFrame(running ? animations.run : animations.idle, seconds)];
  drawFacingSprite(ctx, henry.atlas, frame, Math.round(x) - anchor.x, Math.round(feet) - anchor.y, 48, 48, facing);
}

export function drawTitle(ctx: CanvasRenderingContext2D, world: WorldAssets, logo: HTMLImageElement, henry: HenryAssets,
  ui: InterfaceKit | undefined, selected: number, source: InputSource, seconds: number, reducedMotion: boolean, backgroundOnly: boolean): void {
  ctx.save();
  drawWorld(ctx, world, titlePlains, titleCamera);
  if (!backgroundOnly) {
    // Turn at the sides of the open lane so Henry is always visible and never runs under a button.
    const distance = (46 + seconds * 84) % 508;
    const x = reducedMotion ? 70 : 24 + Math.min(distance, 508 - distance);
    drawMenuHenry(ctx, henry, x, surfaceY(titlePlains, x), reducedMotion ? 0 : seconds,
      !reducedMotion, reducedMotion || distance < 254 ? 1 : -1);
    ctx.drawImage(logo, 8, 3);
    TITLE_BUTTONS.forEach((button, index) => {
      drawMenuChoice(ctx, ui, { ...button, selected: index === selected }, source, index === 0 ? 'play' : undefined);
    });
  }
  ctx.restore();
}
