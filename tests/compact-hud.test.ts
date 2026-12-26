import { expect, it } from 'vitest';
import { drawCollectionBag, drawGameplayHud, HudPresentation, HUD_COLORS, areaName } from '../src/game/hud';
import { EducationSession } from '../src/game/education';
import { createRun } from '../src/game/interactions';
import { LEVELS } from '../src/world/levels';
import { SimulationClock } from '../src/core/clock';
import { AdventureScene } from '../src/game/adventure-scene';
import { SilentAudio } from '../src/core/audio';
import type { Player } from '../src/game/movement';

const neutral = { horizontal: 0, jumpPressed: false, jumpHeld: false, pausePressed: false, mutePressed: false };
function drawing() {
  const fills: { rect: number[]; color: string }[] = [], texts: string[] = [];
  const ctx = { save() {}, restore() {}, fillStyle: '', fillRect(this: { fillStyle: string }, ...rect: number[]) { fills.push({ rect, color: this.fillStyle }); },
    fillText(text: string) { texts.push(text); }, measureText(text: string) { return { width: text.length * 6 }; } } as unknown as CanvasRenderingContext2D;
  return { ctx, fills, texts };
}

it('shows the two Ls of HILL in their own positions even when collected out of order', () => {
  const session = new EducationSession();
  session.selectTrail('plains');
  const letters = () => {
    const { ctx } = drawing();
    const glyphs: { text: string; x: number }[] = [];
    ctx.fillText = (text, x) => { glyphs.push({ text, x }); };
    drawCollectionBag(ctx, session);
    return glyphs;
  };
  expect(letters()).toEqual([]);
  const [h, i, firstL, lastL] = session.pickups;
  session.collect(lastL.id);
  const [last] = letters();
  expect(last.text).toBe('L');
  session.collect(firstL.id); session.collect(h.id); session.collect(i.id);
  const all = letters();
  expect(all.map(glyph => glyph.text).join('')).toBe('HILL');
  expect(all[2].x).toBeLessThan(last.x);
  expect(all[3]).toEqual(last);
  session.place(h.id, 0);
  expect(letters()).toEqual(all);
});

it('freezes learned HUD state through pause, word activity and results; replay resets it', () => {
  const level = LEVELS[0];
  const scene = new AdventureScene({} as never, {} as never, Object.fromEntries(LEVELS.map(level => [level.atlas, {} as never])), new SilentAudio(), level);
  scene.startSelected();
  const live = scene as unknown as { hud: HudPresentation; player: Player };
  scene.update(1 / 60, { ...neutral, horizontal: 1, jumpPressed: true });
  for (let i = 0; i < 130; i++) scene.update(1 / 60, neutral);
  expect(live.hud.hint).toBe('');
  const before = JSON.stringify(live.hud);
  const clock = new SimulationClock(); clock.setPaused(true);
  clock.advance(50_000, dt => scene.update(dt, neutral));
  expect(JSON.stringify(live.hud)).toBe(before);
  live.player.x = level.finish.x; scene.update(1 / 60, neutral);
  expect(scene.screenState).toBe('finish');
  const atFinish = JSON.stringify(live.hud);
  scene.update(50, neutral);
  expect(JSON.stringify(live.hud)).toBe(atFinish);
  scene.menuTargets.find(target => target.label === 'Build your word')!.action();
  scene.update(50, neutral);
  expect(JSON.stringify(live.hud)).toBe(atFinish);
  scene.menuTargets.find(target => target.label === 'Leave activity')!.action();
  scene.activateFinish('Replay');
  expect(live.hud).toEqual(new HudPresentation());
});

it('shows collected gems, remaining hearts, and the latest damage flash', () => {
  const run = createRun(LEVELS[0]);
  run.collectedGems = new Set(LEVELS[0].entities.filter(item => item.kind === 'gem').slice(0, 12).map(item => item.id));
  run.health = 1; run.healthFlashPip = 1; run.healthFlashSeconds = 1;
  const { ctx, texts, fills } = drawing();
  drawGameplayHud(ctx, run);
  expect(texts).toContain('12');
  expect(fills.map(fill => fill.color)).toEqual(expect.arrayContaining([HUD_COLORS.full, HUD_COLORS.empty, HUD_COLORS.hit]));
});

it('uses authored Cove sections for the opening map/HUD label instead of retired checkpoint labels',()=>{
  const level=LEVELS.find(l=>l.id==='cove')!;
  expect(areaName(level,0)).toBe('Beach dunes');
  expect(areaName(level,3)).toBe('Sheltered bay');
});
