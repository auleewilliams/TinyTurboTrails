import type { HenryAssets } from '../art/henry';
import { drawKitButton, drawKitFrame, type InterfaceKit } from '../art/interface-kit';
import { drawCenteredText, drawIcon, UI_FONT } from '../art/interface-text';
import { drawFacingSprite } from '../art/sprite';
import type { TrailBusAssets } from '../art/trail-bus';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../core/viewport';
import type { WorldAssetMap } from '../world/assets';
import { LEVELS } from '../world/levels';
import { trailName } from './overworld';

export const RIDE_SECONDS = 5;
export const SKIP_RIDE = { x: 356, y: 208, width: 62, height: 24, label: 'Skip' };

interface RideView {
  from: number;
  to: number;
  seconds: number;
  art: TrailBusAssets;
  worlds: WorldAssetMap;
  henry: HenryAssets;
  ui?: InterfaceKit;
  sticker?: HTMLImageElement;
}

const clamp = (t: number): number => Math.max(0, Math.min(1, t));
function ease(start: number, end: number, seconds: number): number {
  const t = clamp((seconds - start) / (end - start));
  return t * t * (3 - 2 * t);
}

const brakeAt = 2.24, stopAt = 3.22, departAt = 4.01;
const cruiseSpeed = 226;

/** Integrate a constant speed followed by linear deceleration to the kerb. */
function roadOffset(t: number): number {
  const braking = clamp((t - brakeAt) / (stopAt - brakeAt));
  return Math.round(cruiseSpeed * (Math.min(t, brakeAt) + (stopAt - brakeAt) * braking * (1 - braking / 2)));
}

// Show different stretches of the already-loaded trail panoramas on the way out and in.
const departing = [0, 119, 196, 172, 250, 94];
const arriving = [32, 250, 198, 143, 33, 286];
function panorama(ctx: CanvasRenderingContext2D, worlds: WorldAssetMap, index: number, offset: number, fadeStart?: number): void {
  const level = LEVELS[index], world = worlds[level.atlas];
  const plains = level.id === 'plains';
  const image = plains ? world.scenery?.background : world.panorama ?? world.backdrops;
  if (!image) return;
  const scale = plains ? 2 : 1;
  const width = image.naturalWidth / scale;
  const sy = level.id === 'timbers' ? LOGICAL_HEIGHT : 0;
  // Only the moving crossfade needs narrow strips. Draw the rest in whole spans,
  // reflecting the picture at each end to keep the skyline continuous.
  let x = Math.max(0, fadeStart ?? 0);
  while (x < LOGICAL_WIDTH) {
    const tile = Math.floor((offset + x) / width);
    const sx = offset + x - tile * width;
    const flip = tile % 2 !== 0;
    const blending = fadeStart !== undefined && x < fadeStart + 270;
    const span = Math.min(blending ? 3 : LOGICAL_WIDTH, LOGICAL_WIDTH - x, width - sx);
    ctx.globalAlpha = blending ? ease(fadeStart, fadeStart + 270, x + span / 2) : 1;
    drawFacingSprite(ctx, image, {
      x: (flip ? width - sx - span : sx) * scale, y: sy, width: span * scale, height: LOGICAL_HEIGHT * scale,
    }, x, 0, span, LOGICAL_HEIGHT, flip ? -1 : 1);
    x += span;
  }
  ctx.globalAlpha = 1;
}

function scenery(ctx: CanvasRenderingContext2D, view: RideView, distance: number): void {
  const { worlds, from, to, art, seconds } = view;
  const drift = Math.round((distance - 350) * 0.091);
  const fadeStart = Math.round((350 - distance) * 1.16 + 80);
  ctx.fillStyle = '#acdfeb';
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  if (fadeStart > -270) panorama(ctx, worlds, from, departing[from] + drift);
  if (fadeStart < LOGICAL_WIDTH) panorama(ctx, worlds, to, arriving[to] + drift, fadeStart);

  // Each row has two stretches of road with 28 shared pixels at the join.
  const join = 565 - distance;
  if (join > -14) ctx.drawImage(art.roads, 0, from * 180, 579, 180, -distance, 60, 579, 180);
  if (join < LOGICAL_WIDTH + 14) ctx.drawImage(art.roads, 579, to * 180, 593, 180, join - 14, 60, 593, 180);
  const leavingSnow = LEVELS[from].id === 'frost', enteringSnow = LEVELS[to].id === 'frost';
  if (!leavingSnow && !enteringSnow) return;
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 66; i++) {
    const x = Math.round((i * 137 + 470 - distance * (0.14 + i % 11 / 100) + Math.sin(seconds * 2 + i) * 3) % 470) - 22;
    const y = Math.round((i * 97 + seconds * (12 + i % 15)) % 191) - 6;
    const size = i % 4 ? 1 : 2;
    ctx.globalAlpha = 0.8 * (leavingSnow && enteringSnow ? 1 : clamp((leavingSnow ? join - x : x - join) / 46));
    ctx.fillRect(x, y, size, size);
  }
  ctx.globalAlpha = 1;
}

function drawHenry(ctx: CanvasRenderingContext2D, henry: HenryAssets, x: number, feet: number,
  frame = henry.manifest.animations.idle.frames[0]): void {
  const { frames, anchor, logicalSize } = henry.manifest;
  drawFacingSprite(ctx, henry.atlas, frames[frame], x - anchor.x, feet - anchor.y, logicalSize.width, logicalSize.height, 1);
}

// Time Henry's poses to the short hop from the step, then settle into his idle loop.
function arrivalFrame(henry: HenryAssets, hop: number, seconds: number): number {
  const { jump, fall, idle } = henry.manifest.animations;
  if (hop < 0.68) {
    const pose = hop < 0.09 ? 0 : hop < 0.32 ? 1 : hop < 0.53 ? 2 : 3;
    return jump.frames[Math.min(pose, jump.frames.length - 1)];
  }
  if (hop < 1) return fall.frames[Math.min(hop < 0.88 ? 1 : 3, fall.frames.length - 1)];
  return idle.frames[Math.floor((seconds - 3.84) * 5) % idle.frames.length];
}

function passenger(ctx: CanvasRenderingContext2D, henry: HenryAssets, t: number): void {
  const slide = ease(2.78, 3.27, t);
  if (slide >= 1) return;
  // Keep the window frames and the seats in front as Henry walks to the door.
  ctx.save();
  ctx.beginPath();
  ctx.rect(113, 40, 23, 23); ctx.rect(142, 40, 22, 23); ctx.rect(173, 40, 12, 23);
  ctx.clip();
  drawHenry(ctx, henry, Math.round(125 + 53 * slide), 81 + Math.round(Math.sin(slide * Math.PI * 4) * slide));
  ctx.restore();
}

function door(ctx: CanvasRenderingContext2D, { seconds: t, henry, art }: RideView): void {
  const open = ease(3.14, 3.38, t) * (1 - ease(3.84, 4.05, t));
  if (open <= 0) return;
  ctx.fillStyle = '#112a31'; ctx.fillRect(169, 38, 20, 50);
  ctx.fillStyle = '#1d4850'; ctx.fillRect(171, 40, 15, 34);
  ctx.fillStyle = '#68432c'; ctx.fillRect(171, 69, 17, 11);
  for (let step = 0; step < 3; step++) {
    ctx.fillStyle = step === 2 ? '#ffe299' : '#be9664';
    ctx.fillRect(170, 77 + step * 5, 18, 2);
    ctx.fillStyle = '#423025';
    ctx.fillRect(170, 79 + step * 5, 18, 2);
  }
  if (t >= 3.19 && t < 3.38) {
    ctx.save();
    ctx.beginPath(); ctx.rect(169, 38, 20, 50); ctx.clip();
    drawHenry(ctx, henry, 177, 87 + Math.round(2 * ease(3.2, 3.38, t)));
    ctx.restore();
  }
  ctx.drawImage(art.bus, 169, 38, 20, 50, 169 - Math.round(open * 18), 38, 20, 50);
}

function vehicle(ctx: CanvasRenderingContext2D, view: RideView, center: number, distance: number): void {
  ctx.save();
  ctx.translate(center - 104, 90);
  ctx.drawImage(view.art.bus, 0, 0, 209, 110, 0, 0, 209, 110);
  passenger(ctx, view.henry, view.seconds);
  for (const axle of [46, 156]) {
    ctx.save();
    ctx.translate(axle, 90);
    ctx.beginPath(); ctx.arc(0, 0, 9.65, 0, Math.PI * 2); ctx.clip();
    ctx.rotate((center + distance) / 15.45);
    ctx.drawImage(view.art.bus, axle - 10, 80, 20, 20, -10, -10, 20, 20);
    ctx.restore();
  }
  door(ctx, view);
  ctx.restore();
}

function drawControls(ctx: CanvasRenderingContext2D, { ui, to, sticker }: RideView): void {
  ctx.font = UI_FONT;
  const name = trailName(LEVELS[to]);
  const width = Math.round(ctx.measureText(name).width) + 40;
  drawKitFrame(ctx, ui, 'plaque', 8, 8, width, 26, { fill: '#183638' });
  if (sticker) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(sticker, 13, 10, 22, 22);
    ctx.imageSmoothingEnabled = false;
  }
  ctx.fillStyle = '#fff6da';
  drawCenteredText(ctx, name, 35 + (width - 32) / 2, 26);
  const { x, y, label } = SKIP_RIDE;
  drawKitButton(ctx, ui, SKIP_RIDE);
  ctx.fillStyle = '#fff6da';
  drawCenteredText(ctx, label, x + 24, y + 17);
  ctx.fillStyle = '#ffdd83';
  drawIcon(ctx, 'play', x + 43, y + 12);
  drawIcon(ctx, 'play', x + 49, y + 12);
}

/** Sample the entire scene at one time. Pausing and rendering again never advance the ride. */
export function drawBusRide(ctx: CanvasRenderingContext2D, view: RideView, backgroundOnly: boolean): void {
  const t = view.seconds;
  const pan = Math.round(101 * ease(departAt, 4.92, t));
  const distance = roadOffset(t) + pan;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  scenery(ctx, view, distance);
  const depart = clamp((t - departAt) / 0.85);
  const busX = Math.round(213 - 87 * ease(1.66, stopAt, t) + 525 * depart ** 2 * (2 - depart)) - pan;
  const hop = clamp((t - 3.38) / 0.54);
  const height = Math.round(68 * hop * (1 - hop));
  const x = Math.round(199 + 50 * hop) - pan;
  if (hop > 0) {
    const radius = Math.round((19 + Math.round(hop * 6) - Math.round(height * 0.6)) / 2);
    ctx.fillStyle = '#71442398';
    ctx.fillRect(x - radius, 211, radius * 2 + 1, 1);
    ctx.fillRect(x - radius + 3, 210, radius * 2 - 5, 1);
    ctx.fillRect(x - radius + 3, 212, radius * 2 - 5, 1);
  }
  if (busX - 104 < LOGICAL_WIDTH) vehicle(ctx, view, busX, distance);
  if (t >= 3.38) {
    drawHenry(ctx, view.henry, x, Math.round(179 + 32 * hop) - height, arrivalFrame(view.henry, hop, t));
  }
  if (!backgroundOnly) drawControls(ctx, view);
  ctx.restore();
}
