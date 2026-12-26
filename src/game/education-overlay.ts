import { drawKitFrame, type InterfaceKit } from '../art/interface-kit';
import { drawCenteredText, UI_FONT } from '../art/interface-text';
import { drawLetterTile, drawSticker, type SpellingAssets } from '../art/spelling';
import type { InputFrame, InputSource } from '../core/input';
import type { WorldAssetMap } from '../world/assets';
import { LEVELS } from '../world/levels';
import type { EducationSession, LetterPickup } from './education';
import { drawMenuChoice, moveChoice } from './menu-choice';
import { trailName, type MenuTarget, type TrailSession } from './overworld';
import { BOOK_BACK, BOOK_PLAY, drawStickerBook, stickerBounds } from './sticker-book';

type Activity =
  | { kind: 'word'; findMore: () => void; onClose?: () => void }
  | { kind: 'book'; origin: 'title' | 'map'; index: number; play: (index: number) => void };

const LETTER_X = 184, LETTER_GAP = 51;

/** Only the active overlay consumes rendered-frame input. The trail stays frozen. */
export class EducationOverlay {
  revision = 0;
  private activity?: Activity;
  private armed = false;
  private source: InputSource = 'keyboard';
  private selected = 0;
  private direction = 0;

  constructor(private readonly session: EducationSession, private readonly artwork?: SpellingAssets,
    private readonly ui?: InterfaceKit, private readonly trails?: TrailSession, private readonly worlds?: WorldAssetMap) {}

  get open(): boolean { return this.activity !== undefined; }
  showAssembly(findMore: () => void, onClose?: () => void): void {
    this.show({ kind: 'word', findMore, onClose });
  }
  showStickers(origin: 'title' | 'map', index: number, play: (index: number) => void): void {
    this.show({ kind: 'book', origin, index, play });
  }
  private show(activity: Activity): void {
    this.activity = activity;
    this.selected = this.direction = 0;
    this.armed = false;
    this.revision++;
  }
  close(): void {
    const activity = this.activity;
    if (!activity) return;
    this.activity = undefined;
    this.revision++;
    if (activity.kind === 'word') activity.onClose?.();
  }

  get exitLabel(): string {
    return this.activity?.kind === 'book' ? BOOK_BACK.label : this.session.hasWordSticker ? 'Done' : 'Later';
  }
  get title(): string {
    return this.activity?.kind === 'book' ? 'Sticker book'
      : `${this.session.hasWordSticker ? 'Completed' : 'Build'} ${this.session.config.word}`;
  }
  private get prompt(): string {
    if (this.session.hasWordSticker) return `${this.session.config.word} sticker earned!`;
    return this.session.pile.length ? 'Pick a letter' : 'Find more letters on the trail';
  }
  get description(): string {
    if (this.activity?.kind === 'book') {
      const level = LEVELS[this.activity.index], progress = this.session.progressFor(level.id);
      return [`${this.session.stickers.length}/${LEVELS.length} stickers`, trailName(level),
        progress.hasWordSticker ? `${progress.config.word} sticker earned` : `${progress.letterCount}/4 letters`,
        this.trails?.description(level)].filter(Boolean).join(' · ');
    }
    return `${this.title} · ${this.session.wordProgress} · Bag ${this.session.letterCount}/4 · ${this.prompt}`;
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
    if (this.activity?.kind === 'book') {
      if (horizontal) {
        this.activity.index = (this.activity.index + horizontal + LEVELS.length) % LEVELS.length;
        this.selected = 0;
      } else if (vertical) this.selected = this.selected === 0 ? 1 : 0;
    } else this.selected = moveChoice(this.targets, this.selected, horizontal, vertical);
  }
  confirmSelection(): void { this.targets[this.selected]?.action(); }

  get targets(): MenuTarget[] {
    const activity = this.activity;
    if (!activity) return [];
    const targets = activity.kind === 'word' ? this.wordTargets(activity) : this.bookTargets(activity);
    return targets.map((target, index) => ({
      ...target, nativeSpace: true, selected: index === this.selected,
      focus: () => { this.selected = index; target.focus?.(); },
    }));
  }

  private bookTargets(book: Extract<Activity, { kind: 'book' }>): MenuTarget[] {
    return [
      { ...BOOK_PLAY, description: this.description, action: () => { this.close(); book.play(book.index); } },
      { ...BOOK_BACK, description: `Return to ${book.origin}`, action: () => this.close() },
      ...LEVELS.map((level, i) => {
        const progress = this.session.progressFor(level.id);
        return {
          ...stickerBounds(i), label: trailName(level), pressed: i === book.index,
          description: progress.hasWordSticker ? `${progress.config.word} sticker earned` : `${progress.letterCount}/4 letters`,
          focus: () => { book.index = i; },
          action: () => { book.index = i; this.selected = 0; },
        };
      }),
    ];
  }

  private place(id: string): void {
    if (!this.session.place(id)) return;
    this.selected = Math.max(0, Math.min(this.selected, this.session.pile.length - 1));
    this.armed = false;
    this.revision++;
  }

  private letterLabel(pickup: LetterPickup): string {
    const copies = this.session.pickups.filter(other => other.letter === pickup.letter);
    return `Letter ${pickup.letter}${copies.length > 1 ? ' ' + (copies.indexOf(pickup) + 1) : ''}`;
  }
  private wordTargets(word: Extract<Activity, { kind: 'word' }>): MenuTarget[] {
    if (this.session.hasWordSticker) return [{
      label: this.exitLabel, x: 233, y: 188, width: 100, height: 26, description: 'Return to trail results', action: () => this.close(),
    }];
    const targets: MenuTarget[] = this.session.pile.map((pickup, index) => ({
      label: this.letterLabel(pickup), description: 'Place this letter in the word',
      x: LETTER_X + index * LETTER_GAP, y: 120, width: 42, height: 32, action: () => this.place(pickup.id),
    }));
    const missing = this.session.letterCount < 4;
    if (missing) targets.push({
      label: 'Find more letters', x: 130, y: 188, width: 156, height: 26,
      action: () => { this.close(); word.findMore(); },
    });
    targets.push({ label: this.exitLabel, x: missing ? 292 : 233, y: 188, width: 100, height: 26, action: () => this.close() });
    return targets;
  }

  draw(ctx: CanvasRenderingContext2D): void {
    if (this.activity?.kind === 'book') {
      const { index } = this.activity, level = LEVELS[index];
      drawStickerBook(ctx, { index, best: this.trails?.results.get(level.id), gems: this.worlds?.[level.atlas].gems,
        session: this.session, artwork: this.artwork, ui: this.ui, source: this.source, targets: this.targets });
    } else if (this.activity) this.drawAssembly(ctx);
  }
  private drawAssembly(ctx: CanvasRenderingContext2D): void {
    const { config, pile, hasWordSticker } = this.session;
    ctx.save();
    ctx.fillStyle = '#0c192288'; ctx.fillRect(0, 0, 426, 240);
    drawKitFrame(ctx, this.ui, 'panel', 20, 14, 386, 212, { fill: '#10252c' });
    ctx.fillStyle = '#ffda75'; ctx.font = UI_FONT;
    drawCenteredText(ctx, hasWordSticker ? 'Word complete!' : 'Build your word', 213, 46);
    ctx.fillStyle = '#0c1922'; ctx.fillRect(38, 56, 124, 124);
    drawSticker(ctx, this.artwork?.stickers[config.id], 44, 62, 112, hasWordSticker ? undefined : '#254451');
    [...config.word].forEach((letter, index) => {
      const x = LETTER_X + index * LETTER_GAP;
      if (!this.session.isPlaced(index)) {
        ctx.fillStyle = '#58727b'; ctx.fillRect(x, 64, 42, 32);
        ctx.fillStyle = '#1e353e'; ctx.fillRect(x + 1, 65, 40, 30);
        ctx.fillStyle = '#90aeb3';
        drawCenteredText(ctx, letter, x + 21, 85);
      } else drawLetterTile(ctx, this.artwork?.tile, letter, x, 64, 42, 32);
    });
    this.targets.forEach((target, index) => {
      if (pile[index]) drawLetterTile(ctx, this.artwork?.tile, pile[index].letter, target.x, target.y, 42, 32, target.selected);
      else drawMenuChoice(ctx, this.ui, target);
    });
    ctx.fillStyle = hasWordSticker ? '#ffda75' : '#e9f2df';
    drawCenteredText(ctx, this.prompt, 282, pile.length ? 174 : 140);
    ctx.restore();
  }
}
