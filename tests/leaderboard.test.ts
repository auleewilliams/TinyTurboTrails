import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { SCORE_RULES_VERSION, pointsNeeded, type Qualification } from '../src/game/leaderboard';
import { calculateScore } from '../src/game/scoring';
import { ScoreSession } from '../src/game/score-session';
import { scoreApi } from '../src/server/api';
import { dailyBackup, restore } from '../src/server/backup';
import { ScoreStore } from '../src/server/scores';

const monday = Date.parse('2026-12-14T00:00:00Z');
const run = (gems: number) => calculateScore('plains', { gems, stars: 0, slimes: 0, elapsedTenths: 250 });
const close: Array<() => void> = [];
afterEach(() => {
  vi.restoreAllMocks();
  while (close.length) close.pop()!();
});

function open(path = ':memory:'): ScoreStore {
  const store = new ScoreStore(path);
  close.push(() => store.db.close());
  return store;
}

it('ranks one best per name per trail and period, with earlier ties first even within one millisecond', () => {
  const store = open();
  store.submit('plains', 'RED', run(7), monday - 1);
  store.submit('plains', 'RED', run(2), monday);
  store.submit('plains', 'SUN', run(4), monday);
  store.submit('plains', 'RED', run(4), monday);
  expect(store.submit('plains', 'RED', run(3), monday + 1).status).toBe('best');
  const boards = store.boards('plains', monday + 1);
  expect(boards.weekly.map(row => row.initials)).toEqual(['SUN', 'RED']);
  expect(boards.allTime.map(row => row.initials)).toEqual(['RED', 'SUN']);
  expect(boards.allTime[0].score).toBe(run(7).total);
  expect(store.boards('quarry', monday).allTime).toHaveLength(0);
  expect(store.remove('plains', 'RED')).toBe(3);
  expect(store.boards('plains', monday).weekly.map(row => row.initials)).toEqual(['SUN']);
});

it('requires one point above a full board, then opens weekly places on Monday', () => {
  const store = open();
  for (const [i, letter] of [...'ABCDEFGHIJ'].entries()) store.submit('plains', letter + 'TT', run(i), monday - 1);
  const before = store.boards('plains', monday - 1);
  expect(pointsNeeded(before, run(0).total)).toBe(1);
  expect(store.submit('plains', 'NEW', run(0), monday - 1).status).toBe('missed');
  expect(pointsNeeded(store.boards('plains', monday), run(0).total)).toBe(0);
  const { boards } = store.submit('plains', 'NEW', run(0), monday);
  expect(boards.weekly[0].initials).toBe('NEW');
  expect(boards.allTime).toHaveLength(10);
  expect(boards.allTime.at(-1)?.initials).toBe('ATT');
});

async function service() {
  const store = open();
  let now = monday;
  const server = createServer(scoreApi(store, () => now));
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  close.push(() => { server.close(); server.closeAllConnections(); });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Missing test server address');
  const url = `http://127.0.0.1:${address.port}`;
  const request = (path: string, body?: object, ip = '192.0.2.1') =>
    fetch(`${url}/api/${path}`, {
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
      method: body ? 'POST' : 'GET', body: JSON.stringify(body),
    });
  const start = async () => {
    const response = await request('runs', { trail: 'plains', version: SCORE_RULES_VERSION });
    const { token } = await response.json();
    now += 25_000;
    return { token, elapsedTenths: 250, gems: 3, stars: 0, slimes: 0 };
  };
  return { request, start, store, url, advance: (ms: number) => { now += ms; } };
}

it('prefills the last saved letters across runs and lets a player keep a better score or skip', async () => {
  const { url, advance, store } = await service();
  const send = globalThis.fetch;
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (path, init) => {
    const response = await send(url + path, init);
    if (path === '/api/runs') advance(25_000);
    return response;
  });
  const trail = { id: 'plains', name: 'PLAINS' };
  const session = new ScoreSession();
  const finish = async (gems: number) => {
    session.reset();
    session.begin(trail);
    await session.finish(run(gems));
    if (gems === 5) {
      await session.browse(trail);
      expect(session.view?.kind).toBe('boards');
      session.close();
    }
    session.prompt();
  };
  await finish(5);
  expect(session.view).toMatchObject({ kind: 'entry', state: 'choose' });
  await session.submit('SUN');
  expect(session.view).toMatchObject({ kind: 'boards', highlight: 'SUN' });
  session.close();
  await finish(1);
  expect(session.view).toMatchObject({ kind: 'entry', state: 'best', initials: 'SUN' });
  session.close();
  session.prompt();
  expect(session.view).toBeUndefined();
  await finish(8);
  expect(session.view).toMatchObject({ state: 'choose', initials: 'SUN' });
  session.close();
  expect(store.boards('plains', monday).weekly[0]).toMatchObject({ initials: 'SUN', score: run(5).total });
});

it('ignores a response after leaving and keeps results available during an outage', async () => {
  const session = new ScoreSession();
  const trail = { id: 'plains', name: 'PLAINS' };
  const network = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline'));
  const loading = session.browse(trail);
  session.close();
  await loading;
  expect(session.view).toBeUndefined();
  session.begin(trail);
  await session.finish(run(3));
  session.prompt();
  expect(session.view).toBeUndefined();
  expect(session.status).toBe('Leaderboard unavailable');
  network.mockResolvedValueOnce(Response.json({ weekly: null }));
  await session.browse(trail);
  expect(session.view).toMatchObject({ kind: 'boards', message: 'Leaderboard unavailable' });
});

it('recomputes scores and allows correcting initials without allowing a second submission', async () => {
  const { request, start } = await service();
  const finish = await start();
  const result: Qualification = await (await request('finish', { ...finish, score: 9999999 })).json();
  expect(result.score).toBe(run(3).total);
  expect((await request('finish', finish)).status).toBe(409);
  for (const initials of ['A', 'aBc', 'AA1', 'ASS']) {
    const invalid = await request('scores', { ticket: result.ticket, initials });
    expect(invalid.status).toBe(422);
    expect(await invalid.json()).toEqual({ error: 'Try different letters' });
  }
  const submit = (ticket: string | undefined, initials: string) => request('scores', { ticket, initials, gems: 30 });
  expect((await (await submit(result.ticket, 'ABC')).json()).status).toBe('saved');
  expect((await submit(result.ticket, 'DEF')).status).toBe(409);
  const next = await (await request('finish', await start())).json();
  expect((await (await submit(next.ticket, 'ABC')).json()).status).toBe('best');
  expect((await (await submit(next.ticket, 'DEF')).json()).status).toBe('saved');
  const board = await request('boards/plains');
  expect(board.headers.get('cache-control')).toBe('no-store');
  expect((await board.json()).weekly).toEqual(['ABC', 'DEF'].map(initials =>
    ({ initials, score: run(3).total, elapsedTenths: 250 })));
});

it('rejects impossible counts and clocks, expired runs and submissions displaced while choosing initials', async () => {
  const { request, start, store, advance } = await service();
  for (const invalid of [{ gems: 500 }, { slimes: 100 }, { stars: 100 }, { stars: -1 },
    { gems: 1.5 }, { elapsedTenths: 10 }, { elapsedTenths: 251 }]) {
    expect((await request('finish', { ...await start(), ...invalid })).status).toBe(400);
  }
  const stale = await start();
  advance(7 * 3600_000);
  expect((await request('finish', stale)).status).toBe(409);
  const { ticket } = await (await request('finish', await start())).json();
  for (const letter of 'ABCDEFGHIJ') store.submit('plains', letter + 'TT', run(4), monday);
  const late = await request('scores', { ticket, initials: 'LAG' });
  expect((await late.json()).status).toBe('missed');
  const miss: Qualification = await (await request('finish', await start())).json();
  expect(miss.ticket).toBeUndefined();
  expect(pointsNeeded(miss.boards, miss.score)).toBe(101);
});

it('limits requests per tunnel visitor, then allows requests again in the next minute', async () => {
  const { request, advance } = await service();
  for (let i = 0; i < 60; i++) await request('boards/plains');
  expect((await request('boards/plains')).status).toBe(429);
  expect((await request('boards/plains', undefined, '192.0.2.2')).status).toBe(200);
  advance(60_000);
  expect((await request('boards/plains')).status).toBe(200);
});

it('restores a consistent daily backup after reopening and removing a score, and leaves bad backups alone', () => {
  const root = mkdtempSync(join(tmpdir(), 'trails-scores-'));
  close.push(() => rmSync(root, { recursive: true, force: true }));
  const path = join(root, 'live.sqlite');
  const directory = join(root, 'backups');
  const original = new ScoreStore(path);
  original.submit('plains', 'SUN', run(1), monday);
  for (let day = 0; day < 8; day++) dailyBackup(original.db, directory, new Date(monday + day * 86400_000));
  original.db.close();
  expect(readdirSync(directory)).toHaveLength(7);
  const reopened = new ScoreStore(path);
  expect(reopened.remove('plains', 'SUN')).toBe(1);
  reopened.db.close();
  restore(directory, 'scores-2026-12-21.sqlite', path);
  writeFileSync(join(directory, 'invalid.sqlite'), 'invalid');
  expect(() => restore(directory, 'invalid.sqlite', path)).toThrow();
  expect(open(path).boards('plains', monday).allTime[0].initials).toBe('SUN');
});
