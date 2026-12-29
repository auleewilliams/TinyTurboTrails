import { DEFAULT_MOVEMENT } from '../game/movement';
import type { LevelData } from './level';

export interface CameraBounds {
  width: number; height: number; worldWidth: number; worldHeight: number;
  vertical?: boolean; lead?: number; dropView?: LevelData['dropView']; crossingView?: LevelData['crossingView'];
  forkView?: LevelData['forkView']; springView?: LevelData['springView'];
}

export class Camera {
  private x = 0;
  private y = 0;
  private readonly deadZone = { left: 110, right: 250, top: 74, bottom: 166 };
  static forLevel(level: LevelData): Camera {
    return new Camera({
      width: 426, height: 240, worldWidth: level.width, worldHeight: level.height,
      vertical: level.verticalCamera || level.progressAxis === 'y', lead: level.cameraLead,
      dropView: level.dropView, crossingView: level.crossingView, forkView: level.forkView, springView: level.springView,
    });
  }
  /** Static views can frame the scenery independently of the player's follow camera. */
  static at(level: LevelData, x: number, y: number): Camera {
    const camera = Camera.forLevel(level);
    camera.x = x;
    camera.y = y;
    return camera;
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
    const feet = targetY + DEFAULT_MOVEMENT.height;
    let { left, right } = this.deadZone;
    const drop = this.bounds.dropView;
    let lead = 0;
    if (drop) {
      const outside = Math.max(0, drop.start - feet, feet - drop.end);
      lead = drop.lead * Math.max(0, 1 - outside / drop.transition);
    }
    // Leave room for Henry's hat under the HUD, even when riding back up.
    let top = Math.max(48, this.deadZone.top - lead);
    let bottom = this.deadZone.bottom - lead;
    const fork = this.bounds.forkView;
    if (fork) {
      // Pan towards the choice on the way up. Keep the outside return in view
      // when walking out to the right, and follow Henry again above the fork.
      const blend = Math.max(0, Math.min(1, (fork.exitX - targetX) / 80,
        1 - (feet - fork.baseY) / 180, 1 + (feet - fork.balconyY) / 120));
      const farEdge = this.bounds.width - 48;
      const focus = Math.min(farEdge, targetX - fork.centerX + this.bounds.width / 2);
      left += Math.max(0, focus - left) * blend;
      right += (farEdge - right) * blend;
      // Reveal the porch as Henry approaches the star. Keep the roof below
      // the counters and let the spring arc play out against a steady view.
      const porch = Math.max(0, Math.min(1, (fork.centerX - targetX) / 110,
        (fork.baseY - feet) / 100, (feet - fork.balconyY + 160) / 100));
      left += Math.max(0, targetX - left) * porch;
      // At the fork keep the balcony clear of the HUD. Leave more room
      // under Henry at the edges of the screen for the touch controls.
      const framedX = Math.min(targetX, right, Math.max(left, screenX));
      const sideRoom = Math.min(framedX, this.bounds.width - framedX);
      const maxLift = Math.max(56, Math.min(94, sideRoom * 0.8));
      const lift = Math.max(0, Math.min(maxLift, (feet - fork.balconyY) * 0.8) * blend,
        Math.min(67, feet - fork.balconyY + 67) * porch);
      top += lift;
      bottom = Math.min(this.bounds.height - DEFAULT_MOVEMENT.height - 18, bottom + lift);
    }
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
      const below = feet - crossing.catchY;
      const beforeDescent = (crossing.descentX - targetX) / center;
      const weight = Math.max(0, Math.min(blend, beforeDescent, 1 - below / 60));
      const framed = Math.max(48, targetY - crossing.deckY + 136);
      top += (framed - top) * weight;
      bottom += (framed - bottom) * weight;
    }
    const spring = this.bounds.springView;
    if (spring) {
      // Pan up with the stones, then hold the bank in frame for the whole
      // spring flight. Leave room below Henry if he takes the beach instead.
      const { startX, springX, landingX, landingY } = spring;
      const blend = Math.max(0, Math.min(1, (targetX - startX) / 180, (landingX + 150 - targetX) / 150));
      const bank = landingY - this.bounds.height + 14;
      const viewY = bank + Math.max(0, springX - targetX) * 0.11;
      const framed = Math.max(42, Math.min(this.bounds.height - DEFAULT_MOVEMENT.height - 16, targetY - viewY));
      top += (framed - top) * blend;
      bottom += (framed - bottom) * blend;
      // Show the whole castle beside the touch button by first contact.
      // Keep the view steady across the coil, then ease back on landing.
      const span = Math.max(1, landingX - springX);
      const distance = Math.max(0, Math.abs(targetX - springX) - DEFAULT_MOVEMENT.width);
      const peek = Math.max(0, 1 - distance / span);
      right += (left - right) * peek;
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
