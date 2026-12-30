# Repository Guidelines

## Project Structure & Module Organization

This is a Vite/TypeScript browser game. Application code lives in `src/`, grouped
into `core`, `game`, `world`, and `art` modules. Static processed assets are in
`public/`; source/provenance material is in `assets/source/`. Unit tests are in
`tests/*.test.ts`; Playwright tests are in `tests/*.spec.ts`. Documentation is in
`docs/`.

## Build, Test, and Development Commands

Use Node.js 22.13 or newer for built-in SQLite. With Node 22.12, set
`NODE_OPTIONS=--experimental-sqlite` before running the commands below.

```sh
npm ci                 # Install the lockfile's exact dependencies
npm run dev            # Start Vite locally at 127.0.0.1
npm run typecheck      # Run the TypeScript compiler without emitting files
npm test               # Run the Vitest unit suite
npm run build          # Type-check and create the production bundle in dist/
npm run preview        # Serve the production bundle locally
npm run test:browser   # Run Playwright checks in Chromium, Firefox, and WebKit
```

Open `/` or `/?scene=adventure` for play; `/?scene=foundation` is diagnostic. Install
Playwright browsers with
`npx playwright install --with-deps chromium firefox webkit` when needed.

## Coding Style & Naming Conventions

Follow the existing TypeScript style: two-space indentation, semicolons, single
quotes, and explicit exported types. Use `camelCase` for variables/functions,
`PascalCase` for classes/types, and descriptive filenames such as
`adventure-scene.ts`. Keep simulation deterministic and separate from rendering.

## Testing Guidelines

Add focused Vitest coverage in the matching `tests/*.test.ts` file. Add
end-to-end behavior to `tests/browser.spec.ts`. Run
`npm test`, `npm run typecheck`, and `npm run build` for code changes; run the
browser suite for changes affecting routes, input, rendering, audio, or assets.

This is a small game, so keep the suite small. The unit suite should run in about
30 seconds and the CI browser step in about 5 minutes. If a change pushes past
that, trim tests in the same pull request.

- Test behavior a player can see, through the code in `src/`. Do not add tests
  whose subject is a test helper, the text of another test file, or report and
  provenance tooling.
- Do not add change detectors. Do not pin hashes, exact bytes or exact
  coordinates of source files or assets to prove that an edit stayed small, and
  do not add new `scripts/*-preservation` guards. Put review evidence in the pull
  request description, not in the suite.
- Do not keep frozen copies of old levels or assets as fixtures. Test the current
  game data.
- Choose representative cases instead of full sweeps: one steady frame rate, one
  irregular frame rate, and the edge cases, not every value.
- Use a browser test only for behavior that needs a real browser, such as input
  devices, touch, audio unlocking, fullscreen or layout. Prefer extending an
  existing browser test. Cover one example per feature (one viewport, one failing
  asset), not every variant.
- Do not play whole trails in real time in the browser, or repeat a play-through
  per trail or viewport. Check that routes can be completed with the unit-level
  simulations (`tests/*-pilot.ts`).
- Do not save screenshots, logs or console output on passing runs. Playwright
  already captures screenshots and traces on failure.
- Do not commit screenshots, recordings, logs or readback JSON as review evidence.
  Attach them to the pull request or use CI artifacts. If the result is worth
  keeping, add a short Markdown summary in `docs/`; see
  [Evidence policy](docs/README.md#evidence-policy).
- Delete tests when their feature is removed or when a one-off rollout they
  guarded has been accepted.

## Commit & Pull Request Guidelines

Use concise imperative commit subjects, optionally with a scope, for example
`feat: add checkpoint recovery tests` or `docs: record release verification`.
Pull requests should explain the user-visible change, link the relevant issue,
list validation commands and results, and include screenshots or recordings for
visual/gameplay changes. Document known limitations and leave unrelated fixes in
separate issues or pull requests.

### Review cadence

- Do one full review when the pull request first reaches its complete scope.
  Note the reviewed commit in the pull request.
- After that, review only the change since the last reviewed commit, plus
  anything it touches.
- Skip review for a rebase that applied without conflicts and passes CI.
- The owner's playtest is the final gate for changes to the game.

This replaces requests for repeated whole-PR reviews in older `docs/` plans.

### Art refreshes

Follow the
[illustrated trail conventions](docs/art/README.md#illustrated-trail-conventions)
and link them from new art issues and plans.

## Issue Tracker Access

Track work in [GitHub Issues](https://github.com/auleewilliams/TinyTurboTrails/issues).

Before recommending an issue, creating a worktree or branch, or starting
implementation, check both open issues and open pull requests, including drafts.
An issue remaining open does not mean its implementation has not started; it
usually stays open until the linked PR merges.

```sh
gh pr list --repo auleewilliams/TinyTurboTrails --state open --limit 100
gh pr view 123 --repo auleewilliams/TinyTurboTrails
gh pr diff 123 --repo auleewilliams/TinyTurboTrails
```

Replace `123` with a candidate PR number. Inspect linked issues, descriptions,
branches and diffs for overlapping work; do not rely on issue status or PR titles
alone. If more than 100 PRs are open, retrieve the remaining results too. When an
existing PR covers the issue, report its URL and continue that implementation or
recommend uncovered work instead of creating a duplicate. For dependent work,
build on the existing PR, state the dependency, and scope the new PR to the
remaining issue. Create a competing implementation only when the user explicitly
requests one. Recheck open PRs immediately before opening a new PR, since another
implementation may have appeared during the task.

Use the authenticated GitHub CLI with an explicit repository:

```sh
gh issue list --repo auleewilliams/TinyTurboTrails --state open
gh issue view 119 --repo auleewilliams/TinyTurboTrails --comments
gh issue create --repo auleewilliams/TinyTurboTrails --title "Issue title" --body-file path/to/issue.md
```

Replace `119` with the relevant issue number. Search for existing issues before
creating a new one. Write multiline issue descriptions to a UTF-8 file and use
`--body-file` to preserve Markdown and avoid shell quoting problems.

If the GitHub connector returns `Resource not accessible by integration`, use
`gh`; connector permissions and CLI authentication are separate. If sandboxing
blocks the CLI configuration or network access, request command escalation and
retry. Never print tokens or copy credentials into the repository. If a create
attempt has an uncertain result, check the tracker before retrying to avoid
duplicates. Verify the published issue and return its URL.

## Configuration & Asset Notes

Only Competitive leaderboard submissions persist. The optional TypeScript API
in `src/server/` uses Node SQLite and shares scoring rules with the game. Keep
Casual independent of the API. Use `SCORES_DB=:memory:` for isolated playtests.
Keep run progress, settings and initials in page memory. Do not add API keys,
accounts, browser-storage persistence or runtime image generation. Keep processed
assets project-local and preserve their provenance notes.
