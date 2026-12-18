import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { runnerImport, type PreviewServer, type ViteDevServer } from 'vite';
import { defineConfig } from 'vitest/config';

// Use the production API locally, with playtest data outside Vite's served directory.
// Lazy loading keeps the game available even when local SQLite cannot start.
function localScores(server: ViteDevServer | PreviewServer): void {
  async function connect() {
    const { module: { ScoreStore, scoreApi } } =
      await runnerImport<typeof import('./src/server/api')>('./src/server/api.ts', { configFile: false });
    const path = process.env.SCORES_DB ?? join(homedir(), '.local/share/tiny-turbo-trails/playtest.sqlite');
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
    const store = new ScoreStore(path);
    server.httpServer?.once('close', () => store.db.close());
    return scoreApi(store);
  }
  let api: ReturnType<typeof connect> | undefined;
  server.middlewares.use(async (req, res, next) => {
    if (!req.url?.startsWith('/api/')) return next();
    try {
      const handle = await (api ??= connect());
      await handle(req, res);
    } catch {
      api = undefined;
      res.statusCode = 503;
      res.setHeader('Cache-Control', 'no-store');
      res.end('Leaderboard unavailable');
    }
  });
}

export default defineConfig(({ isSsrBuild }) => ({
  base: './',
  plugins: [{
    name: 'local-scores',
    configResolved(config) { config.server.fs.deny.push('**/*.sqlite*', '**/score-backups/**'); },
    configureServer: localScores,
    configurePreviewServer: localScores,
  }],
  // Keep fingerprinted output separate from stable URLs copied from public/assets.
  build: isSsrBuild ? { copyPublicDir: false, target: 'node22' }
    : { assetsDir: 'build-assets', target: ['chrome107', 'firefox104', 'safari16'] },
  test: { include: ['tests/**/*.test.ts'] },
}));
