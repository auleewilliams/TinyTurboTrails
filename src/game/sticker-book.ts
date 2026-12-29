import { drawKitFrame, type InterfaceKit } from '../art/interface-kit';
import { drawCenteredText, UI_FONT } from '../art/interface-text';
import { drawSticker, type StickerAssets } from '../art/stickers';
import type { InputFrame, InputSource } from '../core/input';
import type { WorldAssetMap } from '../world/assets';
import { LEVELS } from '../world/levels';
import { drawGem } from '../world/renderer';
import { drawStarPips } from './hud';
import { drawMenuChoice } from './menu-choice';
import { trailName, type MenuTarget, type TrailResult, type TrailSession } from './overworld';

export const BOOK_PLAY = { label: 'Play this trail', x: 232, y: 164, width: 154, height: 24 };
export const BOOK_BACK = { label: 'Back', x: 232, y: 191, width: 154, height: 22 };

export function stickerBounds(index: number): { x: number; y: number; width: number; height: number } {
  return { x: 30 + index % 3 * 58, y: 57 + Math.floor(index / 3) * 71, width: 56, height: 58 };
}

interface BookSelection {
  origin: 'title' | 'map';
  index: number;
  play: (index: number) => void;
}

export class StickerBook {
  revision = 0;
  private selection?: BookSelection;
  private armed = false;
  private source: InputSource = 'keyboard';
  private selected = 0;
  private direction = 0;

  constructor(private readonly trails: TrailSession, private readonly worlds: WorldAssetMap,
    private readonly artwork?: StickerAssets, private readonly ui?: InterfaceKit) {}

  get open(): boolean { return this.selection !== undefined; }
  show(origin: BookSelection['origin'], index: number, play: BookSelection['play']): void {
    this.selection = { origin, index, play };
    this.selected = this.direction = 0;
    this.armed = false;
    this.revision++;
  }
  close(): void {
    if (!this.open) return;
    this.selection = undefined;
    this.revision++;
  }
  get description(): string {
    if (!this.selection) return '';
    const level = LEVELS[this.selection.index];
    return [`${this.trails.results.size}/${LEVELS.length} stickers`, trailName(level), this.trails.description(level)].join(' · ');
  }

  update(input: InputFrame): void {
    this.source = input.source ?? 'keyboard';
    if (input.pausePressed || input.stickersPressed) { this.close(); return; }
    const y = input.vertical ?? 0;
    if (!this.armed) {
      if (!input.jumpHeld && !input.jumpPressed && !input.horizontal && !y) this.armed = true;
      return;
    }
    const horizontal = Math.abs(input.horizontal) >= Math.abs(y) ? Math.sign(input.horizontal) : 0;
    const vertical = horizontal ? 0 : Math.sign(y);
    const direction = horizontal || vertical * 2;
    if (direction && direction !== this.direction) this.moveSelection(horizontal, vertical);
    this.direction = direction;
    if (input.jumpPressed) this.confirmSelection();
  }
  moveSelection(horizontal: number, vertical: number): void {
    if (!this.selection) return;
    if (horizontal) {
      this.selection.index = (this.selection.index + horizontal + LEVELS.length) % LEVELS.length;
      this.selected = 0;
    } else if (vertical) this.selected = this.selected === 0 ? 1 : 0;
  }
  confirmSelection(): void { this.targets[this.selected]?.action(); }

  get targets(): MenuTarget[] {
    const book = this.selection;
    if (!book) return [];
    const targets: MenuTarget[] = [
      { ...BOOK_PLAY, description: this.description, action: () => { this.close(); book.play(book.index); } },
      { ...BOOK_BACK, description: `Return to ${book.origin}`, action: () => this.close() },
      ...LEVELS.map((level, i) => ({
        ...stickerBounds(i), label: trailName(level), pressed: i === book.index,
        description: this.trails.description(level),
        focus: () => { book.index = i; },
        action: () => { book.index = i; this.selected = 0; },
      })),
    ];
    return targets.map((target, index) => ({
      ...target, nativeSpace: true, selected: index === this.selected,
      focus: () => { this.selected = index; target.focus?.(); },
    }));
  }

  draw(ctx: CanvasRenderingContext2D): void {
    if (!this.selection) return;
    const { index } = this.selection;
    drawStickerBook(ctx, { index, results: this.trails.results, gems: this.worlds[LEVELS[index].atlas].gems,
      artwork: this.artwork, ui: this.ui, source: this.source, targets: this.targets });
  }
}

export interface BookView {
  index: number;
  results: ReadonlyMap<string, TrailResult>;
  gems?: HTMLImageElement;
  artwork?: StickerAssets;
  ui?: InterfaceKit;
  source: InputSource;
  targets: readonly MenuTarget[];
}

export function drawStickerBook(ctx: CanvasRenderingContext2D, view: BookView): void {
  const { index, artwork, ui, results, gems, targets } = view;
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
    drawSticker(ctx, artwork?.[level.id], x + 1, y + 2, 54, earned ? undefined : '#cc8b48');
  });
  ctx.fillStyle = '#714423';
  drawCenteredText(ctx, `${results.size} of ${LEVELS.length}`, 116, 207);

  const level = LEVELS[index], best = results.get(level.id);
  ctx.fillStyle = '#10252c';
  drawCenteredText(ctx, trailName(level), 309, 46);
  drawSticker(ctx, artwork?.[level.id], 267, 51, 84, best ? undefined : '#cc8b48');
  const gemCount = level.entities.filter(entity => entity.kind === 'gem').length;
  const stars = level.entities.filter(entity => entity.kind === 'special').length;
  const gemX = stars ? 278 : 305;
  ctx.textAlign = 'left'; ctx.fillText('Best', gemX - 42, 153);
  if (gems) {
    ctx.save(); ctx.translate(gemX, 154); ctx.scale(0.5, 0.5);
    drawGem(ctx, gems, 0, 0, level.atlas); ctx.restore();
  }
  ctx.fillText(`${best?.gems ?? 0}/${gemCount}`, gemX + 12, 153);
  drawStarPips(ctx, best?.stars ?? 0, stars, 338, 144);
  drawMenuChoice(ctx, ui, targets[0], view.source);
  drawMenuChoice(ctx, ui, targets[1]);
  ctx.restore();
}
