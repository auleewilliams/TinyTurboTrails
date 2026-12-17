import { DEFAULT_MOVEMENT } from '../game/movement';
import type { LevelData } from './level';

export interface CameraBounds {
  width: number; height: number; worldWidth: number; worldHeight: number;
  vertical?: boolean; lead?: number; dropView?: LevelData['dropView'];
}

export class Camera {
  private x = 0;
  private y = 0;
  private readonly deadZone = { left: 110, right: 250, top: 74, bottom: 166 };
  static forLevel(level: LevelData): Camera {
    return new Camera({
      width: 426, height: 240, worldWidth: level.width, worldHeight: level.height,
      vertical: level.verticalCamera || level.progressAxis === 'y', lead: level.cameraLead, dropView: level.dropView,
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
    if (screenX < this.deadZone.left) this.x = targetX - this.deadZone.left;
    if (screenX > this.deadZone.right) this.x = targetX - this.deadZone.right;
    const drop = this.bounds.dropView;
    let lead = 0;
    if (drop) {
      const feet = targetY + DEFAULT_MOVEMENT.height;
      const outside = Math.max(0, drop.start - feet, feet - drop.end);
      lead = drop.lead * Math.max(0, 1 - outside / drop.transition);
    }
    // Leave room for Henry's hat under the HUD, even when riding back up.
    const top = Math.max(48, this.deadZone.top - lead);
    const bottom = this.deadZone.bottom - lead;
    if (screenY < top) this.y = targetY - top;
    if (screenY > bottom) this.y = targetY - bottom;
    this.x = Math.max(0, Math.min(this.bounds.worldWidth - this.bounds.width, this.x));
    this.y = Math.max(this.bounds.vertical ? -64 : 0, Math.min(this.bounds.worldHeight - this.bounds.height, this.y));
  }
  get position(): { x: number; y: number } { return { x: this.x, y: this.y }; }
}
