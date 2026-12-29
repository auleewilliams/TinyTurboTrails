import { drawKitButton, type InterfaceKit } from '../art/interface-kit';
import { drawCenteredText, drawIcon, drawKey, UI_FONT } from '../art/interface-text';
import type { InputSource } from '../core/input';
import type { Rect } from '../game/adventure-scene';
import { surfaceY, type Terrain } from '../game/movement';
import type { Snowball } from '../game/snowball';
import { ICE_BOWL } from './frost-ridge';

type Point = { x: number; y: number };

/** One still per stretch of ice. Leave each gem and the takeoff visible. */
const STAGES = [1585, 1715, 1885, 2060, 2240, 2400];

export function drawSnowball(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, level: Terrain,
  camera: Point, ball: Snowball, reduced: boolean): void {
  const still = reduced && ball.phase === 'rolling';
  const stage = Math.min(STAGES.length - 1, Math.floor(ball.progress * STAGES.length));
  const worldX = still ? STAGES[stage] : ball.x;
  const x = Math.round(worldX - camera.x);
  if (x < -55 || x > 481) return;
  const feet = Math.round(surfaceY(level, worldX) - camera.y);
  if (ball.phase === 'snowman') {
    ctx.drawImage(sheet, 50, 0, 76, 94, x - 35, feet - 82, 70, 88);
    if (!reduced && ball.settledSeconds < 0.55) {
      const t = ball.settledSeconds / 0.55;
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 1 - t;
      for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
        const px = x + side * Math.round(24 + t * (14 + i * 5));
        const py = feet - Math.round(6 + (42 + 8 * i) * t - 40 * t * t);
        ctx.fillRect(px - 2, py - 2, 4, 4);
      }
      ctx.restore();
    }
    return;
  }
  const radius = still ? 10 + stage * 2 : Math.round(ball.radius);
  ctx.save();
  ctx.translate(x, feet - radius);
  if (!reduced) ctx.rotate(ball.angle);
  ctx.drawImage(sheet, 0, 0, 48, 48, -radius, -radius, radius * 2, radius * 2);
  ctx.restore();
}

/** Put the button on the downhill side, below the return ledge. Include the ball in the hit area. */
export function pushTarget(level: Terrain, camera: Point, label: string, source: InputSource): Rect {
  const key = source === 'touch' ? 0 : source === 'controller' ? 42 : 21;
  return { x: Math.round(ICE_BOWL.push - camera.x) - 14, y: Math.round(surfaceY(level, ICE_BOWL.push) - camera.y) - 46,
    width: 58 + key + label.length * 8, height: 46 };
}

export function drawPushPrompt(ctx: CanvasRenderingContext2D, ui: InterfaceKit | undefined,
  area: Rect, label: string, source: InputSource): void {
  const x = area.x + 30, y = area.y, width = area.width - 30;
  ctx.save();
  drawKitButton(ctx, ui, { x, y, width, height: 26 });
  ctx.font = UI_FONT;
  ctx.fillStyle = '#fff9bb';
  drawIcon(ctx, 'left', x + 10, y + 13);
  const key = source === 'controller' ? 38 : source === 'keyboard' ? 16 : 0;
  if (key) drawKey(ctx, source === 'controller' ? 'D-UP' : 'E', x + 17, y + 13, key);
  drawCenteredText(ctx, label, x + (width + key + 12) / 2, y + 18);
  ctx.restore();
}
