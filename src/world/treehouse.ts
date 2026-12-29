import type { HenryAssets } from '../art/henry';
import { drawFacingSprite } from '../art/sprite';
import { CUSHION_X, FLIGHT_SECONDS, PORCH, type TreehouseVisit } from '../game/treehouse';

function bird(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, x: number, y: number,
  right: boolean, size: number, pose: number): void {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (right) ctx.scale(-1, 1);
  // All four poses pivot around the same body, including the wide wing beat.
  ctx.drawImage(sheet, 256 + 32 * pose, 240, 32, 28,
    -Math.round(12 * size), -Math.round(24 * size), Math.round(32 * size), Math.round(28 * size));
  ctx.restore();
}

function flap(seconds: number): number {
  return [1, 2, 3, 2][Math.floor(seconds * 15) % 4];
}

export function drawPorch(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement,
  camera: { x: number; y: number }, flockAge: number, arrivalAge: number, reduced: boolean): void {
  const x = Math.round(PORCH.x - camera.x);
  const y = Math.round(PORCH.y - camera.y);
  if (x < -48 || y < 0 || y > 340) return;
  ctx.drawImage(sheet, 0, 240, 124, 95, x - 76, y - 95, 124, 95);
  if (arrivalAge < 0.65) drawRays(ctx, x + PORCH.returnX - PORCH.x, y - 26, arrivalAge, reduced);
  // A familiar face on the roof. Ring the bell and the flock follows
  // Henry outside through the window, away from the next jump.
  if (reduced || flockAge >= 1.35) {
    bird(ctx, sheet, x - 46, y - 66, true, 0.75, 0);
  } else {
    for (let i = 0; i < 3; i++) {
      const t = flockAge - i * 0.15;
      if (t < 0) continue;
      bird(ctx, sheet, x - 37 - 130 * t, y - 28 - (50 + i * 12) * Math.sin(t * 2.3),
        false, 0.8 - i * 0.08, flap(t));
    }
  }
}

function drawFlock(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, age: number, reduced: boolean): void {
  const perches = [121, 153, 270, 299];
  perches.forEach((x, i) => {
    const delay = i * 0.055;
    const t = (age - delay) / (FLIGHT_SECONDS - delay * 2);
    const left = i < 2;
    const size = i % 2 ? 0.85 : 1;
    if (reduced || t <= 0 || t >= 1) {
      bird(ctx, sheet, x, 156, left, size, reduced && age < 0.75 ? 1 : 0);
      return;
    }
    // The birds turn over the distant treetops, getting smaller as they
    // head into the valley. Stagger both their takeoff and their return.
    const distance = Math.sin(Math.PI * t);
    const sweep = (left ? 1 : -1) * distance * 43;
    bird(ctx, sheet, x + sweep, 156 - (53 + i % 2 * 15) * distance,
      t < 0.5 ? left : !left, size * (1 - distance * 0.54), flap(age + i * 0.08));
  });
}

function drawBell(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, age: number, reduced: boolean): void {
  ctx.save();
  ctx.translate(CUSHION_X, 31);
  if (!reduced && age < 1.4) ctx.rotate(Math.sin(age * 21) * 0.57 * Math.exp(-age * 2.7));
  ctx.drawImage(sheet, 128, 240, 36, 40, -18, -4, 36, 40);
  ctx.restore();
  if (age < 0.65) drawRays(ctx, CUSHION_X, 50, age, reduced);
}

// Light rays are also the sound-off and reduced-motion cue on the porch.
function drawRays(ctx: CanvasRenderingContext2D, x: number, y: number, age: number, reduced: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = reduced ? 1 : Math.min(1, (0.65 - age) * 3);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#fff9ba';
  const start = reduced ? 25 : 21 + age * 17;
  for (const side of [-1, 1]) for (const slope of [-0.55, 0, 0.55]) {
    ctx.beginPath();
    ctx.moveTo(side * start, slope * start);
    ctx.lineTo(side * (start + 9), slope * (start + 9));
    ctx.stroke();
  }
  ctx.restore();
}

// Height of the painted slide lip, from the flat runout to the top deck.
const rail = [[48, 170], [92, 170], [117, 167], [137, 162], [166, 151], [188, 145],
  [222, 142], [244, 138], [262, 132], [281, 123], [310, 106], [328, 98], [350, 94]];

function drawRide(ctx: CanvasRenderingContext2D, henry: HenryAssets, progress: number): void {
  // Pick up speed on the first drop and coast to a stop on the flat.
  const x = 350 - 302 * progress ** 2 * (3 - 2 * progress);
  const i = rail.findIndex(([end], index) => index > 0 && end >= x);
  const [x1, y1] = rail[i - 1];
  const [x2, y2] = rail[i];
  const y = y1 + (x - x1) * (y2 - y1) / (x2 - x1);
  const { manifest, atlas } = henry;
  const frame = manifest.frames[manifest.animations.run.frames[0]];
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y) + 4);
  ctx.rotate(0.24 + Math.sin(progress * Math.PI) * 0.48);
  drawFacingSprite(ctx, atlas, frame, -manifest.anchor.x, -manifest.anchor.y, 48, 48, -1);
  ctx.restore();
}

function arrow(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, 0); ctx.lineTo(7, 0);
  ctx.moveTo(0, -7); ctx.lineTo(7, 0); ctx.lineTo(0, 7);
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#582215';
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ffed86';
  ctx.stroke();
  ctx.restore();
}

export function drawTreehouse(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement,
  lookout: HTMLImageElement, henry: HenryAssets, visit: TreehouseVisit, reduced: boolean): void {
  if (visit.room === 'slide') {
    ctx.drawImage(lookout, 0, 240, 426, 240, 0, 0, 426, 240);
    drawRide(ctx, henry, visit.slideProgress);
    return;
  }
  if (visit.room === 'lookout') {
    ctx.drawImage(lookout, 0, 0, 426, 240, 0, 0, 426, 240);
    ctx.drawImage(sheet, 128, 240, 36, 40, 374, 87, 24, 27);
    arrow(ctx, 406, 102, 0);
    arrow(ctx, 44, 115, Math.PI * 0.75);
    return;
  }
  ctx.drawImage(sheet, 0, 0, 426, 240, 0, 0, 426, 240);
  // Mirror the daylight door, then hang a picture of the slide over it.
  ctx.save();
  ctx.translate(426, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(sheet, 340, 32, 86, 144, 340, 32, 86, 144);
  ctx.restore();
  ctx.fillStyle = '#542313';
  ctx.fillRect(10, 43, 66, 34);
  ctx.fillStyle = '#ffca66';
  ctx.fillRect(13, 46, 60, 28);
  ctx.drawImage(lookout, 12, 308, 395, 155, 15, 48, 56, 24);
  arrow(ctx, 43, 102, Math.PI);
  drawFlock(ctx, sheet, reduced ? visit.bellAge : visit.flightAge, reduced);
  drawBell(ctx, sheet, visit.bellAge, reduced);
  const age = visit.bounceAge;
  const squash = reduced || age >= 0.32 ? 0 : Math.round(6 * Math.cos(age * 29) * Math.exp(-age * 9));
  ctx.drawImage(sheet, 168, 240, 86, 30, CUSHION_X - 43 - squash, 155 + squash, 86 + 2 * squash, 30 - squash);
}
