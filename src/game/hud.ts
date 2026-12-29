import { MAX_HEALTH, type RunEvent, type RunState } from './interactions';
import { formatRunTime, type CompetitiveScore } from './scoring';
import type { InputFrame, InputSource } from '../core/input';
import type { EducationSession } from './education';
import type { Effect } from './feedback';
import type { LevelData } from '../world/level';
import { drawGem } from '../world/renderer';
import { drawKitFrame, PLAQUE_TEXT_SLICE, type InterfaceKit } from '../art/interface-kit';
import { drawCenteredText, drawKey, UI_FONT } from '../art/interface-text';
import { drawLetterTile } from '../art/spelling';
import type { Rect } from './adventure-scene';

export const HUD_COLORS = { panel: '#10252cee', ink: '#e9f2df', full: '#ff5d5d', empty: '#31434a', hit: '#ffda75' } as const;
const HEART = ['01100110', '11111111', '11111111', '01111110', '00111100', '00011000'];
const STAR = ['00000100000', '00001110000', '00001110000', '11111111111',
  '01111111110', '00111111100', '00111111100', '01110011110', '01100001110'];

export const HUD_PLAQUES = {
  health: { x: 5, y: 5, width: 92, height: 22 },
  stars: { x: 101, y: 5, width: 54, height: 22 },
} as const;
export const TRAIL_RIBBON = { x: 159, y: 5, width: 132, height: 22, startX: 168, finishX: 281, railY: 16 } as const;
export const BAG_PLAQUE = { x: 295, y: 5, width: 96, height: 22 } as const;
const BAG_PICKUP = { x: BAG_PLAQUE.x + 15, y: BAG_PLAQUE.y + BAG_PLAQUE.height / 2 };
export const LETTER_FLIGHT_SECONDS = 0.65;
export interface LetterFlight { letter: string; x: number; y: number; age: number }

export function drawLetterFlights(ctx: CanvasRenderingContext2D, flights: readonly LetterFlight[],
  reducedMotion: boolean, tile?: HTMLImageElement): void {
  ctx.save();
  for (const flight of flights) {
    const t = flight.age / LETTER_FLIGHT_SECONDS;
    // In reduced motion the tile fades where it was caught, clear of the pouch art.
    const travel = reducedMotion ? 0 : t;
    const x = flight.x + (BAG_PICKUP.x - flight.x) * travel;
    const y = flight.y + (BAG_PICKUP.y - flight.y) * travel - Math.sin(travel * Math.PI) * 25;
    ctx.globalAlpha = reducedMotion ? 1 - t : 1 - t * 0.5;
    drawLetterTile(ctx, tile, flight.letter, Math.round(x) - 11, Math.max(0, Math.round(y) - 12), 22, 24);
  }
  ctx.restore();
}

export const HUD_NOTICE_Y = BAG_PLAQUE.y + BAG_PLAQUE.height + 2;

function plaque(ctx: CanvasRenderingContext2D, ui: InterfaceKit | undefined, { x, y, width, height }: Rect): void {
  drawKitFrame(ctx, ui, 'plaque', x, y, width, height, { fill: HUD_COLORS.panel }, PLAQUE_TEXT_SLICE);
}

/** The authored pickup order is the word order, including the separate Ls and Es. */
export function drawCollectionBag(ctx: CanvasRenderingContext2D, collection: Pick<EducationSession, 'pickups' | 'hasLetter'>,
  pouch?: HTMLImageElement, ui?: InterfaceKit): void {
  ctx.save();
  plaque(ctx, ui, BAG_PLAQUE);
  const { x, y } = BAG_PLAQUE;
  if (pouch) ctx.drawImage(pouch, x + 3, y - 1, 24, 24);
  drawLetterSlots(ctx, collection, x + 32, y + 4);
  ctx.restore();
}

export function drawLetterSlots(ctx: CanvasRenderingContext2D, collection: Pick<EducationSession, 'pickups' | 'hasLetter'>,
  x: number, y: number, size = 14): void {
  ctx.save();
  ctx.font = UI_FONT;
  collection.pickups.forEach((pickup, index) => {
    const left = x + index * (size + 1);
    const found = collection.hasLetter(pickup.id);
    ctx.fillStyle = found ? '#8d633f' : '#58727b'; ctx.fillRect(left, y, size, size);
    ctx.fillStyle = found ? '#ffd38c' : '#1e353e'; ctx.fillRect(left + 1, y + 1, size - 2, size - 2);
    if (found) {
      ctx.fillStyle = '#10252c';
      drawCenteredText(ctx, pickup.letter, left + size / 2, y + size / 2 + 5);
    }
  });
  ctx.restore();
}

export function drawStarPips(ctx: CanvasRenderingContext2D, count: number, total: number, x: number, y: number, spacing = 16): void {
  for (let i = 0; i < total; i++) {
    const left = x + i * spacing;
    drawPip(ctx, STAR, left, y, i < count ? HUD_COLORS.hit : HUD_COLORS.empty, '#0c1922');
    if (i < count) { ctx.fillStyle = '#fff7d6'; ctx.fillRect(left + 4, y + 3, 2, 2); }
  }
}

function drawPip(ctx: CanvasRenderingContext2D, shape: readonly string[], x: number, y: number, color: string, rim: string): void {
  for (const outline of [true, false]) {
    ctx.fillStyle = outline ? rim : color;
    shape.forEach((row, dy) => {
      for (let dx = 0; dx < row.length; dx++) if (row[dx] === '1') {
        if (outline) ctx.fillRect(x + dx - 1, y + dy - 1, 3, 3);
        else ctx.fillRect(x + dx, y + dy, 1, 1);
      }
    });
  }
}

export interface TrailProgress {
  position: number;
  checkpoints: readonly { id: string; position: number; activated: boolean }[];
}

/** Use the same player-origin threshold as AdventureScene's finish trigger. */
export function trailPosition(level: LevelData, x: number, supportY = level.start.y): number {
  const position = level.progressAxis === 'y'
    ? (supportY - level.start.y) / (level.finish.y - level.start.y)
    : (x - level.start.x) / (level.finish.x - level.start.x);
  return Math.max(0, Math.min(1, position));
}

function ribbonX(position: number, startX: number): number {
  const { finishX } = TRAIL_RIBBON;
  // Keep the marker one pixel short of the flag until the real finish boundary.
  return position >= 1 ? finishX : Math.min(finishX - 1, Math.round(startX + position * (finishX - startX)));
}

function clearOfHenry(rect: Rect, player?: HudOptions['player']): boolean {
  return !player || player.y - 10 >= rect.y + rect.height
    || player.x - 24 >= rect.x + rect.width || player.x + 24 <= rect.x;
}

/** Return the occupied score panel so a location notice can choose a clear side. */
export function drawTrailRibbon(ctx: CanvasRenderingContext2D, progress: TrailProgress,
  { ui, score, player, scoreUnderBag, hasStars = true }: Pick<HudOptions, 'ui' | 'score' | 'player' | 'scoreUnderBag'> & { hasStars?: boolean } = {}): Rect | undefined {
  const { y, finishX, railY } = TRAIL_RIBBON;
  const extra = hasStars ? 0 : TRAIL_RIBBON.x - HUD_PLAQUES.stars.x;
  const startX = TRAIL_RIBBON.startX - extra;
  const ribbon = { ...TRAIL_RIBBON, x: TRAIL_RIBBON.x - extra, width: TRAIL_RIBBON.width + extra };
  ctx.save();
  plaque(ctx, ui, ribbon);
  ctx.fillStyle = HUD_COLORS.ink; ctx.fillRect(startX, railY - 1, finishX - startX, 3);
  ctx.fillStyle = HUD_COLORS.empty; ctx.fillRect(startX + 1, railY, finishX - startX - 2, 1);
  const markerX = ribbonX(progress.position, startX);
  ctx.fillStyle = '#9ccf93'; ctx.fillRect(startX + 1, railY, Math.max(0, markerX - startX - 1), 1);
  for (const checkpoint of progress.checkpoints) {
    const pointX = ribbonX(checkpoint.position, startX);
    ctx.fillStyle = HUD_COLORS.ink; ctx.fillRect(pointX - 2, railY - 3, 5, 7);
    ctx.fillStyle = checkpoint.activated ? HUD_COLORS.hit : HUD_COLORS.empty;
    ctx.fillRect(pointX - 1, railY - 2, 3, 5);
  }
  ctx.fillStyle = HUD_COLORS.ink;
  ctx.fillRect(finishX, y + 4, 1, 11); ctx.fillRect(finishX + 1, y + 4, 5, 4);
  ctx.fillStyle = HUD_COLORS.hit; ctx.fillRect(finishX + 1, y + 5, 4, 3);
  // Henry's hard hat and face travel above the checkpoint posts.
  ctx.fillStyle = '#10252c'; ctx.fillRect(markerX - 4, y + 3, 9, 9);
  ctx.fillStyle = '#ffc644'; ctx.fillRect(markerX - 3, y + 4, 6, 3); ctx.fillRect(markerX + 3, y + 6, 1, 1);
  ctx.fillStyle = '#f3c799'; ctx.fillRect(markerX - 2, y + 7, 5, 4);
  ctx.fillRect(markerX, y + 11, 1, 1);

  let panel: Rect | undefined;
  if (score) {
    ctx.font = UI_FONT;
    const time = formatRunTime(score.elapsedTenths);
    const points = (score.finished ? 'Final ' : '') + score.total.toLocaleString('en-US');
    const width = Math.max(100, Math.ceil(ctx.measureText(time).width + ctx.measureText(points).width) + 22);
    const x = scoreUnderBag ? BAG_PLAQUE.x + BAG_PLAQUE.width - width : Math.round(ribbon.x + (ribbon.width - width) / 2);
    panel = { x, y: HUD_NOTICE_Y, width, height: 20 };
    if (player && !clearOfHenry(panel, player)) {
      panel.x = !scoreUnderBag && player.x < panel.x + width / 2
        ? Math.ceil(player.x + 24) : Math.floor(player.x - 24 - width);
    }
    plaque(ctx, ui, panel);
    ctx.fillStyle = HUD_COLORS.ink; ctx.textAlign = 'left';
    ctx.fillText(time, panel.x + 7, panel.y + 15);
    ctx.fillStyle = HUD_COLORS.hit; ctx.textAlign = 'right';
    ctx.fillText(points, panel.x + width - 7, panel.y + 15);
  }
  ctx.restore();
  return panel;
}
const AREAS: Record<string, readonly string[]> = {
  plains: ['Big downhill', 'Orchard bumps', 'Spring hill', 'Final climb'],
  quarry: ['Quarry entrance', 'Stone terraces', 'Deep pit', 'Tunnels', 'Burrows', 'Crusher crossing', 'Quarry summit'],
  timbers: ['First fork', 'Middle bough', 'Canopy', 'Lookout'],
  sunset: ['High girders', 'Frame descent', 'Lower work yard', 'Final scaffold', 'Rooftop'],
  frost: ['Snowy start', 'Ice fields', 'Snow bridge', 'Frozen ridge', 'High snow', 'Frost summit'],
  cove: ['Beach path', 'Shell shore', 'Dune crossing', 'Tide pools', 'Sandy ridge', 'Cove lookout'],
};
export function areaName(level: LevelData, index: number): string {
  if (level.sections?.[index]) return level.sections[index].name;
  if (level.id === 'quarry' && level.progressAxis === 'y') {
    return ['Upper workings', 'Mine shelves', 'Quarry floor'][index] ?? level.name;
  }
  return AREAS[level.id]?.[index] ?? level.name;
}
/** Brief teaching and location labels are presentation state, reset with each run. */
export class HudPresentation {
  source: InputSource = 'keyboard';
  location = '';
  locationSeconds = 0;
  hint: 'Move' | 'Jump' | '' = '';
  hintY?: number;
  private area = -2;
  private moveSeconds = 3;
  private jumpSeconds = 4;
  private moved = false;
  private jumped = false;
  private readonly activatedCheckpoints = new Set<string>();
  /** Event history is presentation-only and is discarded with this HUD on a new run. */
  consume(events: readonly RunEvent[]): void {
    for (const event of events) {
      if (event.type === 'checkpoint') this.activatedCheckpoints.add(event.entityId);
    }
  }
  progress(level: LevelData, x: number, supportY = level.start.y): TrailProgress {
    return {
      position: trailPosition(level, x, supportY),
      checkpoints: level.checkpoints.map(point => ({
        id: point.id, position: trailPosition(level, point.x, point.y), activated: this.activatedCheckpoints.has(point.id),
      })),
    };
  }
  update(seconds: number, input: InputFrame, level: LevelData, x: number, importantFeedback = false,
    supportY = level.start.y, effects: readonly Effect[] = []): void {
    this.source = input.source ?? 'keyboard';
    this.locationSeconds = Math.max(0, this.locationSeconds - seconds);
    // Announce the approach to an area, ahead of its checkpoint celebration.
    let index = -1;
    level.checkpoints.forEach((point, candidate) => { if (level.progressAxis === 'y'
      ? (level.finish.y < level.start.y ? supportY <= point.y + 35 : supportY >= point.y - 35)
      : x >= point.x - 180) index = candidate; });
    if (level.progressAxis === 'y' && level.finish.y < level.start.y
      && supportY <= level.finish.y + 35) index = level.checkpoints.length;
    if (level.sections) {
      index = -1;
      level.sections.forEach((section, candidate) => {
        if (x >= section.x && supportY >= (section.minY ?? -Infinity)
          && supportY <= (section.maxY ?? Infinity)) index = candidate;
      });
    }
    if (index !== this.area) {
      this.area = index;
      this.location = index < 0 ? level.name : level.sections?.[index]?.name ?? areaName(level, index);
      this.locationSeconds = 2;
    }
    this.moved ||= Math.abs(input.horizontal) > 0;
    this.jumped ||= input.jumpPressed;
    // Teach Jump in the open sky above the meadow arc. The ground gems
    // sparkle all the way to takeoff, well below this cue.
    const meadow = level.id === 'plains' && index < 0;
    const busy = effects.some(effect => effect.kind !== 'landing' && effect.kind !== 'splash'
      && !(meadow && effect.kind === 'gem'));
    if (importantFeedback || busy) this.hint = '';
    else if (!this.moved && this.moveSeconds > 0) {
      this.moveSeconds -= seconds;
      this.hint = 'Move';
    } else if (this.moved && !this.jumped && this.jumpSeconds > 0) {
      this.jumpSeconds -= seconds;
      this.hint = 'Jump';
    } else {
      this.hint = '';
    }
    this.hintY = meadow && this.hint === 'Jump' ? 58 : undefined;
  }
}

interface HudOptions {
  ui?: InterfaceKit;
  gems?: HTMLImageElement;
  atlas?: string;
  progress?: TrailProgress;
  score?: CompetitiveScore;
  scoreUnderBag?: boolean;
  hint?: HudPresentation['hint'];
  hintY?: number;
  source?: InputSource;
  player?: { x: number; y: number };
  notice?: string;
}

export function noticeRect(width: number, player?: HudOptions['player'], score?: Rect): Rect {
  const right = { x: 421 - width, y: HUD_NOTICE_Y, width, height: 22 };
  const left = { ...right, x: 5 };
  if (score) {
    const below = score.y + score.height + 2;
    if (right.x < score.x + score.width + 3) right.y = below;
    if (left.x + width + 3 > score.x) left.y = below;
  }
  if (!clearOfHenry(right, player)) return left;
  if (left.y < right.y && clearOfHenry(left, player)) return left;
  return right;
}

function drawHint(ctx: CanvasRenderingContext2D, { hint, hintY, source, player, ui }: HudOptions, top: number): void {
  if (!hint || !player || source === 'touch') return;
  const controller = source === 'controller';
  const width = hint === 'Move' ? 82 : controller ? 70 : 88;
  const x = Math.max(5, Math.min(421 - width, Math.round(player.x - width / 2)));
  const y = hintY ?? Math.round(player.y) - 40;
  if (y < top || y + 22 > 235) return;
  plaque(ctx, ui, { x, y, width, height: 22 });
  if (hint === 'Move') {
    if (controller) drawKey(ctx, 'D-PAD', x + 6, y + 11, 35);
    else {
      drawKey(ctx, 'left', x + 7, y + 11, 15);
      drawKey(ctx, 'right', x + 22, y + 11, 15);
    }
  } else if (controller) drawKey(ctx, 'face', x + 7, y + 11, 16);
  else drawKey(ctx, 'SPACE', x + 7, y + 11, 36);
  ctx.fillStyle = HUD_COLORS.ink; ctx.font = UI_FONT; ctx.textAlign = 'right';
  ctx.fillText(hint, x + width - 7, y + 16);
}

export function drawGameplayHud(ctx: CanvasRenderingContext2D, run: RunState, options: HudOptions = {}): void {
  const { ui, gems, atlas, progress, score, notice, player } = options;
  ctx.save();
  plaque(ctx, ui, HUD_PLAQUES.health);
  for (let index = 0; index < MAX_HEALTH; index++) {
    const flashing = index === run.healthFlashPip && run.healthFlashSeconds > 0;
    drawPip(ctx, HEART, 12 + index * 12, 13,
      flashing ? HUD_COLORS.hit : index < run.health ? HUD_COLORS.full : HUD_COLORS.empty, HUD_COLORS.ink);
  }
  if (gems && atlas) {
    ctx.save(); ctx.translate(58, 22); ctx.scale(0.5, 0.5);
    drawGem(ctx, gems, 0, 0, atlas); ctx.restore();
  }
  ctx.fillStyle = HUD_COLORS.ink; ctx.font = UI_FONT; ctx.textAlign = 'left';
  ctx.fillText(String(run.collectedGems.size), 68, 21);
  if (run.specialTotal) {
    plaque(ctx, ui, HUD_PLAQUES.stars);
    drawStarPips(ctx, run.collectedSpecials.size, run.specialTotal, HUD_PLAQUES.stars.x + 6, 12);
  }
  const timer = progress && drawTrailRibbon(ctx, progress, {
    ui, score, player, scoreUnderBag: options.scoreUnderBag, hasStars: run.specialTotal > 0,
  });
  let hintTop = timer ? timer.y + timer.height + 2 : HUD_NOTICE_Y;
  if (notice) {
    ctx.font = UI_FONT; ctx.textAlign = 'left';
    const width = Math.ceil(ctx.measureText(notice).width) + 14;
    const rect = noticeRect(width, player, timer);
    hintTop = rect.y + rect.height + 2;
    plaque(ctx, ui, rect);
    ctx.fillStyle = HUD_COLORS.hit;
    ctx.fillText(notice, rect.x + 7, rect.y + 16);
  }
  drawHint(ctx, options, hintTop);
  ctx.restore();
}
