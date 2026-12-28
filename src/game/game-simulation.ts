import { SimulationClock } from '../core/clock';
import type { BrowserInput, InputFrame } from '../core/input';
import type { SceneHost } from '../core/scene';
import { AdventureScene } from './adventure-scene';

/** Deliver input once across rendered frames, fixed steps and menu transitions. */
export class GameSimulation {
  private readonly clock = new SimulationClock();
  private pendingJump = false;
  private educationRevision = 0;
  private stationRevision = 0;
  private scoresOpen = false;
  private playing = false;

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
    const revision = this.adventure?.educationOverlay.revision ?? 0;
    const station = this.adventure?.stationRevision ?? 0;
    if (revision === this.educationRevision && station === this.stationRevision && scoresOpen === this.scoresOpen) return false;
    this.stationRevision = station;
    this.educationRevision = revision;
    this.scoresOpen = scoresOpen;
    this.setPaused(true);
    // Keep seeing the physical opener until it is released. Clear everything on exit.
    if (!this.adventure?.inStation) this.clearInput();
    return true;
  }

  /** Clear held controls at the action that starts play, before a fresh key can arrive. */
  syncRun(): boolean {
    const playing = this.adventure?.screenState === 'playing';
    const started = playing && !this.playing;
    this.playing = playing;
    if (started) this.clearInput();
    return started;
  }

  advance(now: number, controls: InputFrame, afterStep: () => void): void {
    if (this.clock.isPaused) return;
    if (this.syncRun()) controls = this.input.poll();
    this.pendingJump ||= controls.jumpPressed;
    this.clock.advance(now, seconds => {
      this.scenes.update(seconds, { ...controls, jumpPressed: this.pendingJump });
      this.cancelJump();
      // A controller or keyboard can start a run with more fixed steps still to go.
      if (this.syncRun()) controls = this.input.poll();
      afterStep();
    });
  }
}
