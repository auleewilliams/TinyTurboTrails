import type { HenryAssets } from '../art/henry';
import { drawKitButton, drawKitFrame, type InterfaceKit } from '../art/interface-kit';
import { drawCenteredText, drawIcon, drawKey, UI_FONT } from '../art/interface-text';
import type { SpellingAssets } from '../art/spelling';
import type { InputSource } from '../core/input';
import type { LevelData } from '../world/level';
import { LEVELS } from '../world/levels';
import { drawGem } from '../world/renderer';
import { TRAIL_WORDS, type EducationSession } from './education';
import { drawLetterSlots, drawStarPips } from './hud';
import { bonusWindowTenths, formatRunTime } from './scoring';
import { drawMenuChoice, drawMenuHenry } from './title-screen';

export interface MenuTarget {
  label: string; description?: string; x: number; y: number; width: number; height: number;
  selected?: boolean; pressed?: boolean; action: () => void; focus?: () => void; nativeSpace?: boolean;
  drag?: { start: (x: number, y: number) => void; move: (x: number, y: number) => void;
    end: (x: number, y: number) => void; cancel: () => void };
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

export function timeBonusHint(level: LevelData): string {
  return `Time bonus until ${formatRunTime(bonusWindowTenths(level.id))}`;
}

/** Cosmetic page-session data. Never passed to simulation or serialized. */
export class TrailSession {
  readonly results = new Map<string, TrailResult>();
  mark(level: LevelData, gems: number, stars: number): void {
    const previous = this.results.get(level.id);
    this.results.set(level.id, { gems: Math.max(previous?.gems ?? 0, gems), stars: Math.max(previous?.stars ?? 0, stars) });
  }
  description(level: LevelData): string {
    const result = this.results.get(level.id);
    if (!result) return 'Ready to explore';
    const gemTotal = level.entities.filter(entity => entity.kind === 'gem').length;
    const starTotal = level.entities.filter(entity => entity.kind === 'special').length;
    return `Completed · Session best: ${result.gems} of ${gemTotal} gems${starTotal ? `, ${result.stars} of ${starTotal} stars` : ''}`;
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
  source: InputSource;
  results: ReadonlyMap<string, TrailResult>;
  education: EducationSession;
  gems: HTMLImageElement;
  henry: HenryAssets;
  background?: HTMLImageElement;
  spelling?: SpellingAssets;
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

function drawMapHeader(ctx: CanvasRenderingContext2D, { education, source, spelling, ui }: MapView): void {
  const { stickers, settings } = OVERWORLD_LAYOUT;
  ctx.textAlign = 'left'; ctx.strokeStyle = '#10252c'; ctx.lineWidth = 2; ctx.lineJoin = 'round';
  ctx.fillStyle = '#fff5d2'; ctx.strokeText('Patchwork Vale', 8, 21); ctx.fillText('Patchwork Vale', 8, 21);
  drawKitButton(ctx, ui, stickers);
  drawKitButton(ctx, ui, settings);
  if (spelling) ctx.drawImage(spelling.stickers.plains, stickers.x + 4, stickers.y + 2, 20, 20);
  ctx.fillStyle = '#e9f2df';
  drawCenteredText(ctx, `${education.stickers.length}/${TRAIL_WORDS.length}`, stickers.x + 35, stickers.y + 17);
  drawIcon(ctx, 'settings', settings.x + 14, settings.y + 12);
  if (source === 'touch') return;
  const pad = source === 'controller';
  drawKey(ctx, pad ? 'LB' : 'E', pad ? 367 : 376, 32, pad ? 18 : 12);
  drawKey(ctx, pad ? 'START' : 'ESC', pad ? 387 : 397, 32, pad ? 34 : 24);
}

function drawCard(ctx: CanvasRenderingContext2D, view: MapView): void {
  const { selected, education, spelling, mode, source, results, gems, ui } = view;
  const { panel, modes, scores, details } = OVERWORLD_LAYOUT;
  const level = LEVELS[selected];
  const progress = education.progressFor(level.id);
  drawKitFrame(ctx, ui, 'plaque', panel.x, panel.y, panel.width, panel.height, { fill: '#17333b' });
  ctx.fillStyle = '#0c1922'; ctx.fillRect(14, 188, 42, 41);
  if (spelling) {
    ctx.save();
    if (!progress.hasWordSticker) ctx.globalAlpha = 0.24;
    ctx.drawImage(spelling.stickers[level.id], 15, 188, 40, 40);
    ctx.restore();
  }
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffda75';
  ctx.fillText(level.name.toLowerCase().replace(/\b\w/g, initial => initial.toUpperCase()), 64, 204);
  ctx.fillStyle = '#e9f2df';
  if (mode === 'Race') {
    ctx.fillText(timeBonusHint(level), 64, 223);
    drawScoresButton(ctx, ui, scores, source);
  } else {
    const best = results.get(level.id);
    const gemCount = level.entities.filter(entity => entity.kind === 'gem').length;
    const stars = level.entities.filter(entity => entity.kind === 'special').length;
    ctx.save(); ctx.translate(72, 224); ctx.scale(0.5, 0.5);
    drawGem(ctx, gems, 0, 0, level.atlas); ctx.restore();
    ctx.fillText(`${best?.gems ?? 0}/${gemCount}`, 83, 223);
    drawStarPips(ctx, best?.stars ?? 0, stars, 126, 214);
    drawLetterSlots(ctx, progress, 178, 211);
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
