import manifest from '../public/assets/henry/manifest.json';
import { expect, it } from 'vitest';
import { INTERFACE_PIECES, type InterfaceKit, type InterfacePiece } from '../src/art/interface-kit';
import { drawResults, finishChoices } from '../src/game/reward-result';
import { PauseMenu, drawFocusPause, drawShortcut, shortcutBounds } from '../src/game/pause-menu';
import { StickerBook } from '../src/game/sticker-book';
import { HUD_PLAQUES, TRAIL_RIBBON, drawGameplayHud, HudPresentation } from '../src/game/hud';
import { OVERWORLD_LAYOUT, drawOverworld, TrailSession } from '../src/game/overworld';
import { createRun } from '../src/game/interactions';
import { calculateScore } from '../src/game/scoring';
import { LEVELS } from '../src/world/levels';

const kit = Object.fromEntries(Object.keys(INTERFACE_PIECES).map(name => [name, { piece: name }])) as unknown as InterfaceKit;
interface Draw { piece: InterfacePiece; rect: number[] }

/** Records kit draws (by piece and destination) and live text separately. */
export function recordingContext() {
  const draws: Draw[] = [], text: { text: string; x: number; y: number; fill: unknown; font: string }[] = [], fills: number[][] = [];
  const state: Record<string, unknown> = { fillStyle: '#000', font: '10px monospace', globalAlpha: 1 };
  const stack: Record<string, unknown>[] = [];
  const ctx = new Proxy(state, {
    get: (target, key) => {
      if (key === 'save') return () => stack.push({ ...target });
      if (key === 'restore') return () => Object.assign(target, stack.pop());
      if (key === 'drawImage') return (image: { piece?: InterfacePiece }, ...args: number[]) => {
        if (image.piece) draws.push({ piece: image.piece, rect: args.slice(4) });
      };
      if (key === 'fillText') return (value: string, x: number, y: number) => text.push({ text: value, x, y, fill: target.fillStyle, font: String(target.font) });
      if (key === 'fillRect') return (...rect: number[]) => fills.push(rect);
      if (key === 'measureText') return (value: string) => ({ width: value.length * 6 });
      return Reflect.get(target, key) ?? (() => {});
    },
    set: (target, key, value) => Reflect.set(target, key, value),
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, draws, text, fills };
}

/** Union bounds of the slice draws for one piece within a target rectangle. */
export function bounds(draws: Draw[], piece: InterfacePiece, within?: { x: number; y: number; width: number; height: number }) {
  const rects = draws.filter(draw => draw.piece === piece).map(({ rect: [x, y, w, h] }) => ({ x, y, w, h }))
    .filter(r => !within || (r.x >= within.x && r.y >= within.y && r.x + r.w <= within.x + within.width && r.y + r.h <= within.y + within.height));
  if (!rects.length) return undefined;
  const x = Math.min(...rects.map(r => r.x)), y = Math.min(...rects.map(r => r.y));
  return { x, y, width: Math.max(...rects.map(r => r.x + r.w)) - x, height: Math.max(...rects.map(r => r.y + r.h)) - y };
}

const rect = (target: { x: number; y: number; width: number; height: number }) => ({ x: target.x, y: target.y, width: target.width, height: target.height });
const inside = (inner: { x: number; y: number; width: number; height: number }, outer: typeof inner) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height;

it.each(['Paused', 'Settings', 'Map'])('aligns the %s panel and buttons with their hit targets', page => {
  const menu = new PauseMenu({
    resume() {}, restart() {}, leave() {}, toggleSound() {}, toggleRumble() {}, toggleTouch() {},
    soundEnabled: () => true, rumbleEnabled: () => true, touchEnabled: () => false,
    ghostEnabled: () => false, toggleGhost() {},
  });
  menu.open(true);
  if (page !== 'Paused') menu.targets.find(target => target.label === page)!.action();
  const { ctx, draws, text } = recordingContext();
  menu.draw(ctx, 'keyboard', kit);
  expect(bounds(draws, 'panel')).toEqual(menu.panel);
  for (const target of menu.targets) {
    expect(inside(target, menu.panel)).toBe(true);
    expect(bounds(draws, target.selected ? 'button-selected' : 'button', target)).toEqual(rect(target));
  }
  expect(text.map(line => line.text)).toContain(menu.title);
});

it('keeps focus loss separate from the interactive pause menu', () => {
  const { ctx, draws, text } = recordingContext();
  drawFocusPause(ctx, kit);
  expect(bounds(draws, 'panel')).toBeDefined();
  expect(bounds(draws, 'button-selected')).toBeUndefined();
  expect(text.map(line => line.text)).toEqual(['Paused', 'Return to the game to continue']);
});

it('keeps the selected primary action below the paper prize', () => {
  const level = LEVELS[0];
  const actions = finishChoices(false, false).map((target, i) => ({ ...target, selected: i === 0, action() {} }));
  const { ctx, draws, text } = recordingContext();
  const run = createRun(level);
  drawResults(ctx, { ui: kit, level, gems: {} as never, gemCount: 1, gemTotal: run.gemTotal,
    starCount: 0, starTotal: run.specialTotal, showAwardMessage: true, actions, source: 'keyboard' });
  const prize = bounds(draws, 'paper')!;
  expect(actions[0].y).toBeGreaterThan(prize.y + prize.height);
  expect(text.map(({ text }) => text)).toEqual(expect.arrayContaining(['Sticker earned!', `1 of ${run.gemTotal} gems`]));
  for (const action of actions) {
    expect(inside(action, bounds(draws, 'panel')!)).toBe(true);
    expect(bounds(draws, action.selected ? 'button-selected' : 'button', action)).toEqual(rect(action));
  }
});

it('keeps the Race award clear of the tally, buttons and wrapped leaderboard message', () => {
  const level = LEVELS[0], run = createRun(level);
  const actions = finishChoices(true, false).map((target, i) => ({ ...target, selected: i === 0, action() {} }));
  const { ctx, draws, text } = recordingContext();
  drawResults(ctx, { ui: kit, level, gems: {} as never, gemCount: 0, gemTotal: run.gemTotal,
    starCount: 0, starTotal: run.specialTotal, showAwardMessage: true, actions, source: 'controller',
    score: calculateScore(level.id, { gems: 0, stars: 0, slimes: 0, elapsedTenths: 432 }),
    status: '12,300 more points for the top 10' });
  const prize = bounds(draws, 'paper')!, panel = bounds(draws, 'panel')!, status = bounds(draws, 'plaque')!;
  expect(prize.x).toBeGreaterThan(panel.x + panel.width);
  expect(status.y).toBeGreaterThan(prize.y + prize.height);
  expect(inside(status, { x: 0, y: 0, width: 426, height: 240 })).toBe(true);
  const words = text.map(line => line.text).join(' ');
  const message = text.filter(line => line.x > status.x && line.y >= status.y);
  expect(message.map(line => line.text).join(' ')).toBe('12,300 more points for the top 10');
  for (const line of message) {
    expect(line.y - 10).toBeGreaterThan(status.y);
    expect(line.y).toBeLessThan(status.y + status.height);
  }
  expect(words).toContain('Sticker earned!');
  expect(words).toContain('Top 10');
});

it('puts the six sticker choices and both actions on opposite pages of the book', () => {
  const overlay = new StickerBook(new TrailSession(), Object.fromEntries(LEVELS.map(level => [level.atlas, {} as never])), undefined, kit);
  overlay.show('title', 0, () => {});
  const { ctx, draws } = recordingContext();
  overlay.draw(ctx);
  const [play, back, ...stickers] = overlay.targets;
  const paper = bounds(draws, 'paper')!;
  expect(stickers).toHaveLength(LEVELS.length);
  for (const target of stickers) {
    expect(inside(target, paper)).toBe(true);
    expect(target.x + target.width).toBeLessThan(play.x);
  }
  expect(bounds(draws, 'button-selected', play)).toEqual(rect(play));
  expect(bounds(draws, 'button', back)).toEqual(rect(back));
});

it.each([false, true])('keeps a single HUD row with room for Pause, stars present %s', stars => {
  const level = LEVELS[0], run = createRun(level);
  if (!stars) run.specialTotal = 0;
  const { ctx, draws } = recordingContext();
  drawGameplayHud(ctx, run, { progress: new HudPresentation().progress(level, level.start.x), ui: kit });
  drawShortcut(ctx, 'playing', kit);
  const pause = shortcutBounds('playing');
  const { health, stars: starPanel } = HUD_PLAQUES;
  const ribbon = { ...rect(TRAIL_RIBBON) };
  if (!stars) {
    ribbon.width += ribbon.x - starPanel.x;
    ribbon.x = starPanel.x;
  }
  const row = [health, ...(stars ? [starPanel] : []), ribbon, pause];
  for (const [index, item] of row.entries()) {
    expect(item.y).toBe(health.y);
    expect(item.height).toBe(health.height);
    expect(bounds(draws, item === pause ? 'button' : 'plaque', item)).toEqual(rect(item));
    if (index) expect(item.x).toBeGreaterThan(row[index - 1].x + row[index - 1].width);
  }
  expect(pause.x + pause.width).toBeLessThanOrEqual(426);
});

it('restores caller text alignment, ink, font and alpha after HUD rendering', () => {
  const { ctx } = recordingContext();
  ctx.textAlign = 'center'; ctx.fillStyle = '#abcdef'; ctx.font = '17px serif'; ctx.globalAlpha = 0.4;
  drawGameplayHud(ctx, createRun(LEVELS[0]), { hint: 'Jump', notice: 'Checkpoint reached!',
    progress: new HudPresentation().progress(LEVELS[0], 50), ui: kit });
  expect([ctx.textAlign, ctx.fillStyle, ctx.font, ctx.globalAlpha]).toEqual(['center', '#abcdef', '17px serif', 0.4]);
});

it('draws Explore as the default and keeps map shortcuts separate from the trail card', () => {
  const { ctx, draws, text } = recordingContext();
  const session = new TrailSession();
  session.mark(LEVELS[0], 2, 1);
  drawOverworld(ctx, { selected: 0, marker: 0, seconds: 0, reducedMotion: false, mode: 'Explore', source: 'keyboard',
    results: session.results, gems: {} as HTMLImageElement, henry: { manifest, atlas: {} as HTMLImageElement }, ui: kit });
  const { panel, modes, settings, stickers } = OVERWORLD_LAYOUT;
  expect(bounds(draws, 'plaque', panel)).toEqual(panel);
  expect(bounds(draws, 'button-selected')).toEqual(rect(modes[0]));
  expect(bounds(draws, 'button', stickers)).toEqual(stickers);
  expect(bounds(draws, 'button', settings)).toEqual(settings);
  expect(settings.x).toBeGreaterThan(stickers.x + stickers.width);
  const copy = text.filter(line => line.y > panel.y).map(line => line.text);
  expect(copy).toContain(`2/${createRun(LEVELS[0]).gemTotal}`);
  expect(copy).toContain('Plains');
  expect(copy).not.toContain('Top 10');
});
