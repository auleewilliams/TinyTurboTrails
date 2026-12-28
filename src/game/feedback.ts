import { drawCenteredText, UI_FONT } from '../art/interface-text';
import { DEFAULT_MOVEMENT, surfaceAt, surfaceY, type Player } from './movement';
import { entityState, type RunEvent, type RunState } from './interactions';
import { POINTS } from './scoring';
import { GroundTrail } from './ground-trail';
import type { LevelData } from '../world/level';
import { drawAsset } from '../world/renderer';
import type { WorldAssets } from '../world/assets';

export type EffectKind = 'checkpoint' | 'gem' | 'special' | 'squash' | 'landing' | 'splash' | 'spring';
export interface Effect { kind: EffectKind; x: number; y: number; age: number; duration: number; entityId?: string; points?: number }
export const MAX_EFFECTS = 24;

/** Presentation only: fixed-step lifetimes, no random numbers or simulation writes. */
export class Feedback {
  readonly trail = new GroundTrail();
  effects: Effect[] = [];
  checkpointSeconds = 0;

  clear(): void { this.trail.clear(); this.effects = []; this.checkpointSeconds = 0; }
  tick(seconds: number): void {
    this.checkpointSeconds = Math.max(0, this.checkpointSeconds - seconds);
    for (const effect of this.effects) effect.age += seconds;
    this.effects = this.effects.filter((effect) => effect.age < effect.duration);
  }
  add(kind: EffectKind, x: number, y: number, entityId?: string, points?: number): void {
    if (this.effects.length >= MAX_EFFECTS) this.effects.shift();
    const reward = kind === 'gem' || kind === 'special' || kind === 'squash';
    this.effects.push({ kind, x, y, entityId, points, age: 0, duration: kind === 'checkpoint' ? 0.8 : reward ? 0.65 : 0.3 });
  }
  /** Called only for meaningful impacts; resolved support wins over material below a slab. */
  addLanding(player: Readonly<Player>, level: LevelData): void {
    const feet = player.y + DEFAULT_MOVEMENT.height;
    const water = player.onGround && player.platformId === null
      && Math.abs(feet - surfaceY(level, player.x)) < 0.01
      && surfaceAt(level, player.x).material === 'water';
    this.add(water ? 'splash' : 'landing', player.x, feet);
  }
  consume(events: readonly RunEvent[], level: LevelData, scoringRun?: RunState): void {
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
      this.add(event.type, entity.x, entity.y, entity.id, points);
      if (event.type === 'checkpoint') this.checkpointSeconds = 2;
    }
  }
  springScale(entityId: string, reducedMotion: boolean): number {
    const effect = this.effects.find((candidate) => candidate.kind === 'spring' && candidate.entityId === entityId);
    if (!effect || reducedMotion) return 1;
    const progress = effect.age / effect.duration;
    return progress < 0.3 ? 0.6 + progress : 1 + Math.sin((progress - 0.3) / 0.7 * Math.PI) * 0.25;
  }
  draw(ctx: CanvasRenderingContext2D, assets: WorldAssets, offset: { x: number; y: number }, reducedMotion: boolean): void {
    ctx.save();
    for (const effect of this.effects) {
      if (effect.kind === 'spring') continue; // The renderer compresses the existing spring sprite.
      const progress = effect.age / effect.duration;
      const x = Math.round(effect.x - offset.x);
      const y = Math.round(effect.y - offset.y);
      if (x < -32 || x > 458 || y < -32 || y > 272) continue;
      ctx.globalAlpha = 1 - progress * 0.6;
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
      for (let index = 0; index < 6; index++) {
        const angle = index * Math.PI / 3;
        const px = Math.round(x + Math.cos(angle) * radius);
        const py = Math.round(centerY + Math.sin(angle) * radius * 0.6);
        ctx.strokeRect(px - 1, py - 1, 3, 3);
        ctx.fillRect(px - 1, py - 1, 3, 3);
      }
      if (effect.kind === 'gem' || effect.kind === 'special' || effect.kind === 'squash') {
        ctx.font = UI_FONT;
        const textY = (effect.kind === 'squash' ? y - 4 : centerY - 10) - (reducedMotion ? 0 : progress * 10);
        const label = effect.points ? `+${effect.points}` : effect.kind === 'special' ? '+1 STAR' : '+1';
        drawCenteredText(ctx, label, x, textY, true);
      }
    }
    ctx.restore();
  }
}
