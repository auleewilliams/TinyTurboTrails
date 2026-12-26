import { expect, it } from 'vitest';
import { fitGameViewport, fitViewport } from '../src/core/viewport';

it('uses the full height of a widescreen window with the controls inside the game', () => {
  const size = fitGameViewport(1280, 720, { top: 0, right: 0, bottom: 0, left: 0 });
  expect(size.height).toBe(720);
  expect(size.width / size.height).toBeCloseTo(426 / 240);
  expect(size.left).toBeCloseTo((1280 - size.width) / 2);
  expect(size.top).toBe(0);
});

it('centres the largest uniform camera inside asymmetric safe areas', () => {
  const insets = { top: 12, right: 20, bottom: 20, left: 28 };
  const size = fitGameViewport(1024, 1366, insets);
  const maximum = fitViewport(1024 - insets.left - insets.right, 1366 - insets.top - insets.bottom);
  expect(size.width).toBeCloseTo(maximum.width);
  expect(size.height).toBeCloseTo(maximum.height);
  expect(size.left).toBeCloseTo(insets.left);
  expect(size.top - insets.top).toBeCloseTo(1366 - insets.bottom - size.height - size.top);
});

it('preserves the full picture at fractional desktop and phone scales', () => {
  expect(fitViewport(1366, 768)).toEqual({ width: 1363.2, height: 768 });
  const size = fitViewport(320, 240);
  expect(size.width).toBe(320);
  expect(size.width / size.height).toBeCloseTo(426 / 240);
});
