import { drawKitFrame, type InterfaceKit } from '../art/interface-kit';
import { drawCenteredText, UI_FONT } from '../art/interface-text';
import { drawSticker, type SpellingAssets } from '../art/spelling';
import type { InputSource } from '../core/input';
import { LEVELS } from '../world/levels';
import { drawGem } from '../world/renderer';
import type { EducationSession } from './education';
import { drawLetterSlots, drawStarPips } from './hud';
import { drawMenuChoice } from './menu-choice';
import { trailName, type MenuTarget, type TrailResult } from './overworld';

export const BOOK_PLAY = { label: 'Play this trail', x: 232, y: 164, width: 154, height: 24 };
export const BOOK_BACK = { label: 'Back', x: 232, y: 191, width: 154, height: 22 };

export function stickerBounds(index: number): { x: number; y: number; width: number; height: number } {
  return { x: 30 + index % 3 * 58, y: 57 + Math.floor(index / 3) * 71, width: 56, height: 58 };
}

export interface BookView {
  index: number;
  results: ReadonlyMap<string, TrailResult>;
  gems?: HTMLImageElement;
  session: EducationSession;
  artwork?: SpellingAssets;
  ui?: InterfaceKit;
  source: InputSource;
  targets: readonly MenuTarget[];
}

export function drawStickerBook(ctx: CanvasRenderingContext2D, view: BookView): void {
  const { index, session, artwork, ui, results, gems, targets } = view;
  ctx.save();
  ctx.fillStyle = '#0c192288'; ctx.fillRect(0, 0, 426, 240);
  drawKitFrame(ctx, ui, 'panel', 10, 10, 406, 220, { fill: '#10252c' });
  drawKitFrame(ctx, ui, 'paper', 22, 22, 189, 196, { fill: '#ffdda0' });
  drawKitFrame(ctx, ui, 'paper', 213, 22, 191, 196, { fill: '#ffdda0' });
  ctx.fillStyle = '#10252c'; ctx.font = UI_FONT;
  drawCenteredText(ctx, 'Sticker book', 116, 46);
  LEVELS.forEach((level, i) => {
    const { x, y, width, height } = stickerBounds(i);
    if (i === index) {
      ctx.fillStyle = '#10252c'; ctx.fillRect(x - 1, y - 1, width + 2, height + 2);
      ctx.fillStyle = '#ffda75'; ctx.fillRect(x + 1, y + 1, width - 2, height - 2);
    }
    const earned = results.has(level.id);
    drawSticker(ctx, artwork?.stickers[level.id], x + 1, y + 2, 54, earned ? undefined : '#cc8b48');
  });
  ctx.fillStyle = '#714423';
  drawCenteredText(ctx, `${results.size} of ${LEVELS.length}`, 116, 207);

  const level = LEVELS[index], progress = session.progressFor(level.id), best = results.get(level.id);
  ctx.fillStyle = '#10252c';
  drawCenteredText(ctx, trailName(level), 309, 46);
  drawSticker(ctx, artwork?.stickers[level.id], 281, 52, 56, best ? undefined : '#cc8b48');
  drawLetterSlots(ctx, progress, 273, 116, 17);
  const gemCount = level.entities.filter(entity => entity.kind === 'gem').length;
  const stars = level.entities.filter(entity => entity.kind === 'special').length;
  const gemX = stars ? 264 : 292;
  if (gems) {
    ctx.save(); ctx.translate(gemX, 154); ctx.scale(0.5, 0.5);
    drawGem(ctx, gems, 0, 0, level.atlas); ctx.restore();
  }
  ctx.textAlign = 'left'; ctx.fillText(`${best?.gems ?? 0}/${gemCount}`, gemX + 12, 153);
  drawStarPips(ctx, best?.stars ?? 0, stars, 327, 144);
  drawMenuChoice(ctx, ui, targets[0], view.source);
  drawMenuChoice(ctx, ui, targets[1]);
  ctx.restore();
}
