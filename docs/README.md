# Documentation index

## Current guidance

- [Play, controls and development commands](../README.md)
- [Contributor and testing rules](../AGENTS.md)
- [Security policy and private reporting](../SECURITY.md)
- [Canonical product requirements](REQUIREMENTS.md)
- [Adventure, map and finish navigation](plains-adventure.md)
- [Patchwork Vale exploration premise and owner checklist](patchwork-vale-story.md)
- [Movement and authored traction](gameplay-movement.md)
- [Run interactions and recovery](gameplay-interactions.md)
- [Optional star challenges and safe returns](signature-challenges.md)
- [Moving platforms](moving-platforms.md)
- [World and level architecture](plains-world.md)
- [Timbers ascent and playtest notes](TIMBERS-ASCENT.md)
- [Art direction and provenance](art/README.md)
- [Music and effects](AUDIO.md)
- [Deployment, score backups and rollback](DEPLOYMENT.md)
- [CI reliability](CI-RELIABILITY.md)

## Design proposals

- [Gameplay review and playtest plan for the six trails](gameplay-review.md)

## Published release

- [v0.1.0 — First playable six-trail release](https://github.com/auleewilliams/TinyTurboTrails/releases/tag/v0.1.0):
  source commit `bee0f7d402395af8d9ed7a4693e6739d9f905607`, exact-commit CI evidence,
  verified container identity, owner-accepted manual-check limitations and a
  reproducible future-release process are recorded in its release notes.

The release tag is fixed; this documentation and `main` may subsequently change.
Publishing a release is distinct from deploying it. Earlier certification and
waivers below apply only to their dated candidates, not automatically to v0.1.0.

## Dated evidence, not current certification

- [Suite purpose, coverage and cost audit for issue 167](https://github.com/auleewilliams/TinyTurboTrails/blob/52b5997d21eb3d6b5cf226d12168f659c9b13ca5/docs/evidence/issue-167/README.md)

- [Foundation payload, renderer and build hygiene milestone](https://github.com/auleewilliams/TinyTurboTrails/blob/52b5997d21eb3d6b5cf226d12168f659c9b13ca5/docs/evidence/milestone-6/README.md)
- [Henry celebration and Patchwork Vale milestone](https://github.com/auleewilliams/TinyTurboTrails/blob/52b5997d21eb3d6b5cf226d12168f659c9b13ca5/docs/evidence/henry-patchwork-vale/README.md)

- [Trail presentation milestone and pending human check](https://github.com/auleewilliams/TinyTurboTrails/blob/52b5997d21eb3d6b5cf226d12168f659c9b13ca5/docs/evidence/trail-milestone/README.md)
- [2026-09-17 certification, tested commit and waivers](RELEASE-VERIFICATION-2026-09-17.md)
- [Earlier release verification and defect history](RELEASE-VERIFICATION.md)
- [First playable release record](FIRST-PLAYABLE-RELEASE.md)
- [Foundation verification, 2026-09-14](VERIFICATION.md)
- [Original manual worksheet and its recorded waiver](RELEASE-MANUAL-CHECKLIST.md)

Evidence directories retain their dates, commits, actual results and limitations.
A historical waiver applies only to its recorded release, not to later changes.

## Maintenance

Update the root README and adventure guide when routes, controls or registered
levels change; update requirements when product behavior changes. Movement and
interaction tuning belong in their respective guides. Asset changes update the
art guide and project-local source provenance. Deployment changes update the LAN
guide. Record verification as described in the evidence policy below. Link to
detailed records instead of copying test counts into current-facing documentation.

## Evidence policy

New review evidence does not go in the repository:

- Put screenshots and recordings in the pull request description, with the
  revision, commands, results and any checks not performed.
- Use CI artifacts for traces, reports and logs. The browser job uploads them on
  failure and keeps them for 7 days, so copy anything that matters into the pull
  request.
- Where a result will be useful later, add one short Markdown summary per issue in
  `docs/`: what was checked, the result, and a link to the pull request.
- Data that a script or test needs is a source, not evidence. Keep it with its
  assets under `assets/source/`.

`docs/evidence/` held records from before this policy and has been removed. The
files stay readable [at the last commit that had them](https://github.com/auleewilliams/TinyTurboTrails/tree/52b5997d21eb3d6b5cf226d12168f659c9b13ca5/docs/evidence),
and older documents link there. To restore a local copy, run
`git archive 52b5997 docs/evidence | tar -x`; Git ignores that folder. The capture
and render scripts write to `evidence-output/`, which is also ignored.
