import { expect, it } from 'vitest';
import { BAG_PLAQUE, drawLetterFlights, drawTrailRibbon, HudPresentation, LETTER_FLIGHT_SECONDS, noticeRect, TRAIL_RIBBON } from '../src/game/hud';
import { createRun } from '../src/game/interactions';
import { scoreRun } from '../src/game/scoring';
import { LEVELS } from '../src/world/levels';

it('flies a letter to the pouch, or fades at the pickup when motion is reduced', () => {
  const pickup = { x: 120, y: 105, letter: 'H' };
  function sample(age: number, reduced: boolean) {
    let x = 0, y = 0, alpha = 0;
    const ctx = { save() {}, restore() {}, fillText() {}, measureText: () => ({ width: 8 }), globalAlpha: 1,
      fillRect(left: number, top: number, width: number, height: number) {
        x = left + width / 2; y = top + height / 2; alpha = this.globalAlpha;
      },
    };
    drawLetterFlights(ctx as unknown as CanvasRenderingContext2D, [{ ...pickup, age }], reduced);
    return { x, y, alpha };
  }
  const end = sample(LETTER_FLIGHT_SECONDS, false);
  expect(end.x).toBeGreaterThan(BAG_PLAQUE.x);
  expect(end.x).toBeLessThan(BAG_PLAQUE.x + BAG_PLAQUE.width / 2);
  expect(end.y).toBeGreaterThan(BAG_PLAQUE.y);
  expect(end.y).toBeLessThan(BAG_PLAQUE.y + BAG_PLAQUE.height);
  expect(sample(LETTER_FLIGHT_SECONDS / 2, true)).toEqual({ x: pickup.x, y: pickup.y, alpha: 0.5 });
  expect(sample(LETTER_FLIGHT_SECONDS, true).alpha).toBe(0);
});

it('leaves room for a long checkpoint notice, a wide final score and a high jump', () => {
  const level = LEVELS[0], run = createRun(level);
  run.seconds = 605;
  const ctx = { save() {}, restore() {}, fillRect() {}, fillText() {},
    measureText(text: string) { return { width: text.length * 8 }; } } as unknown as CanvasRenderingContext2D;
  const progress = new HudPresentation().progress(level, level.finish.x);
  const score = { ...scoreRun(level.id, run, true), total: 12345 };
  for (const x of [70, 190, 360]) {
    const player = { x, y: 48 };
    const timer = drawTrailRibbon(ctx, progress, { score, player })!;
    expect(timer.y).toBeGreaterThanOrEqual(TRAIL_RIBBON.y + TRAIL_RIBBON.height);
    expect(timer.x + timer.width <= x - 24 || timer.x >= x + 24).toBe(true);
    const notice = noticeRect(150, player, timer);
    expect(notice.y).toBeGreaterThanOrEqual(BAG_PLAQUE.y + BAG_PLAQUE.height);
    expect(notice.x + notice.width <= x - 24 || notice.x >= x + 24).toBe(true);
    expect(notice.y >= timer.y + timer.height || notice.x + notice.width <= timer.x
      || notice.x >= timer.x + timer.width).toBe(true);
  }
});
