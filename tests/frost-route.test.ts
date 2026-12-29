import { expect, it } from 'vitest';
import { Camera } from '../src/world/camera';
import { FROST_RIDGE } from '../src/world/frost-ridge';
import { hasFixedSupport, validateLevel, type LevelData } from '../src/world/level';
it('authors three downhill terrain ice experiences with snow decisions and a higher summit', () => {
  expect(FROST_RIDGE.verticalCamera).toBe(true);
  const camera = new Camera({width:426,height:240,worldWidth:FROST_RIDGE.width,worldHeight:FROST_RIDGE.height,vertical:true,lead:FROST_RIDGE.cameraLead});
  camera.update(3440,410);
  expect(3650-camera.position.x).toBeLessThanOrEqual(406); // At least 20px of next snow before committing.

  expect(FROST_RIDGE.progressAxis).toBeUndefined();
  expect(FROST_RIDGE.checkpoints).toHaveLength(3);
  expect(FROST_RIDGE.entities.filter(e => e.kind === 'spring')).toHaveLength(1);
  expect(FROST_RIDGE.finish.y).toBeLessThan(FROST_RIDGE.checkpoints[0].y);
  const runs = FROST_RIDGE.surfaces.filter((s, i, a) => s.material === 'ice' && a[i - 1]?.material !== 'ice');
  expect(runs).toHaveLength(3);
  expect(runs.every(s => s.y2 > s.y1 && s.friction === 0.45)).toBe(true);
  for (const p of [FROST_RIDGE.start, FROST_RIDGE.finish, ...FROST_RIDGE.checkpoints]) expect(p && hasFixedSupport(FROST_RIDGE, p)).toBe(true);
  expect(() => validateLevel(FROST_RIDGE)).not.toThrow();
});

import { FROST_MAIN, FROST_RETURN, FROST_REASCENT, frostPilot } from './frost-pilot';
import { FROST_DOWN_SUMMIT, FROST_UPPER_RETURN, FROST_BOWL_RETURN } from './frost-pilot';
import { walk } from './sunset-pilot';
import { createPlayer, simulatePlayer, surfaceAt, surfaceY } from '../src/game/movement';
import { platformBodiesAt } from '../src/game/platforms';
import { trailPosition } from '../src/game/hud';

it.each([{label:'16ms',cadence:[0.016]}, {label:'mixed',cadence:[0.016,0.032,0.024]}])('turns back before the summit arch, uses all return supports and finishes at $label cadence', ({cadence}) => {
  const route=frostPilot(cadence); route.run(FROST_MAIN.slice(0, -1));
  const gems=new Set(route.runState.collectedGems);
  expect(route.scene.session.results.size).toBe(0);
  route.run([walk(5450), ...FROST_RETURN, ...FROST_REASCENT]);
  expect(route.scene.screenState).toBe('finish');
  for(const id of gems) expect(route.runState.collectedGems.has(id)).toBe(true);
  for(const platform of FROST_RIDGE.platforms!) expect(route.supports.has(platform.id),platform.id).toBe(true);
  expect(route.events.filter(e=>['damage','recover','spring'].includes(e.type))).toEqual([]);
  expect(route.events.filter(e=>e.type==='checkpoint').map(e=>e.entityId)).toEqual([1,2,3,2,1,2,3].map(i=>`frost-checkpoint-${i}`));
  expect(route.scene.session.results.has('frost')).toBe(true);
});
const exits=[360,2350,3650];
it.each(exits)('measures release/reversal/held movement and boundary jumps at snow exit %i', edge => {
  // Explicit velocity/contact seams, separate from the entrance-to-finish journeys.
  for(const speed of [80,220]) for(const command of [-1,0,1]) {
    const p=createPlayer(edge-1,FROST_RIDGE); p.vx=speed;
    const bodies=platformBodiesAt(FROST_RIDGE.platforms,0);
    let max=p.x;
    for(let f=0;f<60;f++) { simulatePlayer(p,{horizontal:command,jumpPressed:false,jumpHeld:false},FROST_RIDGE,1/60,bodies); max=Math.max(max,p.x); }
    if(command===0) { expect(p.vx).toBe(0); expect(max-edge).toBeLessThan(25); }
    if(command===-1) { expect(p.vx).toBeLessThan(0); expect(max-edge).toBeLessThan(30); }
    if(command===1) { expect(p.x-edge).toBeGreaterThan(180); expect(p.vx).toBeGreaterThan(150); }
    expect(p.onGround).toBe(true);
  }
  for(const onset of [-12,0,12]) {
    const p=createPlayer(edge+onset,FROST_RIDGE); p.vx=220;
    for(let f=0;f<90;f++) simulatePlayer(p,{horizontal:f<35?1:0,jumpPressed:f===0,jumpHeld:f<16},FROST_RIDGE,1/60,platformBodiesAt(FROST_RIDGE.platforms,0));
    expect(p.onGround).toBe(true);
    expect(surfaceAt(FROST_RIDGE,p.x).material).toBeUndefined();
    // A boundary hop may deliberately board the normal-grip return. Its real edge reconnects to snow.
    if(p.platformId) {
      for(let f=0;f<180 && p.x<3860;f++) simulatePlayer(p,{horizontal:1,jumpPressed:false,jumpHeld:false},FROST_RIDGE,1/60,platformBodiesAt(FROST_RIDGE.platforms,0));
      for(let f=0;f<30;f++) simulatePlayer(p,{horizontal:0,jumpPressed:false,jumpHeld:false},FROST_RIDGE,1/60,platformBodiesAt(FROST_RIDGE.platforms,0));
    }
    expect(p.platformId).toBeNull();
    expect(p.onGround).toBe(true);
  }
});
it('retains the collision-slab route envelope and reconnects every failed jump to terrain', () => {
  // Collision-envelope invariant only: the 10px collider is unchanged.
  // Whole illustrated source clearance retains its historical FAIL under the diagnostic exception.
  for(const platform of FROST_RIDGE.platforms!) {
    for(let x=platform.from.x-24;x<=platform.from.x+platform.width+24;x+=2) {
      expect(surfaceY(FROST_RIDGE,x)-platform.from.y-10,platform.id).toBeGreaterThanOrEqual(48);
    }
    expect(platform.from).toEqual(platform.to);
  }
  expect(trailPosition(FROST_RIDGE,2600,540)).toBeGreaterThan(trailPosition(FROST_RIDGE,1350,380));
});

it('detects removal of snow-return support and removal of the spring bypass input', () => {
  // Explicit fault-injection seam after selecting the real Frost identity.
  const missing=frostPilot();
  (missing.scene as unknown as {level:LevelData}).level={...FROST_RIDGE,platforms:[]};
  missing.run(FROST_MAIN.slice(0, -1));
  missing.run(FROST_DOWN_SUMMIT);
  expect(()=>missing.run(FROST_UPPER_RETURN)).toThrow(/stalled/);
  const bypass=frostPilot(); bypass.run([walk(3100),walk(3380)]);
  expect(bypass.events.some(e=>e.type==='spring')).toBe(true);
});
it.each(['intro','bowl','upper'])('a missed %s return jump lands on connected terrain and permits another ordinary attempt', chain => {
  const route=frostPilot(); route.run(FROST_MAIN.slice(0, -1));
  route.run(FROST_DOWN_SUMMIT);
  if(chain!=='upper') route.run(FROST_UPPER_RETURN);
  if(chain==='intro') route.run(FROST_BOWL_RETURN);
  const takeoff=chain==='upper'?3780:chain==='bowl'?2430:610;
  route.run([walk(takeoff)]);
  route.tick(0,true,false);
  for(let f=0;f<70;f++) route.tick();
  expect(route.player.onGround).toBe(true);
  expect(route.player.platformId).toBeNull();
  expect(route.player.y+34).toBe(surfaceY(FROST_RIDGE,route.player.x));
  route.run(chain==='upper'?FROST_UPPER_RETURN:chain==='bowl'?FROST_BOWL_RETURN:FROST_RETURN.slice(-7));
  expect(route.events.filter(e=>['damage','recover','spring'].includes(e.type))).toEqual([]);
});

it.each(['intro','bowl','upper'])('a higher %s return walk-off miss retains rewards and reconnects to an ordinary retry', chain => {
  const route=frostPilot(); route.run(FROST_MAIN.slice(0, -1));
  route.run(FROST_DOWN_SUMMIT);
  if(chain!=='upper') route.run(FROST_UPPER_RETURN);
  if(chain==='intro') route.run(FROST_BOWL_RETURN);
  const steps=chain==='upper'?FROST_UPPER_RETURN:chain==='bowl'?FROST_BOWL_RETURN:FROST_RETURN.slice(-7);
  route.run(steps.slice(0,chain==='bowl'?8:4));
  expect(route.player.platformId).not.toBeNull();
  const gems=new Set(route.runState.collectedGems);
  const edge=chain==='upper'?3416:chain==='bowl'?1710:330;
  // Explicit input fault injection: miss the higher takeoff by walking off its
  // left edge, then release on the actual connected terrain (no position seam).
  for(let f=0;f<180 && !(route.player.x<edge-12 && route.player.onGround && !route.player.platformId);f++) route.tick(-1);
  for(let f=0;f<60;f++) route.tick();
  expect(route.player.x).toBeLessThan(edge-12);
  expect(route.player.onGround).toBe(true);
  expect(route.player.platformId).toBeNull();
  expect(route.player.y+34).toBe(surfaceY(FROST_RIDGE,route.player.x));
  expect(route.runState.collectedGems).toEqual(gems);
  // Walk right along connected terrain to the snow approach; uphill ice is unnecessary.
  route.run(steps);
  expect(route.events.filter(e=>['damage','recover','spring'].includes(e.type))).toEqual([]);
});
