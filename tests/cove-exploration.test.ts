import { expect, it } from 'vitest';
import { createPlayer, surfaceAt, surfaceY } from '../src/game/movement';
import { createRun, damagePlayer, entityPosition, recoverFromFall } from '../src/game/interactions';
import { scoreRun } from '../src/game/scoring';
import { SANDY_COVE } from '../src/world/sandy-cove';
import { hasFixedSupport, validateLevel } from '../src/world/level';
import { covePilot, coveRewards, jumpAcrossBay, COVE_LOWER, COVE_SUPPORT_APPROACH, walk, jump, drop } from './cove-pilot';
import { neutral } from './sunset-pilot';

const sandPile = SANDY_COVE.entities.find(entity => entity.kind === 'sand-pile')!;
const snorkels = SANDY_COVE.entities.filter(entity => entity.kind === 'slime');
const headland = SANDY_COVE.entities.find(e => e.kind === 'decoration' && e.asset === 'sandcastle')!;
const rewardPlatforms = SANDY_COVE.platforms!.filter(p => !snorkels.some(s => s.patrol?.supportId === p.id));

it('preserves Cove totals and collectible identities with three firm checkpoints and one optional spring', () => {
  expect(()=>validateLevel(SANDY_COVE)).not.toThrow();
  expect(SANDY_COVE.entities.filter(e=>e.kind==='gem').map(e=>e.id).sort()).toEqual([
    ...Array.from({length:36},(_,i)=>`cove-gem-${i+1}`),...Array.from({length:6},(_,i)=>`cove-bonus-${i+1}`),
  ].sort());
  expect(SANDY_COVE.entities.filter(e=>['special','hazard','crumbling-ledge'].includes(e.kind))).toEqual([]);
  expect(SANDY_COVE.entities.filter(e=>e.kind==='spring')).toHaveLength(1);
  expect(SANDY_COVE.checkpoints).toHaveLength(3);
  for(const p of [SANDY_COVE.start,...SANDY_COVE.checkpoints,SANDY_COVE.retrace!]) {
    expect(hasFixedSupport(SANDY_COVE,p)).toBe(true);
    for(const x of [p.x-9,p.x,p.x+9]) expect(surfaceAt(SANDY_COVE,x).material).toBeUndefined();
  }
});
it('keeps two short pool beds and bay shallows continuous with brief sand and unchanged movement multipliers', () => {
  expect(SANDY_COVE.surfaces.filter(s=>s.material==='water').map(s=>[s.x1,s.x2,s.speedMultiplier])).toEqual([[1660,1860,.65],[2200,2500,.65],[3040,3220,.65]]);
  expect(SANDY_COVE.surfaces.filter(s=>s.material==='sand').map(s=>[s.x1,s.x2,s.speedMultiplier])).toEqual([[75,105,.8],[520,600,.8]]);
  for(const [i,s] of SANDY_COVE.surfaces.entries()) {
    const next=SANDY_COVE.surfaces[i+1];
    if(next) {expect(s.x2).toBe(next.x1);expect(s.y2).toBe(next.y1);}
    expect(Math.abs((s.y2-s.y1)/(s.x2-s.x1))).toBeLessThanOrEqual(.65);
  }
});
it.each([[.016],[.032],[.01,.022,.016]].map(cadence=>({cadence})))('finishes and replays the lower route with no optional support, spring, damage or recovery at %j cadence', ({cadence}) => {
  const route=covePilot(cadence);route.run(COVE_LOWER);
  expect(route.scene.screenState).toBe('finish');
  expect(route.events.filter(e=>['spring','damage','recover'].includes(e.type))).toEqual([]);
  expect(route.supports.size).toBe(0);expect(route.runState.health).toBe(3);
  route.scene.activateFinish('Again');expect(route.scene.playerX).toBe(60);
  const replay=(route.scene as unknown as {run: typeof route.runState}).run;
  expect(replay.collectedGems.size).toBe(0);expect(replay.seconds).toBe(0);
});
it.each([[.016],[.032],[.01,.022,.016]].map(cadence=>({cadence})))('earns all 42 gems through complete ordinary-input discoveries at %j cadence', ({cadence})=>{
  const route=coveRewards(cadence);
  expect(route.scene.screenState).toBe('finish');expect(route.runState.collectedGems.size).toBe(42);
  expect(route.scene.education.letterCount).toBe(4);
  expect(route.events.filter(e => e.type === 'spring')).toHaveLength(1);
  expect(route.events.filter(e=>['damage','recover'].includes(e.type))).toEqual([]);
});
it('lands a short jump in the sand and lets Henry jump up through the spring for another try', () => {
  const route = covePilot([1 / 60]);
  const { player, tick, events } = route;
  const spring = SANDY_COVE.entities.find(e => e.kind === 'spring')!;
  route.run([walk(2810)]);
  jumpAcrossBay(route, 0.05);
  expect(player.platformId).toBeNull();
  for (let f = 0; f < 60 && !player.onGround; f++) tick(1);
  expect(route.supportOrder).toEqual(['cove-bay-ledge-1', 'cove-bay-ledge-2']);
  expect(player.y + 34).toBe(surfaceY(SANDY_COVE, player.x));
  expect(surfaceAt(SANDY_COVE, player.x).material).not.toBe('water');

  route.run([walk(spring.x)]);
  for (let f = 0; f < 30 && player.y + 34 >= spring.y; f++) tick(0, f === 0, true);
  expect(player.y + 34).toBeLessThan(spring.y);
  const launches = () => events.filter(e => e.type === 'spring').length;
  expect(launches()).toBe(0);
  // Come down on the coil twice without steering away.
  for (let f = 0; f < 120 && launches() < 2; f++) tick();
  expect(launches()).toBe(2);
  expect(events.filter(e => e.type === 'damage' || e.type === 'recover')).toEqual([]);
});
it('requires a fresh spade action on the beach and lets Henry jump through the finished castle', () => {
  const { scene, run, runState, player, tick } = covePilot([.01, .022, .016]);
  const useSpade = () => scene.handleMenuInput({ ...neutral, activityPressed: true });
  const prompt = () => scene.menuTargets.find(target => target.label === 'Build a sandcastle');
  run([walk(sandPile.x - 120)]);
  expect(scene.discoveryDescription).toContain('picture of a sandcastle');
  expect(prompt()).toBeUndefined();
  useSpade();
  run([walk(sandPile.x - 32)]);
  expect(scene.discoveryDescription).toContain('Build a sandcastle');
  const previousTap = prompt()!.action;
  tick(0, true);
  expect(prompt()).toBeUndefined();
  useSpade();
  run([walk(sandPile.x + 80)]);
  previousTap();
  expect(scene.discoveryDescription).toContain('picture of a sandcastle');
  expect(prompt()).toBeUndefined();
  run([walk(sandPile.x + 32)]);
  expect(prompt()).toBeDefined();

  const score = scoreRun(SANDY_COVE.id, runState, false);
  const letters = scene.education.letterCount;
  const { x, y } = player;
  useSpade();
  expect(scene.inStation).toBe(true);
  expect(prompt()).toBeUndefined();
  expect(scene.sandcastleDescription).toBe('');
  for (let i = 0; i < 42; i++) tick();
  const castle = entityPosition(runState, sandPile).castle!;
  scene.handleMenuInput({ ...neutral, activityHeld: true, horizontal: 1, jumpPressed: true });
  scene.handleMenuInput(neutral);
  scene.handleMenuInput({ ...neutral, jumpPressed: true });
  expect(scene.stationDescription).toContain('Aim for a gold mark');
  expect(castle.parts).toEqual([]);
  const press = (horizontal = 0, vertical = 0) => {
    scene.handleMenuInput({ ...neutral, horizontal, vertical, jumpPressed: !horizontal && !vertical });
    scene.handleMenuInput(neutral);
  };
  press(1); press(); press(); // Repeated confirm leaves one turret.
  press(0, -1); press(1); press();
  press(0, -1); press(0, -1); press(-1); press();
  expect(scene.stationDescription).toContain('Left Turret, Middle Fan shell, Left Forked flag');
  expect(castle.parts).toHaveLength(3);
  press(0, 1); press(1); press(1); press();
  expect(scene.stationDescription).toContain('Right Forked flag');
  press(0, -1); // Only a preview.
  scene.exitStation();
  expect(player).toMatchObject({ x, y, vx: 0, jumpBufferSeconds: 0 });
  expect(scoreRun(SANDY_COVE.id, runState, false)).toEqual(score);
  expect(scene.education.letterCount).toBe(letters);
  scene.menuTargets.find(target => target.label === 'Decorate')!.action();
  expect(scene.stationDescription).toContain('Left Turret, Middle Fan shell, Right Forked flag');
  scene.handleMenuInput(neutral);
  scene.menuTargets.find(target => target.label === 'Star flag')!.action();
  scene.aimStation(212, 90);
  scene.menuTargets.find(target => target.label === 'Place')!.action();
  expect(scene.stationDescription).toContain('Right Star flag');
  scene.menuTargets.find(target => target.label === 'Undo')!.action();
  expect(scene.stationDescription).toContain('Right Forked flag');
  scene.exitStation();
  run([jump(sandPile.x, sandPile.y), walk(sandPile.x - 32)]);
  expect(player.platformId).toBeNull();
  expect(scene.sandcastleDescription).toContain('Sandcastle built');
  run([walk(sandPile.x + 80)]);
  expect(scene.discoveryDescription).toBe('');
  run(COVE_LOWER);
  scene.activateFinish('Again');
  run([walk(sandPile.x - 120)]);
  expect(scene.discoveryDescription).toContain('picture of a sandcastle');
  run([walk(sandPile.x)]);
  expect(prompt()).toBeDefined();
});

it('turns a quick tap from each beach gem into one safe bounce and a landing on the rock', () => {
  const route = covePilot([.01, .022, .016]);
  for (const slime of snorkels) {
    const gem = SANDY_COVE.entities.find(e => e.kind === 'gem' && e.x >= slime.patrol!.minX && e.x <= slime.patrol!.maxX)!;
    route.run([walk(gem.x)]);
    expect(route.runState.collectedGems.has(gem.id)).toBe(true);
    route.tick(0, true, false);
    for (let f = 0; f < 60 && !route.player.automaticBounce; f++) route.tick();
    expect(route.player.vy).toBeLessThan(0);
    for (let f = 0; f < 60 && !route.player.onGround; f++) route.tick();
    expect(route.events.filter(e => e.entityId === slime.id)).toEqual([{ type: 'squash', entityId: slime.id }]);
    expect(route.player.platformId).toBe(slime.patrol!.supportId);
  }
  expect(route.runState.health).toBe(3);
});

it('keeps a sideways bump on the rock separate from a deliberate second jump', () => {
  const route = covePilot([1 / 60]);
  const slime = snorkels[1];
  const edge = slime.x - 50;
  route.run([walk(edge), jump(edge, slime.y)]);
  for (let f = 0; f < 60 && route.runState.health === 3; f++) route.tick(1);
  for (let f = 0; f < 60 && !route.player.onGround; f++) route.tick();
  expect(route.events.filter(e => e.entityId === slime.id).map(e => e.type)).toEqual(['damage']);
  expect(route.player.platformId).toBe(slime.patrol!.supportId);
  route.run([jump(slime.x, slime.y)]);
  expect(route.events.filter(e => e.entityId === slime.id).map(e => e.type)).toEqual(['damage', 'squash']);
  expect(route.runState.health).toBe(2);
});

it('can walk beneath all three snorkels and stomp them on the run back to the dunes', () => {
  const route = covePilot();
  route.run([walk(SANDY_COVE.checkpoints.at(-1)!.x)]);
  expect(route.events.some(e => e.type === 'squash')).toBe(false);
  const returning = [...snorkels].reverse();
  for (const slime of returning) {
    for (let f = 0; f < 600 && route.player.x > slime.x + 95; f++) route.tick(-1);
    route.tick(-1, true, true);
    for (let f = 0; f < 90 && !route.player.onGround; f++) route.tick(-1, false, true);
  }
  expect(route.events.filter(e => e.type === 'squash').map(e => e.entityId)).toEqual(returning.map(s => s.id));
  expect(route.events.filter(e => e.type === 'damage' || e.type === 'recover')).toEqual([]);
});

it.each(rewardPlatforms.map((platform,index)=>({platform,index})))('misses the actual union edge of $platform.id, lands supported and rejoins both banks before retrying',({platform,index})=>{
  for(const cadence of [[.016],[.032]]) for(const direction of [-1,1] as const) {
    const route=covePilot(cadence);route.run(COVE_SUPPORT_APPROACH[index]);
    expect(route.player.platformId).toBe(platform.id);
    if(index===6&&direction===1)route.run([walk(3400),jump(3510,272)]);
    const edge=direction<0?platform.from.x:platform.from.x+platform.width;
    // The spring ledge ends over a slope. Keep walking to the flat headland.
    const target = index === 6 && direction === 1 ? headland.x : edge + direction * 28;
    route.run([drop(edge,direction,target,surfaceY(SANDY_COVE,target))]);
    expect(direction<0?route.player.x+9<edge:route.player.x-9>edge).toBe(true);
    expect(route.player.platformId).toBeNull();expect(route.player.onGround).toBe(true);
    // Continue away from the miss, reverse to the far bank and retry the support.
    const pool=SANDY_COVE.surfaces.find(s=>s.material==='water'
      &&platform.from.x>=s.x1&&platform.from.x<s.x2);
    const banks=pool?[pool.x1-60,pool.x2+80]:index===0?[840,1320]:[2920,SANDY_COVE.checkpoints[2].x];
    route.run([walk(banks[0]),walk(banks[1]),...COVE_SUPPORT_APPROACH[index]]);
    expect(route.player.platformId).toBe(platform.id);
    expect(route.events.filter(e=>['spring','damage','recover'].includes(e.type))).toEqual([]);
  }
});
it('keeps the castle, earned rewards and completion through retracing and checkpoint recovery',()=>{
  const route = covePilot();
  route.run([walk(sandPile.x)]);
  const action = (label: string) => route.scene.menuTargets.find(target => target.label === label)!.action();
  action('Build a sandcastle');
  route.scene.handleMenuInput(neutral);
  for (let i = 0; i < 40; i++) route.tick();
  action('Spiral shell');
  route.scene.aimStation(101, 132);
  action('Place');
  action('Exit');
  route.run(COVE_LOWER);const gems=new Set(route.runState.collectedGems);
  route.scene.activateFinish('Build');route.scene.menuTargets.find(t=>t.label==='Find more letters')!.action();
  for(const cp of [...SANDY_COVE.checkpoints].reverse()) {
    route.run([walk(cp.x)]);expect(route.runState.checkpointId).toBe(cp.id);
    const before=route.events.filter(e=>e.type==='checkpoint').length;
    for(let f=0;f<30;f++)route.tick();expect(route.events.filter(e=>e.type==='checkpoint')).toHaveLength(before);
    for(const cause of ['fall','health']) {
      if(cause==='fall')recoverFromFall(route.runState,route.player,[],SANDY_COVE);
      else {route.runState.health=1;route.runState.invulnerableSeconds=0;damagePlayer(route.runState,route.player,1,[],SANDY_COVE);}
      expect(route.player).toMatchObject({x:cp.x,y:cp.y-34,vx:0,vy:0,onGround:true,platformId:null,jumpBufferSeconds:0});
      expect(route.runState.collectedGems).toEqual(gems);expect(route.scene.session.results.has('cove')).toBe(true);
    }
  }
  route.run([walk(sandPile.x)]);
  action('Decorate');
  expect(route.scene.stationDescription).toContain('Left Spiral shell');
  action('Exit');
  const all=coveRewards();
  for(const cause of ['fall','health']) {
    if(cause==='fall') recoverFromFall(all.runState,all.player,[],SANDY_COVE);
    else {all.runState.health=1;all.runState.invulnerableSeconds=0;damagePlayer(all.runState,all.player,1,[],SANDY_COVE);}
    expect(all.runState.collectedGems.size).toBe(42);
    expect(all.scene.session.results.has('cove')).toBe(true);
    expect(all.player).toMatchObject({vx:0,vy:0,onGround:true,platformId:null});
  }
  const player=createPlayer(60,SANDY_COVE),run=createRun(SANDY_COVE);player.vx=200;player.vy=100;
  recoverFromFall(run,player,[],SANDY_COVE);expect(player).toMatchObject({x:60,y:326,vx:0,vy:0,onGround:true});
});

it.each([[.016],[.032]].map(cadence=>({cadence})))('crosses the dry upper bay reversibly without launching the spring at $cadence',({cadence})=>{
  const route=covePilot(cadence);
  route.run([walk(2940),jump(3020,272),walk(3060),jump(3170,260),walk(3270),jump(3390,272),walk(3400),jump(3510,272),walk(3520)]);
  route.run([walk(3500),jump(3400,272),walk(3380),jump(3260,260),walk(3140),jump(3040,272),walk(3020),walk(2920)]);
  expect(route.player.platformId).toBeNull();expect(route.player.onGround).toBe(true);
  expect(route.events.filter(e=>['spring','damage','recover'].includes(e.type))).toEqual([]);
  route.run(COVE_LOWER);expect(route.scene.screenState).toBe('finish');
});
it.each([[.016],[.032]].map(cadence=>({cadence})))('takes off at reduced water speed and settles on each pool stone at $cadence',({cadence})=>{
  for(const platform of SANDY_COVE.platforms!.filter(p=>p.id.includes('pool-stone'))) {
    const route=covePilot(cadence);route.run([walk(platform.from.x-40)]);
    for(let f=0;f<80&&route.player.x<platform.from.x-8;f++)route.tick(1);
    expect(route.player.vx).toBeGreaterThan(130);expect(route.player.vx).toBeLessThanOrEqual(143);
    route.run([jump(platform.from.x+platform.width/2,platform.from.y)]);
    expect(route.player.platformId).toBe(platform.id);expect(route.player.onGround).toBe(true);
    expect(route.events.filter(e=>['spring','damage','recover'].includes(e.type))).toEqual([]);
  }
});
