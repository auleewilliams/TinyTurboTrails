import { expect, it } from 'vitest';
import { FROST_RIDGE, ICE_BOWL } from '../src/world/frost-ridge';
import { surfaceAt, surfaceY } from '../src/game/movement';
import { damagePlayer, recoverFromFall } from '../src/game/interactions';
import { scoreRun } from '../src/game/scoring';
import { frostPilot, frostRewards, FROST_BOWL_RETURN, FROST_MAIN, travel } from './frost-pilot';
import { jump, neutral, walk } from './sunset-pilot';

it('preserves every main and bonus collectible identity while replacing the retired geometry', () => {
  expect(FROST_RIDGE.entities.filter(e => e.kind === 'gem').map(e => e.id).sort()).toEqual([
    ...Array.from({length:36},(_,i)=>`frost-gem-${i+1}`), ...Array.from({length:3},(_,i)=>`frost-bonus-${i+1}`),
  ].sort());
  expect(FROST_RIDGE.entities.filter(e => e.kind === 'special')).toHaveLength(0);
});

it('grows a harmless snowball on trail time and keeps the snowman through recovery and the climb back', () => {
  const { scene, runState, run, player, tick } = frostPilot([1 / 60]);
  const push = () => scene.handleMenuInput({ ...neutral, activityPressed: true });
  push();
  run([walk(ICE_BOWL.push - 12)]);
  expect(scene.snowball?.phase).toBe('ready');
  const before = scoreRun(FROST_RIDGE.id, runState, false);
  const atLip = { ...player };
  const first = scene.menuTargets.find(t => t.label === 'Push')!;
  first.action();
  expect(player).toEqual(atLip);
  expect(scoreRun(FROST_RIDGE.id, runState, false)).toEqual(before);
  expect(scene.inStation).toBe(false);
  const ball = scene.snowball!;
  for (let i = 0; i < 90; i++) tick();
  const rolling = scene.snowball!;
  expect(rolling.phase).toBe('rolling');
  expect(rolling.x).toBeGreaterThan(ball.x);
  expect(rolling.radius).toBeGreaterThan(ball.radius);
  expect(rolling.x - player.x).toBeGreaterThan(300);
  first.action();
  expect(scene.snowball).toEqual(rolling);
  for (let i = 0; i < 180; i++) tick();
  expect(scene.snowball?.phase).toBe('snowman');
  run([travel(2550, 1)]);
  expect(scene.snowballDescription).toContain('snowman');
  recoverFromFall(runState, player, [], FROST_RIDGE);
  expect(scene.snowball?.phase).toBe('snowman');
  run([walk(ICE_BOWL.push - 12)]);
  expect(scene.menuTargets.map(t => t.label)).toContain('Roll again');
  push();
  expect(scene.snowball?.phase).toBe('rolling');
  run([travel(2550, 1)]);
  expect(scene.snowball?.phase).toBe('snowman');
  run(FROST_BOWL_RETURN);
  expect(scene.snowball?.phase).toBe('snowman');
  scene.restartTrail();
  expect(scene.snowball?.phase).toBe('ready');
});

it('rewards the ice bowl jump and lets Henry turn back for both gems after sliding underneath', () => {
  function crossBowl(takeShelf: boolean) {
    const route = frostPilot([1 / 60]);
    route.run([walk(ICE_BOWL.push - 12)]);
    if (takeShelf) route.scene.handleMenuInput({ ...neutral, activityPressed: true });
    route.run([travel(2220, 1)]);
    expect(route.scene.snowball?.phase).toBe(takeShelf ? 'rolling' : 'ready');
    for (let frame = 0; frame < 15; frame++) route.tick(1, takeShelf && frame === 0, takeShelf);
    route.run([travel(2550, 1)]);
    expect(route.supports.has('frost-return-4')).toBe(takeShelf);
    expect(route.player.onGround).toBe(true);
    expect(route.player.platformId).toBeNull();
    expect(surfaceAt(FROST_RIDGE, route.player.x).material).toBeUndefined();
    expect(route.runState.health).toBe(3);
    return route;
  }

  const upper = crossBowl(true), lower = crossBowl(false);
  const earned = scoreRun(FROST_RIDGE.id, upper.runState, false);
  const skipped = scoreRun(FROST_RIDGE.id, lower.runState, false);
  expect(earned.gems - skipped.gems).toBe(2);
  expect(earned.total - skipped.total).toBe(200);

  lower.run([walk(2430), jump(2400, 500), walk(2290)]);
  expect(lower.runState.collectedGems).toEqual(upper.runState.collectedGems);
});

it.each([{label:'16ms',cadence:[0.016]}, {label:'20ms',cadence:[0.020]}, {label:'24ms',cadence:[0.024]}, {label:'32ms',cadence:[0.032]}, {label:'mixed',cadence:[0.016,0.032,0.024]}])('reaches all 39 gems together through ordinary inputs and optional spring flight at $label', ({cadence}) => {
  const route=frostRewards(cadence);
  expect(route.scene.screenState).toBe('finish');
  expect(route.runState.collectedGems.size).toBe(39);
  expect(route.events.filter(e=>e.type==='damage'||e.type==='recover')).toEqual([]);
  expect(route.events.filter(e=>e.type==='spring')).toHaveLength(3);
  expect(route.springAttempts.map(attempt=>attempt.launches)).toEqual([1,1,1]);
  expect(route.springAttempts.map(attempt=>attempt.id)).toEqual(['frost-bonus-1','frost-bonus-2','frost-bonus-3']);
  for(const landing of route.springAttempts) {
    expect(Math.abs(landing.x-3140)).toBeGreaterThan(48);
    expect(landing.feet).toBe(surfaceY(FROST_RIDGE,landing.x));
    expect(surfaceAt(FROST_RIDGE,landing.x).material).toBeUndefined();
  }
});
it('keeps the spring rewards optional and permits a clear snow bypass', () => {
  const route=frostPilot(); route.run(FROST_MAIN);
  expect([...route.runState.collectedGems].some(id=>id.includes('bonus'))).toBe(false);
  expect(route.events.filter(e=>e.type==='spring')).toEqual([]);
  expect(route.runState.health).toBe(3);
});
it('retains actually earned gems and completion through snow checkpoint fall and health recovery', () => {
  const route=frostRewards(), earned=new Set(route.runState.collectedGems);
  // Explicit recovery API seam after a real all-gem finish; no position assignment.

  expect(route.runState.checkpointId).toBe('frost-checkpoint-3');
  for(const cause of ['fall','health']) {
    if(cause==='fall') recoverFromFall(route.runState,route.player,[],FROST_RIDGE);
    else { route.runState.health=1; route.runState.invulnerableSeconds=0; damagePlayer(route.runState,route.player,1,[],FROST_RIDGE); }
    expect(route.runState.collectedGems).toEqual(earned);
    expect(route.scene.session.results.has('frost')).toBe(true);
    expect(route.player.x).toBe(4040);
    expect(route.player.y+34).toBe(surfaceY(FROST_RIDGE,4040));
    expect(surfaceAt(FROST_RIDGE,4040).material).toBeUndefined();
  }
});
it('finishes with the straightforward route and no bonus hop required', () => {
  const route=frostPilot(); route.run(FROST_MAIN);
  expect(route.scene.screenState).toBe('finish');
  expect(route.scene.education.letterCount).toBe(0);
});

it('detects a second spring launch from an adverse landing through the unchanged input pilot', () => {
  // Explicit adverse-input seam: require an actual second launch, not the clearance guard.
  expect(()=>frostRewards([0.016],3050)).toThrow(/unclear spring landing frost-bonus-3: 2 launches at /);
});
