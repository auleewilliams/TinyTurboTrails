import { drawKitFrame, type InterfaceKit } from '../art/interface-kit';
import { drawCenteredText, TITLE_FONT, UI_FONT } from '../art/interface-text';
import { drawSticker, type SpellingAssets } from '../art/spelling';
import type { InputSource } from '../core/input';
import type { LevelData } from '../world/level';
import { drawGem } from '../world/renderer';
import type { TrailEducation } from './education';
import { drawLetterSlots, drawStarPips } from './hud';
import { drawMenuChoice } from './menu-choice';
import type { MenuTarget } from './overworld';
import { formatRunTime, POINTS, type CompetitiveScore } from './scoring';

export type FinishAction = 'Next trail' | 'Map' | 'Again' | 'Build' | 'Word' | 'Top 10';
type Choice = Pick<MenuTarget, 'x' | 'y' | 'width' | 'height'> & { label: FinishAction };

/** The primary action is first in both tab and controller order, even on Sandy Cove. */
export function finishChoices(race: boolean, last: boolean, canBuild: boolean): Choice[] {
  const bottom = { y: race ? 197 : 182, height: race ? 24 : 30 };
  const choices: Choice[] = [
    { label: last ? 'Map' : 'Next trail', x: 22, y: race ? 167 : 142, width: 218, height: race ? 26 : 36 },
    { label: 'Again', x: 22, ...bottom, width: last ? 218 : 106 },
  ];
  if (!last) choices.push({ label: 'Map', x: 134, ...bottom, width: 106 });
  if (race) {
    choices.push({ label: 'Top 10', x: 22, y: 138, width: canBuild ? 106 : 218, height: 24 });
    if (canBuild) choices.push({ label: 'Word', x: 134, y: 138, width: 106, height: 24 });
  } else if (canBuild) choices.push({ label: 'Build', x: 172, y: 102, width: 62, height: 26 });
  return choices;
}

/** Use the locked first finish, even after retracing the trail for letters. */
function drawCompetitiveResult(ctx: CanvasRenderingContext2D, score: CompetitiveScore, level: LevelData): void {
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
    drawRow(`${label} ${count}/${available}`, count * value, 62 + index * 48 / rows.length);
  });
  drawRow(`Time ${formatRunTime(score.elapsedTenths)}`, score.timeBonus, 110);
  ctx.fillStyle = '#597980'; ctx.fillRect(26, 115, 209, 1);
  ctx.fillStyle = '#ffda75'; drawRow('Score', score.total, 131);
}

function drawLeaderboardStatus(ctx: CanvasRenderingContext2D, ui: InterfaceKit | undefined, status: string): void {
  const lines = [''];
  for (const word of status.split(' ')) {
    const line = lines.at(-1)!;
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > 145) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  drawKitFrame(ctx, ui, 'plaque', 259, 152, 162, 14 + lines.length * 16, { fill: '#10252c' });
  ctx.fillStyle = '#e9f2df';
  lines.forEach((line, index) => drawCenteredText(ctx, line, 340, 172 + 16 * index));
}

function drawPrize(ctx: CanvasRenderingContext2D, progress: TrailEducation, ui?: InterfaceKit, spelling?: SpellingAssets): void {
  drawKitFrame(ctx, ui, 'paper', 22, 79, 218, 57, { fill: '#ffdda0' });
  const earned = progress.hasWordSticker;
  drawSticker(ctx, spelling?.stickers[progress.config.id], 29, 82, 50, earned ? undefined : '#cc8b48');
  ctx.textAlign = 'left'; ctx.fillStyle = '#10252c';
  const message = progress.letterCount === 4 ? 'All letters found!' : `${progress.letterCount} of 4 letters found`;
  ctx.fillText(earned ? 'Sticker earned!' : message, 90, 97);
  drawLetterSlots(ctx, progress, 90, 104, 18);
}

export interface ResultsView {
  level: LevelData;
  gems: HTMLImageElement;
  gemCount: number;
  gemTotal: number;
  starCount: number;
  starTotal: number;
  score?: CompetitiveScore;
  status?: string;
  progress?: TrailEducation;
  ui?: InterfaceKit;
  spelling?: SpellingAssets;
  source: InputSource;
  actions: readonly MenuTarget[];
}

export function drawResults(ctx: CanvasRenderingContext2D, view: ResultsView): void {
  const { level, ui, score, progress, actions } = view;
  ctx.save();
  drawKitFrame(ctx, ui, 'panel', 8, 10, 246, 220, { fill: '#10252c' });
  ctx.fillStyle = '#ffda75'; ctx.font = TITLE_FONT;
  drawCenteredText(ctx, 'Trail complete!', 131, 44);
  ctx.font = UI_FONT;
  if (score) {
    drawCompetitiveResult(ctx, score, level);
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
    if (progress) drawPrize(ctx, progress, ui, view.spelling);
  }
  actions.forEach((target, index) => {
    const icon = target.label === 'Map' ? 'map' : target.label === 'Again' ? 'restart' : target.label === 'Next trail' ? 'play' : undefined;
    drawMenuChoice(ctx, ui, target, index === 0 ? view.source : undefined, icon, index === 0);
  });
  ctx.restore();
}
