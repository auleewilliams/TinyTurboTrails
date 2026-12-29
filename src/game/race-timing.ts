import { formatRunTime } from './scoring';

export interface RaceRecord {
  readonly elapsedTenths: number;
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
  result?: RaceResult;

  constructor(private readonly trail: string, private readonly records: Map<string, RaceRecord>) {
    this.reference = records.get(trail);
  }

  finish(elapsedTenths: number): RaceResult {
    if (this.result) return this.result;
    const previous = this.reference;
    const improvementTenths = previous ? Math.max(0, previous.elapsedTenths - elapsedTenths) : 0;
    let best = previous;
    if (!best || improvementTenths > 0) {
      best = { elapsedTenths };
      this.records.set(this.trail, best);
    }
    this.result = { best, improvementTenths };
    return this.result;
  }
}
