# Deployment

See the [README](../README.md) for local play and controls. The production
Compose project runs inside the existing Debian LXC on Proxmox. Only nginx
publishes a host port. The server needs Docker with Compose and the two
configuration files, with no source checkout, Node installation or API keys.

| Service | Image under `ghcr.io/auleewilliams/` | Where it listens |
| --- | --- | --- |
| `tiny-turbo-trails` | `tiny-turbo-trails` | nginx port 80, host `HOST_PORT` (default 8080) |
| `scores` | `tiny-turbo-trails-scores` | Node port 8787 on the Compose network only |

Point the Cloudflare Tunnel route for `tinyturbotrails.scrollracks.com` at
the same HTTP origin as the game. Use `http://127.0.0.1:8080` if the connector
runs on the Docker host, or the reachable LXC address from a separate
connector. Keep `/api/` on that origin. Bypass any Cloudflare cache rule on
`/api/*`. There is no public database port or separate API hostname.

nginx resolves `scores` at request time with Docker DNS. The game still loads
if the API is starting, has stopped, or was never installed. All API responses,
including gateway errors, use `Cache-Control: no-store`. Explore does not call
the service. Race still scores locally during an outage. The optional
Caddy configuration in Compose is available for LAN HTTPS.

## Container limits and network access

Compose runs both services with a read-only filesystem, `no-new-privileges`, at
most 128 processes, and every Linux capability dropped except the four nginx
needs to start. nginx may use 128 MB of memory and `scores` 256 MB. Only `/data`,
`/backups` and small in-memory temporary folders are writable. The owner
commands below run under the same limits.

The game port accepts connections on every interface by default. To accept them
only from the Docker host, set this in `.env` and run `docker compose up -d --wait`:

```sh
BIND_ADDRESS=127.0.0.1
```

This stops LAN devices from reaching the game directly. It needs Docker Engine
28.0.0 or newer: [older versions](https://docs.docker.com/engine/network/port-publishing/)
can still let machines on the same network segment in. Use it only if the
Cloudflare connector or a reverse proxy runs directly on the Docker host. A
connector on another machine or in its own container needs a reachable address.

nginx adds `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin` and
`X-Frame-Options: DENY` to every response, so other sites cannot embed the game.

## First setup and upgrades from the single container

1. Use the existing LXC, or create an unprivileged Debian LXC with Docker
   nesting enabled (`features: nesting=1,keyctl=1`) and a stable LAN address.
   Install Docker Engine and the Compose plugin.
2. Copy `docker-compose.yml` and `.env.example` to the deployment directory.
   For a new installation, copy `.env.example` to `.env`. Preserve the existing
   `.env`, directory and Compose project name on upgrades. Set `HOST_PORT` if
   the game uses a different port.
3. If either GHCR package is private, grant the deployment account read access
   to both packages. Log in using a token with `read:packages` supplied outside
   this repository.

```sh
echo "$GHCR_TOKEN" | docker login ghcr.io -u <your-github-username> --password-stdin
```

4. From the deployment directory, prepare the backup folder before the first
   start. The service runs as uid and gid 1000 inside the LXC. Have an owner
   with permission to set ownership run the first command.

```sh
install -d -m 0700 -o 1000 -g 1000 score-backups
docker compose config --quiet
docker compose pull
docker compose up -d --wait
docker compose ps
```

5. Check `/healthz` and `/api/boards/plains` through the LAN address and the
   tunnel. The first should say `ok`. The second should return JSON containing
   `weekly` and `allTime` with a `no-store` header. Check for a dated file in
   `score-backups/`. The API logs a failed backup and keeps serving players.

```sh
curl -i http://127.0.0.1:8080/healthz
curl -i http://127.0.0.1:8080/api/boards/plains
docker compose logs --tail=50 scores
ls -l score-backups
```

## Deploying an update

Production follows the `stable` images, which move only when a GitHub Release
is published. A merge to `main` publishes images but does not deploy them.

Publish a release at least once a month, and another soon after an nginx or
Node security fix that affects the game or the API. An image contains the nginx
and Node versions that were current when its commit was merged, and a release
never rebuilds it. If nothing has merged since the fix came out, merge a change
to `main` first, such as a pending Dependabot update, then release that commit.

1. Wait for the main checks on the commit to pass, so its images exist.
2. Publish a release with a `v1.2.3` style tag:

```sh
gh release create v0.3.0 --repo auleewilliams/TinyTurboTrails --target main --generate-notes
```

The [release workflow](../.github/workflows/release.yml) tags that commit's
images as `v0.3.0` and `stable`. If it reports no published images, let the main
checks finish and rerun it. Drafts and prereleases do not deploy. Within about
five minutes the server's timer pulls the new images and restarts the changed
containers.

The timer updates images only. Copy changes to `docker-compose.yml` to the
server by hand, from the Compose directory. Keep the old file so you can put it
back if a service does not become healthy:

```sh
cp docker-compose.yml docker-compose.yml.old
# Replace docker-compose.yml with the version from the release, then:
docker compose config --quiet
docker compose up -d --wait
```

To go back, restore the old file. `--remove-orphans` also stops the `scores`
container if the old file predates it. The score volume is kept.

```sh
cp docker-compose.yml.old docker-compose.yml
docker compose up -d --wait --remove-orphans
```

To deploy without waiting, run these from the Compose directory:

```sh
docker compose pull
docker compose up -d --wait
docker compose ps
```

### Install the update timer

Complete the first setup above, then copy both files from
[deploy](../deploy/) to `/etc/systemd/system/` on the server. The service
expects the Compose directory at `/opt/tiny-turbo-trails`; edit
`WorkingDirectory` if yours differs. The server only makes outbound requests, so
GitHub needs no access to it.

```sh
sudo systemctl daemon-reload
sudo systemctl enable --now ttt-deploy.timer
sudo systemctl start ttt-deploy.service
journalctl -u ttt-deploy.service -n 50
```

The `scores` named volume holds `/data/scores.sqlite` across image updates,
container replacement and host reboots. Both services use `restart: unless-stopped`.
**Do not run `docker compose down -v`. It deletes the score volume.** Changing
the Compose project name can attach a new empty volume. Inspect the project
and its volumes before attempting a restore.

`index.html` and stable `/assets/` files require revalidation. Only fingerprinted
`/build-assets/` files use year-long immutable caching. A normal reload picks
up subsequent deployments. A browser holding an old year-long cached copy
may need a one-time hard refresh.

## Backups and restore

The score service uses SQLite `VACUUM INTO` for a consistent snapshot at
startup and checks hourly for the first missing UTC day. It keeps seven dated
`scores-YYYY-MM-DD.sqlite` snapshots in the host's `./score-backups` directory,
outside the named volume. Copy these off the host as part of the site's backup
routine. Volume storage and backups on the same host share a failure risk.

To take an extra snapshot while the game is running, use the command below.
It prints a `manual-<timestamp>.sqlite` filename. Manual copies are retained
until the owner removes them.

```sh
docker compose run --rm --no-deps scores backup
```

For recovery, choose a file already in `score-backups/`. If the update timer is
installed, stop it first. Otherwise it can restart `scores` during the restore,
and newly submitted scores could be lost.

```sh
sudo systemctl stop ttt-deploy.timer
systemctl is-active ttt-deploy.service
```

If the second command prints `activating`, an update is still running. Repeat it
until it prints `inactive` or `failed`. Then stop the writer and restore.
The restore command checks SQLite integrity and required columns, saves a
manual copy of the current readable database and replaces the file atomically.
The game stays up. Runs in progress lose their submission tokens during a
service restart.

```sh
ls -lt score-backups
docker compose stop scores
docker compose run --rm --no-deps scores restore scores-YYYY-MM-DD.sqlite
docker compose up -d --wait scores
curl -fsS http://127.0.0.1:8080/api/boards/plains
```

Once the restored scores look right, turn updates back on with
`sudo systemctl start ttt-deploy.timer`.

Replace the sample name, port and trail with your own. Compare a known row
with the backup's expected board. Check both periods because a restored score
from an earlier week can appear only under **All time**. If the source is
damaged, pick a different backup. If the live database is damaged, preserve
the stopped volume for investigation and restore into a fresh volume.

## Moderation and fair play

There is no in-game reset or public removal endpoint. To remove an entry,
first take a manual backup. The example removes **all** results for `ABC`
on Plains in the current rules version, including older results that could
otherwise reappear on either board. Initials can be shared by multiple people.

```sh
docker compose run --rm --no-deps scores remove plains ABC
curl -fsS http://127.0.0.1:8080/api/boards/plains
```

Trail IDs are `plains`, `quarry`, `timbers`, `sunset`, `frost` and `cove`.
Use exactly three uppercase letters. Reapply removals after restoring an
older backup if needed.

* A Race run starts with a random, single-use token valid for six
  hours. The service verifies counts, plausible minimum times and wall time,
  then computes points with the same rules as the game. A qualifying run
  gets ten minutes to choose initials. A blocked or already better name
  can be corrected without changing the score.
* The SQLite database stores trail, initials, points, counts, elapsed time,
  submission date and rules version. No accounts or IPs are stored with scores.
  nginx disables API access logging. The service identifies visitors by
  `CF-Connecting-IP` from the tunnel, falling back to nginx's `X-Real-IP` or
  the socket address. IPv6 addresses in the same /64 count as one visitor.
* Each visitor gets 60 requests per minute, 50 active runs, and five saved
  scores per trail per UTC day. Starting a 51st run drops that visitor's oldest
  one. Corrected initials and runs that miss the board do not use a save. These
  limits are held in memory, so restarting the service resets them.
* A direct LAN client can supply a false Cloudflare header. A determined
  player can report plausible counts and timings. Treat the boards as a
  friendly competition. Run one score service instance so temporary tokens
  and limits stay together.
* Keep schema changes additive for rollback. Bump `SCORE_RULES_VERSION` in
  `src/game/leaderboard.ts` when changing the scoring rules to start fresh
  boards without deleting older scores.

## Publishing and rollback

The `publish` job requires successful `check` results and a push to `main`.
PRs build and smoke-test both images without signing into GHCR. Default
permissions are `contents: read`. Only `publish` adds `packages: write`.

All publishers share the `ghcr-main-publish` concurrency group. For each image,
reruns reuse an existing full commit-SHA digest. Only an explicit registry
`MANIFEST_UNKNOWN` response permits a new build. Authentication and ambiguous
registry errors stop publication. After both SHA images are available, the job
reads `refs/heads/main` under the same lock. Only a matching checked revision
promotes the service and then the game to `latest`. The two registry writes
are separate. If one fails, rerun the checked workflow and check both tags
before releasing. Production does not follow `latest`.

The release workflow shares the lock. It never rebuilds. It finds both images
for the release commit and tags them with the version and `stable`. It skips
any release that is no longer the latest, so rerunning an old one cannot
downgrade production.

A newer push between the freshness read and the writes can leave `latest`
temporarily behind main. The lock prevents an older publisher from overtaking
a newer one, assuming ordinary forward main history and the same workflow
for all publishers. A cancelled pending publisher might have no SHA image.
Rerun the successful checked main workflow to create it. Avoid rerunning older
workflows that predate these guards. See [CI reliability](CI-RELIABILITY.md).

To roll back, replace `stable` on **both** services with the same known-good
version or full commit SHA and repeat the pull and update commands. The timer
keeps the pinned version. If returning to a
revision before score support, use that revision's static service definition
and leave the score volume intact. Switch both back to `stable` when
ready. Check `docker compose logs -f tiny-turbo-trails scores` for failures.

## Deployment regression checks

With Docker, its Compose plugin and Playwright Chromium installed, run the following locally.

```sh
npm run test:ci
docker build -t tiny-turbo-trails:ci .
docker build --target scores -t tiny-turbo-trails-scores:ci .
npm run test:deployment
```

The smoke test checks warm browser caches across a replacement, response
headers and MIME types, real 404s, `/healthz`, startup without the service,
the API proxy, a score preserved across container replacement, owner removal
and a successful SQLite restore. It starts the services from
`docker-compose.yml`, so they run with the production limits, in a temporary
Compose project with its own volume and backup folder.
Set `DEPLOYMENT_IMAGE` and `SCORES_IMAGE` to test other locally built images.
The mocked registry checks never push tags. Verify real GHCR access and both
digests on the first main publish.
