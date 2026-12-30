import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { isIP, isIPv6 } from 'node:net';
import { pointsNeeded, SCORE_RULES_VERSION, type Qualification, type Submission } from '../game/leaderboard';
import { calculateScore, type CompetitiveScore } from '../game/scoring';
import { LEVELS } from '../world/levels';
import type { ScoreStore } from './scores';
export { ScoreStore } from './scores';

// Deliberately below observed fast routes. These reject implausible runs, not skilled play.
const minimumSeconds: Readonly<Record<string, number>> = {
  plains: 13, quarry: 5, timbers: 6, sunset: 11, frost: 15, cove: 14,
};
const caps = new Map(LEVELS.map(level => {
  const count = (kind: string) => level.entities.filter(entity => entity.kind === kind).length;
  return [level.id, { gems: count('gem'), stars: count('special'), slimes: count('slime') }];
}));
const blocked = new Set(['ASS', 'CUM', 'FAG', 'FUK', 'KKK', 'SEX', 'TIT']);
const minute = 60_000;
const day = 24 * 60 * minute;
// Well above a busy household, but a small share of the 10,000 runs the service can hold.
const maxActiveRuns = 50;
const maxDailySaves = 5;

// All entries in a given map have the same lifetime. Insertion order is expiry order.
class ExpiringMap<T> {
  private entries = new Map<string, { value: T; expires: number }>();
  constructor(private readonly lifetime: number) {}

  put(key: string, value: T, now: number): void {
    if (this.entries.size >= 10_000) this.entries.delete(this.entries.keys().next().value!);
    this.entries.set(key, { value, expires: now + this.lifetime });
  }

  get(key: string, now: number): T | undefined {
    for (const [id, entry] of this.entries) {
      if (entry.expires > now) break;
      this.entries.delete(id);
    }
    return this.entries.get(key)?.value;
  }

  /** Drop the oldest match when there is no room for another one. */
  makeRoom(max: number, matches: (value: T) => boolean): void {
    const keys = [...this.entries].filter(([, entry]) => matches(entry.value)).map(([key]) => key);
    if (keys.length >= max) this.entries.delete(keys[0]);
  }

  delete(key: string): void { this.entries.delete(key); }
}

class ApiError extends Error {
  constructor(readonly status: number, message = 'Invalid request') { super(message); }
}

/** One home or device usually controls a whole IPv6 /64. IPv4-mapped addresses count as IPv4. */
function network(address: string): string {
  const ip = address.split('%')[0];
  if (!isIPv6(ip)) return ip;
  // URL parsing gives every spelling of an address the same lowercase hexadecimal groups.
  const [head, tail] = new URL(`http://[${ip}]`).hostname.slice(1, -1).split('::');
  const start = head ? head.split(':') : [];
  const end = tail ? tail.split(':') : [];
  const groups = [...start, ...Array<string>(8 - start.length - end.length).fill('0'), ...end];
  if (groups.slice(0, 6).join(':') === '0:0:0:0:0:ffff') {
    return groups.slice(6).flatMap(group => [parseInt(group, 16) >> 8, parseInt(group, 16) & 255]).join('.');
  }
  return groups.slice(0, 4).join(':') + '::/64';
}

function visitor(req: IncomingMessage): string {
  for (const header of ['cf-connecting-ip', 'x-real-ip']) {
    const value = req.headers[header];
    if (typeof value === 'string' && isIP(value)) return network(value);
  }
  return network(req.socket.remoteAddress ?? 'local');
}

async function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') throw new ApiError(415);
  let body = '';
  for await (const chunk of req) {
    if (body.length + chunk.length > 1024) throw new ApiError(413);
    body += chunk;
  }
  try {
    const data = JSON.parse(body);
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch { /* Report malformed JSON the same way as any other invalid request. */ }
  throw new ApiError(400);
}

function count(value: unknown, max: number): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0 || value > max) throw new ApiError(400);
  return value;
}

export function scoreApi(store: ScoreStore, clock = Date.now): (req: IncomingMessage, res: ServerResponse) => Promise<void> {
  const requests = new ExpiringMap<{ count: number }>(minute);
  const starts = new ExpiringMap<{ trail: string; started: number; from: string }>(6 * 60 * minute);
  const tickets = new ExpiringMap<{ trail: string; run: CompetitiveScore }>(10 * minute);
  // Each key names its UTC day, so every count outlasts the day it applies to.
  const saves = new ExpiringMap<{ count: number }>(day);

  function post(path: string, data: Record<string, unknown>, now: number, from: string): object {
    const savesKey = (trail: string) => `${Math.floor(now / day)} ${trail} ${from}`;
    const limited = (trail: string) => (saves.get(savesKey(trail), now)?.count ?? 0) >= maxDailySaves;

    if (path === '/api/runs') {
      const { trail, version } = data;
      if (typeof trail !== 'string' || !caps.has(trail) || version !== SCORE_RULES_VERSION) throw new ApiError(400);
      const token = randomUUID();
      // Abandoned runs stay here until they expire. Replace this visitor's oldest instead of refusing to start.
      starts.makeRoom(maxActiveRuns, run => run.from === from);
      starts.put(token, { trail, started: now, from }, now);
      return { token };
    }
    if (path === '/api/finish') {
      const { token } = data;
      if (typeof token !== 'string') throw new ApiError(400);
      const start = starts.get(token, now);
      if (!start) throw new ApiError(409);
      starts.delete(token);
      const { trail, started } = start;
      const limits = caps.get(trail)!;
      const elapsedTenths = count(data.elapsedTenths, (now - started) / 100);
      if (elapsedTenths < minimumSeconds[trail] * 10) throw new ApiError(400);
      const run = calculateScore(trail, {
        gems: count(data.gems, limits.gems), stars: count(data.stars, limits.stars),
        slimes: count(data.slimes, limits.slimes), elapsedTenths,
      });
      const boards = store.boards(trail, now);
      const result: Qualification = { boards, score: run.total };
      if (pointsNeeded(boards, run.total)) return result;
      if (limited(trail)) result.limited = true;
      else {
        result.ticket = randomUUID();
        tickets.put(result.ticket, { trail, run }, now);
      }
      return result;
    }
    if (path === '/api/scores') {
      const { ticket, initials } = data;
      if (typeof ticket !== 'string') throw new ApiError(400);
      const entry = tickets.get(ticket, now);
      if (!entry) throw new ApiError(409);
      if (typeof initials !== 'string' || !/^[A-Z]{3}$/.test(initials) || blocked.has(initials)) {
        throw new ApiError(422, 'Try different letters');
      }
      // Players sharing an address can reach the limit while another is choosing initials.
      if (limited(entry.trail)) {
        tickets.delete(ticket);
        return { status: 'limited', boards: store.boards(entry.trail, now) } satisfies Submission;
      }
      const result = store.submit(entry.trail, initials, entry.run, now);
      if (result.status === 'saved') {
        const saved = saves.get(savesKey(entry.trail), now);
        if (saved) saved.count++;
        else saves.put(savesKey(entry.trail), { count: 1 }, now);
      }
      if (result.status !== 'best') tickets.delete(ticket);
      return result;
    }
    throw new ApiError(404);
  }

  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    try {
      const from = visitor(req);
      const now = clock();
      const bucket = requests.get(from, now);
      if (!bucket) requests.put(from, { count: 1 }, now);
      else if (++bucket.count > 60) throw new ApiError(429, 'Too many requests');

      const path = req.url?.split('?')[0] ?? '';
      const trail = /^\/api\/boards\/([a-z]+)$/.exec(path)?.[1];
      if (req.method === 'GET' && trail && caps.has(trail)) {
        res.end(JSON.stringify(store.boards(trail, now)));
      } else if (req.method === 'POST') {
        res.end(JSON.stringify(post(path, await readBody(req), clock(), from)));
      } else throw new ApiError(404);
    } catch (error) {
      const failure = error instanceof ApiError ? error : new ApiError(503, 'Leaderboard unavailable');
      res.statusCode = failure.status;
      res.end(JSON.stringify({ error: failure.message }));
    }
  };
}
