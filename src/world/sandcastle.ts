import { drawKitButton, type InterfaceKit } from '../art/interface-kit';
import type { InputSource } from '../core/input';
import type { Facing } from '../game/movement';
import type { Rect } from '../game/adventure-scene';

export const SCOOP_SECONDS = 0.32;
const RISE_SECONDS = 0.24;

/** The planted spade, the scoop in Henry's hand and the castle share one sheet. */
function spade(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, x: number, y: number, angle: number): void {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(angle);
  ctx.drawImage(sheet, 74, 0, 16, 32, -8, -12, 16, 32);
  ctx.restore();
}

export function drawSandcastle(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement,
  x: number, y: number, age: number | undefined, reduced: boolean): void {
  x = Math.round(x);
  y = Math.round(y);
  if (x < -50 || x > 476) return;
  if (age === undefined) spade(ctx, sheet, x - 8, y - 24, -0.32);
  if (age === undefined || (!reduced && age < SCOOP_SECONDS)) {
    ctx.drawImage(sheet, 0, 38, 64, 17, x - 32, y - 17, 64, 17);
    return;
  }

  // Reveal the walls from the sand without stretching the masonry or the shell.
  const rise = reduced ? 1 : Math.min(1, (age - SCOOP_SECONDS) / RISE_SECONDS);
  const height = Math.round(36 - 22 * (1 - rise) ** 2);
  ctx.drawImage(sheet, 0, 0, 72, height, x - 36, y - height, 72, height);
  if (rise < 1) return;
  ctx.drawImage(sheet, 92, 0, 20, 24, x + 17, y - 58, 20, 24);
  if (age >= 1.3) return;
  const spread = reduced ? 0 : Math.round((age - SCOOP_SECONDS - RISE_SECONDS) * 12);
  ctx.save();
  ctx.fillStyle = '#fff9bb';
  for (const side of [-1, 1]) {
    for (const [dx, dy] of [[38, 29], [26, 49], [9, 57]]) {
      const px = x + side * (dx + spread), py = y - dy - spread;
      ctx.fillRect(px - 3, py - 1, 6, 2);
      ctx.fillRect(px - 1, py - 3, 2, 6);
    }
  }
  ctx.restore();
}

export function drawScoop(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement,
  x: number, feet: number, facing: Facing, age: number): void {
  const t = age / SCOOP_SECONDS;
  const dip = Math.sin(Math.PI * t);
  spade(ctx, sheet, x + facing * (13 + 3 * dip), feet - 24 + 4 * dip + 7 * t * t, facing * (-0.45 + 0.4 * dip - t * t));
  if (t < 0.5) return;
  // A few grains follow the blade up out of the mound.
  const lift = (t - 0.5) * 2;
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const px = Math.round(x + facing * (21 + lift * (i * 4 + 4)));
    const py = Math.round(feet - 4 - 14 * lift - (i % 3) * Math.sin(lift * Math.PI) * 5);
    ctx.fillStyle = '#aa511d';
    ctx.fillRect(px, py, 3, 3);
    ctx.fillStyle = '#ffda75';
    ctx.fillRect(px, py, 2, 2);
  }
  ctx.restore();
}

/** One tap target spans both the illustrated button above Henry and the pile below. */
export function sandcastleTarget(pile: { x: number; y: number }, camera: { x: number; y: number }, source: InputSource): Rect {
  const width = source === 'controller' ? 136 : source === 'touch' ? 86 : 104;
  return { x: Math.round(pile.x - camera.x) - width / 2, y: Math.round(pile.y - camera.y) - 84, width, height: 84 };
}

export function drawBuildPrompt(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, ui: InterfaceKit | undefined,
  target: Rect, source: InputSource): void {
  const { x, y, width } = target;
  ctx.save();
  drawKitButton(ctx, ui, { ...target, height: 30 }, { fill: '#17333b', selectedFill: '#ffda75' });
  ctx.drawImage(sheet, 0, 0, 72, 36, x + width - 36, y + 10, 28, 14);
  ctx.drawImage(sheet, 92, 0, 20, 24, x + width - 15, y + 3, 7, 9);
  ctx.textAlign = 'center';
  if (source !== 'touch') {
    const keyWidth = source === 'controller' ? 46 : 16;
    ctx.fillStyle = '#ffda75';
    ctx.fillRect(x + 8, y + 7, keyWidth, 16);
    ctx.fillStyle = '#10252c';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(source === 'controller' ? 'D-pad ↑' : 'E', x + 8 + keyWidth / 2, y + 18);
  }
  ctx.fillStyle = '#fff9bb';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('Build', x + width - 58, y + 19);
  ctx.fillStyle = '#10252c';
  for (let i = 0; i < 5; i++) ctx.fillRect(x + width / 2 - 5 + i, y + 30 + i, 10 - 2 * i, 1);
  ctx.restore();
}
