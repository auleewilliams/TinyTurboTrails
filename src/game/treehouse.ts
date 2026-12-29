import {
  createPlayer, launchSpring, MAX_STEP_SECONDS, simulatePlayer, type MovementInput, type Player, type Terrain,
} from './movement';
import { FootstepCadence, isMeaningfulLanding } from './movement-audio';

// The porch is the left end of an existing bough, one jump above the star.
// Running off the balcony underneath it still leads to the retry branch.
export const PORCH = { x: 120, y: 480, support: 'timber-spring', returnX: 149 } as const;
export const CUSHION_X = 210;
export const FLIGHT_SECONDS = 1.9;
const SLIDE_SECONDS = 1.55;
const FLOOR = 181;
const TOP = 160;
const bellRoom: Terrain = {
  minX: 24, maxX: 383,
  surfaces: [
    { x1: 24, x2: 168, y1: FLOOR, y2: FLOOR },
    { x1: 168, x2: 188, y1: FLOOR, y2: TOP },
    { x1: 188, x2: 232, y1: TOP, y2: TOP },
    { x1: 232, x2: 252, y1: TOP, y2: FLOOR },
    { x1: 252, x2: 383, y1: FLOOR, y2: FLOOR },
  ],
};

const lookout: Terrain = {
  minX: 42, maxX: 395,
  surfaces: [{ x1: 42, x2: 395, y1: FLOOR, y2: FLOOR }],
};

export function enteringTreehouse(player: Player, input: MovementInput, previousX: number): boolean {
  if (!player.onGround || player.platformId !== PORCH.support) return false;
  // Accept a running jump that carries Henry beyond the door as well as
  // a walk back through it if he released the direction before landing.
  return (input.horizontal < 0 && player.x <= PORCH.x + 5)
    || (input.horizontal > 0 && previousX < PORCH.x && player.x >= PORCH.x);
}

export type TreehouseRoom = 'bell' | 'lookout' | 'slide';
type RoomEvent = 'exit' | 'jump' | 'footstep' | 'landing' | 'cushion' | 'bell';

/** A visit owns only local motion. The trail player and run wait on the porch. */
export class TreehouseVisit {
  room: TreehouseRoom = 'bell';
  player: Player = { ...createPlayer(356, bellRoom), facing: -1 };
  slideProgress = 0;
  bounceAge = Infinity;
  bellAge = Infinity;
  flightAge = Infinity;
  rings = 0;
  private cushionArmed = true;
  private readonly footsteps = new FootstepCadence();

  private get onCushion(): boolean {
    return this.player.onGround && Math.abs(this.player.x - CUSHION_X) <= 22;
  }

  private bounce(): RoomEvent {
    this.cushionArmed = false;
    this.bounceAge = 0;
    this.player.vx = 0;
    launchSpring(this.player, 440, true);
    return 'cushion';
  }

  step(seconds: number, input: MovementInput, reduced = false): RoomEvent | undefined {
    const dt = Math.max(0, Math.min(seconds, MAX_STEP_SECONDS));
    if (this.room === 'slide') {
      this.slideProgress = Math.min(1, this.slideProgress + dt / SLIDE_SECONDS);
      if (reduced || this.slideProgress >= 1) return 'exit';
      return;
    }
    this.bounceAge += dt;
    this.bellAge += dt;
    this.flightAge += dt;
    const p = this.player;
    const { x, vy, onGround } = p;
    if (this.room === 'lookout') {
      simulatePlayer(p, input, lookout, dt);
      if (p.onGround && p.x >= 390 && input.horizontal > 0) {
        this.room = 'bell';
        this.player = createPlayer(76, bellRoom);
        this.footsteps.reset();
        return;
      }
      if (p.onGround && p.x <= 58 && input.horizontal < 0) {
        this.room = 'slide';
        return reduced ? 'exit' : undefined;
      }
    } else {
      const event = this.stepBellRoom(input, dt);
      if (event || this.room !== 'bell') return event;
    }
    if (vy >= 0 && p.vy < 0) return 'jump';
    if (isMeaningfulLanding(onGround, vy, p)) return 'landing';
    if (this.footsteps.step(dt, p, x)) return 'footstep';
  }

  private stepBellRoom(input: MovementInput, dt: number): RoomEvent | undefined {
    const p = this.player;
    // A tap (including a buffered tap just before landing) earns another
    // bounce. Holding Jump or doing nothing lets Henry settle on the cushion.
    if (this.onCushion && (input.jumpPressed || p.jumpBufferSeconds > 0)) return this.bounce();

    const { vy, onGround } = p;
    const rising = p.automaticBounce && vy < 0;
    simulatePlayer(p, rising ? { ...input, horizontal: 0 } : input, bellRoom, dt);
    // Funnel just the short upstroke towards the bell, even if the player
    // is still holding Left. Steering resumes as soon as the hat touches it.
    if (rising) p.x += (CUSHION_X - p.x) * Math.min(1, dt * 15);
    if (p.onGround && p.x >= 379 && input.horizontal > 0) return 'exit';
    if (p.onGround && p.x <= 45 && input.horizontal < 0) {
      this.room = 'lookout';
      this.player = { ...createPlayer(350, lookout), facing: -1 };
      this.footsteps.reset();
      return;
    }
    if (p.vy < 0 && p.y <= 72 && Math.abs(p.x - CUSHION_X) <= 20) {
      p.y = 72;
      p.vy = 0;
      this.cushionArmed = false;
      this.rings++;
      this.bellAge = 0;
      // On a quick repeat, turn the returning flock back out over the
      // valley from its current position instead of snapping to the sill.
      this.flightAge = Math.max(0, Math.min(this.flightAge, FLIGHT_SECONDS - this.flightAge));
      return 'bell';
    }
    if (Math.abs(p.x - CUSHION_X) > 43) this.cushionArmed = true;
    // Crossing back towards the door should always be an uninterrupted walk.
    if (this.cushionArmed && this.onCushion && (!onGround || p.vx <= 0)) return this.bounce();
  }
}
