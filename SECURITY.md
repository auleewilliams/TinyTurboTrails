# Security policy

## Report a vulnerability privately

Use GitHub's private reporting form:
**[Report a vulnerability](https://github.com/auleewilliams/TinyTurboTrails/security/advisories/new)**.
You need a GitHub account. Only the repository's maintainers and people they
invite can see the report.

Please do not post exploit details, passwords, tokens or other credentials in
public issues, pull requests or discussions. If a credential has already been
exposed, revoke it first, then report where it appeared without repeating its
value.

### What to include

- What an attacker could do, and who would be affected.
- The affected release, commit or container image digest.
- Steps to reproduce, with the browser and operating system if relevant.
- Any known workaround or suggested fix.

Remove real credentials and personal information from logs and screenshots.

## Supported versions

Security fixes are made on the current `main` branch. Older releases and
container images do not receive separate fixes.

## Scope

In scope:

- The game and its static production build.
- The score API in `src/server/`.
- The container images and the deployment files in this repository.
- The GitHub Actions workflows and the project's dependencies, where the problem
  affects this project.

The game runs in the browser and has no accounts. A small public API stores
Competitive leaderboard entries in SQLite: the trail, three-letter initials,
points, gem, star and slime counts, elapsed time, submission date and rules
version. It keeps network addresses only in memory, for rate limiting. The
site is self-hosted on a home network and reached through Cloudflare Tunnel;
see the [deployment guide](docs/DEPLOYMENT.md).

A determined player can submit plausible but false scores. That is a
[known limitation](docs/DEPLOYMENT.md#moderation-and-fair-play), not a
vulnerability. Report vulnerabilities in browsers,
GitHub or other third-party software to their own maintainers.

For gameplay bugs and other problems that are not security-related,
[open a public issue](https://github.com/auleewilliams/TinyTurboTrails/issues/new).
