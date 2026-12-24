import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

function snapshot(db: DatabaseSync, path: string): void {
  mkdirSync(dirname(path), { recursive: true });
  const temporary = path + '.tmp';
  rmSync(temporary, { force: true });
  try {
    // VACUUM INTO captures a consistent SQLite snapshot even while the service is running.
    db.prepare('VACUUM INTO ?').run(temporary);
    renameSync(temporary, path);
  } finally {
    rmSync(temporary, { force: true });
  }
}

export function dailyBackup(db: DatabaseSync, directory: string, now: Date): void {
  const file = join(directory, 'scores-' + now.toISOString().slice(0, 10) + '.sqlite');
  if (existsSync(file)) return;
  snapshot(db, file);
  const daily = readdirSync(directory).filter(name => /^scores-\d{4}-\d{2}-\d{2}\.sqlite$/.test(name));
  for (const old of daily.sort().slice(0, -7)) rmSync(join(directory, old));
}

export function manualBackup(db: DatabaseSync, directory: string): string {
  const name = 'manual-' + Date.now() + '.sqlite';
  snapshot(db, join(directory, name));
  return name;
}

/** Run only with the writer stopped. Never replace the live file until validation succeeds. */
export function restore(directory: string, name: string, path: string): void {
  if (basename(name) !== name || !name.endsWith('.sqlite')) throw new Error('Expected a backup filename');
  const source = new DatabaseSync(join(directory, name), { readOnly: true });
  try {
    if (source.prepare('PRAGMA integrity_check').get()?.integrity_check !== 'ok') throw new Error('Damaged backup');
    source.prepare('SELECT id, version, trail, initials, score, gems, stars, slimes, elapsedTenths, posted FROM scores LIMIT 1').get();
    if (existsSync(path)) {
      const previous = new DatabaseSync(path);
      try { manualBackup(previous, directory); } finally { previous.close(); }
    }
    snapshot(source, path);
  } finally {
    source.close();
  }
}
