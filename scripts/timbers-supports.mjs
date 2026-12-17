import { readFileSync } from 'node:fs';

/** Derive the art mapping from the playable boughs. The original inventory
 * describes the first artwork rollout and remains part of its provenance. */
async function loadLevel() {
  const level = new URL('../src/world/treetop-timbers.ts', import.meta.url);
  if (process.features.typescript) return import(level.href);
  // Node 22.12 needs explicit type stripping. This level has only type imports.
  const { transformSync } = await import('rolldown/utils');
  const { code } = transformSync('treetop-timbers.ts', readFileSync(level, 'utf8'), {});
  return import(`data:text/javascript,${encodeURIComponent(code)}`);
}

export const timbersSupports = (await loadLevel()).TREETOP_TIMBERS.platforms;
