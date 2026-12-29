import { drawCenteredText, UI_FONT } from '../art/interface-text';
import type { WorldEntity } from '../world/level';
import { drawStarPips } from './hud';

/** Small four-point glints with a dark rim against snow and bright sky. */
function glint(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
  ctx.fillStyle = '#163f59';
  ctx.fillRect(x - radius - 1, y - 1, radius * 2 + 3, 3);
  ctx.fillRect(x - 1, y - radius - 1, 3, radius * 2 + 3);
  ctx.fillRect(x - 2, y - 2, 5, 5);
  ctx.fillStyle = '#29cede';
  ctx.fillRect(x - 1, y - 2, 3, 5);
  ctx.fillRect(x - 2, y - 1, 5, 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - radius, y, radius * 2 + 1, 1);
  ctx.fillRect(x, y - radius, 1, radius * 2 + 1);
}

/** Follow the old gem centres, leaving the next uncollected gems untouched. */
export function drawSweep(ctx: CanvasRenderingContext2D, path: readonly WorldEntity[],
  offset: { x: number; y: number }, progress: number, reducedMotion: boolean): void {
  // Finish the short Timbers trace before Henry reaches the balcony star.
  const peak = Math.min(1, progress * (path.length === 2 ? 4 : 1.4)) * (path.length - 1);
  for (let index = 0; index < path.length; index++) {
    const gem = path[index], next = path[index + 1];
    const x = Math.round(gem.x - offset.x), y = Math.round(gem.y - offset.y) - 12;
    if (next) {
      const dx = next.x - gem.x, dy = next.y - gem.y;
      const count = Math.min(12, Math.ceil(Math.hypot(dx, dy) / 8));
      for (let i = 1; i < count; i++) {
        const t = i / count;
        const px = x + Math.round(t * dx), py = y + Math.round(t * dy);
        ctx.fillStyle = '#163f59'; ctx.fillRect(px - 1, py - 1, 3, 3);
        ctx.fillStyle = '#c2feff'; ctx.fillRect(px, py, 1, 1);
      }
      if (!reducedMotion && peak >= index && peak < index + 1) {
        glint(ctx, x + Math.round((peak - index) * dx), y + Math.round((peak - index) * dy), 6);
      }
    }
    glint(ctx, x, y, 5);
  }
}

/** Fan out the earned HUD star over its value, behind Henry and below the notices. */
export function drawStarBurst(ctx: CanvasRenderingContext2D, x: number, y: number,
  progress: number, reducedMotion: boolean, points?: number): void {
  const spread = reducedMotion ? 17 : 12 + Math.round(Math.min(1, progress * 2) * 10);
  const labelX = Math.max(28, Math.min(398, x));
  const labelY = Math.max(106, y + 4 - (reducedMotion ? 0 : Math.round(progress * 9)));
  for (let side = -1; side <= 1; side++) {
    drawStarPips(ctx, 1, 1, labelX + side * spread - 5, labelY - 30 + (side ? 7 : 0));
  }
  ctx.font = UI_FONT;
  ctx.fillStyle = '#ffda75';
  drawCenteredText(ctx, points ? `+${points}` : '+1 STAR', labelX, labelY, true);
}
