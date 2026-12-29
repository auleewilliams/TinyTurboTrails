import { BrowserRumble } from './rumble';

export type InputSource = 'keyboard' | 'controller' | 'touch';
export type TouchAction = 'left' | 'right' | 'jump';

export interface InputFrame {
  source?: InputSource;
  horizontal: number;
  jumpHeld: boolean;
  jumpPressed: boolean;
  pausePressed: boolean;
  mutePressed: boolean;
  trailsPressed?: boolean;
  activityPressed?: boolean;
  activityHeld?: boolean;
  stickersPressed?: boolean;
  scoresPressed?: boolean;
  vertical?: number;
}

const KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'Space', 'Escape', 'KeyM', 'KeyT', 'KeyE', 'KeyL']);
/** Standard-mapping face cluster (A/B/X/Y): accept any of them for jump, since some
 * controllers/browsers don't land the primary action on button 0 as expected. */
const JUMP_BUTTONS = [0, 1, 2, 3];

/** Polled every rendered frame, even while simulation is paused. */
export class BrowserInput {
  readonly rumble = new BrowserRumble();
  private held = new Set<string>();
  private pressed = new Set<string>();
  private previousPadJump = false;
  private previousPadPause = false;
  private previousPadActivity = false;
  private previousPadStickers = false;
  private previousPadScores = false;
  private blockedPads = false;
  private focused = true;
  private source: InputSource = 'keyboard';
  private previousPadAction = '';
  private touchPointers = new Map<number, TouchAction>();
  private touchJumpPressed = false;

  constructor(private readonly target: Window, private readonly interact: () => void) {
    target.addEventListener('keydown', this.keyboardInteraction, true);
    target.addEventListener('keydown', this.keyDown);
    target.addEventListener('keyup', this.keyUp);
    target.addEventListener('gamepaddisconnected', this.clear);
    target.addEventListener('pointerdown', this.pointerInteraction, true);
  }

  private pointerInteraction = (event: PointerEvent): void => {
    if (!this.focused || event.pointerType !== 'touch') return;
    this.useTouch(); this.interact();
  };

  useTouch(): void { this.source = 'touch'; }

  touchHeld(action: TouchAction): boolean {
    return Array.from(this.touchPointers.values()).includes(action);
  }

  pressTouch(pointer: number, action: TouchAction): void {
    if (!this.focused || this.touchPointers.has(pointer)) return;
    if (action === 'jump' && !this.touchHeld('jump')) this.touchJumpPressed = true;
    this.touchPointers.set(pointer, action);
    this.useTouch(); this.interact();
  }

  releaseTouch(pointer: number, cancelled = false): void {
    const action = this.touchPointers.get(pointer);
    this.touchPointers.delete(pointer);
    if (cancelled && action === 'jump' && !this.touchHeld('jump')) this.touchJumpPressed = false;
  }

  // Observe native menu keyboard gestures without sending them through gameplay bindings.
  private keyboardInteraction = (event: KeyboardEvent): void => {
    if (!this.focused || event.repeat || (!KEYS.has(event.code) && event.code !== 'Enter' && event.code !== 'Tab')) return;
    this.source = 'keyboard'; this.interact();
  };

  private keyDown = (event: KeyboardEvent): void => {
    if (!this.focused) return;
    if (event.code === 'Enter' && !event.repeat) this.pressed.add(event.code);
    if (!KEYS.has(event.code)) return;
    event.preventDefault();
    if (event.repeat) return;
    if (!this.held.has(event.code)) this.pressed.add(event.code);
    this.held.add(event.code);
    this.source = 'keyboard';
  };

  private keyUp = (event: KeyboardEvent): void => {
    this.held.delete(event.code);
  };

  clear = (): void => {
    this.rumble.setController(null, 'keyboard');
    this.held.clear();
    this.pressed.clear();
    this.touchPointers.clear();
    this.touchJumpPressed = false;
    this.previousPadJump = false;
    this.previousPadPause = false;
    this.previousPadActivity = false;
    this.previousPadStickers = false;
    this.previousPadScores = false;
    // Require release after focus recovery before accepting held controller input.
    this.blockedPads = true;
  };

  setFocused(focused: boolean): void {
    if (focused !== this.focused) this.clear();
    this.focused = focused;
  }

  poll(station = false): InputFrame {
    if (!this.focused) {
      return { source: this.source, horizontal: 0, jumpHeld: false, jumpPressed: false, pausePressed: false, mutePressed: false };
    }
    const pads = this.target.navigator.getGamepads?.() ?? [];
    const pad = Array.from(pads).find((item) => item?.connected && item.mapping === 'standard');
    let axis = pad?.axes[0] ?? 0;
    if (Math.abs(axis) < 0.2) axis = 0;
    let left = pad?.buttons[14]?.pressed ?? false;
    let right = pad?.buttons[15]?.pressed ?? false;
    let jump = JUMP_BUTTONS.some((index) => pad?.buttons[index]?.pressed);
    let pause = pad?.buttons[9]?.pressed ?? false;
    let activity = pad?.buttons[12]?.pressed ?? false;
    const down = pad?.buttons[13]?.pressed ?? false;
    let stickers = pad?.buttons[4]?.pressed ?? false;
    let scores = pad?.buttons[5]?.pressed ?? false;
    let vertical = Number(down) - Number(activity) || (pad?.axes[1] ?? 0);
    if (Math.abs(vertical) < 0.5) vertical = 0;
    if (this.blockedPads) {
      if (!axis && !vertical && !left && !right && !jump && !pause && !activity && !down && !stickers && !scores) this.blockedPads = false;
      axis = vertical = 0;
      left = right = jump = pause = activity = stickers = scores = false;
    }
    const padActivity = Boolean(axis || vertical || left || right || jump || pause || activity || stickers || scores);
    const padAction = `${Math.sign(axis)},${left},${right},${jump},${pause},${activity},${stickers},${scores},${Math.sign(vertical)}`;
    if (!pad && this.source === 'controller') this.source = 'keyboard';
    else if (padActivity && padAction !== this.previousPadAction) this.source = 'controller';
    this.previousPadAction = padAction;
    const padJumpPressed = jump && !this.previousPadJump;
    const padPausePressed = pause && !this.previousPadPause;
    if (padJumpPressed || padPausePressed) this.interact();
    // A station nudge also counts if the key was released between frames.
    const direction = (code: string) => this.held.has(code) || (station && this.pressed.has(code));
    const keyboardAxis = Number(direction('ArrowRight') || direction('KeyD'))
      - Number(direction('ArrowLeft') || direction('KeyA'));
    const frame = {
      source: this.source,
      horizontal: Math.max(-1, Math.min(1, keyboardAxis + axis + Number(right) - Number(left)
        + Number(this.touchHeld('right')) - Number(this.touchHeld('left')))),
      jumpHeld: this.held.has('Space') || jump || this.touchHeld('jump'),
      jumpPressed: this.pressed.has('Space') || (station && this.pressed.has('Enter')) || padJumpPressed || this.touchJumpPressed,
      pausePressed: this.pressed.has('Escape') || padPausePressed,
      mutePressed: this.pressed.has('KeyM'),
      trailsPressed: this.pressed.has('KeyT'),
      activityHeld: this.held.has('KeyE') || activity,
      activityPressed: this.pressed.has('KeyE') || (activity && !this.previousPadActivity),
      stickersPressed: this.pressed.has('KeyE') || (stickers && !this.previousPadStickers),
      scoresPressed: this.pressed.has('KeyL') || (scores && !this.previousPadScores),
      vertical: Number(direction('ArrowDown')) - Number(direction('ArrowUp')) || vertical,
    };
    this.pressed.clear();
    this.touchJumpPressed = false;
    this.previousPadJump = jump;
    this.previousPadPause = pause;
    this.previousPadActivity = activity;
    this.previousPadStickers = stickers;
    this.previousPadScores = scores;
    this.rumble.setController(this.blockedPads ? null : pad ?? null, this.source);
    return frame;
  }

  dispose(): void {
    this.target.removeEventListener('keydown', this.keyboardInteraction, true);
    this.target.removeEventListener('keydown', this.keyDown);
    this.target.removeEventListener('keyup', this.keyUp);
    this.target.removeEventListener('gamepaddisconnected', this.clear);
    this.target.removeEventListener('pointerdown', this.pointerInteraction, true);
    this.clear();
  }
}
