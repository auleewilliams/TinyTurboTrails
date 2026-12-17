import { beforeFrostRollout } from './frost-ground-rollout-preservation.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { beforeFrostGround, frostGroundRecord, frostGroundBindings, verifyFrostGroundFiles } from './frost-ground-preservation.mjs';
import { beforeFrostExtension } from './frost-extension-preservation.mjs';
import { beforeFrostTrial } from './frost-trial-preservation.mjs';
import { frostSlimeRecord } from './frost-slime-preservation.mjs';
const hash = b => createHash('sha256').update(b).digest('hex');
test('new material, source packet and helper identities reject corruption independently of historical projections', () => {
  verifyFrostGroundFiles();
  for (const path of ['src/world/frost-ground.ts', 'public/assets/frost/ground-ice-v1/terrain.png', 'public/assets/frost/ground-ice-v1/ice.png', 'assets/source/frost/ground-ice-v1/Terrain1-raw.png', 'assets/source/frost/ground-ice-v1/Ice1-raw.png']) {
    assert.ok(frostGroundBindings[path]);
    assert.throws(() => verifyFrostGroundFiles(url => {
      const bytes = readFileSync(url);
      return url.pathname.endsWith('/' + path) ? Buffer.concat([bytes, Buffer.from('corrupt')]) : bytes;
    }), /exact bounded source\/asset bytes/);
  }
});
