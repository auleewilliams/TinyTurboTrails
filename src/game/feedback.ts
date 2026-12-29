import { drawCenteredText, UI_FONT } from '../art/interface-text';
import { springFrame, type HenryManifest, type SpringPose } from '../art/henry';
import { DEFAULT_MOVEMENT, surfaceAt, surfaceY, type Player } from './movement';
import { entityState, type RunEvent, type RunState } from './interactions';
import { POINTS } from './scoring';
import { GroundTrail } from './ground-trail';
import { drawStarBurst, drawSweep } from './pickup-feedback';
import type { LevelData, WorldEntity } from '../world/level';
import { drawAsset } from '../world/renderer';
import type { WorldAssets } from '../world/assets';

export type EffectKind = 'checkpoint' | 'gem' | 'special' | 'squash' | 'landing' | 'splash' | 'spring' | 'sweep';
export interface Effect {
  kind: EffectKind; x: number; y: number; age: number; duration: number;
  entityId?: string; points?: number; labelX?: number; path?: readonly WorldEntity[];
}
interface Motion { player: Readonly<Player>; previousVelocityY: number }
interface Flight { gems: Map<string, WorldEntity>; springY?: number }
export const MAX_EFFECTS = 24;

/** Presentation only: fixed-step lifetimes, no random numbers or simulation writes. */
export class Feedback {
  readonly trail = new GroundTrail();
  effects: Effect[] = [];
  checkpointSeconds = 0;
  private flight?: Flight;

  clear(): void { this.trail.clear(); this.flight = undefined; this.effects = []; this.checkpointSeconds = 0; }
  tick(seconds: number): void {
    this.checkpointSeconds = Math.max(0, this.checkpointSeconds - seconds);
    for (const effect of this.effects) effect.age += seconds;
    this.effects = this.effects.filter((effect) => effect.age < effect.duration);
  }
  add(kind: EffectKind, x: number, y: number, entityId?: string, points?: number): Effect {
    if (this.effects.length >= MAX_EFFECTS) this.effects.shift();
    const reward = kind === 'gem' || kind === 'special' || kind === 'squash' || kind === 'sweep';
    const effect = { kind, x, y, entityId, points, age: 0, duration: kind === 'checkpoint' ? 0.8 : reward ? 0.65 : 0.3 };
    this.effects.push(effect);
    return effect;
  }
  /** Called only for meaningful impacts; resolved support wins over material below a slab. */
  addLanding(player: Readonly<Player>, level: LevelData): void {
    const feet = player.y + DEFAULT_MOVEMENT.height;
    const water = player.onGround && player.platformId === null
      && Math.abs(feet - surfaceY(level, player.x)) < 0.01
      && surfaceAt(level, player.x).material === 'water';
    this.add(water ? 'splash' : 'landing', player.x, feet);
  }
  /** Only new pickup events enter the map. Recovery retains awards but ends this attempt. */
  private collectArcGem(gem: WorldEntity, level: LevelData, effect: Effect): boolean {
    const gems = this.flight?.gems;
    if (!gems || gems.has(gem.id)) return false;
    const arc = level.gemArcs?.find(group => group.includes(gem.id));
    if (!arc) return false;
    // Move the lower label to the outside of a tight cluster or a steep trace.
    const above = level.entities.find(other => arc.includes(other.id) && other.y < gem.y && Math.abs(other.x - gem.x) < 30);
    if (above) effect.labelX = gem.x + Math.sign(gem.x - above.x) * (gem.y - above.y > 30 ? 18 : 10);
    gems.set(gem.id, gem);
    if (!arc.every(id => gems.has(id))) return false;
    const path = arc.map(id => gems.get(id)!);
    if (gem.id === arc[0]) path.reverse();
    this.add('sweep', gem.x, gem.y).path = path;
    return true;
  }
  consume(events: readonly RunEvent[], level: LevelData, scoringRun?: RunState, motion?: Motion): 'star' | 'sweep' | undefined {
    // Only an accepted upward launch opens a flight. Walking off an edge never does.
    const spring = events.some(event => event.type === 'spring');
    if (events.some(event => event.type === 'recover' || event.type === 'damage' || event.type === 'squash')) {
      this.flight = undefined;
    } else if (spring || (motion && motion.previousVelocityY >= 0 && motion.player.vy < 0)) {
      this.flight = { gems: new Map(), springY: spring ? motion?.player.y : undefined };
    }
    let cue: 'star' | 'sweep' | undefined;
    for (const event of events) {
      if (event.type === 'recover') this.trail.clear();
      if (event.type === 'squash' && scoringRun) {
        const slime = entityState(scoringRun, event.entityId);
        if (slime) this.add('squash', slime.x, slime.y, slime.id, POINTS.squash);
        continue;
      }
      if (event.type !== 'checkpoint' && event.type !== 'gem' && event.type !== 'special' && event.type !== 'spring') continue;
      const entity = level.entities.find((candidate) => candidate.id === event.entityId);
      if (!entity) continue;
      const points = scoringRun && (event.type === 'gem' || event.type === 'special') ? POINTS[event.type] : undefined;
      const effect = this.add(event.type, entity.x, entity.y, entity.id, points);
      if (event.type === 'special') {
        effect.x -= (motion?.player.facing ?? 1) * 52;
        cue = 'star';
      }
      if (event.type === 'gem' && this.collectArcGem(entity, level, effect)) cue ??= 'sweep';
      if (event.type === 'checkpoint') this.checkpointSeconds = 2;
    }
    // Takeoff and touchdown both count, including a gem caught on the landing tick.
    if (motion?.player.onGround) this.flight = undefined;
    return cue;
  }
  /** A tuck and a two-frame cheer, timed by the existing flight. Velocity crosses
   * this window once, then hands back to the ordinary boots-down fall. */
  springPose(player: Readonly<Player>): SpringPose | undefined {
    const launchY = this.flight?.springY;
    if (player.onGround || launchY === undefined) return;
    // A released, low bounce rises about 82px.
    if (launchY - player.y < 100 || player.vy < -255 || player.vy > 35) return;
    if (player.vy < -155) return 'tuck';
    return player.vy < -80 ? 'reach' : 'cheer';
  }
  springFrame(manifest: HenryManifest, player: Readonly<Player>, cameraY: number, reducedMotion: boolean): number | undefined {
    return springFrame(manifest, this.springPose(player), player.y - cameraY, reducedMotion);
  }
  springScale(entityId: string, reducedMotion: boolean): number {
    const effect = this.effects.find((candidate) => candidate.kind === 'spring' && candidate.entityId === entityId);
    if (!effect || reducedMotion) return 1;
    const progress = effect.age / effect.duration;
    return progress < 0.3 ? 0.6 + progress : 1 + Math.sin((progress - 0.3) / 0.7 * Math.PI) * 0.25;
  }
  draw(ctx: CanvasRenderingContext2D, assets: WorldAssets, offset: { x: number; y: number }, reducedMotion: boolean): void {
    ctx.save();
    const sweep = this.effects.find(effect => effect.kind === 'sweep');
    const star = this.effects.find(effect => effect.kind === 'special');
    for (const effect of this.effects) {
      if (effect.kind === 'spring') continue; // The renderer compresses the existing spring sprite.
      // Let the balcony star take over from the arc when the marks share a spot.
      if (star && (effect.kind === 'gem' || effect.kind === 'sweep')
        && Math.abs(effect.x - star.x) < 48 && Math.abs(effect.y - star.y) < 44) continue;
      const progress = effect.age / effect.duration;
      const x = Math.round(effect.x - offset.x);
      const y = Math.round(effect.y - offset.y);
      if (x < -32 || x > 458 || y < -32 || y > 272) continue;
      ctx.globalAlpha = 1 - progress * 0.6;
      if (effect.path) {
        ctx.globalAlpha = Math.min(1, (1 - progress) * 3);
        drawSweep(ctx, effect.path, offset, progress, reducedMotion);
        continue;
      }
      if (effect.kind === 'splash') {
        if (!reducedMotion) for (let index = 0; index < 6; index++) {
          const side = index < 3 ? -1 : 1;
          const lane = index % 3;
          const px = x + side * (3 + lane * 2 + progress * (8 + lane * 3));
          const py = y + 1 - Math.sin(progress * Math.PI) * (6 + lane * 3);
          ctx.fillStyle = lane === 1 ? '#fff2cf' : '#63cddd';
          ctx.fillRect(Math.round(px), Math.round(py), 2, lane === 1 ? 2 : 3);
        }
        continue;
      }
      if (effect.kind === 'landing') {
        if (!reducedMotion) drawAsset(ctx, assets, 'dust', x, y + 2, 0.35 + progress * 0.15);
        continue;
      }
      const centerY = y - (effect.kind === 'checkpoint' ? 30 : 14);
      const radius = reducedMotion ? 9 : 5 + progress * 18;
      ctx.fillStyle = '#ffed9a';
      ctx.strokeStyle = '#10252c';
      ctx.lineWidth = 2;
      if (effect.kind === 'special') {
        drawStarBurst(ctx, x, y, progress, reducedMotion, effect.points);
        continue;
      }
      const swept = effect.kind === 'gem' && sweep?.path?.some(gem => gem.id === effect.entityId);
      if (!swept) for (let index = 0; index < 6; index++) {
        const angle = index * Math.PI / 3;
        const px = Math.round(x + Math.cos(angle) * radius);
        const py = Math.round(centerY + Math.sin(angle) * radius * 0.6);
        ctx.strokeRect(px - 1, py - 1, 3, 3);
        ctx.fillRect(px - 1, py - 1, 3, 3);
      }
      if (effect.kind === 'gem' || effect.kind === 'squash') {
        ctx.font = UI_FONT;
        const textY = (effect.kind === 'squash' ? y - 4 : centerY - 10) - (reducedMotion ? 0 : progress * 10);
        // The descending camera can carry an old arc label up behind the Race clock.
        if (swept && effect.points && textY < 61) continue;
        const label = effect.points ? `+${effect.points}` : '+1';
        drawCenteredText(ctx, label, Math.round((effect.labelX ?? effect.x) - offset.x), textY, true);
      }
    }
    ctx.restore();
  }
}
