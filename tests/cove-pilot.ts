import { SANDY_COVE } from '../src/world/sandy-cove';
import { routePilot, walk, jump, drop } from './sunset-pilot';
import type { TimberPilotStage } from './timbers-browser-pilot';
export const covePilot = (cadence: readonly number[] = [0.016], held = 0.24) => routePilot(SANDY_COVE, cadence, held);
export const COVE_LOWER: readonly TimberPilotStage[] = [walk(1320), walk(2070), walk(SANDY_COVE.checkpoints[2].x), walk(4030), {kind:'finish'}];
// Jump over S, N and D; A is above the walkable hollow floor.
export const COVE_MISS_ALL: readonly TimberPilotStage[] = [walk(235), jump(340,312), walk(1950), jump(2080,320), walk(3800), jump(3900,248), walk(4030), {kind:'finish'}];
export const COVE_RETURN: readonly TimberPilotStage[] = [walk(3850),walk(2000),walk(1040),jump(1040,297),walk(280)];
export const COVE_A: readonly TimberPilotStage[] = [walk(1040),jump(1040,297)];
export const COVE_N: readonly TimberPilotStage[] = [walk(2000)];
export const COVE_SUPPORT_APPROACH: readonly (readonly TimberPilotStage[])[] = [
  [walk(1040),jump(1040,297)],
  [walk(1690),jump(1750,283)],
  [walk(2210),jump(2260,285)],
  [walk(2380),jump(2420,284)],
  [walk(2940),jump(3020,272)],
  [walk(2940),jump(3020,272),walk(3060),jump(3170,260),walk(3210)],
  [walk(3390),jump(3390,272)],
];
export { walk, jump, drop };

/** Keep running right, tapping onto the first two ledges, then holding for the wider gap. */
export function jumpAcrossBay(route: ReturnType<typeof covePilot>, lastHold = 0.32): void {
  for (const [id, hold] of [['cove-gem-26', 0.05], ['cove-gem-27', 0.05], ['cove-bonus-4', lastHold]] as const) {
    const marker = SANDY_COVE.entities.find(e => e.id === id)!;
    for (let frame = 0; frame < 150 && route.player.x < marker.x; frame++) route.tick(1);
    for (let elapsed = 0; elapsed < hold;) elapsed += route.tick(1, elapsed === 0, true);
  }
}

export function coveRewards(cadence: readonly number[] = [0.016]) {
  const route = covePilot(cadence);
  route.run([
    walk(950), jump(950, 368), walk(1040), jump(1040, 297), walk(1065),
    walk(1690), jump(1750, 283),
    walk(2210), jump(2260, 285), walk(2300), jump(2395, 284), walk(2420),
    // Wade out for the two lower gems and return to the last palm.
    walk(3576), walk(2810),
  ]);
  jumpAcrossBay(route);
  route.run([walk(SANDY_COVE.checkpoints[2].x), { kind: 'finish' }]);
  return route;
}
