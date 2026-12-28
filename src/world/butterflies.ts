import { DRIFT_SECONDS, FOLLOW_SECONDS, type ButterflyFlight } from '../game/butterflies';
import type { Facing } from '../game/movement';

function butterfly(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, x: number, y: number,
  row: number, pose: number, facing: Facing): void {
  const width = [18, 15, 11][pose];
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(facing, 1);
  ctx.drawImage(sheet, pose * 20, row * 16, width, 13, -Math.floor(width / 2), -6, width, 13);
  ctx.restore();
}

/** Paint in the flower layer, before pickups, their feedback and Henry. */
export function drawButterflies(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement,
  offset: { x: number; y: number }, flower: { x: number; y: number }, flight: ButterflyFlight | undefined,
  reduced: boolean, gems: readonly { x: number; y: number }[]): void {
  if (!flight || reduced) {
    butterfly(ctx, sheet, flower.x - offset.x - 10, flower.y - offset.y - 22, 1, flight ? 0 : 2, 1);
    if (flight) butterfly(ctx, sheet, flower.x - offset.x + 10, flower.y - offset.y - 26, 0, 1, -1);
    return;
  }

  const drift = Math.max(0, (flight.age - FOLLOW_SECONDS) / DRIFT_SECONDS);
  const spread = Math.min(1, flight.age * 4);
  ctx.save();
  const opacity = ctx.globalAlpha * Math.min(1, (1 - drift) * 2);
  for (let i = 0; i < 3; i++) {
    const phase = flight.age * 6 + i * 2.2;
    const dx = (i - 1) * (10 + 13 * spread + drift * 9) + 4 * Math.sin(phase);
    const dy = spread * (7 * Math.cos(phase) - (i === 1 ? 9 : 0));
    const pose = [0, 1, 2, 1][Math.floor(flight.age * 14 + i) % 4];
    const x = flight.x + dx, y = flight.y + dy;
    // Fade into the background before touching the outline of an uncollected diamond.
    ctx.globalAlpha = opacity;
    for (const gem of gems) {
      const gap = Math.max(Math.abs(x - gem.x) - 25, Math.abs(y - (gem.y - 12)) - 19);
      ctx.globalAlpha *= Math.max(0, Math.min(1, gap / 10));
    }
    butterfly(ctx, sheet, x - offset.x, y - offset.y, i % 2, pose, flight.direction);
  }
  ctx.restore();
}
