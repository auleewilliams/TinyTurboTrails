import { drawCenteredText, TITLE_FONT, UI_FONT } from '../art/interface-text';
import type { InputFrame, InputSource } from '../core/input';
import type { MenuTarget } from './overworld';
import { TRAIL_WORDS, type EducationSession, type TrailWord } from './education';
import { drawLetterTile, type SpellingAssets } from '../art/spelling';
import { drawKitButton, drawKitFrame, type InterfaceKit } from '../art/interface-kit';

/** Collection card size; cards sit on a 138 x 69 grid. */
export const STICKER_CARD = { width: 132, height: 64 } as const;

/** Like PauseMenu, this consumes rendered-frame input while simulation is stopped. */
export class EducationOverlay {
  open = false;
  revision = 0;
  private armed = false;
  private assembly = false;
  private origin: 'title' | 'map' = 'map';
  private source: InputSource = 'keyboard';
  private selected = 0;
  private direction = 0;
  private heldLetter?: string;
  private drag?: { id: string; x: number; y: number };
  private message = 'Choose a letter, then a space.';
  get isAssembly(): boolean { return this.assembly; }
  private findMore?: () => void;
  private onClose?: () => void;
  /** `onClose` runs once whenever this assembly closes, including Find more letters and Escape/Start. */
  showAssembly(findMore: () => void, onClose?: () => void): void {
    this.findMore = findMore;
    this.showStickers();
    this.onClose = onClose;
    this.assembly = true;
    this.selected = 0;
    this.heldLetter = undefined;
    this.direction = 0;
    this.message = 'Choose a letter, then a space.';
  }
  constructor(private readonly session: EducationSession, private readonly artwork?: SpellingAssets, private readonly ui?: InterfaceKit) {}

  showStickers(origin: 'title' | 'map' = 'map'): void {
    this.origin = origin;
    this.onClose = undefined;
    this.revision++;
    this.assembly = false;
    this.open = true;
    this.armed = false;
  }
  close(): void {
    const wasOpen = this.open, onClose = this.onClose;
    if (wasOpen) this.revision++;
    this.open = false; this.onClose = undefined; this.cancelDrag(); this.heldLetter = undefined;
    if (wasOpen) onClose?.();
  }
  beginDrag(id: string, x: number, y: number): void {
    if (this.open && this.assembly && this.session.pile.some(pickup => pickup.id === id)) this.drag = { id, x, y };
  }
  moveDrag(x: number, y: number): void { if (this.drag) Object.assign(this.drag, { x, y }); }
  cancelDrag(): void { this.drag = undefined; }
  endDrag(x: number, y: number): void {
    const drag = this.drag;
    this.cancelDrag();
    if (!drag || !this.open) return;
    const slot = [0, 1, 2, 3].find(index => x >= 111 + index * 52 && x <= 153 + index * 52 && y >= 65 && y <= 97);
    const accepted = slot !== undefined && this.session.place(drag.id, slot);
    this.heldLetter = undefined; this.selected = 0;
    this.message = accepted ? 'Great! Choose another letter.' : 'Try another space. Your letters are safe.';
    if (accepted) this.placementFinished();
  }
  private placementFinished(): void {
    if (!this.session.hasWordSticker) return;
    this.selected = 0;
    this.heldLetter = undefined;
    this.armed = false;
    // Clear pending gameplay confirmation at the success boundary as on entry/exit.
    this.revision++;
  }
  private get earnedMessage(): string { return `${this.session.config.word === 'TREE' ? 'Tree' : this.session.config.word} sticker earned!`; }
  get title(): string { return this.assembly ? `${this.session.hasWordSticker ? 'Completed' : 'Build'} ${this.session.config.word}` : 'Trail stickers'; }
  get description(): string {
    if (this.assembly) return `${this.title} · ${this.session.wordProgress} · Bag ${this.session.letterCount}/4 · ${this.session.hasWordSticker ? this.earnedMessage : this.message}`;
    return `${this.session.stickers.length}/${TRAIL_WORDS.length} stickers · ${TRAIL_WORDS.map(config => `${config.name} ${config.word}: ${this.session.progressFor(config.id).hasWordSticker ? 'earned' : 'find the letters'}`).join(' · ')}`;
  }
  update(input: InputFrame): void {
    this.source = input.source ?? 'keyboard';
    if (input.pausePressed || (this.assembly ? input.activityPressed : input.stickersPressed)) { this.close(); return; }
    if (!this.armed) {
      if (!input.jumpHeld && !input.jumpPressed && input.horizontal === 0) this.armed = true;
      return;
    }
    if (this.assembly) {
      const direction = Math.sign(input.horizontal);
      if (direction && direction !== this.direction) this.selected = (this.selected + direction + this.targets.length) % this.targets.length;
      this.direction = direction;
      if (input.jumpPressed) this.targets[this.selected]?.action();
    } else if (input.jumpPressed) this.close();
  }
  get targets(): MenuTarget[] {
    if (this.assembly) {
      if (this.session.hasWordSticker) return [{ label: 'Done', description: 'Return to trail results.',
        x: 138, y: 182, width: 150, height: 30, selected: true, nativeSpace: true,
        focus: () => { this.selected = 0; }, action: () => this.close() }];
      const targets: MenuTarget[] = this.session.pile.map(pickup => ({
        label: `Letter ${pickup.letter}${this.session.pickups.filter(letter => letter.letter === pickup.letter).length > 1 ? ` ${this.session.pickups.filter(letter => letter.letter === pickup.letter).findIndex(letter => letter.id === pickup.id) + 1}` : ''}`,
        x: 111 + [3, 1, 0, 2].findIndex(index => this.session.pickups[index].id === pickup.id) * 52,
        y: 116, width: 42, height: 32,
        drag: { start: (x, y) => this.beginDrag(pickup.id, x, y), move: (x, y) => this.moveDrag(x, y),
          end: (x, y) => this.endDrag(x, y), cancel: () => this.cancelDrag() },
        description: this.heldLetter === pickup.id ? 'Selected. Choose a space.' : 'Select this collected letter.',
        action: () => { this.cancelDrag(); this.heldLetter = pickup.id; this.message = `${pickup.letter} selected. Choose a space.`; },
      }));
      this.session.wordProgress.split(' ').forEach((letter, slot) => targets.push({
        label: `Space ${slot + 1}: ${letter === '_' ? 'empty' : letter}`,
        description: 'Place the selected letter here.', x: 111 + slot * 52, y: 65, width: 42, height: 32,
        action: () => {
          this.cancelDrag();
          const accepted = this.heldLetter && this.session.place(this.heldLetter, slot);
          this.message = accepted ? 'Great! Choose another letter.' : 'Try another space. Your letters are safe.';
          if (accepted) { this.heldLetter = undefined; this.selected = 0; this.placementFinished(); }
        },
      }));
      if (this.session.letterCount < 4) targets.push({ label: 'Find more letters', x: 40, y: 182, width: 166, height: 30,
        action: () => { this.close(); this.findMore?.(); } });
      targets.push({ label: 'Leave activity', x: this.session.letterCount < 4 ? 218 : 138, y: 182, width: 150, height: 30, action: () => this.close() });
      return targets.map((target, index) => ({ ...target, nativeSpace: true, selected: index === this.selected,
        focus: () => { this.selected = index; } }));
    }
    return [{ label: `Return to ${this.origin}`, description: this.description, x: 138, y: 182, width: 150, height: 30,
      selected: true, nativeSpace: true, action: () => this.close() }];
  }
  draw(ctx: CanvasRenderingContext2D): void {
    if (this.assembly) { this.drawAssembly(ctx); return; }
    ctx.save(); ctx.fillStyle = '#0c1922e8'; ctx.fillRect(0, 0, 426, 240);
    ctx.fillStyle = '#ffda75'; ctx.font = TITLE_FONT;
    drawCenteredText(ctx, 'TRAIL STICKERS', 213, 26);
    TRAIL_WORDS.forEach((config, index) => {
      const x = 9 + index % 3 * 138, y = 32 + Math.floor(index / 3) * 69;
      const progress = this.session.progressFor(config.id);
      drawKitFrame(ctx, this.ui, 'plaque', x, y, STICKER_CARD.width, STICKER_CARD.height, { fill: '#17333b' });
      ctx.save(); ctx.translate(x + 66, y + 19); ctx.scale(0.5, 0.5);
      drawWordSticker(ctx, config, 0, 0, progress.hasWordSticker, this.artwork); ctx.restore();
      ctx.fillStyle = '#ffda75'; ctx.font = UI_FONT;
      drawCenteredText(ctx, `${config.name} ${config.word}`, x + 66, y + 44);
      ctx.fillStyle = '#e9f2df'; ctx.font = UI_FONT;
      drawCenteredText(ctx, progress.hasWordSticker ? 'Earned' : progress.wordProgress, x + 66, y + 57);
    });
    ctx.font = UI_FONT; drawCenteredText(ctx, `${this.session.stickers.length}/${TRAIL_WORDS.length} stickers · Reload starts fresh`, 213, 178);
    for (const target of this.targets) {
      drawKitButton(ctx, this.ui, target, { fill: '#ffda75', selectedFill: '#ffda75', stroke: '#bfd5ce' });
      ctx.fillStyle = '#0c1922'; ctx.font = UI_FONT;
      drawCenteredText(ctx, target.label, target.x + target.width / 2, target.y + target.height / 2 + 5);
    }
    ctx.font = UI_FONT; ctx.fillStyle = '#e9f2df';
    if (this.source !== 'touch') drawCenteredText(ctx, this.source === 'controller'
      ? 'Face button or Start to return' : 'Space or Escape to return', 213, 230);
    ctx.restore();
  }
  private drawAssembly(ctx: CanvasRenderingContext2D): void {
    const complete = this.session.hasWordSticker;
    ctx.save(); ctx.fillStyle = complete ? '#0c1922' : '#0c1922f5'; ctx.fillRect(0, 0, 426, 240);
    ctx.fillStyle = '#ffda75'; ctx.font = TITLE_FONT;
    drawCenteredText(ctx, complete ? 'WORD COMPLETE!' : `BUILD ${this.session.config.word}`, 213, 24);
    ctx.font = UI_FONT;
    [...this.session.config.word].forEach((letter, index) => drawCenteredText(ctx, letter, 132 + index * 52, 54));
    ctx.font = UI_FONT; ctx.fillStyle = '#e9f2df';
    drawCenteredText(ctx, this.session.hasWordSticker ? this.earnedMessage : this.message, 213, complete ? 173 : 169);
    for (const [index, target] of this.targets.entries()) {
      const isLetter = target.label.startsWith('Letter '), isSpace = target.label.startsWith('Space ');
      const glyph = isLetter ? target.label[7] : isSpace ? target.label.split(': ')[1] : '';
      if (isLetter || (isSpace && glyph !== 'empty')) {
        drawLetterTile(ctx, this.artwork?.tile, glyph, target.x, target.y, target.width, target.height,
          target.selected, isLetter && this.session.pile[index]?.id === this.heldLetter);
        continue;
      }
      drawKitButton(ctx, this.ui, target, { fill: '#34515a', selectedFill: '#ffda75', stroke: '#bfd5ce' });
      ctx.fillStyle = target.selected ? '#0c1922' : '#e9f2df'; ctx.font = UI_FONT;
      const label = isSpace ? '_' : target.label;
      drawCenteredText(ctx, label, target.x + target.width / 2, target.y + target.height / 2 + 5);
    }
    if (complete) {
      // Preserve the guide and assembled word; the earned art has its own clear central space.
      [...this.session.config.word].forEach((letter, index) =>
        drawLetterTile(ctx, this.artwork?.tile, letter, 111 + index * 52, 65, 42, 32, false, false));
      drawWordSticker(ctx, this.session.config, 213, 130, true, this.artwork);
    }
    if (this.drag) {
      drawLetterTile(ctx, this.artwork?.tile, this.session.pile.find(pickup => pickup.id === this.drag!.id)!.letter,
        this.drag.x - 21, this.drag.y - 16, 42, 32, false, true);
    }
    ctx.fillStyle = '#e9f2df'; ctx.font = UI_FONT;
    const hint = this.source === 'touch' ? 'Tap or drag a letter to its space'
      : this.source === 'controller' ? 'Left or right to choose · Face button to select' : 'Tab or arrows to choose · Space to select';
    drawCenteredText(ctx, complete ? 'Done: return to trail results' : hint, 213, 229);
    ctx.restore();
  }

}

/** Each trail's generated 56 x 56 sticker, dimmed until earned. */
function drawWordSticker(ctx: CanvasRenderingContext2D, config: TrailWord, x: number, y: number, earned: boolean, artwork?: SpellingAssets): void {
  const sticker = artwork?.stickers[config.id];
  if (!sticker) return;
  ctx.save(); ctx.globalAlpha *= earned ? 1 : 0.3;
  ctx.drawImage(sticker, x - 28, y - 28, 56, 56); ctx.restore();
}
