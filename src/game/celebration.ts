import { animationFrame } from '../art/animation';
import type { HenryAssets, HenryManifest } from '../art/henry';

/** Presentation only. The scene's fixed updates already stop for pause/focus loss. */
export class CompletionCelebration {
  seconds = 0;
  reset(): void { this.seconds = 0; }
  update(seconds: number): void { this.seconds = Math.min(2, this.seconds + Math.max(0, seconds)); }
  frame(manifest: HenryManifest, reduced: boolean): number {
    const clip = manifest.animations.celebrate;
    return reduced ? clip.frames[clip.frames.length - 1] : animationFrame(clip, this.seconds);
  }
}

export function celebrationJump(seconds: number, reduced = false): number {
  if (reduced || seconds < 0.3 || seconds >= 0.75) return 0;
  return -Math.round(Math.sin((seconds - 0.3) / 0.45 * Math.PI) * 8);
}

export interface Sparkle { x: number; y: number; size: number }
export function celebrationSparkles(seconds: number, reduced = false): Sparkle[] {
  if (!reduced && (seconds < 0.45 || seconds >= 1.8)) return [];
  const t = reduced ? 0.5 : (seconds - 0.45) / 1.35;
  return [[-35, -70], [29, -82], [-39, -28], [38, -21], [9, -99]].map(([x, y]) => ({
    x: 306 + x + (reduced ? 0 : Math.round(x * t * 0.12)),
    y: 132 + y + (reduced ? 0 : Math.round(t * 9)),
    size: !reduced && t > 0.7 ? 2 : 4,
  }));
}

const confetti = ['#ffda75', '#ff8875', '#9df1d6', '#fff8dd'];

/** The cheer is an enlarged pose from the same atlas, still anchored at Henry's feet. */
export function drawCelebration(ctx: CanvasRenderingContext2D, henry: HenryAssets, cheer: CompletionCelebration, reduced: boolean): void {
  const { manifest, atlas } = henry;
  const frame = manifest.frames[cheer.frame(manifest, reduced)];
  const jump = celebrationJump(cheer.seconds, reduced);
  ctx.save();
  if (!reduced && cheer.seconds < 2) {
    for (let i = 0; i < 28; i++) {
      const t = cheer.seconds - (i % 7) * 0.09;
      if (t < 0 || t > 1.4) continue;
      const x = 266 + (i * 37) % 144 + Math.round(6 * Math.sin(i + t * 5));
      const y = Math.round(8 + (i * 19) % 40 + t * 46 + t * t * 36);
      ctx.fillStyle = confetti[i % confetti.length];
      ctx.fillRect(x, y, i % 2 ? 3 : 2, i % 2 ? 2 : 4);
    }
  }
  ctx.drawImage(atlas, frame.x, frame.y, frame.width, frame.height,
    306 - 2 * manifest.anchor.x, 132 - 2 * manifest.anchor.y + jump, frame.width * 2, frame.height * 2);
  ctx.fillStyle = '#ffda75';
  for (const { x, y, size } of celebrationSparkles(cheer.seconds, reduced)) {
    ctx.fillRect(x, y - size, 1, size * 2 + 1);
    ctx.fillRect(x - size, y, size * 2 + 1, 1);
  }
  ctx.restore();
}
