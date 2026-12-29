import type { HenryAssets } from '../art/henry';
import { HOPPERS, ROLL_SECONDS, TIP_SECONDS, type Minecart } from '../game/minecart';
import { drawMenuHenry } from '../game/title-screen';
import type { WorldAssets } from './assets';
import { MINECART_LEVER } from './quarry-run';
import { drawDropGuide, drawStationBackground } from './station';

function cart(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, loaded: boolean, angle = 0): void {
  // The axle stays on the track while the bucket tips.
  ctx.drawImage(sheet, 0, 30, 56, 14, -28, -14, 56, 14);
  ctx.save();
  ctx.translate(0, -24);
  ctx.rotate(angle);
  ctx.translate(0, 24);
  ctx.drawImage(sheet, 0, 0, 56, 31, -28, -44, 56, 31);
  if (loaded) ctx.drawImage(sheet, 32, 52, 48, 26, -21, -56, 42, 19);
  ctx.restore();
}

/** These small props are part of the rim scenery and provide no support. */
export function drawMinecartLever(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement,
  camera: { x: number; y: number }, delivered?: Minecart['hopper']): void {
  const x = Math.round(MINECART_LEVER.x - camera.x), y = Math.round(MINECART_LEVER.y - camera.y);
  if (y < 0 || y > 280) return;
  ctx.drawImage(sheet, 0, 52, 32, 34, x - 14, y - 30, 28, 30);
  if (delivered) drawSmallHopper(ctx, sheet, x - 107, y - 2, HOPPERS.indexOf(delivered));
  else {
    ctx.save();
    ctx.translate(x - 107, y - 2);
    ctx.scale(0.55, 0.55);
    cart(ctx, sheet, true);
    ctx.restore();
  }
}

/** The picture and the delivered load both use the actual bin, scaled from the station floor. */
export function drawSmallHopper(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, x: number, feet: number, index: number): void {
  ctx.save();
  ctx.translate(x, feet);
  ctx.scale(0.42, 0.42);
  ctx.translate(0, -195);
  hopper(ctx, sheet, 0, index, false, true);
  ctx.restore();
}

function hopper(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, x: number, index: number,
  selected: boolean, filled: boolean): void {
  if (selected) {
    ctx.fillStyle = '#172537';
    ctx.fillRect(x - 43, 138, 86, 5);
    ctx.fillStyle = '#ffdf63';
    ctx.fillRect(x - 42, 139, 84, 3);
    for (const side of [-1, 1]) {
      ctx.fillRect(x + side * 42 - 1, 139, 3, 14);
      ctx.fillRect(x + side * 43 - 2, 162, 5, 5);
    }
  }
  ctx.drawImage(sheet, 56 + index * 76, 0, 76, 52, x - 38, 143, 76, 52);
  if (filled) {
    ctx.drawImage(sheet, 32, 52, 48, 26, x - 29, 126, 58, 29);
    ctx.drawImage(sheet, 56 + index * 76, 13, 76, 7, x - 38, 156, 76, 7);
  }
}

function tumble(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, x: number, t: number): void {
  const side = x < 213 ? -1 : 1;
  for (let i = 0; i < 6; i++) {
    const fall = (t - 0.2 - i * 0.047) * 1.87;
    if (fall < 0 || fall > 1) continue;
    ctx.save();
    ctx.translate(Math.round(x + side * 22 * (1 - fall) + (i - 2.5) * 7 * fall),
      Math.round(84 + 66 * fall * fall));
    ctx.rotate(fall * (i % 2 ? 6 : -5));
    ctx.drawImage(sheet, 33 + (i % 3) * 15, 61, 15, 16, -8, -8, 16, 16);
    ctx.restore();
  }
}

export function drawMinecart(ctx: CanvasRenderingContext2D, world: WorldAssets, henry: HenryAssets,
  visit: Minecart, reduced: boolean): void {
  const sheet = world.minecart!;
  const { phase, age, hopper: target } = visit;
  drawStationBackground(ctx, world);
  ctx.drawImage(world.quarryFloor!.image, 0, 0, 426, 48, 0, 192, 426, 48);
  drawMenuHenry(ctx, henry, 35, 193, reduced ? 0 : age, false, 1);
  ctx.drawImage(sheet, 0, 52, 32, 34, 48, 167, 24, 26);

  // The short incline meets the horizontal tipping rail at x=78.
  ctx.save();
  ctx.translate(78, 98);
  ctx.rotate(0.42);
  ctx.drawImage(sheet, 80, 52, 56, 12, -88, 0, 90, 10);
  ctx.restore();
  for (let i = 0; i < 6; i++) ctx.drawImage(sheet, 80, 52, 56, 12, 76 + i * 54, 98, 56, 10);

  const rolling = !reduced && phase === 'rolling';
  const guided = target ? Math.round(target.x + (visit.x - target.x) * 0.35) : visit.x;
  const x = rolling ? Math.round(visit.x * (age / ROLL_SECONDS) ** 1.4) : guided;
  const tip = phase === 'tipping' ? age / TIP_SECONDS : 0;
  const filled = phase === 'filled' || (phase === 'tipping' && (reduced || tip > 0.7));
  if (phase === 'aiming') drawDropGuide(ctx, x, 108, 137, !!target);
  if (phase === 'tipping' && !reduced) tumble(ctx, sheet, x, tip);
  HOPPERS.forEach((bin, i) => hopper(ctx, sheet, bin.x, i, target === bin, filled && target === bin));

  ctx.save();
  ctx.translate(x, 98 - Math.round(Math.max(0, 78 - x) * Math.tan(0.42)));
  if (x < 78) ctx.rotate(0.42);
  const angle = reduced ? 0 : 1.85 * Math.sin(tip * Math.PI) * (x < 213 ? -1 : 1);
  cart(ctx, sheet, phase === 'aiming' || phase === 'rolling' || (tip > 0 && tip < 0.2 && !reduced), angle);
  ctx.restore();
}
