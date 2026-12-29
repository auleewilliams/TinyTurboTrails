import type { InputFrame, InputSource } from '../core/input';
import { drawKitButton, drawKitFrame, type InterfaceKit } from '../art/interface-kit';
import { drawCenteredText, drawControls, drawIcon, drawKey, KEY_FONT, TITLE_FONT, UI_FONT, type InterfaceIcon } from '../art/interface-text';
import type { MenuTarget } from './overworld';
import type { ScreenState } from './screens';

export const PAUSE_BUTTON = { x: 395, y: 5, width: 26, height: 22 };
const RESULT_SETTINGS = { x: 392, y: 5, width: 29, height: 24 };
const PAUSE_PANEL = { x: 122, y: 34, width: 182, height: 200 };
const SETTINGS_PANEL = { x: 88, y: 14, width: 250, height: 214 };
const RACE_SETTINGS_PANEL = { ...SETTINGS_PANEL, y: 5, height: 230 };
const CHECK_PANEL = { x: 83, y: 62, width: 260, height: 136 };
const INK = '#e9f2df', DARK = '#10252c', GOLD = '#ffda75';

/** Both the native hit area and the painted shortcut use these logical bounds. */
export function shortcutBounds(screen?: ScreenState): typeof PAUSE_BUTTON {
  return screen === 'finish' ? RESULT_SETTINGS : PAUSE_BUTTON;
}

export function drawShortcut(ctx: CanvasRenderingContext2D, screen: ScreenState | undefined, ui?: InterfaceKit): void {
  const rect = shortcutBounds(screen);
  const { x, y, width, height } = rect;
  const center = Math.round(y + height / 2);
  ctx.save();
  drawKitButton(ctx, ui, rect);
  ctx.fillStyle = screen === 'playing' ? GOLD : INK;
  drawIcon(ctx, screen === 'playing' ? 'pause' : 'settings', x + width / 2, center);
  ctx.restore();
}

function backing(ctx: CanvasRenderingContext2D, panel: typeof PAUSE_PANEL, ui?: InterfaceKit): void {
  ctx.fillStyle = '#0c192280'; ctx.fillRect(0, 0, 426, 240);
  drawKitFrame(ctx, ui, 'panel', panel.x, panel.y, panel.width, panel.height, { fill: DARK });
  ctx.fillStyle = GOLD; ctx.font = TITLE_FONT;
}

export function drawFocusPause(ctx: CanvasRenderingContext2D, ui?: InterfaceKit): void {
  ctx.save();
  backing(ctx, CHECK_PANEL, ui);
  drawCenteredText(ctx, 'Paused', 213, 117);
  ctx.font = UI_FONT; ctx.fillStyle = INK;
  drawCenteredText(ctx, 'Return to the game to continue', 213, 153);
  ctx.restore();
}

export interface PauseActions {
  resume: () => void;
  restart: () => void;
  leave: () => void;
  soundEnabled: () => boolean;
  rumbleEnabled: () => boolean;
  touchEnabled: () => boolean;
  ghostEnabled: () => boolean | undefined;
  toggleSound: () => void;
  toggleRumble: () => void;
  toggleTouch: () => void;
  toggleGhost: () => void;
}

const titles = { pause: 'Paused', restart: 'Start this trail again?', leave: 'Leave this trail?', settings: 'Settings' };
type Page = keyof typeof titles;
const pauseIcons: InterfaceIcon[] = ['play', 'restart', 'settings', 'map'];

function drawSwitch(ctx: CanvasRenderingContext2D, x: number, y: number, enabled: boolean): void {
  ctx.fillStyle = DARK; ctx.fillRect(x, y - 7, 38, 14);
  ctx.fillStyle = enabled ? '#387b42' : '#435760'; ctx.fillRect(x + 1, y - 6, 36, 12);
  ctx.fillStyle = INK; ctx.fillRect(x + (enabled ? 23 : 2), y - 5, 13, 10);
  ctx.font = KEY_FONT; ctx.textAlign = 'left';
  ctx.fillText(enabled ? 'ON' : 'OFF', x + (enabled ? 6 : 18), y + 3);
}

/** Runs on rendered frames while the world clock is stopped. */
export class PauseMenu {
  private page: Page = 'pause';
  private fromRun = false;
  private selected = 0;
  private direction = 0;

  constructor(private readonly actions: PauseActions) {}

  get title(): string { return titles[this.page]; }
  get settingsOpen(): boolean { return this.page === 'settings'; }
  get confirming(): boolean { return this.page === 'leave' || this.page === 'restart'; }
  private get raceSettings(): boolean { return this.settingsOpen && this.actions.ghostEnabled() !== undefined; }
  get panel(): typeof PAUSE_PANEL {
    if (this.raceSettings) return RACE_SETTINGS_PANEL;
    return this.confirming ? CHECK_PANEL : this.page === 'settings' ? SETTINGS_PANEL : PAUSE_PANEL;
  }

  open(fromRun: boolean): void {
    this.fromRun = fromRun;
    this.direction = 0;
    this.show(fromRun ? 'pause' : 'settings');
  }

  private show(page: Page, selected = 0): void {
    this.page = page;
    this.selected = selected;
  }

  back(): void {
    if (this.page === 'pause' || !this.fromRun) this.actions.resume();
    else this.show('pause', this.page === 'restart' ? 1 : this.page === 'settings' ? 2 : 3);
  }

  leaveShortcut(): void {
    if (!this.fromRun) return;
    if (this.page === 'leave') this.actions.leave();
    else if (this.page === 'pause') this.show('leave');
  }

  update(input: InputFrame): void {
    if (input.trailsPressed) { this.leaveShortcut(); return; }
    const direction = Math.sign(input.vertical || input.horizontal);
    if (direction && direction !== this.direction) {
      const count = this.targets.length;
      this.selected = (this.selected + direction + count) % count;
    }
    this.direction = direction;
    if (input.jumpPressed) this.targets[this.selected]?.action();
  }

  private get message(): string {
    return this.page === 'restart' ? 'You keep your stickers.' : 'This trail will start again next time.';
  }

  get targets(): MenuTarget[] {
    const targets: MenuTarget[] = [];
    const add = (label: string, action: () => void, x: number, y: number, width: number, pressed?: boolean, description?: string): void => {
      const index = targets.length;
      targets.push({ label, action, x, y, width, height: this.confirming ? 30 : 28, pressed,
        description: this.confirming ? this.message : description, nativeSpace: true,
        selected: index === this.selected, focus: () => { this.selected = index; } });
    };
    if (this.confirming) {
      const restart = this.page === 'restart';
      add(restart ? 'Cancel' : 'Stay', () => this.back(), 99, 142, 110);
      add(restart ? 'Start again' : 'Leave', restart ? this.actions.restart : this.actions.leave, 217, 142, 110);
    } else if (this.page === 'settings') {
      const ghost = this.actions.ghostEnabled();
      const y = ghost === undefined ? 60 : 44;
      add('Sound', this.actions.toggleSound, 104, y, 218, this.actions.soundEnabled());
      add('Controller rumble', this.actions.toggleRumble, 104, y + 32, 218, this.actions.rumbleEnabled());
      add('Touch buttons', this.actions.toggleTouch, 104, y + 64, 218, this.actions.touchEnabled());
      if (ghost !== undefined) {
        add('Ghost', this.actions.toggleGhost, 104, y + 96, 218, ghost, 'Replay your fastest Race on this trail.');
      }
      add('Done', () => this.back(), 150, ghost === undefined ? 184 : 196, 126);
    } else {
      add('Resume', this.actions.resume, 140, 84, 146);
      add('Start again', () => this.show('restart'), 140, 118, 146);
      add('Settings', () => this.show('settings'), 140, 152, 146);
      add('Map', () => this.show('leave'), 140, 186, 146);
    }
    return targets;
  }

  draw(ctx: CanvasRenderingContext2D, source: InputSource, ui?: InterfaceKit): void {
    ctx.save();
    backing(ctx, this.panel, ui);
    if (this.confirming) {
      ctx.font = UI_FONT;
      drawCenteredText(ctx, this.title, 213, 94);
      ctx.fillStyle = INK; drawCenteredText(ctx, this.message, 213, 118);
    } else {
      drawCenteredText(ctx, this.title, 213, this.page === 'pause' ? 72 : this.raceSettings ? 36 : 52);
      if (this.settingsOpen) drawControls(ctx, source, this.raceSettings ? 182 : 169);
    }
    for (const [index, target] of this.targets.entries()) {
      const { x, y, width, height, selected, label, pressed } = target;
      const center = y + height / 2;
      drawKitButton(ctx, ui, target);
      ctx.font = UI_FONT; ctx.fillStyle = selected ? DARK : INK;
      if (pressed !== undefined) {
        ctx.textAlign = 'left'; ctx.fillText(label, x + 12, center + 5);
        drawSwitch(ctx, x + width - 50, center, pressed);
      } else if (this.page === 'pause') {
        const hint = selected && source !== 'touch';
        const left = hint ? x + 10 : Math.round(x + (width - ctx.measureText(label).width - 14) / 2);
        drawIcon(ctx, pauseIcons[index], left + 4, center);
        ctx.textAlign = 'left'; ctx.fillText(label, left + 14, center + 5);
        if (hint) {
          if (source === 'controller') drawKey(ctx, 'face', x + width - 23, center, 16);
          else drawKey(ctx, 'SPACE', x + width - 42, center, 36);
        }
      } else {
        drawCenteredText(ctx, label, x + width / 2, center + 5);
      }
    }
    ctx.restore();
  }
}
