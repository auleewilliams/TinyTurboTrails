import { drawCenteredText, drawIcon, drawKey, UI_FONT } from '../art/interface-text';
import type { InputSource } from '../core/input';
import type { LevelData } from '../world/level';
import { drawRewardResult } from './reward-result';
import { drawKitButton, drawKitFrame, type InterfaceKit } from '../art/interface-kit';

export interface MenuTarget { label: string; description?: string; x: number; y: number; width: number; height: number; selected?: boolean; pressed?: boolean; action: () => void; focus?: () => void; nativeSpace?: boolean;
  returnToSelection?: boolean;
  drag?: { start: (x: number, y: number) => void; move: (x: number, y: number) => void;
    end: (x: number, y: number) => void; cancel: () => void };
}
export const MAP_POINTS = [[48, 88], [140, 88], [232, 88], [232, 176], [140, 176], [48, 176]] as const;
/** Map-only nicknames; full trail metadata and native names stay unchanged. */
export const LANDMARK_LABELS = ['Plains', 'Quarry', 'Timbers', 'Sunset', 'Frost', 'Cove'] as const;

/** Cosmetic travel uses clear rows/columns, including a new choice mid-trip. */
export function advanceMapMarker(marker: { x: number; y: number }, target: readonly [number, number], seconds: number, reducedMotion: boolean): void {
  const [x, y] = target;
  if (reducedMotion) { marker.x = x; marker.y = y; return; }
  const blend = Math.min(1, seconds * 12);
  if (Math.abs(x - marker.x) > 0.5) {
    const row = marker.y < 132 ? 88 : 176;
    if (Math.abs(row - marker.y) > 0.5) marker.y += (row - marker.y) * blend;
    else { marker.y = row; marker.x += (x - marker.x) * blend; }
  } else {
    marker.x = x;
    marker.y += (y - marker.y) * blend;
  }
}

export const OVERWORLD_LAYOUT = {
  panel: { x: 281, y: 47, width: 139, height: 170 },
  preview: { x: 287, y: 84, width: 126, height: 71 },
  results: { baseline: 174, gemCenter: 320, starCenter: 382, center: 350 },
  play: { x: 298, y: 180, width: 104, height: 27 },
  competitivePlay: { x: 288, y: 180, width: 47, height: 27 },
  scores: { x: 338, y: 180, width: 75, height: 27 },
  stickers: { x: 282, y: 7, width: 79, height: 29 },
  modes: [
    { label: 'Casual', description: 'Explore at your own pace.', x: 108, y: 19, width: 65, height: 26 },
    { label: 'Competitive', description: 'Earn points and a time bonus for finishing quickly.', x: 177, y: 19, width: 96, height: 26 },
  ],
} as const;

export type PlayMode = typeof OVERWORLD_LAYOUT.modes[number]['label'];
export interface TrailResult { readonly gems: number; readonly stars: number }

/** Cosmetic page-session data. Never passed to simulation or serialized. */
export class TrailSession {
  readonly results = new Map<string, TrailResult>();
  returnedSeconds = 0;
  mark(level: LevelData, gems: number, stars: number): void {
    const previous = this.results.get(level.id);
    this.results.set(level.id, { gems: Math.max(previous?.gems ?? 0, gems), stars: Math.max(previous?.stars ?? 0, stars) });
  }
  description(level: LevelData): string {
    const result = this.results.get(level.id);
    if (!result) return 'Ready to explore';
    const gemTotal = level.entities.filter(entity => entity.kind === 'gem').length;
    const starTotal = level.entities.filter(entity => entity.kind === 'special').length;
    return `Session best: ${result.gems} of ${gemTotal} gems${starTotal ? `, ${result.stars} of ${starTotal} stars` : ''}`;
  }
}

export function drawOverworld(ctx: CanvasRenderingContext2D, levels: readonly LevelData[], selected: number,
  results: ReadonlyMap<string, TrailResult>, title: HTMLImageElement, gemAtlas: HTMLImageElement, landmarks?: HTMLImageElement,
  preview?: HTMLCanvasElement, background?: HTMLImageElement, ui?: InterfaceKit, mode: PlayMode = 'Casual', source: InputSource = 'keyboard'): void {
  ctx.save();
  ctx.fillStyle = '#dde5c1'; ctx.fillRect(0, 0, 426, 240);
  if (background) ctx.drawImage(background, 0, 0, 426, 240);
  // Keep the approved artwork intact and proportional, with a separate map heading.
  ctx.drawImage(title, 8, 0, 94, 94 * title.naturalHeight / title.naturalWidth);
  ctx.fillStyle = '#17333b'; ctx.font = UI_FONT; drawCenteredText(ctx, 'PATCHWORK VALE', 190, 14);
  ctx.font = UI_FONT;
  for (const choice of OVERWORLD_LAYOUT.modes) {
    const active = choice.label === mode;
    drawKitButton(ctx, ui, choice);
    ctx.fillStyle = active ? '#ffda75' : '#e9f2df';
    if (active) drawIcon(ctx, 'check', choice.x + 9, choice.y + 13);
    drawCenteredText(ctx, choice.label, Math.round(choice.x + choice.width / 2) + (active ? 5 : 0), choice.y + 18);
  }
  ctx.textAlign = 'left';
  ctx.strokeStyle = '#788c63'; ctx.lineWidth = 2;
  for (let i = 1; i < MAP_POINTS.length; i++) {
    const [ax, ay] = MAP_POINTS[i - 1]; const [bx, by] = MAP_POINTS[i];
    const distance = Math.hypot(bx - ax, by - ay);
    ctx.fillStyle = '#788c63';
    for (let d = 0; d < distance; d += 7) ctx.fillRect(ax + (bx - ax) * d / distance, ay + (by - ay) * d / distance, 2, 2);
  }
  levels.forEach((level, index) => {
    const [x, y] = MAP_POINTS[index];
    // Decorative bunting marks each place Henry can explore.
    ctx.fillStyle = '#526f55'; ctx.fillRect(x - 14, y - 38, 28, 1);
    ['#dd534b', '#ffda75', '#408fc4'].forEach((color, flag) => {
      ctx.fillStyle = color;
      for (let row = 0; row < 4; row++) ctx.fillRect(x - 13 + flag * 10 + Math.floor(row / 2), y - 37 + row, 5 - row, 1);
    });
    if (landmarks) {
      const w = landmarks.naturalWidth / 3, h = landmarks.naturalHeight / 2;
      ctx.drawImage(landmarks, index % 3 * w, Math.floor(index / 3) * h, w, h, x - 34, y - 29, 68, 58);
    } else { ctx.fillStyle = level.theme.edge; ctx.fillRect(x - 28, y - 22, 56, 44); }
    if (index === selected) {
      ctx.strokeStyle = '#17333b'; ctx.lineWidth = 4; ctx.strokeRect(x - 35, y - 30, 70, 60);
      ctx.strokeStyle = '#ffda75'; ctx.lineWidth = 2; ctx.strokeRect(x - 35, y - 30, 70, 60);
    }
    if (results.has(level.id)) {
      ctx.fillStyle = '#17333b'; ctx.fillRect(x + 19, y - 29, 15, 14);
      ctx.fillStyle = '#ffda75'; drawIcon(ctx, 'check', x + 26, y - 22);
    }
    // Below the art/frame, to the right of Henry's resting marker. The small
    // cream face keeps terrain texture out of the glyphs without covering art.
    ctx.fillStyle = '#e9f2df'; ctx.fillRect(x - 26, y + 33, 60, 14);
    ctx.fillStyle = '#17333b'; ctx.font = UI_FONT;
    drawCenteredText(ctx, LANDMARK_LABELS[index], x + 4, y + 44);
    ctx.textAlign = 'left';
  });
  const { panel, preview: previewBounds, results: row, stickers, scores } = OVERWORLD_LAYOUT;
  // Control backings only; their labels are drawn by the scene with live input hints.
  drawKitButton(ctx, ui, stickers, { fill: '#17333b', selectedFill: '#17333b' });
  drawKitFrame(ctx, ui, 'plaque', panel.x, panel.y, panel.width, panel.height, { fill: '#17333b' });
  ctx.fillStyle = '#ffda75'; ctx.font = UI_FONT;
  const words = levels[selected].name.split(' ');
  drawCenteredText(ctx, words.slice(0, -1).join(' ') || words[0], 350, 63);
  if (words.length > 1) drawCenteredText(ctx, words.at(-1)!, 350, 76);
  if (preview) {
    const smoothing = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(preview, previewBounds.x, previewBounds.y, previewBounds.width, previewBounds.height);
    ctx.imageSmoothingEnabled = smoothing;
  }
  ctx.font = UI_FONT; ctx.fillStyle = '#e9f2df';
  const level = levels[selected];
  const result = results.get(level.id);
  if (result) {
    const gems = level.entities.filter(entity => entity.kind === 'gem').length;
    const stars = level.entities.filter(entity => entity.kind === 'special').length;
    drawRewardResult(ctx, 'gem', `${result.gems}/${gems}`, stars ? row.gemCenter : row.center, row.baseline, level.atlas, gemAtlas);
    if (stars) drawRewardResult(ctx, 'star', `${result.stars}/${stars}`, row.starCenter, row.baseline, level.atlas, gemAtlas);
  } else drawCenteredText(ctx, ['Over grassy hills', 'Along stone paths', 'Through tall trees', 'Past the crane', 'Over snowy hills', 'By the seaside'][selected], 350, 175);
  const play = mode === 'Competitive' ? OVERWORLD_LAYOUT.competitivePlay : OVERWORLD_LAYOUT.play;
  drawKitButton(ctx, ui, { ...play, selected: true }, { fill: '#ffda75', selectedFill: '#ffda75' });
  ctx.fillStyle = '#17333b'; ctx.font = UI_FONT; drawCenteredText(ctx, 'PLAY', play.x + play.width / 2, 198);
  if (mode === 'Competitive') drawScoresButton(ctx, ui, scores, source);
  ctx.restore();
}

export function drawScoresButton(ctx: CanvasRenderingContext2D, ui: InterfaceKit | undefined,
  rect: { x: number; y: number; width: number; height: number }, source: InputSource): void {
  ctx.save();
  drawKitButton(ctx, ui, rect);
  const y = rect.y + 13;
  if (source !== 'touch') drawKey(ctx, source === 'controller' ? 'RB' : 'L', rect.x + 6, y, 17);
  ctx.fillStyle = '#e9f2df'; ctx.font = UI_FONT;
  drawCenteredText(ctx, 'Scores', Math.round(rect.x + rect.width / 2) + (source === 'touch' ? 0 : 10), y + 5);
  ctx.restore();
}
