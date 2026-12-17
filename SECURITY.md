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
- The container image and the deployment files in this repository.
- The GitHub Actions workflows and the project's dependencies, where the problem
  affects this project.

Tiny Turbo Trails runs entirely in the browser. It has no backend, accounts or
saved player data. Deployment is intended for a home network; see the
[deployment guide](docs/DEPLOYMENT.md). Report vulnerabilities in browsers,
GitHub or other third-party software to their own maintainers.

For gameplay bugs and other problems that are not security-related,
[open a public issue](https://github.com/auleewilliams/TinyTurboTrails/issues/new).
