import { drawKitFrame, type InterfaceKit } from '../art/interface-kit';
import { drawCenteredText, TITLE_FONT, UI_FONT } from '../art/interface-text';
import { drawSticker, type StickerAssets } from '../art/stickers';
import type { InputSource } from '../core/input';
import type { LevelData } from '../world/level';
import { drawGem } from '../world/renderer';
import { drawStarPips } from './hud';
import { drawMenuChoice } from './menu-choice';
import { trailName, type MenuTarget } from './overworld';
import { bestTimeLabel, formatGap, type RaceResult } from './race-timing';
import { formatRunTime, POINTS, type CompetitiveScore } from './scoring';

export type FinishAction = 'Next trail' | 'Map' | 'Again' | 'Top 10';
type Choice = Pick<MenuTarget, 'x' | 'y' | 'width' | 'height'> & { label: FinishAction };

/** The primary action is first in both tab and controller order, even on Sandy Cove. */
export function finishChoices(race: boolean, last: boolean): Choice[] {
  const bottom = { y: race ? 197 : 182, height: race ? 24 : 30 };
  const choices: Choice[] = [
    { label: last ? 'Map' : 'Next trail', x: 22, y: race ? 167 : 142, width: 218, height: race ? 26 : 36 },
    { label: 'Again', x: 22, ...bottom, width: last ? 218 : 106 },
  ];
  if (!last) choices.push({ label: 'Map', x: 134, ...bottom, width: 106 });
  if (race) choices.push({ label: 'Top 10', x: 22, y: 138, width: 218, height: 24 });
  return choices;
}

function drawCompetitiveResult(ctx: CanvasRenderingContext2D, score: CompetitiveScore, level: LevelData, race?: RaceResult): void {
  ctx.fillStyle = '#9df1d6';
  drawCenteredText(ctx, bestTimeLabel(race?.best.elapsedTenths ?? score.elapsedTenths), 131, 58);
  const rows = [
    { label: 'Gems', kind: 'gem', count: score.gems, value: POINTS.gem },
    { label: 'Stars', kind: 'special', count: score.stars, value: POINTS.special },
    { label: 'Slimes', kind: 'slime', count: score.slimes, value: POINTS.squash },
  ].map(row => ({ ...row, available: level.entities.filter(entity => entity.kind === row.kind).length }))
    .filter(row => row.available > 0);
  const drawRow = (label: string, points: number, y: number): void => {
    ctx.textAlign = 'left'; ctx.fillText(label, 26, y);
    ctx.textAlign = 'right'; ctx.fillText(points.toLocaleString('en-US'), 235, y);
  };
  ctx.fillStyle = '#e9f2df';
  rows.forEach(({ label, count, value, available }, index) => {
    drawRow(`${label} ${count}/${available}`, count * value, 72 + index * 40 / rows.length);
  });
  drawRow(`Time ${formatRunTime(score.elapsedTenths)}`, score.timeBonus, 112);
  ctx.fillStyle = '#597980'; ctx.fillRect(26, 116, 209, 1);
  ctx.fillStyle = '#ffda75'; drawRow('Score', score.total, 131);
}

function drawWrappedText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number): void {
  const lines = [''];
  for (const word of text.split(' ')) {
    const line = lines.at(-1)!;
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  const baseline = y + 5 - (lines.length - 1) * 7;
  lines.forEach((line, index) => drawCenteredText(ctx, line, x, baseline + 14 * index));
}

function drawLeaderboardStatus(ctx: CanvasRenderingContext2D, ui: InterfaceKit | undefined, status: string): void {
  drawKitFrame(ctx, ui, 'plaque', 259, 197, 162, 38, { fill: '#10252c' });
  ctx.fillStyle = '#e9f2df';
  drawWrappedText(ctx, status, 340, 216, 148);
}

function drawPrize(ctx: CanvasRenderingContext2D, { score, level, ui, stickers, showAwardMessage }: ResultsView): void {
  // Race leaves the full tally and controls in place. The prize fits below Henry's boots.
  const card = score ? { x: 259, y: 143, width: 162, height: 51 } : { x: 22, y: 79, width: 218, height: 57 };
  const size = card.height - 6;
  drawKitFrame(ctx, ui, 'paper', card.x, card.y, card.width, card.height, { fill: '#ffdda0' });
  drawSticker(ctx, stickers?.[level.id], card.x + 5, card.y + 3, size);
  const width = card.width - size - 16;
  const center = card.x + size + 9 + width / 2;
  ctx.fillStyle = '#10252c';
  drawWrappedText(ctx, showAwardMessage ? 'Sticker earned!' : trailName(level), center, card.y + card.height / 2, width);
}

export interface ResultsView {
  level: LevelData;
  gems: HTMLImageElement;
  gemCount: number;
  gemTotal: number;
  starCount: number;
  starTotal: number;
  showAwardMessage: boolean;
  score?: CompetitiveScore;
  race?: RaceResult;
  status?: string;
  ui?: InterfaceKit;
  stickers?: StickerAssets;
  source: InputSource;
  actions: readonly MenuTarget[];
}

export function drawResults(ctx: CanvasRenderingContext2D, view: ResultsView): void {
  const { level, ui, score, actions } = view;
  ctx.save();
  drawKitFrame(ctx, ui, 'panel', 8, 10, 246, 220, { fill: '#10252c' });
  ctx.fillStyle = '#ffda75'; ctx.font = TITLE_FONT;
  drawCenteredText(ctx, 'Trail complete!', 131, 44);
  ctx.font = UI_FONT;
  if (score) {
    drawCompetitiveResult(ctx, score, level, view.race);
    if (view.race?.improvementTenths) {
      drawKitFrame(ctx, ui, 'plaque', 259, 5, 128, 38, { fill: '#10252c' });
      ctx.fillStyle = '#ffda75'; drawCenteredText(ctx, 'New record!', 323, 22);
      ctx.fillStyle = '#e9f2df';
      drawCenteredText(ctx, `${formatGap(view.race.improvementTenths)} faster`, 323, 36);
    }
    if (view.status) drawLeaderboardStatus(ctx, ui, view.status);
  } else {
    const x = view.starTotal ? 38 : 84;
    ctx.save(); ctx.translate(x, 72); ctx.scale(0.75, 0.75);
    drawGem(ctx, view.gems, 0, 0, level.atlas); ctx.restore();
    ctx.textAlign = 'left'; ctx.fillStyle = '#e9f2df';
    ctx.fillText(`${view.gemCount} of ${view.gemTotal} gems`, x + 17, 68);
    if (view.starTotal) {
      ctx.save(); ctx.translate(158, 55); ctx.scale(2, 2);
      drawStarPips(ctx, view.starCount, view.starTotal, 0, 0, 14); ctx.restore();
    }
  }
  drawPrize(ctx, view);
  actions.forEach((target, index) => {
    const icon = target.label === 'Map' ? 'map' : target.label === 'Again' ? 'restart' : target.label === 'Next trail' ? 'play' : undefined;
    drawMenuChoice(ctx, ui, target, index === 0 ? view.source : undefined, icon, index === 0);
  });
  ctx.restore();
}
