import { expect,it } from 'vitest';
import { SANDY_COVE } from '../src/world/sandy-cove';
import { covePilot,walk,jump } from './cove-pilot';
it('moves ONLY bonus4 above bay2 and collects same optionalID by accepted platform approach',()=>{
 const gem=SANDY_COVE.entities.find(e=>e.id==='cove-bonus-4')!;expect([gem.x,gem.y]).toEqual([3240,242]);expect(SANDY_COVE.entities.filter(e=>e.kind==='gem')).toHaveLength(42);
 const p=covePilot();p.run([walk(2940),jump(3020,272),walk(3080),jump(3170,260),walk(3200)]);expect(p.runState.collectedGems.has(gem.id)).toBe(false);
 p.run([walk(3240)]);expect(p.runState.collectedGems.has(gem.id)).toBe(true);expect(p.events.filter(e=>e.type==='gem'&&e.entityId===gem.id)).toHaveLength(1);
});
