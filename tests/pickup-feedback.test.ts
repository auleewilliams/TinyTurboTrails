import { expect, it } from 'vitest';
import { SilentAudio, type SoundEffect } from '../src/core/audio';
import { AdventureScene } from '../src/game/adventure-scene';
import { Feedback } from '../src/game/feedback';
import { activateCheckpoint, collectGem, collectSpecial, createRun, recoverFromFall, type RunEvent } from '../src/game/interactions';
import { createPlayer } from '../src/game/movement';
import { playRunSounds } from '../src/game/movement-audio';
import { scoreRun } from '../src/game/scoring';
import { PLAINS_LEVEL } from '../src/world/level';
import { LEVELS } from '../src/world/levels';
import { frostPilot } from './frost-pilot';
import { neutral, walk } from './sunset-pilot';

function plains(mode: 'Explore' | 'Race') {
  const audio = new SilentAudio(), sounds: SoundEffect[] = [];
  audio.play = effect => sounds.push(effect);
  const worlds = Object.fromEntries(LEVELS.map(level => [level.atlas, {} as never]));
  const scene = new AdventureScene({} as never, {} as never, worlds, audio, PLAINS_LEVEL);
  scene.startSelected(mode);
  function runTo(x: number, horizontal = 1, jumpFrames = 0): void {
    for (let i = 0; i < 400 && (x - scene.playerX) * horizontal > 0; i++) {
      scene.update(1 / 60, { ...neutral, horizontal, jumpPressed: jumpFrames > 0 && i === 0, jumpHeld: i < jumpFrames });
    }
    expect((scene.playerX - x) * horizontal).toBeGreaterThanOrEqual(0);
  }
  return { scene, sounds, runTo };
}

it('traces the meadow once in either direction and gives the same Race points for a miss and return', () => {
  const clean = plains('Race');
  clean.runTo(242);
  clean.runTo(450, 1, 3);
  expect(clean.sounds.filter(sound => sound === 'sweep')).toHaveLength(1);
  expect(clean.scene.competitiveScore).toMatchObject({ gems: 6, total: 600 });

  const miss = plains('Race');
  miss.runTo(270);
  miss.runTo(450, 1, 16);
  expect(miss.scene.competitiveScore?.gems).toBe(4);
  miss.runTo(365, -1);
  miss.runTo(220, -1, 4);
  expect(miss.sounds).not.toContain('sweep');
  expect(miss.scene.competitiveScore?.total).toBe(clean.scene.competitiveScore?.total);

  const reverse = plains('Explore');
  reverse.runTo(450);
  expect(reverse.sounds).not.toContain('sweep');
  reverse.runTo(365, -1);
  reverse.runTo(220, -1, 4);
  expect(reverse.sounds.filter(sound => sound === 'sweep')).toHaveLength(1);
  expect(reverse.scene.competitiveScore).toBeUndefined();
});

it('traces all three high Frost gems on one held spring flight', () => {
  const route = frostPilot([1 / 60]);
  route.run([walk(3112)]);
  for (let i = 0; i < 20 && route.player.onGround; i++) route.tick(1);
  // Ease off Right on the way up, then steer through the last gem.
  for (let frame = 0; frame < 60 && !route.player.onGround; frame++) route.tick(frame < 10 ? 0 : 1, false, true);
  expect(route.events.filter(event => event.type === 'spring')).toHaveLength(1);
  const { feedback } = route.scene as unknown as { feedback: Feedback };
  expect(feedback.effects.find(effect => effect.kind === 'sweep')?.path?.map(gem => gem.id))
    .toEqual(['frost-bonus-1', 'frost-bonus-2', 'frost-bonus-3']);
});

it('counts takeoff and landing contacts but never joins interrupted flights', () => {
  const [first, middle, last] = PLAINS_LEVEL.gemArcs![0].map((entityId): RunEvent => ({ type: 'gem', entityId }));
  function fly(interruption?: RunEvent) {
    const feedback = new Feedback();
    const player = { ...createPlayer(242, PLAINS_LEVEL), onGround: false, vy: -480 };
    feedback.consume([first], PLAINS_LEVEL, undefined, { player, previousVelocityY: 0 });
    feedback.consume([middle], PLAINS_LEVEL, undefined, { player, previousVelocityY: -480 });
    if (interruption) feedback.consume([interruption], PLAINS_LEVEL, undefined, { player, previousVelocityY: 50 });
    player.onGround = true;
    player.vy = 0;
    return feedback.consume([last], PLAINS_LEVEL, undefined, { player, previousVelocityY: 200 });
  }
  expect(fly()).toBe('sweep');
  expect(fly({ type: 'recover' })).toBeUndefined();
  expect(fly({ type: 'damage' })).toBeUndefined();
  expect(fly({ type: 'squash', entityId: 'slime-003' })).toBeUndefined();
  expect(fly({ type: 'spring', entityId: 'spring-001' })).toBeUndefined();
});

it('plays a distinct star once alongside a gem and flag, retaining the awards through recovery', () => {
  const audio = new SilentAudio(), sounds: SoundEffect[] = [];
  audio.play = effect => sounds.push(effect);
  const run = createRun(PLAINS_LEVEL), player = createPlayer(60, PLAINS_LEVEL), feedback = new Feedback();
  const events: RunEvent[] = [];
  function present() {
    playRunSounds(audio, events, feedback.consume(events, PLAINS_LEVEL, run));
    events.length = 0;
  }
  collectGem(run, 'gem-001', events);
  present();
  activateCheckpoint(run, PLAINS_LEVEL.checkpoints[0].id, events);
  collectSpecial(run, 'plains-special-1', events);
  collectGem(run, 'gem-011', events);
  present();
  expect(feedback.checkpointSeconds).toBeGreaterThan(0);
  recoverFromFall(run, player, events, PLAINS_LEVEL);
  collectSpecial(run, 'plains-special-1', events);
  present();
  expect(sounds).toEqual(['gem', 'star']);
  expect(feedback.effects.filter(effect => effect.kind === 'special')).toHaveLength(1);
  expect(scoreRun('plains', run, false)).toMatchObject({ stars: 1, gems: 2, total: 1200 });
});
