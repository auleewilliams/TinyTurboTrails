import { expect, it, vi } from 'vitest';
import { AdventureScene } from '../src/game/adventure-scene';
import { advanceMapMarker, MAP_POINTS, TrailSession } from '../src/game/overworld';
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

it.each(LEVELS.map((level, index) => ({ level, index })))('resets every run domain for Replay and Next trail from $level.name', ({ level, index }) => {
  for (const action of ['Replay', ...(index < LEVELS.length - 1 ? ['Next trail'] : [])]) {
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
  expect(scene.educationOverlay.open).toBe(false);
  expect(scene.menuTargets.some(target => target.label === 'Next trail')).toBe(index < LEVELS.length - 1);
  expect(scene.educationOverlay.open).toBe(false);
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

it('restarts the selected timed trail from the beginning while retaining letters and session bests', () => {
  const scene = make(), level = LEVELS[0];
  scene.startSelected('Race');
  const live = scene as unknown as Live;
  const letter = scene.education.pickups[0];
  scene.education.collect(letter.id);
  scene.education.place(letter.id, 0);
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
  expect(scene.education.hasLetter(letter.id)).toBe(true);
  expect(scene.education.wordProgress).toBe('H _ _ _');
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
  scene.activateFinish('Replay');
  expect(live.run).toEqual(createRun(LEVELS[0]));
  live.player.x = LEVELS[0].finish.x;
  scene.update(1 / 60, neutral);
  expect(scene.educationOverlay.open).toBe(false);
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
  expect(scene.educationOverlay.open).toBe(false);
  const trail = scene.selectedLevelName;
  scene.update(1 / 60, neutral);
  // As before #210, confirm Replay: it sits left of the default Next trail.
  scene.update(1 / 60, { ...neutral, horizontal: -1 }); scene.update(1 / 60, neutral);
  expect(scene.menuTargets.find(target => target.selected)?.label).toBe('Replay');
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
    expect(scene.menuTargets[0].label).toBe(`Return to ${screen}`);
    scene.handleMenuInput({ ...neutral, stickersPressed: true });
    expect(scene.screenState).toBe(screen);
    if (screen === 'title') scene.confirmSelection();
  }
  scene.update(1 / 60, { ...neutral, vertical: 1 });
  expect(scene.playMode).toBe('Race');
  const up = { ...neutral, vertical: -1, activityPressed: true };
  scene.handleMenuInput(up); scene.update(1 / 60, up);
  expect(scene.educationOverlay.open).toBe(false);
  expect(scene.playMode).toBe('Explore');
});

it('can turn around in transit and skips travel with reduced motion', () => {
  const midway = advanceMapMarker(1, 4, 0.1, false);
  expect(midway).toBeGreaterThan(1);
  expect(midway).toBeLessThan(4);
  expect(advanceMapMarker(midway, 0, 0.1, false)).toBeLessThan(midway);
  expect(advanceMapMarker(midway, 5, 0.01, true)).toBe(5);
});
