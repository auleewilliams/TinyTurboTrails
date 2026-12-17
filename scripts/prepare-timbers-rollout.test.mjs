import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { alphaBounds, crop, decodePng } from './timbers-art.mjs';
import { assertPngPixelContract } from './png-pixel-contract.mjs';
import { timbersSupports as supports } from './timbers-supports.mjs';

const source = 'assets/source/timbers/rollout-v1/';
const kit = 'public/assets/timbers/terrain-kit-v1/';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const record = JSON.parse(readFileSync(source + 'preparation.json'));
const accepted = JSON.parse(readFileSync(source + 'accepted-preview.json'));

test('rollout preserves accepted artwork and all twelve preview mappings', () => {
  for (const [path, expected] of Object.entries(accepted.files)) {
    if (path.startsWith('public/assets/timbers/') && path.endsWith('.png')) {
      assert.equal(hash(readFileSync(path)), expected, path);
    }
  }
  const before = JSON.parse(readFileSync(source + 'accepted-manifest.json'));
  const after = JSON.parse(readFileSync(kit + 'manifest.json'));
  assert.deepEqual(after.ground, before.ground);
  for (const [id, piece] of Object.entries(before.platforms)) assert.deepEqual(after.platforms[id], piece, id);
  assert.equal(Object.keys(before.platforms).length, 12);
  assert.equal(Object.keys(after.platforms).length, 44);
});

test('rollout exact pixels, PNG structure, provenance and same-encoder determinism reproduce', () => {
  const temporary = mkdtempSync(join(tmpdir(), 'timbers-rollout-'));
  try {
    for (const sub of ['first', 'second']) execFileSync(process.execPath, ['scripts/prepare-timbers-rollout.mjs', join(temporary, sub)]);
    const regenerated = JSON.parse(readFileSync(join(temporary, 'first/rollout-preparation.json')));
    for (const [name, expected] of Object.entries(record.records)) {
      const shipped = readFileSync(kit + name), first = readFileSync(join(temporary, 'first', name));
      assert.equal(hash(shipped), expected.pngSha256);
      assertPngPixelContract(first, shipped, expected);
      assert.deepEqual(first, readFileSync(join(temporary, 'second', name)), 'same-encoder bytes');
      assert.equal(hash(first), regenerated.records[name].pngSha256);
      // Compressed bytes are encoder-dependent; every other record field and RGBA byte is exact.
      regenerated.records[name].pngSha256 = expected.pngSha256;
    }
    assert.deepEqual(regenerated, record);
    assert.deepEqual(readFileSync(join(temporary, 'first/manifest.json')), readFileSync(kit + 'manifest.json'));
    assert.deepEqual(readFileSync(kit + 'rollout-preparation.json'), readFileSync(source + 'preparation.json'));
  } finally { rmSync(temporary, { recursive: true, force: true }); }
});

test('all 44 supported bodies retain whole caps, exact copied pixels and their measured clearance envelopes', () => {
  const master = decodePng(readFileSync(kit + 'branch-master.png'));
  const manifest = JSON.parse(readFileSync(kit + 'manifest.json'));
  const hero = JSON.parse(readFileSync('public/assets/henry/manifest.json'));
  const sheet = decodePng(readFileSync('public/assets/henry/' + hero.image));
  const bounds = ['idle', 'run', 'jump', 'fall'].flatMap(name => hero.animations[name].frames)
    .map(index => alphaBounds(crop(sheet, hero.frames[index])));
  const actorHeight = Math.max(...bounds.map(rect => hero.anchor.y - rect.y));
  const actorHalfWidth = Math.max(...bounds.map(rect => Math.max(hero.anchor.x - rect.x, rect.x + rect.width - hero.anchor.x)));
  assert.deepEqual(Object.keys(manifest.platforms).sort(), supports.map(s => s.id).sort());
  for (const support of supports) {
    const piece = manifest.platforms[support.id], proof = record.records[piece.image];
    assert.equal(piece.width, support.width);
    assert.equal(piece.height, 17);
    // Leave two pixels above Henry, including when standing at either edge.
    const bottom = support.from.y + piece.height;
    for (const lower of supports) {
      if (lower.from.y <= support.from.y || lower.from.x - actorHalfWidth >= support.from.x + support.width
        || lower.from.x + lower.width + actorHalfWidth <= support.from.x) continue;
      if (support.id === 'timber-spring-reward' && lower.id === 'timber-spring-catch') {
        // The spring catch overlaps the reward but must have standing room on its right.
        const clearFrom = Math.max(support.from.x + support.width, lower.from.x);
        assert.ok(lower.from.x + lower.width - clearFrom >= actorHalfWidth * 2);
      } else assert.ok(lower.from.y - bottom >= actorHeight + 2, `${support.id} above ${lower.id}`);
    }
    assert.ok(manifest.ground.y - bottom >= actorHeight + 2, support.id);
    const image = decodePng(readFileSync(kit + piece.image));
    assert.deepEqual(proof.columns.slice(0, 27), Array.from({ length: 27 }, (_, x) => x));
    assert.deepEqual(proof.columns.slice(-27), Array.from({ length: 27 }, (_, x) => master.width - 27 + x));
    for (let x = 0; x < image.width; x++) for (let y = 0; y < image.height; y++) {
      const actual = (y * image.width + x) * 4, original = (y * master.width + proof.columns[x]) * 4;
      assert.deepEqual(image.data.subarray(actual, actual + 4), master.data.subarray(original, original + 4));
    }
    for (let x = 0; x < image.width; x++) assert.ok(image.data[((x === 0 ? 1 : 0) * image.width + x) * 4 + 3] > 0);
  }
});
