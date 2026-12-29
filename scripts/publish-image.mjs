import { appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const repository = 'auleewilliams/tiny-turbo-trails';
const image = `ghcr.io/${repository}`;
const digestPattern = /^sha256:[a-f0-9]{64}$/;
const shaPattern = /^[a-f0-9]{40}$/;
const versionPattern = /^v\d+\.\d+\.\d+$/;

// Only a registry-confirmed missing manifest permits creating a SHA tag.
// Authentication failures, transport failures and unexpected responses fail closed.
export async function existingDigest(sha, actor, token, request = fetch, scores = false) {
  if (!shaPattern.test(sha)) throw new Error('Invalid commit SHA');
  const path = scores ? `${repository}-scores` : repository;
  const auth = await request(`https://ghcr.io/token?service=ghcr.io&scope=repository:${path}:pull`, {
    headers: { Authorization: `Basic ${Buffer.from(`${actor}:${token}`).toString('base64')}` },
  });
  if (!auth.ok) throw new Error(`Registry authentication failed: ${auth.status}`);
  const credentials = await auth.json();
  if (!credentials.token) throw new Error('Missing registry token');
  const response = await request(`https://ghcr.io/v2/${path}/manifests/${sha}`, {
    headers: {
      Authorization: `Bearer ${credentials.token}`,
      Accept: 'application/vnd.oci.image.index.v1+json, application/vnd.docker.distribution.manifest.list.v2+json, application/vnd.oci.image.manifest.v1+json, application/vnd.docker.distribution.manifest.v2+json',
    },
  });
  if (response.status === 404) {
    const body = await response.json();
    if (body.errors?.length && body.errors.every(({ code }) => code === 'MANIFEST_UNKNOWN')) return '';
  }
  if (!response.ok) throw new Error(`Registry manifest lookup failed: ${response.status}`);
  const digest = response.headers.get('docker-content-digest');
  if (!digestPattern.test(digest ?? '')) throw new Error('Missing or invalid registry digest');
  return digest;
}

// Call only while holding the shared publish job lock, after successful checks
// and SHA publication. Check freshness *after* the potentially slow build.
export async function promoteLatest({ sha, digest, scoresDigest, readMain, promote }) {
  if (!shaPattern.test(sha) || !digestPattern.test(digest ?? '')) throw new Error('Invalid image identity');
  if (!digestPattern.test(scoresDigest ?? '')) throw new Error('Invalid scores image identity');
  const head = await readMain();
  if (!shaPattern.test(head ?? '')) throw new Error('Invalid main ref response');
  if (head !== sha) return false;
  await promote(`${image}-scores@${scoresDigest}`, `${image}-scores:latest`);
  await promote(`${image}@${digest}`, `${image}:latest`);
  return true;
}

// Tag the images main already built and checked; a release never rebuilds them.
// Rerunning an older release must not move production back to it.
export async function promoteRelease({ version, sha, findDigest, readLatestRelease, promote }) {
  if (!versionPattern.test(version ?? '')) throw new Error(`Release tag must look like v1.2.3, not ${version}`);
  const digest = await findDigest(sha, false);
  const scoresDigest = await findDigest(sha, true);
  if (!digest || !scoresDigest) {
    throw new Error(`No published images for ${sha}. Wait for its main checks to pass, then rerun this workflow.`);
  }
  if (await readLatestRelease() !== version) return false;
  for (const tag of [version, 'stable']) {
    await promote(`${image}-scores@${scoresDigest}`, `${image}-scores:${tag}`);
    await promote(`${image}@${digest}`, `${image}:${tag}`);
  }
  return true;
}

const promoteTag = (source, tag) => execFileSync('docker', ['buildx', 'imagetools', 'create', '--tag', tag, source], { stdio: 'inherit' });

async function release({ sha, actor, token }) {
  if (process.env.GITHUB_EVENT_NAME !== 'release') throw new Error('Releasing requires a GitHub release');
  const version = process.env.GITHUB_REF_NAME;
  const promoted = await promoteRelease({
    version, sha, promote: promoteTag,
    findDigest: (commit, scores) => existingDigest(commit, actor, token, fetch, scores),
    readLatestRelease: async () => {
      const response = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}/releases/latest`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'Cache-Control': 'no-cache' },
      });
      if (!response.ok) throw new Error(`Latest release lookup failed: ${response.status}`);
      return (await response.json()).tag_name;
    },
  });
  console.log(promoted ? `Promoted ${version} to stable` : `Skipped stable: ${version} is not the latest release`);
}

async function main() {
  const { GITHUB_SHA: sha, GITHUB_ACTOR: actor, GH_TOKEN: token } = process.env;
  if (process.argv[2] === 'release') {
    if (!token) throw new Error('Missing GitHub token');
    await release({ sha, actor, token });
    return;
  }
  if (process.env.GITHUB_EVENT_NAME !== 'push' || process.env.GITHUB_REF !== 'refs/heads/main') {
    throw new Error('Publishing requires a main push');
  }
  if (!token) throw new Error('Missing GitHub token');
  if (process.argv[2] === 'existing') {
    const digest = await existingDigest(sha, actor, token);
    const scores = await existingDigest(sha, actor, token, fetch, true);
    appendFileSync(process.env.GITHUB_OUTPUT, `digest=${digest}\nscores=${scores}\n`);
  } else if (process.argv[2] === 'promote') {
    const promoted = await promoteLatest({
      sha, digest: process.env.IMAGE_DIGEST, scoresDigest: process.env.SCORES_DIGEST,
      readMain: async () => {
        const response = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}/git/ref/heads/main`, {
          headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'Cache-Control': 'no-cache' },
        });
        if (!response.ok) throw new Error(`Main ref lookup failed: ${response.status}`);
        return (await response.json()).object?.sha;
      },
      promote: promoteTag,
    });
    console.log(promoted ? `Promoted ${sha} to latest` : `Skipped latest: ${sha} is no longer main`);
  } else throw new Error('Expected existing, promote or release');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
