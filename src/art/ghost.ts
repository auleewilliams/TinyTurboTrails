import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../core/viewport';
import type { GhostPose } from '../game/race-ghost';
import { DEFAULT_MOVEMENT } from '../game/movement';
import { animationFrame } from './animation';
import { springFrame, type HenryAssets } from './henry';
import { ghostAtlas } from './hit-flash';
import { drawFacingSprite } from './sprite';

/** The recorded outing has no camera or simulation body of its own. */
export function drawGhost(ctx: CanvasRenderingContext2D, henry: HenryAssets, pose: GhostPose,
  camera: { x: number; y: number }, reducedMotion = false): void {
  const { anchor, logicalSize, animations, frames } = henry.manifest;
  const x = pose.x - camera.x - anchor.x;
  const y = pose.y - camera.y + DEFAULT_MOVEMENT.height - anchor.y;
  const { width, height } = logicalSize;
  if (x + width <= 0 || x >= LOGICAL_WIDTH || y + height <= 0 || y >= LOGICAL_HEIGHT) return;
  const trick = springFrame(henry.manifest, pose.springPose, pose.y - camera.y, reducedMotion);
  const frame = frames[trick ?? animationFrame(animations[pose.animation], pose.animationSeconds)];
  ctx.save();
  ctx.globalAlpha = 0.6;
  drawFacingSprite(ctx, ghostAtlas(henry.atlas), frame, x, y, width, height, pose.facing);
  ctx.restore();
}
