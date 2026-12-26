import type { InputFrame, InputSource } from '../core/input';
import { formatRunTime } from './scoring';
import { ScoreSession, type ScoreView } from './score-session';
import type { BoardRow } from './leaderboard';
import './score-dialog.css';

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function button(text: string, action: () => void, primary = false): HTMLButtonElement {
  const control = element('button', primary ? 'primary' : '', text);
  control.type = 'button';
  control.onclick = action;
  return control;
}

/** A native modal traps focus and keeps initials away from the game's keyboard bindings. */
export class ScoreDialog {
  private readonly dialog = element('dialog', 'score-dialog');
  private view?: ScoreView;
  private letters: string[] = [];
  private tiles: HTMLElement[] = [];
  private slot = 0;
  private horizontal = 0;
  private vertical = 0;
  private source: InputSource = 'keyboard';
  private changeBoard?: () => void;
  private confirm?: () => void;

  constructor(parent: HTMLElement, private readonly session: ScoreSession) {
    this.dialog.setAttribute('aria-labelledby', 'score-heading');
    this.dialog.oncancel = event => { event.preventDefault(); this.close(); };
    this.dialog.onkeydown = event => this.key(event);
    parent.append(this.dialog);
  }

  get open(): boolean { return this.dialog.open; }

  private close(): void {
    // Return focus before another key can arrive between animation frames.
    this.session.close();
    this.sync(this.source);
  }

  sync(source: InputSource): void {
    this.source = source;
    if (this.dialog.dataset.input !== source) this.dialog.dataset.input = source;
    if (this.view === this.session.view) return;
    this.view = this.session.view;
    this.confirm = this.changeBoard = undefined;
    if (!this.view) {
      this.dialog.close();
      this.dialog.replaceChildren();
      return;
    }
    const { kind, trail } = this.view;
    this.dialog.dataset.screen = kind;
    const heading = element('h2', '', kind === 'entry' ? 'TOP 10!' : 'TOP 10');
    heading.id = 'score-heading';
    const subtitle = kind === 'entry' ? `${trail.name} · ${this.view.score.toLocaleString('en-US')} PTS` : trail.name;
    const title = element('header', 'score-title');
    const trailName = element('p', 'score-trail', subtitle);
    trailName.id = 'score-trail';
    title.append(heading, trailName);
    this.dialog.replaceChildren(title);
    if (kind === 'entry') this.entry(this.view);
    else this.boards(this.view);
    const notice = this.dialog.querySelector('.score-message') ?? this.dialog.querySelector('.score-empty');
    if (notice) notice.id = 'score-message';
    this.dialog.setAttribute('aria-describedby', 'score-trail score-message');
    if (!this.open) this.dialog.showModal();
    const focus = this.dialog.querySelector<HTMLElement>('[data-focus]');
    focus?.focus({ preventScroll: true });
  }

  private entry(view: Extract<ScoreView, { kind: 'entry' }>): void {
    const saving = view.state === 'saving';
    const best = view.state === 'best';
    const message = element('p', 'score-message', best ? `${view.initials} already has this score or better.`
      : saving ? 'Saving score…' : view.state === 'blocked' ? 'Try different letters' : 'Enter your initials');
    message.setAttribute('role', 'status');
    const slots = element('div', 'score-slots');
    this.letters = [...view.initials];
    this.slot = 0;
    this.tiles = this.letters.map((letter, index) => {
      const group = element('div', 'score-slot');
      const arrow = (delta: number): HTMLButtonElement => {
        const control = button('', () => this.adjust(index, delta));
        control.setAttribute('aria-label', `${delta > 0 ? 'Next' : 'Previous'} letter ${index + 1}`);
        control.disabled = saving;
        return control;
      };
      const tile = element('div', 'score-tile', letter);
      tile.tabIndex = saving ? -1 : 0;
      tile.setAttribute('role', 'spinbutton');
      tile.setAttribute('aria-label', `Letter ${index + 1}`);
      tile.setAttribute('aria-valuemin', '1');
      tile.setAttribute('aria-valuemax', '26');
      tile.onfocus = () => this.select(index);
      tile.onclick = () => this.select(index);
      group.append(arrow(1), tile, arrow(-1));
      slots.append(group);
      return tile;
    });
    this.tiles[0].dataset.focus = '';
    this.select(0);
    const actions = element('div', 'score-actions');
    this.confirm = () => {
      if (this.view?.kind !== 'entry' || saving) return;
      if (best) this.session.view = { ...view, state: 'choose' };
      else void this.session.submit(this.letters.join(''));
    };
    const submit = button(best ? 'Pick others' : 'Post score', this.confirm, true);
    const skip = button(best ? `Keep ${view.initials}` : 'Skip', () => this.close());
    submit.disabled = skip.disabled = saving;
    actions.append(skip, submit);
    this.dialog.append(message, slots, actions);
    if (best) this.hints('Enter to edit · Esc to keep', 'Face button to edit · Start to keep', 'Tap a button to choose');
    else this.hints('Type or use arrows · Enter to post', 'D-pad to edit · Face button to post · Start to skip', 'Tap the arrows to change letters');
  }

  private select(index: number): void {
    this.slot = (index + 3) % 3;
    this.tiles.forEach((tile, i) => {
      tile.dataset.selected = String(this.slot === i);
      tile.textContent = this.letters[i];
      tile.setAttribute('aria-valuenow', String(this.letters[i].charCodeAt(0) - 64));
      tile.setAttribute('aria-valuetext', this.letters[i]);
    });
    this.tiles[this.slot].focus({ preventScroll: true });
  }

  private adjust(index: number, delta: number): void {
    if (this.view?.kind !== 'entry' || this.view.state === 'saving') return;
    this.letters[index] = String.fromCharCode(65 + (this.letters[index].charCodeAt(0) - 65 + delta + 26) % 26);
    this.edited(index);
  }

  private edited(index: number): void {
    if (this.view?.kind === 'entry' && (this.view.state === 'best' || this.view.state === 'blocked')) {
      this.session.view = { ...this.view, state: 'choose', initials: this.letters.join('') };
      this.sync(this.source);
    }
    this.select(index);
  }

  private boards(view: Extract<ScoreView, { kind: 'boards' }>): void {
    const { boards, message, highlight } = view;
    const back = button('Back', () => this.close(), true);
    back.dataset.focus = '';
    this.confirm = () => this.close();
    if (boards) {
      const tabs = element('div', 'score-actions');
      const weekly = button('This week', () => show(true));
      const allTime = button('All time', () => show(false));
      tabs.append(weekly, allTime);
      const list = element('ol', 'score-list');
      list.setAttribute('aria-live', 'polite');
      const empty = element('p', 'score-empty', 'Be the first to post a score!');
      const foot = element('p', 'score-message');
      const show = (week: boolean): void => {
        weekly.setAttribute('aria-pressed', String(week));
        allTime.setAttribute('aria-pressed', String(!week));
        const rows = week ? boards.weekly : boards.allTime;
        list.classList.toggle('short', rows.length <= 5);
        list.replaceChildren(...rows.map((row, i) => this.row(row, i + 1, highlight)));
        list.hidden = !rows.length;
        empty.hidden = Boolean(rows.length);
        foot.textContent = message ?? (week ? 'Resets Monday at 00:00 UTC' : 'Best score per set of initials');
        this.changeBoard = () => show(!week);
      };
      show(true);
      this.dialog.append(tabs, list, empty, foot);
    } else {
      const status = element('p', 'score-empty', message ?? 'Loading Top 10…');
      status.setAttribute('role', 'status');
      this.dialog.append(status);
    }
    this.dialog.append(back);
    if (boards) this.hints('Left or right to switch · Esc to go back', 'Left or right to switch · Start to go back', '');
  }

  private row(row: BoardRow, place: number, highlight?: string): HTMLLIElement {
    const li = element('li', row.initials === highlight ? 'own-score' : '');
    li.append(element('span', 'score-rank', String(place)), element('strong', '', row.initials),
      element('span', 'score-time', formatRunTime(row.elapsedTenths)),
      element('b', '', row.score.toLocaleString('en-US')));
    return li;
  }

  private hints(keyboard: string, controller: string, touch: string): void {
    for (const [kind, text] of Object.entries({ keyboard, controller, touch })) {
      if (text) this.dialog.append(element('p', 'score-hint ' + kind, text));
    }
  }

  private move(dx: number, dy: number): void {
    if (this.view?.kind === 'boards') {
      if (dx) this.changeBoard?.();
    } else if (dx) this.select(this.slot + dx);
    else if (dy) this.adjust(this.slot, -dy);
  }

  private key(event: KeyboardEvent): void {
    event.stopPropagation();
    if (event.ctrlKey || event.metaKey || event.altKey || event.key === 'Tab') return;
    const { key } = event;
    if ((key === 'Enter' || key === ' ') && event.target instanceof HTMLButtonElement && !event.repeat) return;
    event.preventDefault();
    if (key === 'Escape') this.close();
    else if (key.startsWith('Arrow')) this.move(Number(key === 'ArrowRight') - Number(key === 'ArrowLeft'),
      Number(key === 'ArrowDown') - Number(key === 'ArrowUp'));
    else if (event.repeat) return;
    else if (key === 'Enter' || key === ' ') this.confirm?.();
    else if (this.view?.kind === 'entry' && this.view.state !== 'saving' && /^[a-z]$/i.test(key)) {
      this.letters[this.slot] = key.toUpperCase();
      this.edited(Math.min(2, this.slot + 1));
    }
  }

  update(input: InputFrame): void {
    const dx = Math.abs(input.horizontal) > 0.5 ? Math.sign(input.horizontal) : 0;
    const dy = Math.sign(input.vertical ?? 0);
    this.move(dx !== this.horizontal ? dx : 0, dy !== this.vertical ? dy : 0);
    this.horizontal = dx;
    this.vertical = dy;
    if (input.pausePressed) this.close();
    else if (input.jumpPressed) this.confirm?.();
  }

  dispose(): void { this.dialog.remove(); }
}
