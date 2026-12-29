import type { RunState } from './interactions';

export const POINTS = { gem: 100, special: 1000, squash: 200 } as const;

// Provisional windows for playtesting. One gem is worth ten seconds of bonus.
const BONUS_SECONDS: Readonly<Record<string, number>> = {
  plains: 120, quarry: 90, timbers: 90, sunset: 180, frost: 210, cove: 150,
};

export function bonusWindowTenths(trailId: string): number {
  return (BONUS_SECONDS[trailId] ?? 0) * 10;
}

export interface RunCounts {
  readonly gems: number;
  readonly stars: number;
  readonly slimes: number;
  readonly elapsedTenths: number;
}

export interface CompetitiveScore extends RunCounts {
  readonly finished: boolean;
  readonly timeBonus: number;
  readonly total: number;
}

export function displayedTenths(seconds: number): number {
  // Allow for floating-point drift when six 60 Hz steps make an exact tenth.
  return Math.floor(seconds * 10 + 1e-7);
}

/** Use the identities already retained by checkpoint recovery. No event replay or second clock. */
export function scoreRun(trailId: string, run: RunState, finished: boolean): CompetitiveScore {
  const gems = run.collectedGems.size;
  const stars = run.collectedSpecials.size;
  const slimes = run.entities.reduce((count, entity) => count + (entity.squashed ? 1 : 0), 0);
  const elapsedTenths = displayedTenths(run.seconds);
  return calculateScore(trailId, { gems, stars, slimes, elapsedTenths }, finished);
}

/** The game and the score service always use the same points and bonus rules. */
export function calculateScore(trailId: string, counts: RunCounts, finished = true): CompetitiveScore {
  const { gems, stars, slimes, elapsedTenths } = counts;
  const timeBonus = finished ? Math.max(0, bonusWindowTenths(trailId) - elapsedTenths) : 0;
  const total = gems * POINTS.gem + stars * POINTS.special + slimes * POINTS.squash + timeBonus;
  return { gems, stars, slimes, elapsedTenths, finished, timeBonus, total };
}

export function formatRunTime(tenths: number): string {
  const minutes = Math.floor(tenths / 600);
  const seconds = Math.floor(tenths / 10) % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}.${tenths % 10}`;
}
