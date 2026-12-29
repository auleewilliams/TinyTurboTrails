import { DEFAULT_MOVEMENT, surfaceAt, surfaceY, type Player, type Terrain } from './movement';

interface Point { x: number; y: number }
interface Contact extends Point { vx: number; slope: number; age: number }
interface Spray extends Contact { braking: boolean }

const FADE_SECONDS = 0.2;
const STREAKS = [[26, 17], [19, 27], [12, 14]] as const;
// Backward travel, peak lift and size. A skid also throws the higher three.
const CHIPS = [[4, 3, 3], [16, 8, 3], [29, 5, 2], [9, 11, 3], [23, 16, 3], [33, 10, 2]] as const;

/** One set of speed lines or at most three little fans of ice chips. Only
 * resolved terrain contact can refresh either effect, even on a steep slope. */
export class GroundTrail {
  private lines?: Contact;
  private readonly spray: Spray[] = [];
  private braking = false;
  private camera?: Point;

  clear(): void {
    this.lines = undefined;
    this.spray.length = 0;
    this.braking = false;
    this.camera = undefined;
  }

  step(seconds: number, terrain: Terrain, previous: Pick<Player, 'x' | 'vx'>, player: Readonly<Player>,
    camera: Point, reducedMotion: boolean): void {
    if (reducedMotion || (this.camera && Math.hypot(camera.x - this.camera.x, camera.y - this.camera.y) > 64)) {
      this.clear();
      return;
    }
    this.camera = camera;
    if (seconds <= 0) return;
    if (this.lines && (this.lines.age += seconds) >= FADE_SECONDS) this.lines = undefined;
    for (const puff of this.spray) puff.age += seconds;
    while (this.spray[0]?.age >= FADE_SECONDS) this.spray.shift();

    const { x, vx } = player;
    const feet = player.y + DEFAULT_MOVEMENT.height;
    const dx = x - previous.x;
    const speed = Math.min(Math.abs(vx), Math.abs(dx) / seconds);
    const slowing = speed > 35 && Math.abs(previous.vx) > Math.abs(vx) + 1;
    if (!slowing) this.braking = false;
    if (!player.onGround || player.platformId !== null || speed < 12 || dx * vx <= 0
      || Math.abs(feet - surfaceY(terrain, x)) > 0.01) return;

    const surface = surfaceAt(terrain, x);
    const slope = (surface.y2 - surface.y1) / (surface.x2 - surface.x1);
    if (surface.material === 'ice') {
      this.lines = undefined;
      const braking = slowing && !this.braking;
      this.braking = slowing;
      const recent = this.spray.at(-1);
      if (!braking && recent && recent.vx * vx > 0 && recent.age < 0.06) return;
      if (this.spray.length === 3) this.spray.shift();
      this.spray.push({ x, y: feet, vx, slope, age: 0, braking });
    } else if (speed >= DEFAULT_MOVEMENT.maxSpeed * 0.75 && slope * dx > 0) {
      this.spray.length = 0;
      this.lines = { x, y: feet, vx, slope, age: 0 };
    }
  }

  draw(ctx: CanvasRenderingContext2D, offset: Point): void {
    if (!this.lines && !this.spray.length) return;
    ctx.save();
    if (this.lines) {
      const { x, y, vx, slope, age } = this.lines;
      const direction = Math.sign(vx);
      // Let the last stroke drift and fade across short gaps between footfalls.
      const drift = vx * age * 0.85;
      ctx.globalAlpha = 0.94 * (1 - (age / FADE_SECONDS) ** 3);
      for (const [height, length] of STREAKS) {
        for (let i = 0; i < length; i++) {
          const dx = drift - direction * (11 + i);
          const px = Math.round(x + dx - offset.x);
          const py = Math.round(y + dx * slope - height - offset.y);
          if (py < 52) continue;
          const thickness = i < length * 0.55 ? 2 : 1;
          ctx.fillStyle = '#175063';
          ctx.fillRect(px, py + 1, 1, thickness);
          ctx.fillStyle = height === 19 ? '#fff5a8' : '#f5ffff';
          ctx.fillRect(px, py, 1, thickness);
        }
      }
    }
    for (const { x, y, vx, slope, age, braking } of this.spray) {
      const t = age / FADE_SECONDS;
      ctx.globalAlpha = 1 - t * t;
      for (let i = 0; i < (braking ? CHIPS.length : 3); i++) {
        const [reach, height, size] = CHIPS[i];
        const dx = vx * age * 0.8 - Math.sign(vx) * (9 + i % 3 + reach * t);
        const lift = Math.sin(t * Math.PI) * height;
        const px = Math.round(x + dx - offset.x);
        const py = Math.round(y + dx * slope - 4 - lift - offset.y);
        ctx.fillStyle = '#26639d';
        ctx.fillRect(px - 1, py, size + 2, size);
        ctx.fillRect(px, py - 1, size, size + 2);
        ctx.fillStyle = i % 3 ? '#ffffff' : '#b1faff';
        ctx.fillRect(px, py, size, size);
      }
    }
    ctx.restore();
  }
}
