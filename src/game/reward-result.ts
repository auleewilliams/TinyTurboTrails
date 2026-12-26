import { drawCenteredText, UI_FONT } from '../art/interface-text';
import type { WorldAssets } from '../world/assets';
import type { LevelData } from '../world/level';
import { drawGem, drawSlime, drawSpecial } from '../world/renderer';
import { formatRunTime, POINTS, type CompetitiveScore } from './scoring';

export type RewardKind = 'gem' | 'star';

/** Conservative bounds include the pickup symbol, gap and widest Jersey 10 digit pair. */
export function rewardResultRect(text: string, centerX: number, baseline: number): { x: number; y: number; width: number; height: number } {
  const width = 18 + text.length * 8;
  return { x: centerX - width / 2, y: baseline - 16, width, height: 18 };
}

export function drawRewardResult(ctx: CanvasRenderingContext2D, kind: RewardKind, text: string,
  centerX: number, baseline: number, atlas: string, gems: HTMLImageElement): void {
  const bounds = rewardResultRect(text, centerX, baseline);
  ctx.save();
  ctx.translate(bounds.x + 6, baseline - 7);
  ctx.scale(0.5, 0.5);
  if (kind === 'gem') drawGem(ctx, gems, 0, 16, atlas);
  else drawSpecial(ctx, 0, 0);
  ctx.restore();
  ctx.save();
  ctx.fillStyle = kind === 'star' ? '#ffda75' : '#e9f2df';
  ctx.font = UI_FONT;
  ctx.textAlign = 'left';
  ctx.fillText(text, bounds.x + 18, baseline);
  ctx.restore();
}

/** The first-finish tally fits between the trail landmark and Henry's cheer. */
export function drawCompetitiveResult(ctx: CanvasRenderingContext2D, score: CompetitiveScore, level: LevelData, world: WorldAssets): void {
  ctx.save();
  ctx.fillStyle = '#ffda75';
  ctx.font = UI_FONT;
  drawCenteredText(ctx, `SCORE ${score.total.toLocaleString('en-US')}`, 213, 75);

  const rows = [
    { label: 'Gems', kind: 'gem', count: score.gems, value: POINTS.gem },
    { label: 'Stars', kind: 'special', count: score.stars, value: POINTS.special },
    { label: 'Slimes', kind: 'slime', count: score.slimes, value: POINTS.squash },
  ].map(row => ({ ...row, available: level.entities.filter(entity => entity.kind === row.kind).length }))
    .filter(row => row.available > 0);
  ctx.font = UI_FONT;
  const drawRow = (label: string, count: string, points: number, y: number, labelX = 148): void => {
    ctx.textAlign = 'left';
    ctx.fillText(label, labelX, y);
    ctx.textAlign = 'right';
    ctx.fillText(count, 248, y);
    ctx.fillText(`+${points.toLocaleString('en-US')}`, 303, y);
  };
  rows.forEach(({ label, kind, count, value, available }, index) => {
    const y = rows.length === 3 ? 94 + index * 18 : 99 + index * 24;
    ctx.save();
    ctx.translate(136, y - 4);
    ctx.scale(0.5, 0.5);
    if (kind === 'gem') drawGem(ctx, world.gems, 0, 12, level.atlas);
    else if (kind === 'special') drawSpecial(ctx, 0, 0);
    else if (world.slimes) drawSlime(ctx, world.slimes, level.theme.slimeAccessory ?? 'straw', 0, 16);
    ctx.restore();
    ctx.fillStyle = '#e9f2df';
    drawRow(label, `${count}/${available}`, count * value, y);
  });
  ctx.fillStyle = '#597980';
  ctx.fillRect(117, 137, 186, 1);
  ctx.fillStyle = '#ffda75';
  drawRow('Time bonus', formatRunTime(score.elapsedTenths), score.timeBonus, 151, 122);
  ctx.restore();
}
