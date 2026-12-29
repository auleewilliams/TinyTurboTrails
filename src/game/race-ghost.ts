import type { SpringPose } from '../art/henry';
import { animationFor, MAX_STEP_SECONDS, type Facing, type MovementAnimation, type Player } from './movement';

const SAMPLE_SECONDS = 1 / 30;
const MAX_SECONDS = 10 * 60;
// Leave room for forced samples after recoveries between regular 30 Hz samples.
const MAX_SAMPLES = MAX_SECONDS * 60 + 1;

export interface GhostPose {
  readonly x: number;
  readonly y: number;
  readonly facing: Facing;
  readonly animation: MovementAnimation;
  readonly springPose?: SpringPose;
  readonly animationSeconds: number;
}

interface Sample extends GhostPose {
  readonly seconds: number;
  readonly cut: boolean;
}
export type GhostTrace = readonly Sample[];

/** Only outdoor Race steps reach the recorder. A long attempt can still set a time and splits. */
export class GhostRecorder {
  private samples?: Sample[] = [];
  private interrupted = false;

  interrupt(): void { this.interrupted = true; }

  capture(seconds: number, player: Player, animationSeconds: number,
    { hurt, finish, springPose }: { hurt?: boolean; finish?: boolean; springPose?: SpringPose } = {}): void {
    if (!this.samples) return;
    const last = this.samples.at(-1);
    if (last && seconds <= last.seconds) return;
    if (last && !finish && !this.interrupted && seconds - last.seconds < SAMPLE_SECONDS - 1e-7) return;
    if (seconds > MAX_SECONDS + 1e-7 || this.samples.length >= MAX_SAMPLES) {
      this.samples = undefined;
      return;
    }
    const gap = last && (seconds - last.seconds > MAX_STEP_SECONDS + SAMPLE_SECONDS
      || Math.abs(player.x - last.x) > 48 || Math.abs(player.y - last.y) > 240);
    const cut = this.interrupted || !!gap;
    this.samples.push({ seconds, x: player.x, y: player.y, facing: player.facing,
      animation: hurt ? 'fall' : animationFor(player), springPose: hurt ? undefined : springPose, animationSeconds, cut });
    this.interrupted = false;
  }

  get trace(): GhostTrace | undefined {
    return this.samples && this.samples.length > 1 ? this.samples : undefined;
  }
}

/** Look up world coordinates at Race time. Rejoining the camera never advances a separate cursor. */
export function ghostAt(trace: GhostTrace | undefined, seconds: number): GhostPose | undefined {
  if (!trace?.length || seconds < trace[0].seconds || seconds >= trace[trace.length - 1].seconds) return;
  let left = 0, right = trace.length - 1;
  while (right - left > 1) {
    const mid = Math.floor((left + right) / 2);
    if (trace[mid].seconds <= seconds) left = mid;
    else right = mid;
  }
  const a = trace[left], b = trace[right];
  if (seconds === a.seconds) return a;
  if (b.cut) return undefined;
  const fraction = (seconds - a.seconds) / (b.seconds - a.seconds);
  return {
    x: a.x + (b.x - a.x) * fraction,
    y: a.y + (b.y - a.y) * fraction,
    facing: a.facing, animation: a.animation, springPose: a.springPose, animationSeconds: a.animationSeconds + seconds - a.seconds,
  };
}
