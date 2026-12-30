import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { chmod, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

// Run the actual production images with the production Compose file, never
// Vite's preview server or a second copy of the container settings.
const image = process.env.DEPLOYMENT_IMAGE ?? 'tiny-turbo-trails:ci';
const scoresImage = process.env.SCORES_IMAGE ?? 'tiny-turbo-trails-scores:ci';
const name = `ttt-cache-${randomUUID()}`;
const web = 'tiny-turbo-trails';
const updatedImage = `${name}:updated`;
const fixture = await mkdtemp(join(tmpdir(), 'ttt-cache-'));
const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8' }).trim();
const composeFile = fileURLToPath(new URL('../docker-compose.yml', import.meta.url));
const imagesFile = join(fixture, 'images.json');
const env = { ...process.env, BIND_ADDRESS: '127.0.0.1', HOST_PORT: '0', WEB_IMAGE: image };
// The project directory puts ./score-backups inside the fixture.
const compose = (...args) => execFileSync('docker', ['compose', '-p', name, '--project-directory', fixture,
  '-f', composeFile, '-f', imagesFile, ...args], { encoding: 'utf8', env }).trim();
let browser;
let baseURL;

async function start(service) {
  compose('up', '-d', '--wait', service);
  const [{ HostConfig: host }] = JSON.parse(docker('inspect', compose('ps', '-q', service)));
  assert.ok(host.ReadonlyRootfs && host.CapDrop.includes('ALL') && host.Memory > 0 && host.PidsLimit > 0
    && host.SecurityOpt.includes('no-new-privileges:true'), `${service} is hardened`);
}

async function request(path, init) {
  const response = await fetch(`${baseURL}/${path}`, init);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff', path);
  assert.equal(response.headers.get('referrer-policy'), 'same-origin', path);
  assert.equal(response.headers.get('x-frame-options'), 'DENY', path);
  return response;
}

async function checkScores() {
  const board = () => request('api/boards/quarry');
  const unavailable = await board();
  assert.ok(unavailable.status >= 500);
  assert.equal(unavailable.headers.get('cache-control'), 'no-store');
  assert.equal((await request('')).status, 200);

  const startScores = async () => {
    await start('scores');
    for (let attempt = 0; attempt < 40; attempt++) {
      const response = await board();
      if (response.ok) {
        assert.equal(response.headers.get('cache-control'), 'no-store');
        return response.json();
      }
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    throw new Error('nginx could not reach the scores container');
  };
  const post = async (path, body) => {
    const response = await request(`api/${path}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    return response.json();
  };
  assert.deepEqual((await startScores()).allTime, []);
  const { token } = await post('runs', { trail: 'quarry', version: 1 });
  await new Promise(resolve => setTimeout(resolve, 6100));
  const { ticket } = await post('finish', { token, elapsedTenths: 60, gems: 1, stars: 0, slimes: 0 });
  const { boards } = await post('scores', { ticket, initials: 'RUN' });
  assert.equal(boards.allTime[0].initials, 'RUN');
  compose('rm', '-s', '-f', 'scores');
  assert.deepEqual((await startScores()).allTime, boards.allTime, 'The replacement reads the named volume');
  const owner = (...args) => compose('run', '--rm', '--no-deps', '-T', 'scores', ...args);
  const backup = owner('backup');
  owner('remove', 'quarry', 'RUN');
  assert.deepEqual((await (await board()).json()).allTime, []);
  compose('stop', 'scores');
  owner('restore', backup);
  assert.deepEqual((await startScores()).allTime, boards.allTime, 'The restored backup contains the score');
  console.log('PASS: optional scores service, proxy, persistent volume, removal and restore');
}

async function checkHeaders() {
  const html = await request('');
  assert.equal(html.status, 200);
  assert.match(html.headers.get('content-type'), /^text\/html/);
  assert.equal(html.headers.get('cache-control'), 'no-cache');
  const body = await html.text();
  assert.match(body, /Tiny Turbo Trails/);
  const bundles = [...body.matchAll(/(?:src|href)="\.\/(build-assets\/[^" ]+\.(?:js|css))"/g)]
    .map((match) => match[1]);
  assert.ok(bundles.some((path) => path.endsWith('.js')), 'Built JS is fingerprinted');
  assert.ok(bundles.some((path) => path.endsWith('.css')), 'Built CSS is fingerprinted');
  for (const [path, mime, cache] of [
    ['index.html', /^text\/html/, 'no-cache'],
    ['assets/plains/manifest.json', /^application\/json/, 'no-cache'],
    ['assets/plains/environment.png', /^image\/png/, 'no-cache'],
    ...bundles.map((path) => [path, path.endsWith('.js') ? /^(?:application|text)\/javascript/ : /^text\/css/,
      'public, max-age=31536000, immutable']),
  ]) {
    const response = await request(path);
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('content-type'), mime, path);
    assert.equal(response.headers.get('cache-control'), cache, path);
    console.log(`${path}: ${response.headers.get('content-type')}; ${cache}`);
  }
  assert.equal(await (await request('healthz')).text(), 'ok\n');
  for (const path of ['missing', 'assets/missing.png', 'build-assets/missing.js']) {
    const response = await request(path);
    assert.equal(response.status, 404, path);
    assert.ok(!response.headers.get('cache-control')?.includes('immutable'), path);
  }
}

// Use the same browser context and URLs across the deployment. No interception,
// cache clearing, query version, or fetch cache override may hide stale responses.
async function readAssets(page) {
  return page.evaluate(async () => {
    const manifest = await (await fetch('/assets/plains/manifest.json')).json();
    const atlas = new Image();
    atlas.src = `/assets/plains/${manifest.image}`;
    await atlas.decode();
    const canvas = document.createElement('canvas');
    canvas.width = atlas.naturalWidth;
    canvas.height = atlas.naturalHeight;
    canvas.getContext('2d').drawImage(atlas, 0, 0);
    return { manifest, pixels: canvas.toDataURL() };
  });
}

try {
  await writeFile(imagesFile, JSON.stringify({ services: {
    [web]: { image: '${WEB_IMAGE}' }, scores: { image: scoresImage },
  } }));
  // The service's uid 1000 must be able to write here, whoever runs this test.
  await mkdir(join(fixture, 'score-backups'));
  await chmod(join(fixture, 'score-backups'), 0o777);
  await start(web);
  const address = compose('port', web, '80');
  baseURL = `http://${address}`;
  browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(baseURL);
  const before = await readAssets(page);
  assert.deepEqual(await readAssets(page), before, 'Warm build A cache');

  // Derive build B from A, replacing both real public URLs with changed content.
  // A different file size also avoids nginx's second-resolution ETag collisions.
  const manifestB = { ...before.manifest, deploymentRegression: 'build B' };
  await writeFile(join(fixture, 'manifest.json'), JSON.stringify(manifestB));
  const pixelsB = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d');
    context.fillStyle = '#ff00ff';
    context.fillRect(0, 0, 1, 1);
    return canvas.toDataURL();
  });
  await writeFile(join(fixture, 'environment.png'), Buffer.from(pixelsB.split(',')[1], 'base64'));
  await writeFile(join(fixture, 'Dockerfile'),
    `FROM ${image}\nCOPY manifest.json environment.png /usr/share/nginx/html/assets/plains/\n`);
  docker('build', '-t', updatedImage, fixture);
  env.HOST_PORT = address.split(':').at(-1);
  env.WEB_IMAGE = updatedImage;
  await start(web);

  await page.reload(); // Ordinary reload with the original browser cache intact.
  const after = await readAssets(page);
  assert.deepEqual(after.manifest, manifestB, 'Normal reload receives build B metadata');
  assert.equal(after.pixels, pixelsB, 'Normal reload receives build B atlas pixels');
  assert.notEqual(after.pixels, before.pixels);
  console.log('PASS: warm build A cache → deploy build B → normal reload receives B metadata and pixels');
  await checkHeaders();
  await checkScores();
} catch (error) {
  try { console.error(compose('logs', '--no-color')); } catch { /* keep the original failure */ }
  throw error;
} finally {
  for (const cleanUp of [() => browser?.close(), () => compose('down', '-v')]) {
    try { await cleanUp(); } catch (error) {
      console.error('Cleanup failed', error);
      process.exitCode = 1;
    }
  }
  try { docker('image', 'rm', updatedImage); } catch { /* build may not have completed */ }
  await rm(fixture, { recursive: true, force: true });
}
