import { expect, it } from 'vitest';
import { drawGameplayHud, HudPresentation, HUD_COLORS, areaName } from '../src/game/hud';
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

it('freezes learned HUD state through pause and results until replay', () => {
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
  scene.activateFinish('Again');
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
