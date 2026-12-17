import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { beforeHudRibbon, hudRibbonRecord, beforeHudFixture, hudFixtureRecord } from './hud-ribbon-preservation.mjs';
import { beforePlainsContour } from './plains-contour-preservation.mjs';
import { beforeSiteArt } from './site-art-preservation.mjs';
import { beforeOwnerHud } from './hud-owner-preservation.mjs';
import { beforeFrostRollout } from './frost-ground-rollout-preservation.mjs';
import { beforeFrostTrial } from './frost-trial-preservation.mjs';
import { beforeTouchPresentation } from './touch-presentation.mjs';
// Historical ribbon oracles receive exact current-main bytes after the newer tablet layer.
const readBeforeTouch = path => beforeTouchPresentation(path, readFileSync(path));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
test('composed Plains consumer preserves unknown HUD and physics bytes while owner entry normalizes HUD', () => {
  const composed = (path, bytes) => beforePlainsContour(path, beforeSiteArt(path, bytes));
  for (const path of ['src/game/hud.ts', 'src/game/movement.ts']) {
    const bytes = readBeforeTouch(path), bad = Buffer.concat([bytes, Buffer.from('\n// unrelated mutation')]);
    assert.equal(composed(path, bytes), bytes, 'unknown current path retains buffer identity');
    assert.equal(composed(path, bad), bad, 'unknown corrupted path retains buffer identity');
    assert.equal(beforeFrostTrial(path, bytes), bytes, 'Frost chain does not own these paths');
  }
  const path = 'src/game/hud.ts', bytes = readBeforeTouch(path);
  const record = JSON.parse(readFileSync('assets/source/hud-owner-layout/presentation.json'));
  assert.equal(hash(beforeOwnerHud(path, bytes)), record.files[path].baselineSha256);
  assert.throws(() => beforeOwnerHud(path, Buffer.concat([bytes, Buffer.from(' ')])));
});
