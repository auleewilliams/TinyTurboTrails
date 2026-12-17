import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { decodePng } from './timbers-art.mjs';
import { assertPngPixelContract } from './png-pixel-contract.mjs';

const source = 'assets/source/timbers/tree-v1/';
const record = JSON.parse(readFileSync(source + 'preparation.json'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

test('whole-tree uniform preparation reproduces exact RGBA and same-encoder PNG bytes', () => {
  assert.equal(hash(readFileSync(source + record.source.image)), record.source.sha256);
  const temporary = mkdtempSync(join(tmpdir(), 'timbers-tree-'));
  try {
    for (const directory of ['first', 'second']) execFileSync(process.execPath,
      ['scripts/prepare-timbers-tree.mjs', join(temporary, directory)]);
    const shipped = readFileSync('public/assets/timbers/tree-v1/tree.png');
    assert.equal(hash(shipped), record.native.pngSha256);
    const regenerated = readFileSync(join(temporary, 'first/tree.png'));
    assertPngPixelContract(regenerated, shipped, record.native);
    assert.deepEqual(regenerated, readFileSync(join(temporary, 'second/tree.png')), 'same-encoder bytes');
    const regeneratedRecord = JSON.parse(readFileSync(join(temporary, 'first/preparation.json')));
    assert.equal(regeneratedRecord.native.pngSha256, hash(regenerated), 'generated metadata binds its actual PNG');
    // The terrain inventory changes independently of the tree artwork.
    regeneratedRecord.native.pngSha256 = record.native.pngSha256;
    for (const key of ['source', 'uniformScale', 'method', 'native', 'grounding']) {
      assert.deepEqual(regeneratedRecord[key], record[key]);
    }
    assert.deepEqual(readFileSync(join(temporary, 'first/manifest.json')), readFileSync('public/assets/timbers/tree-v1/manifest.json'));
  } finally { rmSync(temporary, { recursive: true, force: true }); }
});

test('the tree has six separate outer limbs and a contiguous broad foot, without editing alpha', () => {
  const image = decodePng(readFileSync('public/assets/timbers/tree-v1/tree.png'));
  const a = (x, y) => image.data[(y * image.width + x) * 4 + 3];
  const regions = (left, right) => {
    let count = 0, previous = false;
    for (let y = 100; y < 850; y++) {
      let pixels = 0;
      for (let x = left; x < right; x++) if (a(x, y) >= 128) pixels++;
      const occupied = pixels >= 6;
      if (occupied && !previous) count++;
      previous = occupied;
    }
    return count;
  };
  assert.equal(regions(0, 300), 4, 'four left scenic limbs');
  assert.equal(regions(470, 576), 2, 'two right scenic limbs');
  const foot = record.grounding;
  for (let x = foot.baseLeft; x < foot.baseRight; x++) assert.ok(a(x, foot.baseRow) >= 128);
  assert.equal(foot.contiguousPixels, 210);
  const manifest = JSON.parse(readFileSync('public/assets/timbers/tree-v1/manifest.json'));
  assert.equal(manifest.y + foot.baseRow + 1, foot.worldPlane);
});
