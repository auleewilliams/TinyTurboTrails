import { expect, it } from 'vitest';
import { BrowserInput } from '../src/core/input';
import { SceneHost } from '../src/core/scene';
import { GameSimulation } from '../src/game/game-simulation';
import { AdventureScene } from '../src/game/adventure-scene';
import { SilentAudio } from '../src/core/audio';
import { LEVELS, TREETOP_TIMBERS } from '../src/world/levels';
import type { Player } from '../src/game/movement';
import type { RunState } from '../src/game/interactions';

function setup() {
  const scene = new AdventureScene({} as never, {} as never,
    Object.fromEntries(LEVELS.map(level => [level.atlas, {} as never])), new SilentAudio(), TREETOP_TIMBERS);
  const host = new SceneHost(() => {});
  host.change(scene);
  scene.confirmSelection();
  const device = Object.assign(new EventTarget(), { navigator: { getGamepads: () => [] } });
  const input = new BrowserInput(device as unknown as Window, () => {});
  const simulation = new GameSimulation(host, input);
  const key = (code: string, type = 'keydown') => device.dispatchEvent(Object.assign(new Event(type), { code, repeat: false }));
  const frame = (now: number) => {
    if (simulation.syncOverlays(false)) simulation.setPaused(scene.educationOverlay.open);
    simulation.advance(now, input.poll(), () => {});
  };
  return { scene, frame, key, simulation };
}

it('retains a brief map confirmation until a simulation step even while touch controls are hidden', () => {
  const { scene, frame, key } = setup();
  frame(0);
  key('Space'); frame(1);
  key('Space', 'keyup'); frame(2);
  expect(scene.screenState).toBe('map');
  frame(17);
  expect(scene.screenState).toBe('playing');
});

it('keeps a held selection out of gameplay, including catch-up steps on the first frame', () => {
  const { scene, frame, key } = setup();
  frame(0);
  key('ArrowRight'); key('Space');
  frame(100);
  expect(scene.screenState).toBe('playing');
  expect(scene.playerVelocityX).toBe(0);
  frame(200);
  expect(scene.playerVelocityX).toBe(0);
  key('ArrowRight', 'keyup'); key('ArrowRight');
  frame(220);
  expect(scene.playerVelocityX).toBeGreaterThan(0);
});

it('keeps a new movement press made after clicking Explore but before the next frame', () => {
  const { scene, frame, key, simulation } = setup();
  frame(0);
  key('ArrowLeft');
  scene.menuTargets.find(target => target.label === 'Explore')!.action();
  simulation.syncRun();
  key('ArrowRight');
  frame(20);
  expect(scene.playerVelocityX).toBeGreaterThan(0);
});

it('discards clock debt when a finish activity opens and closes between rendered frames', () => {
  const { scene, frame } = setup();
  scene.startSelected();
  const live = scene as unknown as { player: Player; run: RunState };
  live.player.x = TREETOP_TIMBERS.finish.x; live.player.y = TREETOP_TIMBERS.finish.y - 34;
  frame(0); frame(17);
  expect(scene.screenState).toBe('finish');
  const run = live.run, before = run.seconds;
  scene.menuTargets.find(target => target.label === 'Build your word')!.action();
  expect(scene.educationOverlay.open).toBe(true);
  scene.menuTargets.find(target => target.label === 'Find more letters')!.action();
  frame(60_017);
  expect(live.run).toBe(run);
  expect(run.seconds).toBe(before);
  frame(60_027);
  expect(run.seconds).toBe(before);
  frame(60_037);
  expect(run.seconds - before).toBeCloseTo(1 / 60);
});
