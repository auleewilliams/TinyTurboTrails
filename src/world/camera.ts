import { DEFAULT_MOVEMENT } from '../game/movement';
import type { LevelData } from './level';

export interface CameraBounds {
  width: number; height: number; worldWidth: number; worldHeight: number;
  vertical?: boolean; lead?: number; dropView?: LevelData['dropView']; crossingView?: LevelData['crossingView'];
}

export class Camera {
  private x = 0;
  private y = 0;
  private readonly deadZone = { left: 110, right: 250, top: 74, bottom: 166 };
  static forLevel(level: LevelData): Camera {
    return new Camera({
      width: 426, height: 240, worldWidth: level.width, worldHeight: level.height,
      vertical: level.verticalCamera || level.progressAxis === 'y', lead: level.cameraLead,
      dropView: level.dropView, crossingView: level.crossingView,
    });
  }
  constructor(private readonly bounds: CameraBounds) {
    // A descending trail needs the next 70px landing below Henry before takeoff.
    // Keep the established horizontal framing; leave sky room above Quarry's rim.
    if (bounds.vertical) { this.deadZone.bottom = 104; this.deadZone.top = 90; }
    this.deadZone.right -= Math.max(0, Math.min(110, bounds.lead ?? 0));
  }
  reset(): void { this.x = 0; this.y = 0; }
  update(targetX: number, targetY: number): void {
    const screenX = targetX - this.x;
    const screenY = targetY - this.y;
    let { left, right } = this.deadZone;
    const drop = this.bounds.dropView;
    let lead = 0;
    if (drop) {
      const feet = targetY + DEFAULT_MOVEMENT.height;
      const outside = Math.max(0, drop.start - feet, feet - drop.end);
      lead = drop.lead * Math.max(0, 1 - outside / drop.transition);
    }
    // Leave room for Henry's hat under the HUD, even when riding back up.
    let top = Math.max(48, this.deadZone.top - lead);
    let bottom = this.deadZone.bottom - lead;
    const crossing = this.bounds.crossingView;
    if (crossing) {
      // See both landings when turning back for a missed pickup. Blend
      // over half a screen at either end, independently of jump height.
      const inside = Math.min(targetX - crossing.left, crossing.right - targetX);
      const center = this.bounds.width / 2;
      const blend = Math.max(0, Math.min(1, inside / center));
      left += (center - left) * blend;
      right += (center - right) * blend;
      // Hold the decks still until Henry's hat approaches the HUD.
      // Release the vertical framing before the descent. Keep the horizontal
      // view centered long enough to see the ledge behind the player.
      const below = targetY + DEFAULT_MOVEMENT.height - crossing.catchY;
      const beforeDescent = (crossing.descentX - targetX) / center;
      const weight = Math.max(0, Math.min(blend, beforeDescent, 1 - below / 60));
      const framed = Math.max(48, targetY - crossing.deckY + 136);
      top += (framed - top) * weight;
      bottom += (framed - bottom) * weight;
    }
    if (screenX < left) this.x = targetX - left;
    if (screenX > right) this.x = targetX - right;
    if (screenY < top) this.y = targetY - top;
    if (screenY > bottom) this.y = targetY - bottom;
    this.x = Math.max(0, Math.min(this.bounds.worldWidth - this.bounds.width, this.x));
    this.y = Math.max(this.bounds.vertical ? -64 : 0, Math.min(this.bounds.worldHeight - this.bounds.height, this.y));
  }
  get position(): { x: number; y: number } { return { x: this.x, y: this.y }; }
}
