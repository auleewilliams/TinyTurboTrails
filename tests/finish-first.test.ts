import { expect, it, vi } from 'vitest';
import manifest from '../public/assets/henry/manifest.json';
import { AdventureScene } from '../src/game/adventure-scene';
import { ScoreSession, UNAVAILABLE } from '../src/game/score-session';
import { textContext } from './text-context';
import { DEFAULT_MOVEMENT, type Player } from '../src/game/movement';
import type { RunState } from '../src/game/interactions';
import { hasFixedSupport } from '../src/world/level';
import { LEVELS, SANDY_COVE } from '../src/world/levels';
import { COVE_LOWER } from './cove-pilot';
import { routePilot } from './sunset-pilot';

const neutral = { horizontal: 0, jumpHeld: false, jumpPressed: false, pausePressed: false, mutePressed: false };
const audio = { unlock: async () => {}, setMuted() {}, setSuspended() {}, startMusic: vi.fn(), play: vi.fn(), stop() {}, dispose() {} };
const worlds = Object.fromEntries(LEVELS.map(level => [level.atlas, {} as never]));
type Live = { player: Player; run: RunState };
const last = LEVELS.length - 1;
const labelsFor = (index: number) => index < last ? ['Next trail', 'Again', 'Map'] : ['Map', 'Again'];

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
    expect(scene.bestTime).toBe('Best time 0:00.0');
    expect(scene.finishAnnouncement).toBe('');
    expect(finishText(scene)).toContain('Plains');
    expect(finishText(scene)).not.toContain('Sticker earned!');
    scene.activateFinish('Next trail');
    expect(scene.session.results.size).toBe(1);
    expect(scene.bestTime).toBe('');
    live.run.seconds = 300;
    cross(1);
    expect(scene.competitiveScore).toMatchObject({ finished: true, timeBonus: 0, total: 0 });
    expect(scene.session.results.get('quarry')).toEqual({ gems: 0, stars: 0 });
    await vi.waitFor(() => expect(scores.status).toBe(UNAVAILABLE));
    expect(network).toHaveBeenCalledTimes(2);
    expect(scene.bestTime).toBe('Best time 5:00.0');
    expect(scene.finishAnnouncement).toBe('Sticker earned! Quarry Run.');
    expect(finishText(scene).join(' ')).toContain(UNAVAILABLE);
    expect(finishText(scene)).toContain('Sticker earned!');
    scene.activateFinish('Map');
    target(scene, 'Stickers').action();
    expect(scene.stickerBook.description).toContain('2/6 stickers');
    expect(target(scene, 'Plains').description).toContain('Sticker in book');
    expect(target(scene, 'Quarry Run').description).toContain('Sticker in book');
    expect(target(scene, 'Treetop Timbers').description).toContain('Finish to earn this sticker');
  } finally {
    network.mockRestore();
  }
});

it('celebrates only a faster displayed time, even with fewer points, once per finish', () => {
  const level = LEVELS[0];
  const scene = new AdventureScene({} as never, { manifest, atlas: {} } as never, worlds, audio, level);
  const live = scene as unknown as Live;
  const cross = (seconds: number, star = false) => {
    live.run.seconds = seconds;
    if (star) live.run.collectedSpecials.add(level.entities.find(entity => entity.kind === 'special')!.id);
    Object.assign(live.player, { x: level.finish.x, y: level.finish.y - DEFAULT_MOVEMENT.height });
    scene.update(1 / 60, neutral);
    expect(scene.screenState).toBe('finish');
    return scene.competitiveScore!.total;
  };
  audio.play.mockClear();
  scene.startSelected('Race');
  scene.restartTrail();
  scene.returnToTrails();
  expect(target(scene, 'Race').description).not.toContain('Best time');
  scene.startSelected();
  const baseline = cross(100.04, true);
  expect(finishText(scene)).toContain('Best time 1:40.0');
  expect(audio.play).not.toHaveBeenCalledWith('record');

  scene.activateFinish('Again');
  const faster = cross(99.91);
  expect(faster).toBeLessThan(baseline);
  expect(scene.finishAnnouncement).toBe('New record! Plains. 0.1 seconds faster.');
  expect(finishText(scene)).toEqual(expect.arrayContaining(['New record!', '0.1s faster', 'Best time 1:39.9', 'Plains']));
  scene.update(3, neutral);
  expect(finishText(scene)).toContain('New record!');
  for (const seconds of [99.95, 105]) {
    scene.activateFinish('Again');
    expect(cross(seconds, true)).toBeGreaterThan(faster);
    expect(finishText(scene)).not.toContain('New record!');
    expect(scene.finishAnnouncement).toBe('');
    expect(scene.bestTime).toBe('Best time 1:39.9');
  }
  expect(audio.play.mock.calls.filter(([effect]) => effect === 'record')).toHaveLength(1);
  expect(audio.play.mock.calls.filter(([effect]) => effect === 'complete')).toHaveLength(3);
  scene.activateFinish('Map');
  scene.startSelected('Explore');
  expect(scene.bestTime).toBe('');
  scene.returnToTrails();
  scene.moveSelection(0, 1);
  expect(target(scene, 'Race').description).toContain('Best time 1:39.9');
});

it('keeps the Race clock, tally and award locked while Henry cheers and input is held', () => {
  const { scene, live } = finished(0, true);
  const score = scene.competitiveScore!;
  const seconds = live.run.seconds;
  expect(score).toMatchObject({ finished: true, gems: 0, total: score.timeBonus });
  expect(finishText(scene)).toEqual(expect.arrayContaining(['Score', score.total.toLocaleString('en-US'), 'Top 10']));
  expect(labels(scene)).toEqual(['Next trail', 'Again', 'Map', 'Top 10']);
  scene.update(1, { ...neutral, horizontal: -1, jumpHeld: true, jumpPressed: true });
  expect(scene.screenState).toBe('finish');
  expect(selected(scene)).toBe('Next trail');
  expect(live.run.seconds).toBe(seconds);
  expect(scene.competitiveScore).toEqual(score);
  expect(scene.session.results.size).toBe(1);
});

it('omits the star row on a Race trail without stars', () => {
  const { scene } = finished(last, true);
  const tally = finishText(scene).join(' ');
  expect(tally).toMatch(/Gems 0\/\d+ .*Slimes 0\/\d+ .*Time 0:00.0/);
  expect(tally).not.toContain('Stars');
  expect(labels(scene)).toEqual(['Map', 'Again', 'Top 10']);
  scene.moveSelection(0, -1);
  expect(selected(scene)).toBe('Top 10');
  scene.moveSelection(1, 0);
  expect(selected(scene)).toBe('Map');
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

it('offers the next trail immediately and waits for the finishing input to be released', () => {
  const { scene } = finished(0);
  expect(labels(scene)).toEqual(labelsFor(0));
  scene.update(1 / 60, { ...neutral, jumpHeld: true, horizontal: 1 });
  expect(selected(scene)).toBe('Next trail');
  scene.update(1 / 60, neutral);
  scene.update(1 / 60, { ...neutral, jumpPressed: true, jumpHeld: true });
  expect(scene.screenState).toBe('playing');
  expect(scene.selectedLevelName).toBe(LEVELS[1].name);
  expect(scene.session.results.has(LEVELS[0].id)).toBe(true);
});

it('final trail defaults to Map, never wraps to a new progression and ignores Next trail', () => {
  const { scene } = finished(last);
  expect(labels(scene)).toEqual(labelsFor(last));
  scene.activateFinish('Next trail');
  expect(scene.screenState).toBe('finish');
  scene.update(1 / 60, neutral);
  scene.update(1 / 60, { ...neutral, jumpPressed: true, jumpHeld: true });
  expect(scene.screenState).toBe('map');
  expect(scene.selectedLevelName).toBe(LEVELS[last].name);
});

it('finishes a long jump only on supported landing beyond the Cove arch', () => {
  const level = SANDY_COVE;
  const { finish, maxX } = level;
  const { scene, player, tick, run } = routePilot(level, [1 / 60]);
  const completions = vi.spyOn(scene.session, 'mark');
  // Follow the beach route, replacing its final walk with a running jump.
  run(COVE_LOWER.slice(0, -1));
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
  expect(scene.gemTotal).toBeGreaterThan(0);
});
