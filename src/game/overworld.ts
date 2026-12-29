import type { HenryAssets } from '../art/henry';
import { drawKitButton, drawKitFrame, type InterfaceKit } from '../art/interface-kit';
import { drawCenteredText, drawIcon, drawKey, UI_FONT } from '../art/interface-text';
import { drawSticker, type StickerAssets } from '../art/stickers';
import type { InputSource } from '../core/input';
import type { LevelData } from '../world/level';
import { LEVELS } from '../world/levels';
import { drawGem } from '../world/renderer';
import { drawStarPips } from './hud';
import { bonusWindowTenths, formatRunTime } from './scoring';
import { drawMenuHenry } from './title-screen';
import { drawMenuChoice } from './menu-choice';

export interface MenuTarget {
  label: string; description?: string; x: number; y: number; width: number; height: number;
  selected?: boolean; pressed?: boolean; action: () => void; focus?: () => void; nativeSpace?: boolean;
}

// Each coordinate is a stone in the map artwork, anchored at Henry's feet.
export const MAP_POINTS = [[40, 151], [107, 112], [175, 145], [245, 110], [319, 105], [379, 151]] as const;
const LANDMARK_LABELS = ['Plains', 'Quarry', 'Timbers', 'Sunset', 'Frost', 'Cove'] as const;
export const OVERWORLD_LAYOUT = {
  panel: { x: 5, y: 181, width: 416, height: 55 },
  scores: { x: 210, y: 186, width: 58, height: 22 },
  stickers: { x: 338, y: 5, width: 50, height: 24 },
  settings: { x: 392, y: 5, width: 29, height: 24 },
  details: { x: 272, width: 24, height: 22 },
  modes: [
    { label: 'Explore', x: 300, y: 186, width: 114, height: 22 },
    { label: 'Race', x: 300, y: 210, width: 114, height: 22 },
  ],
} as const;

// Split the gap between stones so even flagged names have their own clickable area.
export function placeBounds(index: number): Pick<MenuTarget, 'x' | 'y' | 'width' | 'height'> {
  const [x, feet] = MAP_POINTS[index];
  const previous = MAP_POINTS[index - 1], next = MAP_POINTS[index + 1];
  const left = previous ? Math.floor((previous[0] + x) / 2) : x - 32;
  const right = next ? Math.floor((next[0] + x) / 2) : x + 32;
  return { x: left, y: feet - 54, width: right - left, height: 76 };
}

export type PlayMode = typeof OVERWORLD_LAYOUT.modes[number]['label'];
export interface TrailResult { readonly gems: number; readonly stars: number }

export function trailName(level: LevelData): string {
  return level.name.toLowerCase().replace(/\b\w/g, initial => initial.toUpperCase());
}

export function timeBonusHint(level: LevelData): string {
  return `Time bonus until ${formatRunTime(bonusWindowTenths(level.id))}`;
}

/** Each finished trail owns one sticker and two independent best counts for this page. */
export class TrailSession {
  readonly results = new Map<string, TrailResult>();
  /** Returns true only for the finish that added this sticker. */
  mark(level: LevelData, gems: number, stars: number): boolean {
    const previous = this.results.get(level.id);
    this.results.set(level.id, { gems: Math.max(previous?.gems ?? 0, gems), stars: Math.max(previous?.stars ?? 0, stars) });
    return !previous;
  }
  description(level: LevelData): string {
    const result = this.results.get(level.id);
    if (!result) return 'Ready to explore · Finish to earn this sticker';
    const gemTotal = level.entities.filter(entity => entity.kind === 'gem').length;
    const starTotal = level.entities.filter(entity => entity.kind === 'special').length;
    return `Completed · Sticker in book · Session best: ${result.gems} of ${gemTotal} gems${starTotal ? `, ${result.stars} of ${starTotal} stars` : ''}`;
  }
}

/** Travel in trail order even if a pointer skips a stop or reverses mid-hop. */
export function advanceMapMarker(position: number, selected: number, seconds: number, reducedMotion: boolean): number {
  const delta = selected - position;
  if (reducedMotion || Math.abs(delta) <= seconds * 6) return selected;
  return position + Math.sign(delta) * seconds * 6;
}

interface MapView {
  selected: number;
  marker: number;
  seconds: number;
  reducedMotion: boolean;
  mode: PlayMode;
  bestTime?: string;
  source: InputSource;
  results: ReadonlyMap<string, TrailResult>;
  gems: HTMLImageElement;
  henry: HenryAssets;
  background?: HTMLImageElement;
  artwork?: StickerAssets;
  ui?: InterfaceKit;
}

function drawMarker(ctx: CanvasRenderingContext2D, view: MapView): void {
  const { selected, source, henry, seconds, reducedMotion } = view;
  const marker = reducedMotion ? selected : view.marker;
  const index = Math.floor(marker), fraction = marker - index;
  const [ax, ay] = MAP_POINTS[index];
  const [bx, by] = MAP_POINTS[index + 1] ?? MAP_POINTS[index];
  const x = Math.round(ax + (bx - ax) * fraction);
  const feet = Math.round(ay + (by - ay) * fraction - Math.sin(fraction * Math.PI) * 18);
  drawMenuHenry(ctx, henry, x, feet, reducedMotion ? 0 : seconds, marker !== selected, marker > selected ? -1 : 1);
  if (marker !== selected) return;
  ctx.fillStyle = '#10252c';
  for (let dy = 0; dy < 7; dy++) ctx.fillRect(x - 6 + dy, feet - 53 + dy, 13 - 2 * dy, 1);
  ctx.fillStyle = '#ffda75';
  for (let dy = 0; dy < 4; dy++) ctx.fillRect(x - 3 + dy, feet - 52 + dy, 7 - 2 * dy, 1);
  if (source === 'touch') return;
  if (selected > 0) drawKey(ctx, 'left', x - 33, feet - 13, 15);
  if (selected < MAP_POINTS.length - 1) drawKey(ctx, 'right', x + 18, feet - 13, 15);
}

function drawPlaces(ctx: CanvasRenderingContext2D, view: MapView): void {
  LEVELS.forEach((level, index) => {
    const [x, feet] = MAP_POINTS[index], y = feet + 5;
    const completed = view.results.has(level.id);
    const selected = index === view.selected;
    const label = LANDMARK_LABELS[index];
    const width = Math.ceil(ctx.measureText(label).width) + (completed ? 17 : 9);
    const left = x - Math.floor(width / 2);
    ctx.fillStyle = '#10252c'; ctx.fillRect(left, y, width, 17);
    ctx.fillStyle = selected ? '#ffda75' : '#17333b'; ctx.fillRect(left + 1, y + 1, width - 2, 15);
    if (completed) {
      ctx.fillStyle = selected ? '#c73825' : '#ffda75';
      drawIcon(ctx, 'flag', left + 8, y + 8);
    }
    ctx.fillStyle = selected ? '#10252c' : '#e9f2df';
    drawCenteredText(ctx, label, x + (completed ? 5 : 0), y + 13);
  });
}

function drawMapHeader(ctx: CanvasRenderingContext2D, { selected, results, source, artwork, ui }: MapView): void {
  const { stickers, settings } = OVERWORLD_LAYOUT;
  ctx.textAlign = 'left'; ctx.strokeStyle = '#10252c'; ctx.lineWidth = 2; ctx.lineJoin = 'round';
  ctx.fillStyle = '#fff5d2'; ctx.strokeText('Patchwork Vale', 8, 21); ctx.fillText('Patchwork Vale', 8, 21);
  drawKitButton(ctx, ui, stickers);
  drawKitButton(ctx, ui, settings);
  const id = LEVELS[selected].id;
  drawSticker(ctx, artwork?.[id], stickers.x + 4, stickers.y + 2, 20, results.has(id) ? undefined : '#94afb2');
  ctx.fillStyle = '#e9f2df';
  drawCenteredText(ctx, `${results.size}/${LEVELS.length}`, stickers.x + 35, stickers.y + 17);
  drawIcon(ctx, 'settings', settings.x + 14, settings.y + 12);
  if (source === 'touch') return;
  const pad = source === 'controller';
  drawKey(ctx, pad ? 'LB' : 'E', pad ? 367 : 376, 32, pad ? 18 : 12);
  drawKey(ctx, pad ? 'START' : 'ESC', pad ? 387 : 397, 32, pad ? 34 : 24);
}

function drawCard(ctx: CanvasRenderingContext2D, view: MapView): void {
  const { selected, artwork, mode, source, results, gems, ui } = view;
  const { panel, modes, scores, details } = OVERWORLD_LAYOUT;
  const level = LEVELS[selected];
  drawKitFrame(ctx, ui, 'plaque', panel.x, panel.y, panel.width, panel.height, { fill: '#17333b' });
  ctx.fillStyle = '#0c1922'; ctx.fillRect(14, 188, 42, 41);
  const best = results.get(level.id);
  drawSticker(ctx, artwork?.[level.id], 15, 188, 40, best ? undefined : '#6c9296');
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffda75';
  const bestTime = mode === 'Race' ? view.bestTime : undefined;
  ctx.fillText(trailName(level), 64, bestTime ? 198 : 204);
  ctx.fillStyle = '#e9f2df';
  if (mode === 'Race') {
    if (bestTime) {
      ctx.fillStyle = '#9df1d6'; ctx.fillText(bestTime, 64, 213);
      ctx.fillStyle = '#e9f2df';
    }
    ctx.fillText(timeBonusHint(level), 64, bestTime ? 228 : 223);
    drawScoresButton(ctx, ui, scores, source);
  } else {
    const gemCount = level.entities.filter(entity => entity.kind === 'gem').length;
    const stars = level.entities.filter(entity => entity.kind === 'special').length;
    ctx.fillText('Best', 64, 223);
    ctx.save(); ctx.translate(108, 224); ctx.scale(0.5, 0.5);
    drawGem(ctx, gems, 0, 0, level.atlas); ctx.restore();
    ctx.fillText(`${best?.gems ?? 0}/${gemCount}`, 120, 223);
    drawStarPips(ctx, best?.stars ?? 0, stars, 169, 214);
  }
  // A pointer can inspect Race and its Top 10 before pressing a start button.
  modes.forEach((choice, index) => {
    const active = choice.label === mode;
    drawKitButton(ctx, ui, { ...details, y: choice.y });
    ctx.fillStyle = active ? '#ffda75' : '#e9f2df';
    drawIcon(ctx, index ? 'down' : 'up', details.x + 12, choice.y + 11);
    drawMenuChoice(ctx, ui, { ...choice, selected: active }, source, index ? 'clock' : 'play');
  });
}

export function drawOverworld(ctx: CanvasRenderingContext2D, view: MapView, backgroundOnly = false): void {
  ctx.save();
  if (view.background) ctx.drawImage(view.background, 0, 0);
  else { ctx.fillStyle = '#dde5c1'; ctx.fillRect(0, 0, 426, 240); }
  if (!backgroundOnly) {
    ctx.font = UI_FONT;
    drawMapHeader(ctx, view);
    drawMarker(ctx, view);
    drawPlaces(ctx, view);
    drawCard(ctx, view);
  }
  ctx.restore();
}

export function drawScoresButton(ctx: CanvasRenderingContext2D, ui: InterfaceKit | undefined,
  rect: { x: number; y: number; width: number; height: number }, source: InputSource): void {
  ctx.save();
  drawKitButton(ctx, ui, rect);
  const y = rect.y + rect.height / 2;
  const compact = rect.width < 70;
  if (source !== 'touch') drawKey(ctx, source === 'controller' ? 'RB' : 'L',
    compact ? rect.x + rect.width - 17 : rect.x + 6, compact ? y + 13 : y, 17);
  ctx.fillStyle = '#e9f2df'; ctx.font = UI_FONT;
  drawCenteredText(ctx, 'Top 10', rect.x + rect.width / 2 + (source === 'touch' || compact ? 0 : 10), y + 5);
  ctx.restore();
}
