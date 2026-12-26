import { textContext } from './text-context';
import { expect, it } from 'vitest';
import { EducationSession, LETTER_PICKUPS, letterSupportY } from '../src/game/education';
import { AdventureScene } from '../src/game/adventure-scene';
import { SilentAudio } from '../src/core/audio';
import { LEVELS, TREETOP_TIMBERS } from '../src/world/levels';
import { surfaceY, type Player } from '../src/game/movement';
import { damagePlayer, recoverFromFall, type RunState } from '../src/game/interactions';

it('bags every independent pickup without automatically assembling or earning a sticker', () => {
  const session = new EducationSession();
  for (const pickup of [...LETTER_PICKUPS].reverse()) {
    expect(session.collect(pickup.id)).toBe(true);
    expect(session.wordProgress).toBe('_ _ _ _');
    expect(session.hasWordSticker).toBe(false);
  }
  expect(session.stickers).toEqual([]);
  for (const pickup of LETTER_PICKUPS) expect(session.collect(pickup.id)).toBe(false);
  expect(session.collect('unknown')).toBe(false);
});

it('uses each collected E once and fills the first matching space even with the second copy', () => {
  const session = new EducationSession();
  const [t, r, e1, e2] = LETTER_PICKUPS;
  expect(session.place(t.id)).toBe(false);
  for (const pickup of LETTER_PICKUPS) session.collect(pickup.id);
  expect(session.place(e2.id)).toBe(true);
  expect(session.wordProgress).toBe('_ _ E _');
  expect(session.place(e2.id)).toBe(false);
  expect(session.place(t.id)).toBe(true);
  expect(session.place(r.id)).toBe(true);
  expect(session.wordProgress).toBe('T R E _');
  expect(session.stickers).toEqual([]);
  expect(session.place(e1.id)).toBe(true);
  expect(session.wordProgress).toBe('T R E E');
  expect(session.place(e1.id)).toBe(false);
  expect(session.pile).toEqual([]);
  expect(session.stickers).toEqual(['Timbers TREE']);
});

const neutral = { horizontal: 0, jumpHeld: false, jumpPressed: false, pausePressed: false, mutePressed: false };
function timbers() {
  const scene = new AdventureScene({} as never, {} as never,
    Object.fromEntries(LEVELS.map(level => [level.atlas, {} as never])), new SilentAudio(), TREETOP_TIMBERS);
  scene.startSelected();
  return { scene, live: scene as unknown as { player: Player; run: RunState } };
}

/** Results come first: word building opens only through its deliberate finish action. */
function buildYourWord(scene: AdventureScene): void {
  expect(scene.screenState).toBe('finish');
  expect(scene.educationOverlay.open).toBe(false);
  scene.menuTargets.find(target => target.label === 'Build')!.action();
  expect(scene.educationOverlay.open).toBe(true);
}

it('collects on Timbers and retains education through health/pit recovery, replay, map and other trails', () => {
  const { scene, live } = timbers();
  for (const letter of [...LETTER_PICKUPS].reverse()) {
    Object.assign(live.player, { x: letter.x, y: letterSupportY(letter, TREETOP_TIMBERS) - 34, vx: 0, vy: 0, onGround: true });
    scene.update(1 / 60, neutral);
  }
  expect(scene.education.letterCount).toBe(4);
  expect(scene.education.wordProgress).toBe('_ _ _ _');
  LETTER_PICKUPS.forEach(pickup => scene.education.place(pickup.id));
  expect(scene.education.hasWordSticker).toBe(true);
  const rewards = scene.education.stickers;
  recoverFromFall(live.run, live.player, [], TREETOP_TIMBERS);
  live.run.health = 1; live.run.invulnerableSeconds = 0;
  damagePlayer(live.run, live.player, 1, [], TREETOP_TIMBERS);
  expect(scene.education.stickers).toEqual(rewards);
  live.player.x = TREETOP_TIMBERS.finish.x; live.player.y = TREETOP_TIMBERS.finish.y - 34;
  scene.update(1 / 60, neutral);
  scene.educationOverlay.close();
  scene.activateFinish('Again');
  expect(scene.education.letterCount).toBe(4);
  expect(scene.education.wordProgress).toBe('T R E E');
  expect(scene.education.stickers).toEqual(rewards);
  scene.returnToTrails();
  scene.selectDestination(0); scene.startSelected();
  expect(scene.education.stickers).toEqual(rewards);
  scene.returnToTrails(); scene.selectDestination(2); scene.startSelected();
  expect(scene.education.letterCount).toBe(4);
  expect(scene.education.wordProgress).toBe('T R E E');
  expect(timbers().scene.education.stickers).toEqual([]);
});

it('does not cross-collect Timbers identities when collecting on Plains', () => {
  const { scene, live } = timbers();
  scene.returnToTrails(); scene.selectDestination(0); scene.startSelected();
  Object.assign(live.player, { x: scene.education.pickups[0].x, y: surfaceY(LEVELS[0], scene.education.pickups[0].x) - 34, onGround: true });
  scene.update(1 / 60, neutral);
  expect(scene.education.letterCount).toBe(1);
  expect(scene.education.hasLetter(LETTER_PICKUPS[0].id)).toBe(false);
  expect(scene.education.wordProgress).toBe('_ _ _ _');
});

it('has no activity spot, target or activation on the trail, including the former sign position', () => {
  const { scene, live } = timbers();
  Object.assign(live.player, { x: 235, y: TREETOP_TIMBERS.start.y - 34, vx: 0, vy: 0, onGround: true });
  expect(scene.menuTargets).toEqual([]);
  for (const source of ['keyboard', 'controller'] as const) {
    scene.handleMenuInput({ ...neutral, activityPressed: true, source });
    expect(scene.educationOverlay.open).toBe(false);
  }
  const before = scene.playerX;
  scene.update(1 / 60, { ...neutral, horizontal: 1 });
  expect(scene.playerX).toBeGreaterThan(before);
});

it('browses all six stickers without changing the map and plays the chosen trail in the current mode', () => {
  const { scene } = timbers();
  scene.returnToTrails();
  scene.moveSelection(0, 1);
  scene.handleMenuInput({ ...neutral, stickersPressed: true });
  expect(scene.menuTargets.filter(target => target.pressed !== undefined)).toHaveLength(6);
  expect(scene.educationOverlay.description).toContain('Treetop Timbers');
  scene.handleMenuInput({ ...neutral, jumpPressed: true, jumpHeld: true });
  expect(scene.educationOverlay.open).toBe(true);
  scene.handleMenuInput(neutral);
  scene.handleMenuInput({ ...neutral, horizontal: 1, source: 'controller' });
  expect(scene.educationOverlay.description).toContain('Sunset Site');
  expect(scene.selectedLevelName).toBe(TREETOP_TIMBERS.name);
  scene.handleMenuInput({ ...neutral, source: 'controller', jumpPressed: true });
  expect(scene.educationOverlay.open).toBe(false);
  expect(scene.screenState).toBe('playing');
  expect(scene.playMode).toBe('Race');
  expect(scene.education.config.id).toBe('sunset');
  expect(scene.competitiveScore?.total).toBe(0);
});

it('can go back to the title from the book and start Explore straight from a sticker', () => {
  const scene = new AdventureScene({} as never, {} as never,
    Object.fromEntries(LEVELS.map(level => [level.atlas, {} as never])), new SilentAudio(), LEVELS[0]);
  const press = (label: string) => scene.menuTargets.find(target => target.label === label)!.action();
  press('Stickers'); press('Back');
  expect(scene.screenState).toBe('title');
  press('Stickers'); press('Sandy Cove');
  expect(scene.menuTargets.find(target => target.selected)?.label).toBe('Play this trail');
  scene.confirmSelection();
  expect(scene.screenState).toBe('playing');
  expect(scene.education.config.id).toBe('cove');
  expect(scene.playMode).toBe('Explore');
});

it('publishes collection boundaries even when pointer exit and keyboard re-entry occur between frames', () => {
  const { scene } = timbers();
  scene.returnToTrails();
  scene.handleMenuInput({ ...neutral, stickersPressed: true });
  const revision = scene.educationOverlay.revision;
  scene.menuTargets.find(target => target.label === 'Back')!.action();
  scene.handleMenuInput({ ...neutral, stickersPressed: true });
  expect(scene.educationOverlay.revision).toBe(revision + 2);
  expect(scene.menuTargets[0].selected).toBe(true);
  scene.handleMenuInput({ ...neutral, pausePressed: true });
  expect(scene.educationOverlay.open).toBe(false);
});

it('places one tile per controller press and saves partial progress when choosing Later', () => {
  const { scene, live } = timbers();
  for (const pickup of LETTER_PICKUPS) scene.education.collect(pickup.id);
  live.player.x = TREETOP_TIMBERS.finish.x; live.player.y = TREETOP_TIMBERS.finish.y - 34;
  scene.update(1 / 60, neutral);
  buildYourWord(scene);
  expect(scene.menuTargets.map(target => target.label)).toEqual(['Letter E 2', 'Letter R', 'Letter T', 'Letter E 1', 'Later']);
  scene.handleMenuInput(neutral);
  scene.handleMenuInput({ ...neutral, source: 'controller', jumpPressed: true, jumpHeld: true });
  scene.handleMenuInput({ ...neutral, source: 'controller', jumpPressed: true, jumpHeld: true });
  expect(scene.education.wordProgress).toBe('_ _ E _');
  scene.handleMenuInput(neutral);
  scene.handleMenuInput({ ...neutral, vertical: 1 });
  expect(scene.menuTargets.find(target => target.selected)?.label).toBe('Later');
  scene.handleMenuInput({ ...neutral, jumpPressed: true });
  expect(scene.educationOverlay.open).toBe(false);
  buildYourWord(scene);
  expect(scene.education.wordProgress).toBe('_ _ E _');
  expect(scene.menuTargets.map(target => target.label)).toEqual(['Letter R', 'Letter T', 'Letter E 1', 'Later']);
  expect(scene.education.stickers).toEqual([]);
});

it('returns beside the summit in the same run and waits for deliberate re-entry', () => {
  const { scene, live } = timbers();
  scene.education.collect(LETTER_PICKUPS[0].id);
  scene.education.place(LETTER_PICKUPS[0].id);
  live.run.collectedGems.add('retained-gem');
  live.run.collectedSpecials.add('retained-star');
  live.player.x = TREETOP_TIMBERS.finish.x; live.player.y = TREETOP_TIMBERS.finish.y - 34;
  scene.update(1 / 60, neutral);
  const run = live.run, before = JSON.stringify(run);
  buildYourWord(scene);
  scene.menuTargets.find(target => target.label === 'Find more letters')!.action();
  expect(scene.screenState).toBe('playing');
  expect(live.run).toBe(run);
  expect(JSON.stringify(run)).toBe(before);
  expect(scene.playerX).toBe(TREETOP_TIMBERS.retrace!.x);
  for (let frame = 0; frame < 40; frame++) scene.update(1 / 60, neutral);
  expect(scene.screenState).toBe('playing');
  for (let frame = 0; frame < 100 && scene.playerX > TREETOP_TIMBERS.finish.rearmLeftX!; frame++)
    scene.update(1 / 60, { ...neutral, horizontal: -1 });
  expect(scene.playerX).toBeLessThanOrEqual(TREETOP_TIMBERS.finish.rearmLeftX!);
  for (let frame = 0; frame < 100 && scene.screenState === 'playing'; frame++)
    scene.update(1 / 60, { ...neutral, horizontal: 1 });
  expect(scene.screenState).toBe('finish');
  expect(live.run).toBe(run);
  expect(scene.session.results.has('timbers')).toBe(true);
});

it('clears movement and pending input on summit retrace', () => {
  const { scene, live } = timbers();
  live.player.x = TREETOP_TIMBERS.finish.x; live.player.y = TREETOP_TIMBERS.finish.y - 34;
  scene.update(1 / 60, neutral);
  expect(scene.screenState).toBe('finish');
  Object.assign(live.player, { vx: 220, vy: -90, jumpBufferSeconds: 0.1, platformId: 'timber-lookout', groundVelocityX: 30 });
  const run = live.run, progress = JSON.stringify(run);
  buildYourWord(scene);
  scene.menuTargets.find(target => target.label === 'Find more letters')!.action();
  expect(live.player.jumpBufferSeconds).toBe(0);
  expect(live.player.platformId).toBeNull();
  expect(live.player.groundVelocityX).toBe(0);
  expect(live.player.vx).toBe(0);
  expect(live.player.vy).toBe(0);
  expect(live.player.onGround).toBe(true);
  expect(live.run).toBe(run);
  expect(JSON.stringify(run)).toBe(progress);
});

it('keeps the letter in its pouch slot after the pickup flight without awarding a sticker', () => {
  const { scene, live } = timbers();
  expect(scene.educationDescription).toBe('Letter bag: 0/4');
  Object.assign(live.player, { x: 220, y: TREETOP_TIMBERS.start.y - 34, vx: 0, vy: 0, onGround: true });
  scene.update(1 / 60, neutral);
  expect(scene.educationDescription).toContain('Letter bag: 1/4');
  const text: string[] = [];
  const ctx = textContext(value => text.push(value));
  scene.drawHud(ctx);
  expect(text.filter(value => value === 'T')).toHaveLength(2);
  expect(text.join(' ')).not.toMatch(/Match TREE|_ _ _ _|Sticker!/);
  text.length = 0;
  for (let frame = 0; frame < 60; frame++) scene.update(1 / 60, neutral);
  scene.drawHud(ctx);
  expect(text.filter(value => value === 'T')).toHaveLength(1);
  expect(scene.education.stickers).toEqual([]);
});
