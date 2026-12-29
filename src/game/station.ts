import type { SoundEffect } from '../core/audio';
import type { InputFrame } from '../core/input';
import { DEFAULT_MOVEMENT, type Player } from './movement';

export interface StationEntrance {
  x: number;
  y: number;
  label: string;
  support?: string;
}

export function withinReach(player: Player, entrance: StationEntrance): boolean {
  return player.onGround && Math.abs(player.x - entrance.x) <= 58
    && Math.abs(player.y + DEFAULT_MOVEMENT.height - entrance.y) <= 4
    && player.platformId === (entrance.support ?? null);
}

/** A visit owns its own clock and input. It never receives the trail's mutable player or run. */
export abstract class Station {
  abstract readonly title: string;
  abstract readonly message: string;
  abstract readonly action: string;
  get busy(): boolean { return false; }
  get details(): string { return ''; }
  protected ready = false;
  protected readonly repeatInterval: number = 0.085;
  private horizontal = 0;
  private vertical = 0;
  private repeat = 0;

  protected abstract move(dx: number, dy: number): void;
  protected abstract point(x: number, y: number): void;
  protected abstract place(): void;
  protected abstract tick(seconds: number): SoundEffect | void;

  aim(x: number, y: number): void {
    if (this.ready) this.point(x, y);
  }

  confirm(): void {
    if (this.ready) this.place();
  }

  /** Keep short taps between fixed steps. Require a neutral frame after opening. */
  input(frame: InputFrame): void {
    const x = Math.sign(frame.horizontal), y = Math.sign(frame.vertical ?? 0);
    if (!this.ready) {
      this.ready = !frame.activityHeld && !frame.activityPressed && !frame.jumpHeld && !frame.jumpPressed && !x && !y;
      return;
    }
    if (x && x !== this.horizontal) {
      this.move(x, 0);
      this.repeat = 0.19;
    } else if (!x && y && y !== this.vertical) this.move(0, y);
    this.horizontal = x;
    this.vertical = y;
    if (frame.jumpPressed) this.confirm();
  }

  step(seconds: number): SoundEffect | void {
    // Vertical actions such as Undo require a fresh press.
    if (this.horizontal && (this.repeat -= seconds) <= 0) {
      this.repeat += this.repeatInterval;
      this.move(this.horizontal, 0);
    }
    return this.tick(seconds);
  }
}
