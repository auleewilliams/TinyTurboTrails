import { GhostRecorder, type GhostTrace } from './race-ghost';
import { displayedTenths, formatRunTime } from './scoring';

export interface RaceRecord {
  readonly elapsedTenths: number;
  readonly splits: ReadonlyMap<string, number>;
  readonly trace?: GhostTrace;
}

export interface RaceResult {
  readonly best: RaceRecord;
  /** The first finish sets a target. Only beating an existing target earns the callout. */
  readonly improvementTenths: number;
}

export function bestTimeLabel(tenths: number): string {
  return `Best time ${formatRunTime(tenths)}`;
}

export function formatGap(tenths: number): string {
  return tenths >= 600 ? formatRunTime(tenths) : `${(tenths / 10).toFixed(1)}s`;
}

/** Keep the same reference from the start until the finish, even after replacing the best. */
export class RaceAttempt {
  readonly reference?: RaceRecord;
  readonly recorder = new GhostRecorder();
  private result?: RaceResult;
  private readonly splits = new Map<string, number>();
  comparison = '';

  constructor(private readonly trail: string, private readonly records: Map<string, RaceRecord>) {
    this.reference = records.get(trail);
  }

  /** A return can move the recovery flag, but only its first activation counts for time. */
  checkpoint(id: string, seconds: number): void {
    this.comparison = '';
    if (this.result || this.splits.has(id)) return;
    const time = displayedTenths(seconds);
    this.splits.set(id, time);
    const previous = this.reference?.splits.get(id);
    if (previous === undefined) return;
    const gain = previous - time;
    this.comparison = gain === 0 ? 'Same time' : `${formatGap(Math.abs(gain))} ${gain > 0 ? 'ahead' : 'behind'}`;
  }

  finish(elapsedTenths: number): RaceResult {
    if (this.result) return this.result;
    const previous = this.reference;
    const improvementTenths = previous ? Math.max(0, previous.elapsedTenths - elapsedTenths) : 0;
    let best = previous;
    if (!best || improvementTenths > 0) {
      best = { elapsedTenths, splits: this.splits, trace: this.recorder.trace };
      this.records.set(this.trail, best);
    }
    this.result = { best, improvementTenths };
    return this.result;
  }
}
