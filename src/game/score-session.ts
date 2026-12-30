import { BOARD_SIZE, pointsNeeded, SCORE_RULES_VERSION, wouldPlace, type Boards, type Qualification, type Submission } from './leaderboard';
import type { CompetitiveScore } from './scoring';
import type { LevelData } from '../world/level';

export const UNAVAILABLE = 'Leaderboard unavailable';
const LIMITED = '5 scores saved today. Try again tomorrow';
type Trail = Pick<LevelData, 'id' | 'name'>;
type Run = {
  trail: Trail;
  sent: number;
  start: Promise<{ token: string; received: number } | undefined>;
  result?: Qualification;
};

export type ScoreView =
  | { kind: 'entry'; trail: Trail; initials: string; score: number; state: 'choose' | 'blocked' | 'best' | 'saving' }
  | { kind: 'boards'; trail: Trail; boards?: Boards; message?: string; highlight?: string };

async function request<T>(path: string, body?: object): Promise<T> {
  const abort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), 5000);
  try {
    const response = await fetch('/api/' + path, {
      method: body ? 'POST' : 'GET', signal: abort.signal, cache: 'no-store',
      headers: body ? { 'Content-Type': 'application/json' } : undefined, body: JSON.stringify(body),
    });
    if (!response.ok) throw response.status;
    return await response.json();
  } finally { clearTimeout(timeout); }
}

function gap(boards: Boards, score: number): string {
  const more = pointsNeeded(boards, score);
  return `${more.toLocaleString('en-US')} more ${more === 1 ? 'point' : 'points'} for the top 10`;
}

// A stale or malformed gateway response must not take down the render loop.
function checkBoards(boards: Boards): void {
  for (const rows of [boards.weekly, boards.allTime]) {
    if (!Array.isArray(rows) || rows.length > BOARD_SIZE || rows.some(row =>
      typeof row.initials !== 'string' || !/^[A-Z]{3}$/.test(row.initials) ||
      !Number.isSafeInteger(row.score) || !Number.isSafeInteger(row.elapsedTenths))) {
      throw new Error(UNAVAILABLE);
    }
  }
}

/** One page session. A late network response cannot open a prompt over a new run. */
export class ScoreSession {
  private run?: Run;
  private lastInitials?: string;
  view?: ScoreView;
  status = '';

  reset(): void {
    this.run = undefined;
    this.view = undefined;
    this.status = '';
  }

  begin(trail: Trail): void {
    const sent = performance.now();
    const start = request<{ token: string }>('runs', { trail: trail.id, version: SCORE_RULES_VERSION })
      .then(({ token }) => ({ token, received: performance.now() })).catch(() => undefined);
    this.run = { trail, sent, start };
  }

  async finish(score: CompetitiveScore): Promise<void> {
    const run = this.run;
    if (!run) return;
    this.status = 'Checking the top 10…';
    const start = await run.start;
    if (run !== this.run) return;
    if (!start) { this.status = UNAVAILABLE; return; }
    const { token, received } = start;
    const { gems, stars, slimes, elapsedTenths } = score;
    // Gameplay starts immediately. Allow the server clock to catch up during the cheer.
    const remaining = received + elapsedTenths * 100 - performance.now();
    if (remaining > 0) await new Promise(resolve => setTimeout(resolve, Math.min(remaining, received - run.sent + 20)));
    if (run !== this.run) return;
    try {
      const result = await request<Qualification>('finish', { token, gems, stars, slimes, elapsedTenths });
      if (run !== this.run) return;
      if (result.score !== score.total) throw new Error('Score rules changed');
      checkBoards(result.boards);
      this.status = result.ticket ? 'Top 10! Enter your initials' : result.limited ? LIMITED : gap(result.boards, result.score);
      run.result = result;
    } catch {
      if (run === this.run) this.status = UNAVAILABLE;
    }
  }

  prompt(): void {
    const result = this.run?.result;
    if (this.view || !this.run || !result?.ticket) return;
    const { score, boards } = result;
    const initials = this.lastInitials ?? 'AAA';
    const best = this.lastInitials && !wouldPlace(boards.weekly, score, initials) && !wouldPlace(boards.allTime, score, initials);
    this.view = { kind: 'entry', trail: this.run.trail, initials, score, state: best ? 'best' : 'choose' };
  }

  async browse(trail: Trail): Promise<void> {
    // A manual Top 10 request during the cheer must not bring initials forward.
    // The finish screen prompts when the cheer has played and the board is closed.
    if (this.view) return;
    const loading: ScoreView = { kind: 'boards', trail };
    this.view = loading;
    try {
      const boards = await request<Boards>('boards/' + trail.id);
      checkBoards(boards);
      if (this.view === loading) this.view = { ...loading, boards };
    } catch {
      if (this.view === loading) this.view = { ...loading, message: UNAVAILABLE };
    }
  }

  close(): void {
    if (this.view?.kind === 'entry') {
      if (this.view.state === 'saving') return;
      if (this.run) this.run.result = undefined;
      if (this.view.state === 'best') this.lastInitials = this.view.initials;
      this.status = this.view.state === 'best' ? 'Kept the existing score' : 'Score skipped';
    }
    this.view = undefined;
  }

  async submit(initials: string): Promise<void> {
    const { view } = this;
    const result = this.run?.result;
    if (view?.kind !== 'entry' || view.state === 'saving' || !result?.ticket) return;
    const saving: ScoreView = { ...view, initials, state: 'saving' };
    this.view = saving;
    try {
      const { status, boards } = await request<Submission>('scores', { ticket: result.ticket, initials });
      if (this.view !== saving) return;
      checkBoards(boards);
      if (status === 'best') {
        this.view = { ...saving, state: 'best' };
        return;
      }
      if (status === 'saved') {
        this.lastInitials = initials;
        this.status = `${initials} · Score saved!`;
      } else this.status = status === 'limited' ? LIMITED : gap(boards, view.score);
      this.view = { kind: 'boards', trail: view.trail, boards, message: this.status,
        highlight: status === 'saved' ? initials : undefined };
    } catch (error) {
      if (this.view !== saving) return;
      if (error === 422) {
        this.view = { ...saving, state: 'blocked' };
        return;
      }
      this.status = UNAVAILABLE;
      this.view = { kind: 'boards', trail: view.trail, message: UNAVAILABLE };
    }
    if (this.run) this.run.result = undefined;
  }
}
