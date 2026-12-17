import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { beforeFrostRollout, frostRolloutRecord } from './frost-ground-rollout-preservation.mjs';
import { verifyFrostGroundFiles, beforeFrostGround } from './frost-ground-preservation.mjs';
const hash = b => createHash('sha256').update(b).digest('hex');
test('rollout never normalizes level, physics, images, approvals or unrelated sources', () => {
  for (const path of ['src/world/frost-ridge.ts', 'src/game/movement.ts', 'public/assets/frost/ground-ice-v1/terrain.png', 'public/assets/frost/ground-ice-v1/ice.png', 'assets/source/frost/ground-ice-v1/originals/approval/bounded-ground-application.json']) {
    const bytes = readFileSync(path), bad = Buffer.concat([bytes, Buffer.from(' ')]);
    assert.equal(beforeFrostRollout(path, bytes), bytes);
    assert.equal(beforeFrostRollout(path, bad), bad);
  }
});
