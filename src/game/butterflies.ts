import { DEFAULT_MOVEMENT, surfaceY, type Facing, type Player, type Terrain } from './movement';

export const FOLLOW_SECONDS = 1.05;
export const DRIFT_SECONDS = 0.85;

export interface ButterflyFlight {
  age: number;
  x: number;
  y: number;
  direction: Facing;
}

/** One visit to a patch can lift one flock. Walking never spends the jump. */
export class DaisyPatch {
  private armed = true;
  private jumping = false;
  flight?: ButterflyFlight;

  get inviting(): boolean { return this.armed && !this.flight; }

  step(seconds: number, terrain: Terrain, flower: { x: number; y: number }, player: Readonly<Player>): void {
    // Running downhill can briefly lose ground contact. Only a rising jump
    // qualifies, including its descent if Henry reaches the flowers later.
    if (player.onGround || player.automaticBounce) this.jumping = false;
    else if (player.vy < 0) this.jumping = true;
    const distance = Math.abs(player.x - flower.x);
    if (distance > 60) this.armed = true;
    if (this.armed && distance <= 42 && this.jumping) {
      const clearance = surfaceY(terrain, player.x) - player.y - DEFAULT_MOVEMENT.height;
      if (clearance > 0 && clearance < 108) {
        this.armed = false;
        this.flight = { x: flower.x, y: flower.y - 22, age: 0, direction: player.facing };
        return;
      }
    }

    const flight = this.flight;
    if (!flight) return;
    flight.age += seconds;
    if (flight.age >= FOLLOW_SECONDS + DRIFT_SECONDS) this.flight = undefined;
    else if (flight.age <= FOLLOW_SECONDS) {
      // Trail Henry with a little lag, low enough to leave the gem arcs easy to read.
      const follow = 1 - Math.exp(-seconds * 9);
      flight.direction = player.facing;
      flight.x += (player.x - flight.direction * 36 - flight.x) * follow;
      flight.y += (surfaceY(terrain, flight.x) - 39 - flight.y) * follow;
    } else {
      flight.x -= flight.direction * seconds * 26;
      flight.y -= seconds * 34;
    }
  }
}
