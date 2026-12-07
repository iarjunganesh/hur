# ADR-003: Adopt the maintainer's repository standard

**Status:** Accepted 2026-12-06
**Traces to:** the maintainer's request to bring HuR up to the repository standard the maintainer
uses for public projects, adopting whatever applies.

## Decision

HuR follows that standard wherever it applies to a static TypeScript site:

- **One rulebook.** [`AGENTS.md`](../../AGENTS.md) is canonical for people and every coding agent;
  `CLAUDE.md` and `.github/copilot-instructions.md` only point to it. A script checks that its
  repository map matches the tree.
- **One shared state.** [`HANDOFF.md`](../../HANDOFF.md) has a start-of-session check, the current
  state, one next step, the decisions already made, the open items and a session log. Private and
  machine-specific notes go in the ignored `.local/`; disposable scratch goes in `.tmp/`.
- **Claims are bounded.** [`docs/CLAIMS.md`](../CLAIMS.md) is the claim matrix, and a check rejects
  claims the project must never make.
- **A changelog that says what became true and how it was checked**, in the Keep a Changelog
  format, and a release workflow that publishes a section of it.
- **CI that fails closed:** actions pinned to commit SHAs, credentials not persisted, a secret
  scan, Markdown lint, and Dependabot for security updates only.
- **Security headers** declared in `vercel.json` and served by the local server too, with a
  strict Content-Security-Policy.
- **No AI attribution.** Commits, pull request descriptions and review replies credit no AI
  assistant. `.claude/settings.json` turns Claude Code's attribution off for everyone who clones
  the repository, and the Attribution workflow fails a pull request that carries a co-author
  trailer or a "Generated with" footer naming an assistant.
- **Coverage reported by Codecov.** The Node test runner enforces 100% line, branch and function
  coverage of the domain rules and writes `lcov.info`; CI uploads it, and `codecov.yml` reports
  the same 100% bar on pull requests.
- **Static analysis by SonarQube Cloud**, through its automatic analysis, with file-scope
  settings in `.sonarcloud.properties`.
- **Theme-aware SVG renders instead of Mermaid.** The README banner and every diagram are
  hand-placed SVG masters with a light and a dark palette. `scripts/render-assets.ts` writes a
  `-light` and a `-dark` file from each, because an SVG inside an `<img>` does not follow
  GitHub's theme; the README shows them with `<picture>`. The diagrams are animated, because
  motion shows how work moves: balls follow the arrows, and the evidence gate holds a task until it
  has a reference. `npm run check` fails if a variant is stale, if a master is not well-formed
  XML, if a declared colour pair misses WCAG AA in either palette, or if a moving master has no
  `prefers-reduced-motion` rule.
- **Latest stable versions, refreshed after every release.** Each tool and library enters at its
  latest stable release, pinned exactly (Node.js 26 LTS, TypeScript 7, Transformers.js 4, the
  latest action releases by commit SHA). After each release, `release.yml` moves every pin to its
  latest stable release, majors included, runs every gate and opens a pull request for review; it
  never merges on its own ([`../RELEASING.md`](../RELEASING.md)). Between releases Dependabot
  opens security updates only.

## Context

The scaffold had the right rules but not the machinery that keeps rules true over time: no
changelog, no claim matrix, no checks on the docs, no security headers and no protection against
an assistant's default attribution.

## Activation, and what comes later

- **Codecov and SonarQube Cloud are configured in the repository but not yet active.** Each
  needs the GitHub repository to exist and the maintainer to add it in the service: import the
  project in SonarQube Cloud, and add the repository in Codecov and its upload token as the
  `CODECOV_TOKEN` secret. Until then the README badges show no data, and a failed Codecov upload
  does not fail CI.
  - **Update, 2026-12-07:** Codecov needed neither step for this public repository. With no
    token it processed the uploads for PR 1 and for `main`, reported on PR 1, and its badge shows
    100%. SonarQube Cloud is still not active.
  - **Update, 2026-12-07, later:** the maintainer imported the project in SonarQube Cloud. Its
    automatic analysis read `main` at the licence commit and PR 1, finding 14 issues in PR 1; it
    analysed nothing more until `main` at `842de3c`. HUR-016 fixed seven in the code; at the
    maintainer's request the other seven are suppressed with `NOSONAR` and a reason on each line.
- **The dependency refresh needs a token.** A pull request opened with the workflow's own token
  does not run CI, so the refresh job stops with an error until the maintainer stores a
  fine-grained token as the `DEPS_BOT_TOKEN` secret ([`../RELEASING.md`](../RELEASING.md)).
- **Raster exports (PNG) of the diagrams** are not generated: GitHub shows the SVGs. They can be
  added when an article or slide needs them.
- **Zenodo, `CITATION.cff` and a licence come later**, after the licence decision, which is the
  maintainer's, and the first release ([`../PR-PLAN.md`](../PR-PLAN.md)). Zenodo archives
  releases, so it waits for one.

## Consequences

The checks run in CI on every pull request and locally with `npm run check`. Session agent labels
(`--agent claude`) name the tool that held the local lock; they are not authorship, and the
Attribution check deliberately ignores them.
