import { readFileSync } from 'node:fs';

/** Load a data-only trail module with type imports for the artwork tools. */
export async function loadLevelData(name) {
  const level = new URL(`../src/world/${name}.ts`, import.meta.url);
  if (process.features.typescript) return import(level.href);
  // Node 22.12 needs explicit type stripping.
  const { transformSync } = await import('rolldown/utils');
  const { code } = transformSync(`${name}.ts`, readFileSync(level, 'utf8'), {});
  return import(`data:text/javascript,${encodeURIComponent(code)}`);
}
