import { BASES, BLOCKS, HOIST_SECONDS, type Placement, type YardCrane } from '../game/yard-crane';
import type { WorldAssets } from './assets';
import { drawDropGuide, drawStationBackground } from './station';
import { YARD_CRANE } from './sunset-site';

export function drawYardEntrance(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement,
  camera: { x: number; y: number }, placed: readonly Placement[]): void {
  const x = Math.round(YARD_CRANE.x - camera.x), y = Math.round(YARD_CRANE.y - camera.y);
  ctx.drawImage(sheet, 20, 26, 40, 40, x - 17, y - 34, 34, 34);
  // Keep both miniature stacks between the two gems, in placement order.
  const heights = [y, y];
  for (const { block, base } of placed) {
    heights[base] -= 8;
    ctx.drawImage(sheet, 48 * block, 0, 48, BLOCK_HEIGHT, x + (base ? 1 : -15), heights[base], 14, 8);
  }
}

const BLOCK_HEIGHT = 26;
const DECK = 192;
const BASE_TOP = DECK - 12;
const HOOK = 78;

function block(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, index: number, x: number, y: number): void {
  ctx.drawImage(sheet, 48 * index, 0, 48, BLOCK_HEIGHT, x - 24, y, 48, BLOCK_HEIGHT);
}

export function drawYardCrane(ctx: CanvasRenderingContext2D, world: WorldAssets, visit: YardCrane, reduced: boolean): void {
  const sheet = world.crane!;
  const { x, phase, placed, load, age } = visit;
  const lifting = phase === 'lifting', lowering = phase === 'lowering';
  const carrying = phase === 'carry';
  drawStationBackground(ctx, world);
  const yard = world.siteTerrain!.runs.get('site-yard')!.image;
  ctx.drawImage(yard, 0, DECK);
  for (let i = 0; i < 5; i++) ctx.drawImage(sheet, 60, 26, 84, 18, 3 + i * 84, 35, 84, 14);

  const progress = reduced ? 1 : Math.min(1, age / HOIST_SECONDS);
  const reach = Math.sin(progress * Math.PI);
  // Descend to the chosen piece, then lift it clear. A placement is already
  // committed during lowering, but only draw it once on the moving hook.
  const pickupY = DECK - BLOCK_HEIGHT;
  const moving = lowering ? placed.at(-1) : undefined;
  const held = moving?.block ?? load;
  const selected = visit.base;
  const heights = BASES.map(() => BASE_TOP);
  BASES.forEach((cx, i) => {
    ctx.drawImage(world.siteTerrain!.ferry, cx - 40, BASE_TOP, 80, 15);
    if (carrying && selected === i) {
      ctx.fillStyle = '#fff59a';
      ctx.fillRect(cx - 37, BASE_TOP + 3, 74, 4);
    }
  });
  for (const item of placed) {
    if (item === moving) continue;
    heights[item.base] -= BLOCK_HEIGHT;
    block(ctx, sheet, item.block, BASES[item.base], heights[item.base]);
  }
  const choosing = phase === 'pick' && placed.length < BLOCKS.length;
  const pickup = visit.block;
  BLOCKS.forEach(({ x: cx }, i) => {
    if ((i === load && (!lifting || progress >= 0.5)) || placed.some(p => p.block === i)) return;
    if (choosing && i === pickup) {
      ctx.fillStyle = '#fff59a';
      ctx.fillRect(cx - 27, pickupY - 3, 54, BLOCK_HEIGHT + 5);
    }
    block(ctx, sheet, i, cx, pickupY);
  });

  const target = carrying && selected >= 0 ? BASES[selected] : choosing && pickup >= 0 ? BLOCKS[pickup].x : x;
  const cx = Math.round(target + (x - target) * 0.25);
  const landing = heights[selected] ?? BASE_TOP;
  const hook = Math.round(HOOK + reach * (lifting ? pickupY - HOOK : lowering ? landing - BLOCK_HEIGHT - HOOK : 0));
  if (choosing || carrying) {
    const valid = carrying ? selected >= 0 : pickup >= 0;
    const bottom = carrying ? landing : pickupY;
    if (carrying && valid) {
      ctx.fillStyle = '#11273d88';
      ctx.fillRect(target - 24, bottom - BLOCK_HEIGHT, 48, BLOCK_HEIGHT);
      ctx.fillStyle = '#ffed7a';
      ctx.fillRect(target - 24, bottom - 3, 48, 3);
    }
    drawDropGuide(ctx, cx, hook + (carrying ? BLOCK_HEIGHT : 0), bottom - 4, valid);
  }
  if (held !== undefined && (carrying || (lifting && progress >= 0.5) || lowering)) {
    block(ctx, sheet, held, cx, lowering && progress >= 0.5 ? landing - BLOCK_HEIGHT : hook);
  }
  ctx.fillStyle = '#102536';
  ctx.fillRect(cx - 2, 44, 4, hook - 64);
  ctx.drawImage(sheet, 0, 26, 20, 35, cx - 10, hook - 34, 20, 35);

  if (visit.complete && !lowering) {
    const center = BASES[placed[0].base];
    const spread = reduced ? 0 : Math.round(Math.min(1, (age - HOIST_SECONDS) * 3) * 10);
    ctx.fillStyle = '#fff8ae';
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      const sx = center + side * (31 + spread + i * 4), sy = BASE_TOP - 33 * i - 9;
      ctx.fillRect(sx - 4, sy - 1, 9, 3);
      ctx.fillRect(sx - 1, sy - 4, 3, 9);
    }
  }
}
