import { DatabaseSync } from 'node:sqlite';
import { BOARD_SIZE, SCORE_RULES_VERSION, pointsNeeded, wouldPlace, type BoardRow, type Boards, type Submission } from '../game/leaderboard';
import type { CompetitiveScore } from '../game/scoring';

function mondayUtc(now: number): number {
  const date = new Date(now);
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  return date.setUTCHours(0, 0, 0, 0);
}

export class ScoreStore {
  readonly db: DatabaseSync;

  constructor(path: string) {
    this.db = new DatabaseSync(path);
    // Keep schema changes additive so an older server can still read this volume.
    this.db.exec(`
      PRAGMA busy_timeout = 5000;
      CREATE TABLE IF NOT EXISTS scores (
        id INTEGER PRIMARY KEY,
        version INTEGER NOT NULL,
        trail TEXT NOT NULL,
        initials TEXT NOT NULL,
        score INTEGER NOT NULL,
        gems INTEGER NOT NULL,
        stars INTEGER NOT NULL,
        slimes INTEGER NOT NULL,
        elapsedTenths INTEGER NOT NULL,
        posted INTEGER NOT NULL
      ) STRICT;
      CREATE INDEX IF NOT EXISTS scores_by_trail ON scores(version, trail, posted);
    `);
  }

  boards(trail: string, now: number): Boards {
    // Rank after filtering by week, so an older personal best cannot hide a weekly score.
    const query = this.db.prepare(`
      SELECT initials, score, elapsedTenths FROM (
        SELECT *, row_number() OVER (
          PARTITION BY initials ORDER BY score DESC, posted, id
        ) AS place FROM scores WHERE version = ? AND trail = ? AND posted >= ?
      ) WHERE place = 1 ORDER BY score DESC, posted, id LIMIT ?
    `);
    const top = (since: number): BoardRow[] =>
      query.all(SCORE_RULES_VERSION, trail, since, BOARD_SIZE).map(row => ({
        initials: String(row.initials), score: Number(row.score), elapsedTenths: Number(row.elapsedTenths),
      }));
    return { weekly: top(mondayUtc(now)), allTime: top(0) };
  }

  submit(trail: string, initials: string, run: CompetitiveScore, now: number): Submission {
    // Recheck both the cutoff and the initials in the same transaction as the insert.
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const boards = this.boards(trail, now);
      let result: Submission;
      if (pointsNeeded(boards, run.total)) result = { status: 'missed', boards };
      else if (!wouldPlace(boards.weekly, run.total, initials) && !wouldPlace(boards.allTime, run.total, initials)) {
        result = { status: 'best', boards };
      } else {
        this.db.prepare(`
          INSERT INTO scores (version, trail, initials, score, gems, stars, slimes, elapsedTenths, posted)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(SCORE_RULES_VERSION, trail, initials, run.total, run.gems, run.stars, run.slimes, run.elapsedTenths, now);
        result = { status: 'saved', boards: this.boards(trail, now) };
      }
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  remove(trail: string, initials: string): number {
    const result = this.db.prepare('DELETE FROM scores WHERE version = ? AND trail = ? AND initials = ?')
      .run(SCORE_RULES_VERSION, trail, initials);
    return Number(result.changes);
  }
}
