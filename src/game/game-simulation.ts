import { SimulationClock } from '../core/clock';
import type { BrowserInput, InputFrame } from '../core/input';
import type { SceneHost } from '../core/scene';
import { AdventureScene } from './adventure-scene';

/** Deliver input once across rendered frames, fixed steps and menu transitions. */
export class GameSimulation {
  private readonly clock = new SimulationClock();
  private pendingJump = false;
  private bookRevision = 0;
  private stationRevision = 0;
  private scoresOpen = false;
  private inputMode?: 'travelling' | 'playing';

  constructor(private readonly scenes: SceneHost, private readonly input: BrowserInput) {}

  get adventure(): AdventureScene | undefined {
    return this.scenes.activeScene instanceof AdventureScene ? this.scenes.activeScene : undefined;
  }

  cancelJump(): void { this.pendingJump = false; }

  clearInput(): void {
    this.input.clear();
    this.cancelJump();
  }

  setPaused(paused: boolean): void {
    this.clock.setPaused(paused);
    if (paused) this.cancelJump();
  }

  /** An activity can open and close between frames. Discard its elapsed time in either case. */
  syncOverlays(scoresOpen: boolean): boolean {
    const revision = this.adventure?.stickerBook.revision ?? 0;
    const station = this.adventure?.stationRevision ?? 0;
    if (revision === this.bookRevision && station === this.stationRevision && scoresOpen === this.scoresOpen) return false;
    this.stationRevision = station;
    this.bookRevision = revision;
    this.scoresOpen = scoresOpen;
    this.setPaused(true);
    // Keep seeing the physical opener until it is released. Clear everything on exit.
    if (!this.adventure?.inStation) this.clearInput();
    return true;
  }

  /** Consume the action that starts or skips a ride before accepting a fresh press. */
  syncRun(now?: number): boolean {
    const screen = this.adventure?.screenState;
    const mode = screen === 'travelling' || screen === 'playing' ? screen : undefined;
    if (mode === this.inputMode) return false;
    // No catch-up steps may spill onto the bus or into a new Race.
    if (mode === 'travelling' || this.inputMode === 'travelling') this.clock.reset(now);
    this.inputMode = mode;
    if (mode) this.clearInput();
    return !!mode;
  }

  advance(now: number, controls: InputFrame, afterStep: () => void): void {
    if (this.clock.isPaused) return;
    if (this.syncRun(now)) controls = this.input.poll();
    if (this.inputMode === 'travelling') {
      this.scenes.update(this.clock.elapsedMs(now) / 1000, controls);
      this.syncRun(now);
      afterStep();
      return;
    }
    this.pendingJump ||= controls.jumpPressed;
    this.clock.advance(now, seconds => {
      this.scenes.update(seconds, { ...controls, jumpPressed: this.pendingJump });
      this.cancelJump();
      // A controller or keyboard can start a run with more fixed steps still to go.
      if (this.syncRun(now)) controls = this.input.poll();
      afterStep();
    });
  }
}
