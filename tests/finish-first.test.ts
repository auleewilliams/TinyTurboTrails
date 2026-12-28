import { expect, it, vi } from 'vitest';
import manifest from '../public/assets/henry/manifest.json';
import { AdventureScene } from '../src/game/adventure-scene';
import { ScoreSession, UNAVAILABLE } from '../src/game/score-session';
import { textContext } from './text-context';
import { TRAIL_WORDS, letterSupportY } from '../src/game/education';
import { DEFAULT_MOVEMENT, surfaceY, type Player } from '../src/game/movement';
import type { RunState } from '../src/game/interactions';
import { hasFixedSupport } from '../src/world/level';
import { FROST_RIDGE, LEVELS, SANDY_COVE } from '../src/world/levels';
import { COVE_LOWER } from './cove-pilot';
import { FROST_MISS_S } from './frost-pilot';
import { routePilot, walk } from './sunset-pilot';

const neutral = { horizontal: 0, jumpHeld: false, jumpPressed: false, pausePressed: false, mutePressed: false };
const audio = { unlock: async () => {}, setMuted() {}, setSuspended() {}, startMusic: vi.fn(), play: vi.fn(), stop() {}, dispose() {} };
const worlds = Object.fromEntries(LEVELS.map(level => [level.atlas, {} as never]));
type Live = { player: Player; run: RunState; celebration: { seconds: number } };
const last = LEVELS.length - 1;
const labelsFor = (index: number) => index < last ? ['Next trail', 'Again', 'Map', 'Build'] : ['Map', 'Again', 'Build'];

function finished(index: number, competitive = false) {
  const scene = new AdventureScene({} as never, { manifest, atlas: {} } as never, worlds, audio, LEVELS[index]);
  scene.startSelected(competitive ? 'Race' : 'Explore');
  const live = scene as unknown as Live;
  live.player.x = LEVELS[index].finish.x;
  live.player.y = LEVELS[index].finish.y - 34;
  scene.update(1 / 60, neutral);
  return { scene, live };
}
const labels = (scene: AdventureScene) => scene.menuTargets.map(target => target.label);
const selected = (scene: AdventureScene) => scene.menuTargets.find(target => target.selected)?.label;
const target = (scene: AdventureScene, label: string) => scene.menuTargets.find(candidate => candidate.label === label)!;

function finishText(scene: AdventureScene): string[] {
  const text: string[] = [];
  const ctx = textContext(value => text.push(value));
  (scene as unknown as { drawFinish(ctx: CanvasRenderingContext2D): void }).drawFinish(ctx);
  return text;
}

it('owns each sticker at the arch, even on a zero-point offline Race and an immediate exit', async () => {
  const network = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline'));
  try {
    const scores = new ScoreSession();
    const scene = new AdventureScene({} as never, { manifest, atlas: {} } as never, worlds, audio, LEVELS[0],
      undefined, undefined, undefined, undefined, scores);
    const live = scene as unknown as Live;
    const cross = (index: number) => {
      const { x, y } = LEVELS[index].finish;
      Object.assign(live.player, { x, y: y - DEFAULT_MOVEMENT.height });
      scene.update(1 / 60, neutral);
      expect(scene.screenState).toBe('finish');
    };
    scene.startSelected();
    live.run.checkpointId = LEVELS[0].checkpoints[0].id;
    scene.restartTrail();
    scene.returnToTrails();
    expect(target(scene, 'Stickers').description).toContain('0 of 6');
    scene.startSelected();
    cross(0);
    expect(scene.session.results.get('plains')).toEqual({ gems: 0, stars: 0 });
    scene.activateFinish('Map');
    expect(target(scene, 'Stickers').description).toContain('1 of 6');
    expect(network).not.toHaveBeenCalled();

    scene.startSelected('Race');
    cross(0);
    scene.activateFinish('Next trail');
    expect(scene.session.results.size).toBe(1);
    live.run.seconds = 300;
    cross(1);
    expect(scene.competitiveScore).toMatchObject({ finished: true, timeBonus: 0, total: 0 });
    expect(scene.session.results.get('quarry')).toEqual({ gems: 0, stars: 0 });
    await vi.waitFor(() => expect(scores.status).toBe(UNAVAILABLE));
    expect(network).toHaveBeenCalledTimes(2);
    expect(finishText(scene).join(' ')).toContain(UNAVAILABLE);
    scene.activateFinish('Map');
    target(scene, 'Stickers').action();
    expect(scene.educationOverlay.description).toContain('2/6 stickers');
    expect(target(scene, 'Plains').description).toContain('Sticker earned');
    expect(target(scene, 'Quarry Run').description).toContain('Sticker earned');
    expect(target(scene, 'Treetop Timbers').description).not.toContain('Sticker earned');
  } finally {
    network.mockRestore();
  }
});

it('locks the Race tally at the first finish but still lets Henry retrace for pickups', () => {
  const { scene, live } = finished(0, true);
  const first = scene.competitiveScore!;
  expect(first).toMatchObject({ finished: true, gems: 0, total: first.timeBonus });
  const tally = () => finishText(scene);
  const firstScreen = tally();
  expect(firstScreen).toEqual(expect.arrayContaining(['Score', first.total.toLocaleString('en-US'), 'Top 10', 'Word']));
  scene.activateFinish('Word');
  target(scene, 'Find more letters').action();
  const gem = LEVELS[0].entities.filter(entity => entity.kind === 'gem').at(-1)!;
  Object.assign(live.player, { x: gem.x, y: gem.y - 34 });
  for (let frame = 0; frame < 60; frame++) scene.update(1 / 60, neutral);
  expect(live.run.collectedGems.has(gem.id)).toBe(true);
  expect(live.run.seconds).toBeGreaterThan(1);
  expect(scene.competitiveScore).toEqual(first);
  live.player.x = LEVELS[0].finish.x;
  scene.update(1 / 60, neutral);
  expect(scene.screenState).toBe('finish');
  expect(scene.competitiveScore).toEqual(first);
  expect(tally()).toEqual(firstScreen);
  expect(scene.session.results.get(LEVELS[0].id)?.gems).toBeGreaterThan(0);
});

it('omits the star row on a Race trail without stars', () => {
  const { scene } = finished(last, true);
  const tally = finishText(scene).join(' ');
  expect(tally).toMatch(/Gems 0\/\d+ .*Slimes 0\/\d+ .*Time 0:00.0/);
  expect(tally).not.toContain('Stars');
  expect(labels(scene)).toEqual(['Map', 'Again', 'Top 10', 'Word']);
  scene.moveSelection(0, -1);
  expect(selected(scene)).toBe('Top 10');
  scene.moveSelection(1, 0);
  expect(selected(scene)).toBe('Word');
});

it('keeps the mode but clears points and time on replay, next trail and a new map start', () => {
  for (const action of ['Again', 'Next trail', 'Map']) {
    const { scene } = finished(0, true);
    scene.activateFinish(action);
    if (action === 'Map') {
      expect(scene.competitiveScore).toBeUndefined();
      expect(target(scene, 'Race').pressed).toBe(true);
      scene.startSelected();
    }
    scene.update(0, { ...neutral, vertical: -1 });
    expect(scene.competitiveScore).toMatchObject({ total: 0, elapsedTenths: 0, finished: false });
    scene.returnToTrails();
    target(scene, 'Explore').action();
    expect(scene.competitiveScore).toBeUndefined();
  }
});

it.each(LEVELS.map((level, index) => ({ level, index })))('$level.name shows the prize and results before any optional activity', ({ index }) => {
  const { scene } = finished(index);
  expect(scene.screenState).toBe('finish');
  expect(scene.educationOverlay.open).toBe(false);
  expect(labels(scene)).toEqual(labelsFor(index));
  expect(selected(scene)).toBe(index < last ? 'Next trail' : 'Map');
  // A long held press from the finishing run neither opens the activity nor navigates.
  scene.update(3, { ...neutral, jumpHeld: true, horizontal: 1 });
  expect(scene.educationOverlay.open).toBe(false);
  expect(scene.screenState).toBe('finish');
  expect(selected(scene)).toBe(index < last ? 'Next trail' : 'Map');
});

it.each(LEVELS.map((level, index) => ({ level, index })))('$level.name enters word building only deliberately and returns to default navigation', ({ index }) => {
  const { scene, live } = finished(index);
  const config = TRAIL_WORDS.find(word => word.id === LEVELS[index].id)!;
  scene.update(1 / 60, neutral);
  scene.update(1 / 60, { ...neutral, source: 'controller', vertical: -1 });
  expect(selected(scene)).toBe('Build');
  scene.update(1 / 60, { ...neutral, jumpPressed: true, jumpHeld: true });
  expect(scene.educationOverlay.open).toBe(true);
  expect(scene.educationOverlay.title).toBe(`Build ${config.word}`);
  expect(scene.screenState).toBe('finish');
  // Simulation and the celebration freeze while the activity is open.
  const frozen = JSON.stringify(live.run), celebration = live.celebration.seconds;
  scene.update(5, { ...neutral, horizontal: 1, jumpHeld: true });
  expect(JSON.stringify(live.run)).toBe(frozen);
  expect(live.celebration.seconds).toBe(celebration);
  target(scene, 'Later').action();
  expect(scene.educationOverlay.open).toBe(false);
  expect(labels(scene)).toEqual(labelsFor(index));
  expect(selected(scene)).toBe(index < last ? 'Next trail' : 'Map');
  // The press still held from leaving cannot activate the default action.
  scene.update(1 / 60, { ...neutral, jumpHeld: true, jumpPressed: true, horizontal: -1 });
  expect(scene.screenState).toBe('finish');
  expect(selected(scene)).toBe(index < last ? 'Next trail' : 'Map');
  scene.update(1 / 60, neutral);
  scene.update(1 / 60, { ...neutral, jumpPressed: true, jumpHeld: true });
  // Next trail starts the successor; the final trail's Map fallback returns to the map without wrapping.
  expect(scene.screenState).toBe(index < last ? 'playing' : 'map');
  expect(scene.selectedLevelName).toBe(index < last ? LEVELS[index + 1].name : LEVELS[index].name);
});

it('final trail defaults to Map, never wraps to a new progression and ignores Next trail', () => {
  const { scene } = finished(last);
  expect(labels(scene)).not.toContain('Next trail');
  scene.activateFinish('Next trail');
  expect(scene.screenState).toBe('finish');
  scene.update(1 / 60, neutral);
  scene.update(1 / 60, { ...neutral, jumpPressed: true, jumpHeld: true });
  expect(scene.screenState).toBe('map');
  expect(scene.selectedLevelName).toBe(LEVELS[last].name);
});

it('skipping the activity keeps completion, letters, repeated identities and rewards across Next trail, Map and Again', () => {
  const index = LEVELS.findIndex(level => level.id === 'timbers');
  const { scene, live } = finished(index);
  const config = TRAIL_WORDS.find(word => word.id === 'timbers')!;
  // Collected letters stay in the bag, untouched by finishing without the activity.
  scene.activateFinish('Again');
  for (const pickup of config.pickups) {
    Object.assign(live.player, { x: pickup.x, y: letterSupportY(pickup, LEVELS[index]) - 34, vx: 0, vy: 0, onGround: true });
    scene.update(1 / 60, neutral);
  }
  live.player.x = LEVELS[index].finish.x; live.player.y = LEVELS[index].finish.y - 34; scene.update(1 / 60, neutral);
  expect(scene.educationOverlay.open).toBe(false);
  const result = scene.session.results.get('timbers');
  expect(result).toBeDefined();
  scene.activateFinish('Next trail');
  expect(scene.screenState).toBe('playing');
  scene.returnToTrails(); scene.selectDestination(index); scene.startSelected();
  expect(scene.education.letterCount).toBe(4);
  expect(scene.education.pile.map(pickup => pickup.id).sort()).toEqual(config.pickups.map(pickup => pickup.id).sort());
  expect(scene.session.results.size).toBe(1);
  expect(scene.session.results.get('timbers')).toEqual(result);
  live.player.x = LEVELS[index].finish.x; live.player.y = LEVELS[index].finish.y - 34; scene.update(1 / 60, neutral);
  scene.activateFinish('Map');
  expect(scene.screenState).toBe('map');
  expect(scene.education.letterCount).toBe(4);
});

it.each([
  { level: FROST_RIDGE, route: FROST_MISS_S },
  { level: SANDY_COVE, route: COVE_LOWER },
])('$level.name finishes a long jump on landing and rearms after leaving the finish area', ({ level, route }) => {
  const { finish, maxX, retrace } = level;
  const { scene, player, tick, run } = routePilot(level, [1 / 60]);
  const completions = vi.spyOn(scene.session, 'mark');
  // Follow the incomplete route, replacing its final walk with a running jump.
  run(route.slice(0, -1));
  for (let frame = 0; frame < 60 && player.x < finish.x - 45; frame++) tick(1);
  tick(1, true, true);
  let crossedInAir = false;
  for (let frame = 0; frame < 60 && !player.onGround; frame++) {
    crossedInAir ||= player.x >= finish.x;
    expect(scene.session.results.size).toBe(0);
    expect(scene.screenState).toBe('playing');
    tick(1, false, true);
  }
  expect(crossedInAir).toBe(true);
  expect(player).toMatchObject({ x: maxX, y: finish.y - DEFAULT_MOVEMENT.height, onGround: true });
  expect(hasFixedSupport(level, { x: player.x, y: finish.y })).toBe(true);
  expect(scene.screenState).toBe('finish');
  for (let frame = 0; frame < 30; frame++) tick(1, false, true);
  expect(completions).toHaveBeenCalledOnce();
  expect(scene.session.results.has(level.id)).toBe(true);

  const gems = scene.gemTotal;
  const letters = scene.education.letterCount;
  expect(gems).toBeGreaterThan(0);
  expect(letters).toBeGreaterThan(0);
  scene.activateFinish('Build');
  target(scene, 'Find more letters').action();
  for (let frame = 0; frame < 60; frame++) tick();
  expect(player).toMatchObject({ x: retrace!.x, y: retrace!.y - DEFAULT_MOVEMENT.height, vx: 0, vy: 0, onGround: true });
  // Even the far edge stays playable until Henry goes back to explore.
  for (let frame = 0; frame < 90; frame++) tick(1);
  expect(player.x).toBe(maxX);
  expect(scene.screenState).toBe('playing');
  expect(scene.education.letterCount).toBe(letters);
  expect(completions).toHaveBeenCalledOnce();

  run([walk(finish.rearmLeftX! - 10)]);
  for (let frame = 0; frame < 120 && player.x < finish.x; frame++) tick(1);
  expect(player.x).toBeGreaterThanOrEqual(finish.x);
  expect(scene.screenState).toBe('finish');
  expect(scene.gemTotal).toBe(gems);
  expect(completions).toHaveBeenCalledTimes(2);
});

it('Find more letters retraces beside the same finish, and only Build reopens the word after collecting', () => {
  const index = LEVELS.findIndex(level => level.id === 'plains');
  const { scene, live } = finished(index);
  const config = TRAIL_WORDS.find(word => word.id === 'plains')!;
  const run = live.run, before = JSON.stringify(run);
  scene.activateFinish('Build');
  expect(scene.educationOverlay.open).toBe(true);
  target(scene, 'Find more letters').action();
  expect(scene.screenState).toBe('playing');
  expect(live.run).toBe(run);
  expect(JSON.stringify(run)).toBe(before);
  expect(Math.abs(scene.playerX - LEVELS[index].finish.x)).toBeLessThan(40);
  // Standing still beside the finish neither retriggers it nor reopens the activity.
  for (let frame = 0; frame < 60; frame++) scene.update(1 / 60, neutral);
  expect(scene.screenState).toBe('playing');
  // Ordinary collection of the furthest letter, then re-entry by running through the finish.
  const pickup = config.pickups[3];
  Object.assign(live.player, { x: pickup.x, y: surfaceY(LEVELS[index], pickup.x) - 34, vx: 0, vy: 0, onGround: true });
  scene.update(1 / 60, neutral);
  expect(scene.education.letterCount).toBe(1);
  for (let frame = 0; frame < 60 * 30 && scene.screenState === 'playing'; frame++) scene.update(1 / 60, { ...neutral, horizontal: 1 });
  expect(scene.screenState).toBe('finish');
  expect(scene.educationOverlay.open).toBe(false);
  expect(live.run).toBe(run);
  expect(selected(scene)).toBe('Next trail');
  scene.activateFinish('Build');
  expect(scene.educationOverlay.open).toBe(true);
  expect(scene.education.pile.map(letter => letter.id)).toEqual([pickup.id]);
  expect(scene.education.collect(pickup.id)).toBe(false);
});

it('leaves Top 10 available after completing a word in Race', () => {
  const { scene } = finished(2, true);
  for (const pickup of scene.education.pickups) scene.education.collect(pickup.id);
  scene.activateFinish('Word');
  for (let i = 0; i < 4; i++) scene.menuTargets[0].action();
  target(scene, 'Done').action();
  expect(labels(scene)).toEqual(['Next trail', 'Again', 'Map', 'Top 10']);
  scene.activateFinish('Word');
  expect(scene.educationOverlay.open).toBe(false);
  scene.activateFinish('Again');
  expect([...scene.session.results.keys()]).toEqual(['timbers']);
});
