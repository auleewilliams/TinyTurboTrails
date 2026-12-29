import { ICE_BOWL } from '../world/frost-ridge';
import { DEFAULT_MOVEMENT, surfaceY, type Player, type Terrain } from './movement';

const ROLL_SECONDS = 4.2;

export interface Snowball {
  phase: 'ready' | 'rolling' | 'snowman';
  progress: number;
  x: number;
  radius: number;
  angle: number;
  settledSeconds: number;
}

/** Sample the same trail clock as Henry and the ledges, even when the bowl is off screen. */
export function snowballAt(seconds: number, pushedAt?: number): Snowball {
  const elapsed = pushedAt === undefined ? 0 : Math.max(0, seconds - pushedAt);
  const t = Math.min(1, elapsed / ROLL_SECONDS);
  // A gentle start, a faster middle and a little slowing on the runout.
  const progress = t * (0.85 + 0.15 * t * (3 - 2 * t));
  const distance = ICE_BOWL.runout - ICE_BOWL.push;
  return {
    phase: pushedAt === undefined ? 'ready' : t < 1 ? 'rolling' : 'snowman',
    progress, x: ICE_BOWL.push + distance * progress, radius: 10 * (1 + progress),
    // Integrate distance / radius as the rolling ball grows.
    angle: distance / 10 * Math.log1p(progress), settledSeconds: Math.max(0, elapsed - ROLL_SECONDS),
  };
}

export function canPushSnowball(player: Readonly<Player>, level: Terrain): boolean {
  // Beyond the patrol, including a running step just over the lip. The
  // return shelf above the snowball never activates the prompt.
  if (player.platformId !== null || player.x < ICE_BOWL.push - 24 || player.x > ICE_BOWL.push + 48) return false;
  const clearance = surfaceY(level, player.x) - player.y - DEFAULT_MOVEMENT.height;
  return player.vy >= 0 && Math.abs(clearance) < 5;
}
