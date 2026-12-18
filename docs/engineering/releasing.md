# Releases

[v0.1.0](https://github.com/iarjunganesh/hur/releases/tag/v0.1.0) shipped on 2026-12-16 from `6b91d7d`
([#26](https://github.com/iarjunganesh/hur/pull/26), Release run `49820013370`), followed by the
post-release dependency refresh in [#27](https://github.com/iarjunganesh/hur/pull/27) (`eeff394`).
`v0.2.0` is prepared on `main`. Only an explicitly approved tag push publishes future releases
(AGENTS.md).

## Before a tag

1. Open a release-preparation pull request: rename `## [Unreleased]` to
   `## [X.Y.Z] - YYYY-MM-DD` (the day you tag), add a new empty `## [Unreleased]` above it, set
   `version` in `package.json` to `X.Y.Z`, then run `npm install --package-lock-only`.
   The site reads its version from `package.json`. The docs check compares the version with
   the lockfile and changelog, and the browser suite checks the displayed version. Merge the
   preparation pull request before tagging so the tagged commit carries its own dated notes.
2. Run the required checks in [AGENTS.md](../../AGENTS.md), plus
   `npm run release:notes -- vX.Y.Z`, which writes `.tmp/release-notes.md`. Run browser or
   database integration tests when the release changes those modes.
3. Get the maintainer's explicit approval to create and push the tag.

## What the tag runs

[`release.yml`](../../.github/workflows/release.yml) runs three things in order:

1. **Checks.** All of CI on the tagged commit, and a check that the tag is on `main`, matches
   `package.json` and has exactly one nonempty changelog section.
2. **The release.** That changelog section becomes the GitHub Release notes. Tags are `vX.Y.Z`;
   prereleases are `vX.Y.Z-alpha.N`, `-beta.N` or `-rc.N`.
3. **The dependency refresh.** Once the release is published, a job on `main` moves every pinned
   version to its latest stable release, majors included, and opens a pull request for review.

Nothing is deployed by the tag: `.github/workflows/deploy.yml` builds and deploys the Node.js 26
static export to Vercel on pushes to `main`. See the [delivery plan](../product/plan.md).

## The dependency refresh after each release

[`scripts/refresh-deps.ts`](../../scripts/refresh-deps.ts) moves each of these to its latest stable
release:

- the npm dependencies, including Transformers.js, which stay exact pins
  (`@types/node` follows the Node.js major);
- Node.js, to the newest LTS line, in `engines`, the CI matrix, every workflow and the README;
- the markdownlint-cli2 version that `npm run lint:md` runs;
- every GitHub Action, still pinned to a full commit SHA: the commit of its latest release;
- the README badges that name those versions.

The embedding model's revision is reported and never moved. A new revision changes behaviour, so it
is measured first (HUR-002).

The job then runs `npm install` and `npm update`, so the lockfile and the transitive dependencies
move too. It runs every gate (`npm run check`, `eval` and `lint:md`) and opens the pull request
`deps: refresh after vX.Y.Z` from the branch `deps/after-vX.Y.Z`. The body is
[the dependency refresh report](dependency-refresh.md). It shows what moved, which moves are majors, what was
already current, and the gate outcomes. If a gate fails, the pull request still opens, labelled
`deps-broken`, and the job fails so the run shows red. **Nothing merges automatically:** the
maintainer reviews the pull request, checks a Transformers.js move in a browser, and merges it or
closes it.

**A move to a new Node.js line renames a required check.** CI's test job is named after its
Node.js line, `Checks and tests (Node.js 26)`, and the ruleset on `main` requires that exact name.
After the refresh moves the CI matrix, the job reports under the new name and the old one never
arrives, so the pull request cannot merge until the maintainer changes the required check in
**Settings → Rules → Rulesets → Protect main**.

To retry a refresh, run the Release workflow manually with the tag. It skips the checks and the
release and runs only the refresh. To see what a refresh would change without changing anything,
run `npm run refresh:deps` locally. It writes only `docs/engineering/dependency-refresh.md`.

### Setup, which needs the maintainer

A pull request opened with `GITHUB_TOKEN` does not trigger CI on itself, so the job uses
`DEPS_BOT_TOKEN` (already configured on this repository; keep these steps for token rotation).
Each step below changes repository settings and needs the maintainer's approval:

1. Create a fine-grained PAT for this repository only with **Contents**, **Pull requests** and
   **Workflows** read/write access (required because the refresh edits `.github/workflows/`).
2. Store it as repository secret `DEPS_BOT_TOKEN` (the job errors cleanly until set).
3. Optionally create the `deps-broken` label (auto-created on first use if missing).

Between releases, Dependabot opens security updates only (`.github/dependabot.yml`). Routine
version moves wait for the next release, so each one is reviewed together with the gates it ran.
