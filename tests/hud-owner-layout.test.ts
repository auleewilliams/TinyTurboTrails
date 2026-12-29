import { expect, it } from 'vitest';
import { drawTrailRibbon, HudPresentation, noticeRect, TRAIL_RIBBON } from '../src/game/hud';
import { createRun } from '../src/game/interactions';
import { scoreRun } from '../src/game/scoring';
import { LEVELS } from '../src/world/levels';

it('leaves room for a long checkpoint notice, a wide score and a high jump', () => {
  const level = LEVELS[0], run = createRun(level);
  run.seconds = 605;
  const ctx = { save() {}, restore() {}, fillRect() {}, fillText() {},
    measureText(text: string) { return { width: text.length * 8 }; } } as unknown as CanvasRenderingContext2D;
  const progress = new HudPresentation().progress(level, level.finish.x);
  const score = { ...scoreRun(level.id, run, false), total: 12345 };
  for (const x of [70, 190, 360]) {
    const player = { x, y: 48 };
    const timer = drawTrailRibbon(ctx, progress, { score, player })!;
    expect(timer.y).toBeGreaterThanOrEqual(TRAIL_RIBBON.y + TRAIL_RIBBON.height);
    expect(timer.x + timer.width <= x - 24 || timer.x >= x + 24).toBe(true);
    const notice = noticeRect(150, player, timer);
    expect(notice.y).toBeGreaterThanOrEqual(TRAIL_RIBBON.y + TRAIL_RIBBON.height);
    expect(notice.x + notice.width <= x - 24 || notice.x >= x + 24).toBe(true);
    expect(notice.y >= timer.y + timer.height || notice.x + notice.width <= timer.x
      || notice.x >= timer.x + timer.width).toBe(true);
  }
});
