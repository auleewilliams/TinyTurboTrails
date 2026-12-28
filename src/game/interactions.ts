import { DEFAULT_MOVEMENT, MAX_STEP_SECONDS, detachFromGround, launchSpring, type CollisionPlatform, type MovementSegment, type Player } from './movement';
import type { LevelData, WorldEntity } from '../world/level';
import { DaisyPatch, type ButterflyFlight } from './butterflies';
import type { Sandcastle } from './castle-builder';
import { slimeGroundY } from '../world/slimes';

export type RunEvent =
  | { type: 'squash'; entityId: string }
  | { type: 'special'; entityId: string }
  | { type: 'gem'; entityId: string }
  | { type: 'checkpoint'; entityId: string }
  | { type: 'damage'; entityId?: string }
  | { type: 'spring'; entityId: string }
  | { type: 'recover' };

export const CRUMBLE_WARNING_SECONDS = 0.75;
export type CrumblingLedgePhase = 'stable' | 'warning' | 'crumbled';
export const MAX_HEALTH = 3;
export const HEALTH_FLASH_SECONDS = 0.35;
export const SQUASH_SECONDS = 0.16;
/** Provisional feel tuning for #142; owner playtesting remains separate. */
export const SQUASH_BOUNCE_VELOCITY = 260;
export const SLIME_TOP_HEIGHT = 20;
export const SLIME_EDGE_FORGIVENESS = 4;

/** Live position and transient behavior of a level entity. */
export interface EntityState {
  id: string;
  active: boolean;
  x: number;
  y: number;
  direction: 1 | -1;
  squashed?: boolean;
  squashSeconds?: number;
  /** Whether Henry took off below this jump-through patrol's rock. */
  fromBelow?: boolean;
  ledgePhase?: CrumblingLedgePhase;
  ledgeSeconds?: number;
  /** Only the confirmed design leaves the spade activity. */
  castle?: Sandcastle;
  butterflies?: DaisyPatch;
}

export interface RunState {
  /** Run clock in seconds; moving platforms are a pure function of it. */
  seconds: number;
  snowballPushedAt?: number;
  collectedGems: Set<string>;
  collectedSpecials: Set<string>;
  gemTotal: number;
  specialTotal: number;
  springContacts: Set<string>;
  checkpointId: string | null;
  health: number;
  healthFlashPip: number | null;
  healthFlashSeconds: number;
  invulnerableSeconds: number;
  entities: EntityState[];
}

/** Henry's sprite stands 34px below his origin; entity anchors sit on the terrain. */
const CONTACT = { x: 18, y: 28, feet: 34 } as const;

function placeEntities(level: LevelData): EntityState[] {
  return level.entities.map((entity) => ({
    id: entity.id, active: true, x: entity.x, y: entity.y, direction: 1,
    ...(entity.kind === 'crumbling-ledge' ? { ledgePhase: 'stable' as const, ledgeSeconds: 0 } : {}),
  }));
}

function countEntities(level: LevelData, kind: 'gem' | 'special'): number {
  return level.entities.filter((entity) => entity.kind === kind).length;
}

export function createRun(level: LevelData): RunState {
  return { seconds: 0, collectedGems: new Set(), collectedSpecials: new Set(),
    gemTotal: countEntities(level, 'gem'), specialTotal: countEntities(level, 'special'),
    springContacts: new Set(), checkpointId: null,
    health: MAX_HEALTH, healthFlashPip: null, healthFlashSeconds: 0, invulnerableSeconds: 0,
    entities: placeEntities(level) };
}

export function startNewRun(run: RunState, level: LevelData): void {
  run.seconds = 0;
  run.snowballPushedAt = undefined;
  run.collectedGems.clear();
  run.collectedSpecials.clear();
  run.gemTotal = countEntities(level, 'gem');
  run.specialTotal = countEntities(level, 'special');
  run.springContacts.clear();
  run.checkpointId = null;
  run.health = MAX_HEALTH;
  run.healthFlashPip = null;
  run.healthFlashSeconds = 0;
  run.invulnerableSeconds = 0;
  run.entities = placeEntities(level);
}

export function entityState(run: RunState, entityId: string): EntityState | undefined {
  return run.entities.find((candidate) => candidate.id === entityId);
}

/** The prompt and all input methods use the same reach, including on the sloping bank. */
export function nearbySandPile(run: RunState, level: LevelData, player: Player): EntityState | undefined {
  if (!player.onGround || player.platformId !== null) return;
  const pile = level.entities.find(entity => entity.kind === 'sand-pile');
  if (!pile || Math.abs(player.x - pile.x) > 46 || Math.abs(player.y + DEFAULT_MOVEMENT.height - pile.y) > 8) return;
  return entityState(run, pile.id);
}

export function activeLedgePlatforms(run: RunState, level: LevelData): CollisionPlatform[] {
  return level.entities.flatMap((entity) => {
    if (entity.kind !== 'crumbling-ledge' || entity.width === undefined) return [];
    const state = entityState(run, entity.id);
    if (!state?.active || state.ledgePhase === 'crumbled') return [];
    return [{ id: entity.id, x1: entity.x - entity.width / 2, x2: entity.x + entity.width / 2, y: entity.y }];
  });
}

export function ledgeWarningProgress(run: RunState, entityId: string): number {
  const state = entityState(run, entityId);
  if (state?.ledgePhase !== 'warning') return state?.ledgePhase === 'crumbled' ? 1 : 0;
  return Math.max(0, Math.min(1, 1 - (state.ledgeSeconds ?? 0) / CRUMBLE_WARNING_SECONDS));
}

/** Where the entity is right now, plus deterministic presentation state for drawing. */
export function entityPosition(run: RunState, entity: WorldEntity): { x: number; y: number; warningProgress?: number; squashProgress?: number; castle?: Sandcastle; flock?: ButterflyFlight } {
  const state = entityState(run, entity.id);
  const position = state ? { x: state.x, y: state.y } : { x: entity.x, y: entity.y };
  if (state?.butterflies) return { ...position, flock: state.butterflies.flight };
  if (state?.castle) return { ...position, castle: state.castle };
  if (state?.squashed) return { ...position, squashProgress: 1 - (state.squashSeconds ?? 0) / SQUASH_SECONDS };
  return entity.kind === 'crumbling-ledge'
    ? { ...position, warningProgress: ledgeWarningProgress(run, entity.id) }
    : position;
}

export function touchesPlayer(player: Player, x: number, y: number): boolean {
  return Math.abs(x - player.x) <= CONTACT.x && Math.abs(y - (player.y + CONTACT.feet)) <= CONTACT.y;
}

/** Sweep Henry's feet through a local flag region. 192px covers the 128px spring
 * apex plus nearby terrain rises; the lower edge never catches falls below the trail.
 * Callers supply the pre-movement position, never a prior frame's recovery teleport. */
export function crossesCheckpoint(previous: { x: number; y: number }, player: { x: number; y: number },
  checkpoint: { x: number; y: number }): boolean {
  let enter = 0;
  let leave = 1;
  for (const [start, end, low, high] of [
    [previous.x, player.x, checkpoint.x - 28, checkpoint.x + 28],
    [previous.y + CONTACT.feet, player.y + CONTACT.feet, checkpoint.y - 192, checkpoint.y + 28],
  ]) {
    const delta = end - start;
    if (delta === 0) { if (start < low || start > high) return false; }
    else {
      const a = (low - start) / delta;
      const b = (high - start) / delta;
      enter = Math.max(enter, Math.min(a, b));
      leave = Math.min(leave, Math.max(a, b));
      if (enter > leave) return false;
    }
  }
  return true;
}

/** Walk patrolling entities between their bounds, hugging the terrain they stand on. */
export function advancePatrols(run: RunState, level: LevelData, seconds: number): void {
  const dt = Math.max(0, Math.min(seconds, MAX_STEP_SECONDS));
  for (const entity of level.entities) {
    const patrol = entity.patrol;
    const state = entityState(run, entity.id);
    if (!patrol || !state || state.squashed) continue;
    state.x += patrol.speed * state.direction * dt;
    if (state.x <= patrol.minX) { state.x = patrol.minX; state.direction = 1; }
    else if (state.x >= patrol.maxX) { state.x = patrol.maxX; state.direction = -1; }
    state.y = slimeGroundY(level, entity, state.x);
  }
}

/** Update the same live position consumed by rendering and contact detection. */
export function advanceBounces(run: RunState, level: LevelData): void {
  for (const entity of level.entities) {
    const bounce = entity.bounce;
    const state = entityState(run, entity.id);
    if (!bounce || !state || state.squashed) continue;
    const baseY = entity.patrol ? slimeGroundY(level, entity, state.x) : entity.y;
    const phase = (run.seconds % bounce.seconds) / bounce.seconds;
    state.y = baseY - Math.sin(phase * Math.PI) ** 2 * bounce.amplitude;
  }
}

/** One gameplay step of the world against Henry: entities move, then contacts resolve. */
export function stepEntities(run: RunState, level: LevelData, player: Player, seconds: number, events: RunEvent[],
  previous: { x: number; y: number } = player, trajectory: readonly MovementSegment[] = [
    { from: previous, to: player, falling: player.vy >= 0 },
  ]): void {
  // Resolve crossings before damage can teleport the player to a recovery point.
  for (const checkpoint of level.checkpoints) {
    const matchingShelf = player.onGround && Math.abs(player.y + DEFAULT_MOVEMENT.height - checkpoint.y) < 2
      && Math.abs(player.x - checkpoint.x) <= 28;
    if (level.checkpointActivation === 'grounded' ? matchingShelf : crossesCheckpoint(previous, player, checkpoint)) {
      activateCheckpoint(run, checkpoint.id, events);
    }
  }
  advancePatrols(run, level, seconds);
  advanceBounces(run, level);
  // Classify every top from the same pre-response trajectory. Only the first
  // impact (including tied tops) is real: its bounce prevents later crossings.
  const feet = player.y + CONTACT.feet;
  const lastSegment = trajectory[trajectory.length - 1];
  const descending = lastSegment?.falling && lastSegment.to.y > lastSegment.from.y;
  const stomps: { state: EntityState; impactY: number; restY: number; fraction: number }[] = [];
  for (const entity of level.entities) {
    const state = entityState(run, entity.id);
    if (entity.kind !== 'slime' || !state?.active || state.squashed) continue;
    const top = state.y - SLIME_TOP_HEIGHT;
    let throughShelf = false;
    if (entity.patrol?.jumpThrough) {
      // Remember which side Henry started on. Knockback from a sideways
      // bump on the rock must not turn into an automatic second stomp.
      const fromBelow = state.fromBelow ?? (previous.y + CONTACT.feet > state.y);
      throughShelf = fromBelow && player.platformId === entity.patrol.supportId;
      state.fromBelow = player.onGround ? undefined : fromBelow;
    }
    for (const [index, segment] of trajectory.entries()) {
      const fromFeet = segment.from.y + CONTACT.feet, toFeet = segment.to.y + CONTACT.feet;
      if (!segment.falling || toFeet === fromFeet) continue;
      // A short tap can land on the one-way rock without clearing the whole
      // slime. Use the resolved landing, including the platform's 1px snap.
      const crossedTop = fromFeet <= top && toFeet >= top;
      const landedThroughShelf = throughShelf && toFeet === state.y;
      if (!crossedTop && !landedThroughShelf) continue;
      const impactY = crossedTop ? top : state.y;
      const fraction = (impactY - fromFeet) / (toFeet - fromFeet);
      const impactX = segment.from.x + (segment.to.x - segment.from.x) * fraction;
      if (Math.abs(impactX - state.x) <= 16 + DEFAULT_MOVEMENT.width / 2 + SLIME_EDGE_FORGIVENESS) {
        stomps.push({ state, impactY, restY: entity.patrol ? slimeGroundY(level, entity, state.x) : entity.y,
          fraction: (index + fraction) / trajectory.length });
        break;
      }
    }
  }
  stomps.sort((a, b) => a.fraction - b.fraction || (a.state.id < b.state.id ? -1 : a.state.id > b.state.id ? 1 : 0));
  const first = stomps[0];
  const squashed = first !== undefined;
  if (first) {
    const tied = stomps.filter(candidate => Math.abs(candidate.fraction - first.fraction) <= 1e-8)
      .sort((a, b) => a.state.id < b.state.id ? -1 : a.state.id > b.state.id ? 1 : 0);
    for (const { state, restY } of tied) {
      state.squashed = true;
      state.y = restY;
      state.squashSeconds = SQUASH_SECONDS;
      events.push({ type: 'squash', entityId: state.id });
    }
    player.y = first.impactY - CONTACT.feet;
    launchSpring(player, SQUASH_BOUNCE_VELOCITY, true);
  }
  for (const entity of level.entities) {
    const state = entityState(run, entity.id);
    const { x, y } = state ?? entity;
    if (entity.butterflyPatch && state) {
      // An idle patch needs no state until the first jump. Contact alone is inert.
      if (seconds > 0 && (state.butterflies || player.vy < 0 && !player.automaticBounce)) {
        state.butterflies ??= new DaisyPatch();
        state.butterflies.step(Math.min(MAX_STEP_SECONDS, seconds), level, entity, player);
      }
      continue;
    }
    const touching = touchesPlayer(player, x, y);
    if (entity.kind === 'crumbling-ledge') {
      const halfWidth = (entity.width ?? 0) / 2;
      const standing = player.onGround && Math.abs(player.y + DEFAULT_MOVEMENT.height - y) < 0.01
        && player.x + DEFAULT_MOVEMENT.width / 2 >= x - halfWidth
        && player.x - DEFAULT_MOVEMENT.width / 2 <= x + halfWidth;
      if (state?.active && state.ledgePhase === 'stable' && standing) {
        state.ledgePhase = 'warning';
        state.ledgeSeconds = CRUMBLE_WARNING_SECONDS;
      }
      continue;
    }
    if (entity.kind === 'spring') {
      // A step spring sits on a one-way platform. Cross it freely from below
      // and leave from the same height on a walk-on or a landing.
      const contact = touching && (!entity.stepSpring || (player.onGround && feet === y));
      applySpring(run, player, entity.id, events, contact, entity.stepSpring);
      continue;
    }
    if (!state?.active || !touching) continue;
    if (entity.kind === 'gem') collectGem(run, entity.id, events);
    else if (entity.kind === 'special') collectSpecial(run, entity.id, events);
    // Static obstacle props (legacy 'hazard' kind) are pass-through scenery.
    // Only live, unsquashed slimes retain contact damage; solid props are not implemented.
    else if (!squashed && entity.kind === 'slime' && !state.squashed
      // A jump-through patrol can only hit Henry sideways on the rock.
      && (!entity.patrol?.jumpThrough || player.onGround)
      // Give descending feet in the 8px overlap time to cross the squash plane.
      && !(descending && feet < y - SLIME_TOP_HEIGHT)) {
      damagePlayer(run, player, x - player.x, events, level, entity.id);
    }
  }
}

/** Advances the run clock and updates transient run state. */
export function tickRun(run: RunState, seconds: number): number {
  const step = Math.min(Math.max(0, seconds), MAX_STEP_SECONDS);
  const dt = Math.max(0, seconds);
  run.seconds += step;
  run.invulnerableSeconds = Math.max(0, run.invulnerableSeconds - dt);
  run.healthFlashSeconds = Math.max(0, run.healthFlashSeconds - dt);
  if (run.healthFlashSeconds === 0) run.healthFlashPip = null;
  for (const state of run.entities) {
    if (state.squashed) state.squashSeconds = Math.max(0, (state.squashSeconds ?? 0) - step);
    if (state.ledgePhase !== 'warning') continue;
    state.ledgeSeconds = Math.max(0, (state.ledgeSeconds ?? 0) - dt);
    if (state.ledgeSeconds === 0) {
      state.ledgePhase = 'crumbled';
      state.active = false;
    }
  }
  return step;
}

export function collectGem(run: RunState, entityId: string, events: RunEvent[]): boolean {
  const entity = entityState(run, entityId);
  if (!entity || !entity.active || run.collectedGems.has(entityId)) return false;
  run.collectedGems.add(entityId);
  entity.active = false;
  events.push({ type: 'gem', entityId });
  return true;
}

export function collectSpecial(run: RunState, entityId: string, events: RunEvent[]): boolean {
  const entity = entityState(run, entityId);
  if (!entity?.active || run.collectedSpecials.has(entityId)) return false;
  run.collectedSpecials.add(entityId);
  entity.active = false;
  events.push({ type: 'special', entityId });
  return true;
}

/** Entities the run has consumed stop being drawn; unknown IDs stay visible. */
export function isEntityActive(run: RunState, entityId: string): boolean {
  return entityState(run, entityId)?.active ?? true;
}

export function activateCheckpoint(run: RunState, entityId: string, events: RunEvent[]): boolean {
  const entity = entityState(run, entityId);
  if (!entity || !entity.active || run.checkpointId === entityId) return false;
  run.checkpointId = entityId;
  events.push({ type: 'checkpoint', entityId });
  return true;
}

export function damagePlayer(run: RunState, player: Player, direction: number, events: RunEvent[], level: LevelData,
  entityId?: string): boolean {
  if (run.invulnerableSeconds > 0) return false;
  run.health--;
  const lostPip = run.health;
  const away = Math.sign(direction) || (player.vx >= 0 ? -1 : 1);
  player.vx = away * -220;
  player.vy = -220;
  player.automaticBounce = false;
  player.onGround = false;
  detachFromGround(player);
  run.invulnerableSeconds = 1;
  events.push({ type: 'damage', entityId });
  if (run.health === 0) recoverFromFall(run, player, events, level);
  run.healthFlashPip = lostPip;
  run.healthFlashSeconds = HEALTH_FLASH_SECONDS;
  return true;
}

/** Call every step, including separation, so each contact launches exactly once. */
export function applySpring(run: RunState, player: Player, entityId: string, events: RunEvent[],
  touching = true, fullHeight = false): void {
  if (!touching) {
    run.springContacts.delete(entityId);
    return;
  }
  if (run.springContacts.has(entityId)) return;
  if (!run.entities.some((entity) => entity.id === entityId && entity.active)) return;
  run.springContacts.add(entityId);
  launchSpring(player, DEFAULT_MOVEMENT.springVelocity, fullHeight);
  events.push({ type: 'spring', entityId });
}

export function recoverFromFall(run: RunState, player: Player, events: RunEvent[], level: LevelData): void {
  run.springContacts.clear();
  for (const state of run.entities) {
    if (state.butterflies) state.butterflies = undefined;
    if (state.fromBelow !== undefined) state.fromBelow = undefined;
    if (state.ledgePhase === undefined) continue;
    state.active = true;
    state.ledgePhase = 'stable';
    state.ledgeSeconds = 0;
  }
  run.health = MAX_HEALTH;
  run.healthFlashPip = null;
  run.healthFlashSeconds = 0;
  const checkpoint = run.checkpointId ? level.checkpoints.find((candidate) => candidate.id === run.checkpointId) : undefined;
  const spawn = checkpoint ?? level.start;
  player.x = spawn.x;
  player.y = spawn.y - DEFAULT_MOVEMENT.height;
  player.vx = 0;
  player.vy = 0;
  player.automaticBounce = false;
  player.onGround = true;
  player.coyoteSeconds = DEFAULT_MOVEMENT.coyoteSeconds;
  player.jumpBufferSeconds = 0;
  detachFromGround(player);
  run.invulnerableSeconds = 1;
  events.push({ type: 'recover' });
}

export function entityAt(level: LevelData, id: string): WorldEntity | undefined {
  return level.entities.find((entity) => entity.id === id);
}
