const STEP_MS = 1000 / 60;
const MAX_STEPS = 6;

/** Wall timestamps are milliseconds; simulation callbacks receive seconds. */
export class SimulationClock {
  private previous: number | undefined;
  private accumulator = 0;
  private paused = false;

  get isPaused(): boolean { return this.paused; }

  setPaused(paused: boolean): void {
    if (this.paused === paused) return;
    this.paused = paused;
    this.reset();
  }

  reset(now?: number): void {
    this.previous = now;
    this.accumulator = 0;
  }

  /** Active wall time for presentations that must stay in sync with recorded sound. */
  elapsedMs(now: number): number {
    if (this.paused) return 0;
    const elapsed = Math.max(0, now - (this.previous ?? now));
    this.previous = now;
    return elapsed;
  }

  advance(now: number, update: (seconds: number) => void): void {
    const elapsed = this.elapsedMs(now);
    this.accumulator = Math.min(this.accumulator + elapsed, STEP_MS * MAX_STEPS);
    while (this.accumulator + 1e-7 >= STEP_MS) {
      update(STEP_MS / 1000);
      this.accumulator = Math.max(0, this.accumulator - STEP_MS);
    }
  }
}
