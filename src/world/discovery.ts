import { drawSmallHopper } from './minecart';
import type { WorldAssets } from './assets';

type Point = { x: number; y: number };
type Picture = 'castle' | 'hopper' | 'block';
export type DiscoveryCue = Point & { kind: keyof typeof CUE_DESCRIPTION };

/** Use the same visible invitation for the scenery and the canvas description. */
export const CUE_DESCRIPTION = {
  castle: 'A picture of a sandcastle above the spade.',
  hopper: 'A picture of a full hopper above the minecart lever.',
  block: 'A picture of a striped block below a crane hook.',
  jump: 'Jump at the daisies to lift the butterflies.',
  push: 'A snowball at the top of the slide.',
  door: 'A lit treehouse door on the porch.',
  left: 'Walk left through the treehouse door.',
  right: 'Walk right through the treehouse door.',
} as const;

export function pictureCue(kind: Picture, at: Point, camera: Point, playerX: number): DiscoveryCue | undefined {
  const x = Math.round(at.x - camera.x), y = Math.round(at.y - camera.y) - (kind === 'castle' ? 76 : 64);
  // Keep the whole cloud below notices and above the touch rail. Yield to a jump through it.
  const bottom = x < 145 || x > 318 ? 120 : 136;
  if (x < 28 || x > 398 || y < 74 || y > bottom || Math.abs(playerX - at.x) < 44) return;
  return { kind, x, y };
}

/** A single reflection fixed to the prop. Even at its shortest the cross stays lit. */
export function drawGlint(ctx: CanvasRenderingContext2D, x: number, y: number, seconds: number): void {
  const ray = Math.round(6 + 2 * Math.cos(seconds * 7));
  ctx.save();
  ctx.fillStyle = '#a14413';
  ctx.fillRect(x - ray, y - 1, ray * 2 + 1, 3);
  ctx.fillRect(x - 1, y - ray, 3, ray * 2 + 1);
  ctx.fillStyle = '#ffbf25';
  ctx.fillRect(x - 3, y - 1, 7, 3);
  ctx.fillRect(x - 1, y - 3, 3, 7);
  ctx.fillRect(x - 2, y - 2, 5, 5);
  ctx.fillStyle = '#ffffef';
  ctx.fillRect(x - ray, y, ray * 2 + 1, 1);
  ctx.fillRect(x, y - ray, 1, ray * 2 + 1);
  ctx.fillRect(x - 1, y - 1, 3, 3);
  ctx.restore();
}

const BUBBLES = [[-13, 2, 13], [0, -4, 16], [13, 1, 13], [0, 6, 10], [-2, 21, 3], [-6, 28, 2]] as const;

/** The pale thought bubble has no label, button frame or hit target. */
function thought(ctx: CanvasRenderingContext2D): void {
  for (const border of [2, 0]) {
    ctx.fillStyle = border ? '#214052' : '#fffceb';
    ctx.beginPath();
    for (const [cx, cy, radius] of BUBBLES) {
      ctx.moveTo(cx + radius + border, cy);
      ctx.arc(cx, cy, radius + border, 0, Math.PI * 2);
    }
    ctx.fill();
  }
}

function arrow(ctx: CanvasRenderingContext2D, angle: number): void {
  ctx.rotate(angle);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -3);
  ctx.lineTo(0, -3);
  ctx.lineTo(0, -7);
  ctx.lineTo(9, 0);
  ctx.lineTo(0, 7);
  ctx.lineTo(0, 3);
  ctx.lineTo(-8, 3);
  ctx.closePath();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#47281b';
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#fffde0';
  ctx.stroke();
  ctx.fillStyle = '#ffca39';
  ctx.fill();
}

export function drawDiscovery(ctx: CanvasRenderingContext2D, world: WorldAssets, cue: DiscoveryCue, seconds: number): void {
  ctx.save();
  ctx.translate(cue.x, cue.y);
  switch (cue.kind) {
    case 'castle':
      if (!world.sandcastle) break;
      thought(ctx);
      ctx.drawImage(world.sandcastle, 0, 0, 72, 36, -18, -7, 36, 18);
      ctx.drawImage(world.sandcastle, 92, 0, 20, 24, 2, -16, 10, 12);
      break;
    case 'hopper':
      if (!world.minecart) break;
      thought(ctx);
      drawSmallHopper(ctx, world.minecart, 0, 13, 0);
      drawGlint(ctx, 10, 37, seconds);
      break;
    case 'block':
      if (!world.crane) break;
      thought(ctx);
      ctx.drawImage(world.crane, 0, 26, 20, 35, -4, -17, 8, 14);
      ctx.drawImage(world.crane, 48, 0, 48, 26, -14, -4, 28, 15);
      drawGlint(ctx, 3, 35, seconds);
      break;
    case 'jump':
      arrow(ctx, -Math.PI / 2);
      break;
    case 'push':
      drawGlint(ctx, -20, -7, seconds);
      arrow(ctx, 0.32);
      break;
    case 'door':
    case 'left':
    case 'right':
      // Trace the warm inner jamb. Only point sideways from the actual porch.
      ctx.beginPath();
      ctx.arc(0, -8, 14, Math.PI, 2 * Math.PI);
      ctx.lineTo(14, 20);
      ctx.moveTo(-14, -8);
      ctx.lineTo(-14, 20);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffdb66';
      ctx.stroke();
      if (cue.kind !== 'door') arrow(ctx, cue.kind === 'left' ? Math.PI : 0);
      break;
  }
  ctx.restore();
}
