export const SCORE_RULES_VERSION = 1;
export const BOARD_SIZE = 10;

export interface BoardRow {
  initials: string;
  score: number;
  elapsedTenths: number;
}

export interface Boards {
  weekly: BoardRow[];
  allTime: BoardRow[];
}

export interface Qualification {
  boards: Boards;
  score: number;
  ticket?: string;
  /** The run places, but this visitor has no saves left on this trail today. */
  limited?: true;
}

export interface Submission {
  boards: Boards;
  status: 'saved' | 'best' | 'missed' | 'limited';
}

/** An earlier tie wins, including a tie for the last place. */
export function pointsNeeded(boards: Boards, score: number): number {
  const cutoff = (rows: BoardRow[]) => (rows[BOARD_SIZE - 1]?.score ?? -1) + 1;
  return Math.max(0, Math.min(cutoff(boards.weekly), cutoff(boards.allTime)) - score);
}

export function wouldPlace(rows: BoardRow[], score: number, initials: string): boolean {
  const best = rows.find(row => row.initials === initials);
  return best ? score > best.score : rows.length < BOARD_SIZE || score > rows[BOARD_SIZE - 1].score;
}
