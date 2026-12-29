import { expect, it, vi } from 'vitest';
import { AdventureScene } from '../src/game/adventure-scene';
import { GameSimulation } from '../src/game/game-simulation';
import { ScoreSession } from '../src/game/score-session';
import { BrowserInput } from '../src/core/input';
import { SceneHost } from '../src/core/scene';
import { MapBus } from '../src/game/bus-route';
import { MAP_POINTS, TrailSession } from '../src/game/overworld';
import { LEVELS } from '../src/world/levels';
import { createPlayer, type Player } from '../src/game/movement';
import { createRun, type RunState } from '../src/game/interactions';
import { platformBodiesAt } from '../src/game/platforms';
import type { Camera } from '../src/world/camera';
import type { Feedback } from '../src/game/feedback';

const neutral = { horizontal: 0, jumpHeld: false, jumpPressed: false, pausePressed: false, mutePressed: false };
const audio = { unlock: async () => {}, setMuted() {}, setSuspended() {}, startMusic() {}, play() {}, stop() {}, dispose() {} };
const worlds = Object.fromEntries(LEVELS.map(level => [level.atlas, {} as never]));
const make = (index = 0) => new AdventureScene({} as HTMLImageElement, {} as never, worlds, audio, LEVELS[index]);
function withBus() {
  const scores = new ScoreSession();
  const begin = vi.spyOn(scores, 'begin').mockImplementation(() => {});
  const sound = { ...audio, startMusic: vi.fn(), syncBusRide: vi.fn() };
  const art = { bus: {} as HTMLImageElement, roads: {} as HTMLImageElement };
  const scene = new AdventureScene({} as HTMLImageElement, {} as never, worlds, sound, LEVELS[0],
    undefined, undefined, undefined, undefined, scores, undefined, art);
  const press = (label: string) => scene.menuTargets.find(target => target.label === label)!.action();
  return { scene, press, begin, sound };
}
type Live = { player: Player; run: RunState; camera: Camera; platforms: ReturnType<typeof platformBodiesAt>; feedback: Feedback; elapsed: number };
const startCamera = (id: string) => id === 'timbers' ? { x: 0, y: 940 }
  : id === 'quarry' ? { x: 50, y: 2 } : id === 'sunset' ? { x: 0, y: 422 } : id === 'frost' ? { x: 0, y: 362 } : id === 'cove' ? { x: 0, y: 222 } : { x: 0, y: 0 };

it.each(LEVELS.map((level, index) => ({ level, index })))('abandons $level.name cleanly while keeping completed session results', ({ level, index }) => {
  const scene = make(index); scene.startSelected();
  const stop = vi.spyOn(audio, 'stop'); stop.mockClear();
  scene.session.mark(LEVELS[0], 2, 1);
  const results = new Map(scene.session.results);
  const live = scene as unknown as Live;
  live.run.health = 1; live.run.checkpointId = level.checkpoints[0].id;
  live.run.collectedGems.add(level.entities.find(entity => entity.kind === 'gem')!.id);
  live.run.collectedSpecials.add('unfinished-star');
  live.run.seconds = 20; live.feedback.add('gem', 20, 30); live.player.x += 150;
  scene.returnToTrails();
  expect(stop).toHaveBeenCalledOnce(); stop.mockRestore();
  expect(scene.screenState).toBe('map');
  expect(scene.selectedLevelName).toBe(level.name);
  expect(scene.session.results).toEqual(results);
  expect(live.player).toEqual(createPlayer(level.start.x, level, level.start.y));
  expect(live.run).toEqual(createRun(level));
  expect(live.feedback.effects).toEqual([]);
  expect(live.platforms).toEqual(platformBodiesAt(level.platforms, 0));
  expect(live.camera.position).toEqual(startCamera(level.id));
  expect(live.elapsed).toBe(0);
  scene.update(1 / 60, { ...neutral, jumpPressed: true });
  expect(scene.screenState).toBe('playing');
  expect(live.run).toEqual(createRun(level));
});

it.each(LEVELS.map((level, index) => ({ level, index })))('resets every run domain for Again and Next trail from $level.name', ({ level, index }) => {
  for (const action of ['Again', ...(index < LEVELS.length - 1 ? ['Next trail'] : [])]) {
    const scene = make(index); scene.startSelected();
    const live = scene as unknown as Live;
    live.run.health = 1; live.run.checkpointId = level.checkpoints[0].id;
    live.run.collectedGems.add(level.entities.find(e => e.kind === 'gem')!.id);
    live.run.seconds = 20; live.feedback.add('gem', 20, 30);
    live.player.x = level.finish.x; live.player.y = level.finish.y - 34;
    scene.update(1 / 60, neutral);
    expect(scene.screenState).toBe('finish');
    const result = { gems: live.run.collectedGems.size, stars: live.run.collectedSpecials.size };
    expect(result.gems).toBeGreaterThanOrEqual(1);
    scene.activateFinish(action);
    const next = LEVELS[index + (action === 'Next trail' ? 1 : 0)];
    expect(scene.screenState).toBe('playing');
    expect(live.player).toEqual(createPlayer(next.start.x, next, next.start.y));
    expect(live.run).toEqual(createRun(next));
    expect(live.camera.position).toEqual(startCamera(next.id));
    expect(live.platforms).toEqual(platformBodiesAt(next.platforms, 0));
    expect(live.feedback.effects).toEqual([]);
    expect(live.elapsed).toBe(0);
    expect(scene.session.results).toEqual(new Map([[level.id, result]]));
  }
});

it.each(LEVELS.map((level, index) => ({ level, index })))('returns to $level.name with only cosmetic completion retained', ({ level, index }) => {
  const scene = make(index); scene.startSelected();
  (scene as unknown as Live).player.x = level.finish.x; (scene as unknown as Live).player.y = level.finish.y - 34;
  scene.update(1 / 60, neutral);
  const live = scene as unknown as Live;
  const result = { gems: live.run.collectedGems.size, stars: live.run.collectedSpecials.size };
  expect(scene.menuTargets.some(target => target.label === 'Next trail')).toBe(index < LEVELS.length - 1);
  scene.activateFinish('Map');
  expect(scene.screenState).toBe('map');
  expect(scene.selectedLevelName).toBe(level.name);
  scene.update(1 / 60, { ...neutral, jumpHeld: true, jumpPressed: true });
  expect(scene.screenState).toBe('map');
  scene.update(1 / 60, neutral);
  scene.update(1 / 60, { ...neutral, horizontal: 1 });
  expect(scene.selectedLevelName).toBe(LEVELS[Math.min(index + 1, LEVELS.length - 1)].name);
  expect(scene.session.results.get(level.id)).toEqual(result);
  expect(make(index).session.results.size).toBe(0);
});

it('restarts the selected timed trail from the beginning while retaining stickers and session bests', () => {
  const scene = make(), level = LEVELS[0];
  scene.startSelected('Race');
  const live = scene as unknown as Live;
  scene.session.mark(level, 2, 1);
  live.run.health = 1; live.run.checkpointId = level.checkpoints[0].id;
  live.run.collectedGems.add(level.entities.find(item => item.kind === 'gem')!.id);
  live.run.collectedSpecials.add(level.entities.find(item => item.kind === 'special')!.id);
  live.run.seconds = 30; live.player.x += 100;
  expect(scene.competitiveScore?.total).toBeGreaterThan(0);
  scene.restartTrail();
  expect(scene.screenState).toBe('playing');
  expect(scene.selectedLevelName).toBe(level.name);
  expect(live.run).toEqual(createRun(level));
  expect(live.player).toEqual(createPlayer(level.start.x, level, level.start.y));
  expect(scene.competitiveScore).toMatchObject({ elapsedTenths: 0, total: 0, finished: false });
  expect(scene.session.results.get(level.id)).toEqual({ gems: 2, stars: 1 });
});

it('retains each collectible best independently when replay results are worse', () => {
  const session = new TrailSession();
  session.mark(LEVELS[0], 12, 2);
  session.mark(LEVELS[0], 9, 3);
  session.mark(LEVELS[0], 1, 0);
  session.mark(LEVELS[1], 5, 1);
  expect(session.results.get(LEVELS[0].id)).toEqual({ gems: 12, stars: 3 });
  expect(session.results.get(LEVELS[1].id)).toEqual({ gems: 5, stars: 1 });
  expect(session.results.has(LEVELS[2].id)).toBe(false);
  expect(new TrailSession().results.size).toBe(0);
});

it('records a finished run and preserves it through a worse replay and a new trail', () => {
  const scene = make(); scene.startSelected();
  const live = scene as unknown as Live;
  live.run.collectedGems.add('gem-001'); live.run.collectedGems.add('gem-002');
  live.run.collectedSpecials.add('star-001');
  live.player.x = LEVELS[0].finish.x;
  scene.update(1 / 60, neutral);
  expect(scene.session.results.get(LEVELS[0].id)).toEqual({ gems: 2, stars: 1 });
  scene.activateFinish('Again');
  expect(live.run).toEqual(createRun(LEVELS[0]));
  live.player.x = LEVELS[0].finish.x;
  scene.update(1 / 60, neutral);
  scene.activateFinish('Map');
  expect(scene.session.results.get(LEVELS[0].id)).toEqual({ gems: 2, stars: 1 });
  expect(scene.menuTargets[0].description).toContain(`Session best: 2 of ${live.run.gemTotal} gems, 1 of 3 stars`);
  scene.selectDestination(1); scene.startSelected();
  expect(live.run).toEqual(createRun(LEVELS[1]));
  expect(scene.session.results.get(LEVELS[0].id)).toEqual({ gems: 2, stars: 1 });
});

function overlaps(a: { x: number; y: number; width: number; height: number }, b: typeof a): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

it('requires neutral input after finishing and never advances gameplay on the map', () => {
  const scene = make();
  const live = scene as unknown as Live;
  scene.confirmSelection();
  for (let frame = 0; frame < 100; frame++) scene.update(1 / 60, { ...neutral, horizontal: 1 });
  expect(live.run.seconds).toBe(0);
  scene.startSelected(); live.player.x = LEVELS[1].finish.x; live.player.y = LEVELS[1].finish.y - 34;
  scene.update(1 / 60, { ...neutral, jumpHeld: true, horizontal: 1 });
  for (let frame = 0; frame < 20; frame++) scene.update(1 / 60, { ...neutral, jumpHeld: true, horizontal: 1 });
  expect(scene.screenState).toBe('finish');
  const trail = scene.selectedLevelName;
  scene.update(1 / 60, neutral);
  // Again is below the default action.
  scene.update(1 / 60, { ...neutral, vertical: 1 }); scene.update(1 / 60, neutral);
  expect(scene.menuTargets.find(target => target.selected)?.label).toBe('Again');
  scene.update(1 / 60, { ...neutral, jumpPressed: true });
  expect(scene.screenState).toBe('playing');
  expect(scene.selectedLevelName).toBe(trail);
});

it('steps along one left-to-right path, including the two endpoints, with no wraparound', () => {
  const scene = make();
  scene.confirmSelection();
  const move = (horizontal: number) => {
    scene.update(1 / 60, { ...neutral, source: 'controller', horizontal });
    scene.update(1 / 60, neutral);
  };
  expect(MAP_POINTS).toHaveLength(LEVELS.length);
  for (let index = 0; index < LEVELS.length; index++) {
    if (index) expect(MAP_POINTS[index][0]).toBeGreaterThan(MAP_POINTS[index - 1][0]);
    expect(scene.selectedLevelName).toBe(LEVELS[index].name);
    move(1);
  }
  for (let index = LEVELS.length - 1; index >= 0; index--) {
    expect(scene.selectedLevelName).toBe(LEVELS[index].name);
    move(-1);
  }
  expect(scene.selectedLevelName).toBe(LEVELS[0].name);
});

it('keeps each stone inside its own native button and clear of the other map actions', () => {
  const scene = make();
  scene.confirmSelection();
  scene.moveSelection(0, 1);
  const targets = scene.menuTargets;
  for (const [i, a] of targets.entries()) {
    expect(a.x).toBeGreaterThanOrEqual(0); expect(a.y).toBeGreaterThanOrEqual(0);
    expect(a.x + a.width).toBeLessThanOrEqual(426); expect(a.y + a.height).toBeLessThan(240);
    for (const b of targets.slice(i + 1)) expect(overlaps(a, b)).toBe(false);
    if (!LEVELS[i]) continue;
    const [x, y] = MAP_POINTS[i];
    expect(a.label).toBe(LEVELS[i].name);
    expect(a.x).toBeLessThan(x); expect(a.x + a.width).toBeGreaterThan(x);
    expect(a.y).toBeLessThan(y); expect(a.y + a.height).toBeGreaterThan(y);
  }
});

it('selects a place without starting, previews either mode, then starts the chosen mode directly', () => {
  const scene = make();
  const press = (label: string) => scene.menuTargets.find(target => target.label === label)!.action();
  press('Play');
  press(LEVELS[2].name);
  expect(scene.screenState).toBe('map');
  expect(scene.selectedLevelName).toBe(LEVELS[2].name);
  press('Show Race details');
  expect(scene.menuTargets.some(target => target.label === 'Top 10')).toBe(true);
  expect(scene.competitiveScore).toBeUndefined();
  press('Explore');
  expect(scene.screenState).toBe('playing');
  expect(scene.competitiveScore).toBeUndefined();
  scene.returnToTrails();
  press('Race');
  expect(scene.competitiveScore?.total).toBe(0);
  scene.returnToTrails();
  expect(scene.playMode).toBe('Race');
  expect(scene.selectedLevelName).toBe(LEVELS[2].name);
  scene.moveSelection(0, -1);
  expect(scene.playMode).toBe('Explore');
});

it('keeps D-pad Up available for Explore and returns from Stickers to its opener', () => {
  const scene = make();
  for (const screen of ['title', 'map']) {
    scene.handleMenuInput({ ...neutral, stickersPressed: true });
    expect(scene.menuTargets.find(target => target.label === 'Back')?.description).toBe(`Return to ${screen}`);
    scene.handleMenuInput({ ...neutral, stickersPressed: true });
    expect(scene.screenState).toBe(screen);
    if (screen === 'title') scene.confirmSelection();
  }
  scene.update(1 / 60, { ...neutral, vertical: 1 });
  expect(scene.playMode).toBe('Race');
  const up = { ...neutral, vertical: -1, activityPressed: true };
  scene.handleMenuInput(up); scene.update(1 / 60, up);
  expect(scene.playMode).toBe('Explore');
});

it('can turn around in transit and skips travel with reduced motion', () => {
  const bus = new MapBus(1);
  bus.advance(4, 0.1, false);
  const midway = bus.position;
  expect(midway).toBeGreaterThan(1);
  expect(midway).toBeLessThan(4);
  bus.advance(0, 0.1, false);
  expect(bus.position).toBeLessThan(midway);
  expect(bus.facing).toBe(-1);
  bus.advance(5, 0.01, true);
  expect(bus.position).toBe(5);
  expect(bus.facing).toBe(1);
});

it('counts five active seconds on the bus and only then starts the Race, including after a long frame', () => {
  const { scene, press, begin, sound } = withBus();
  const host = new SceneHost(() => {});
  host.change(scene);
  const device = Object.assign(new EventTarget(), { navigator: { getGamepads: () => [] } });
  const input = new BrowserInput(device as unknown as Window, () => {});
  const simulation = new GameSimulation(host, input);
  const frame = (ms: number) => simulation.advance(ms, input.poll(), () => {});
  press('Play');
  press(LEVELS[1].name);
  press('Race');
  const start = [scene.playerX, scene.playerY];
  frame(0);
  device.dispatchEvent(Object.assign(new Event('keydown'), { code: 'ArrowRight' }));
  frame(1500);
  simulation.setPaused(true);
  frame(8000);
  simulation.setPaused(false);
  frame(10_000);
  frame(13_499);
  expect(scene.menuTargets.map(target => target.label)).toEqual(['Skip']);
  expect([scene.playerX, scene.playerY]).toEqual(start);
  expect(scene.competitiveScore).toBeUndefined();
  expect(begin).not.toHaveBeenCalled();
  expect(sound.startMusic).not.toHaveBeenCalled();
  expect(sound.syncBusRide.mock.lastCall?.[0]).toBeCloseTo(4.999, 6);
  frame(13_500);
  expect(scene.screenState).toBe('playing');
  expect(scene.competitiveScore).toMatchObject({ elapsedTenths: 0, total: 0 });
  expect(begin).toHaveBeenCalledExactlyOnceWith(LEVELS[1]);
  expect(sound.startMusic).toHaveBeenCalledExactlyOnceWith('quarry');
  frame(13_600);
  expect(scene.playerVelocityX).toBe(0);
  expect(scene.competitiveScore?.elapsedTenths).toBe(1);
  input.dispose();
});

it('starts the previous Race ghost at the trail entrance after a return ride from the sticker book', () => {
  const { scene, press, begin } = withBus();
  press('Play');
  press('Race');
  scene.update(5, neutral);
  const start = { x: scene.playerX, y: scene.playerY };
  for (let i = 0; i < 12; i++) scene.update(1 / 60, { ...neutral, horizontal: 1 });
  const ahead = scene.playerX;
  expect(ahead).toBeGreaterThan(start.x);
  (scene as unknown as Live).player.x = LEVELS[0].finish.x;
  scene.update(1 / 60, neutral);
  press('Map');
  scene.ghostEnabled = true;
  press('Stickers');
  press('Play this trail');
  scene.update(3, neutral);
  expect(scene.ghostPose).toBeUndefined();
  expect(begin).toHaveBeenCalledOnce();
  press('Skip');
  expect(scene.ghostPose).toMatchObject({ ...start, animationSeconds: 0 });
  expect(begin).toHaveBeenCalledTimes(2);
  for (let i = 0; i < 12; i++) scene.update(1 / 60, neutral);
  expect(scene.playerX).toBe(start.x);
  expect(scene.ghostPose?.x).toBeCloseTo(ahead);
});

it('travels from the book and Next trail, with instant retries and no repeated start from a stale Skip', () => {
  const { scene, press, begin, sound } = withBus();
  press('Stickers');
  press('Play this trail');
  const skip = scene.menuTargets.find(target => target.label === 'Skip')!;
  skip.action(); skip.action();
  expect(scene.screenState).toBe('playing');
  expect(sound.startMusic).toHaveBeenCalledOnce();
  scene.restartTrail();
  expect(scene.screenState).toBe('playing');
  for (const action of ['Again', 'Next trail']) {
    const { player } = scene as unknown as Live;
    player.x = LEVELS[0].finish.x;
    scene.update(1 / 60, neutral);
    press(action);
    expect(scene.screenState).toBe(action === 'Again' ? 'playing' : 'travelling');
  }
  expect(scene.selectedLevelName).toBe(LEVELS[1].name);
  scene.update(1 / 60, { ...neutral, jumpHeld: true });
  expect(scene.screenState).toBe('travelling');
  scene.update(1 / 60, { ...neutral, jumpPressed: true });
  expect(scene.screenState).toBe('playing');
  expect(begin).not.toHaveBeenCalled();
  scene.returnToTrails();
  expect(scene.screenState).toBe('map');
});
