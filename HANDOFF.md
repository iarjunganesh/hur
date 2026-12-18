# HuR handoff

Public shared state. Follow [AGENTS.md](AGENTS.md). Keep private material in the ignored
`.local/` directory.

Last update: 2026-12-18. Public static demo is live on `https://hur.arjunganesh.dev`;
[v0.1.0](https://github.com/iarjunganesh/hur/releases/tag/v0.1.0) is published from `6b91d7d`
([#26](https://github.com/iarjunganesh/hur/pull/26)), and `v0.2.0` release preparation is open on
`hur-release-v0.2.0`.

## Session prompt

Paste from [sessions](docs/engineering/sessions.md#session-prompt).

## Start-of-session check

1. Read [AGENTS.md](AGENTS.md), then this file, then [backlog](docs/product/backlog.md) and
   [plan](docs/product/plan.md).
2. Run `git status` and `git log --oneline -5` (and list open GitHub PRs if reachable). Never
   assume local changes were committed, pushed or merged until Git/GitHub confirms it.
3. Run `npm run session:status`. If another session holds the lock, stop and ask the maintainer.
4. Pick one task: first any verified unfinished work confirmed by Git/GitHub, otherwise the first
   unfinished step in the plan (or what the maintainer specifies).
5. Run `npm run session:start -- --agent <label> --task <ID>` and run `npm run check` (`npm ci --ignore-scripts` first if `node_modules/` is missing or `package-lock.json` changed).

## Current state — 2026-12-18

- **Git & releases.** `main` is at `c357b49` (`#31`, squash-merged `HUR-018`–`HUR-022`, Python
  `3.15` research updates, and rescanned docs; `Deploy production` succeeded to
  `https://hur.arjunganesh.dev`). Release `v0.2.0` preparation (`package.json`, `package-lock.json`,
  `CITATION.cff`, dated `CHANGELOG.md`) is prepared on `hur-release-v0.2.0`. `.local/` files stay
  preserved outside Git.
- **Delivered `v0.2.0` scope on `main`.** Static Next.js 16.5.2 / React 19.3.1 export with
  light/dark themes + five seasonal palettes (Snowless Winter Charcoal default), automatic Vercel
  deploy (`#30`), Zod 4.6.7 + XState 5.33.5 core, opt-in Transformers.js 4.3.2 worker
  ([measurements](docs/product/plan.md#pr-7-transformersjs-bundled-and-measured-hur-002)), opt-in
  local PostgreSQL 19 / pgvector mode, five A2A 1.0 department agents (`IT`, `Payroll`,
  `Operations`, `Security`, `Finance`) + Case `Orchestrator` ([ADR-008](docs/engineering/decisions/008-department-agents-a2a.md),
  [ADR-011](docs/engineering/decisions/011-multi-department-agents-and-orchestrator.md)),
  declarative playbooks (`Onboarding`, `Offboarding`, `Role change`, `HR operational case`), DAG
  dependencies, UTC due dates, cross-case `StakeholderInbox`, preserved dispute/reopen
  `evidenceHistory` + `disputedBy`, escalations, read-only `Auditor` view, client-side
  JSON/Markdown packet exports, HMAC intake & scoped-link helpers, 40-query Python 3.15 eval
  ([research](research/README.md)), and Playwright/axe CI. All roles and evidence are synthetic.
- **Remote checks.** All PR checks (CI, Browser and accessibility, Documentation, Secret scan, No AI
  attribution, SonarCloud, Codecov, Vercel) passed on `#17`–`#31` (HEAD `6981d22`), and Release run
  `49820013370` (`v0.1.0`) passed all jobs.

Latest check results: [sessions](docs/engineering/sessions.md#latest-check-results).

**NOT RUN:** Local PostgreSQL and A2A integration suites (`test:postgres`, `test:department-agents`)
for `HUR-018`–`HUR-022`, real-model database smoke/restart recovery for `HUR-007`, third-party A2A
interoperability, screen-reader testing, real mobile device checks, and reduced motion inside README
images.

## Next step

Merge the `v0.2.0` release-preparation PR, push annotated tag `v0.2.0` on `main`, and run `HUR-009`
practitioner interviews across Sweden and India (notes stay in `.local/`).

## Decisions already made

See the [decision records](docs/engineering/decisions/README.md).

## Open items

- **Hosting & releases.** Custom domain `hur.arjunganesh.dev` deploys automatically on pushes to
  `main` via `.github/workflows/deploy.yml` (`#30`). Zenodo DOI archiving and optional hosted
  PostgreSQL remain separate decisions.
- **Repository settings & CI.** Codecov and `DEPS_BOT_TOKEN` are configured. Decide whether
  SonarQube Cloud should be required, and rename CI's `Checks and tests (Node.js 26)` check in
  branch rulesets whenever the CI Node line changes.
- **Dependencies & runtime.** Transformers.js 4.3.2 pulls a transitive ONNX Runtime Web 1.31.0-dev
  build (assess on next library upgrade). Browser model (`Xenova/multilingual-e5-small`) card
  licensing needs resolution before publishing models or Spaces.
- **Names & trademark.** Review the eight site and 100 workforce draws for real-person collisions
  (`scripts/lib/names.ts`), and run trademark clearance for `HuR` before any commercial launch.
  Non-adopted external sources (`synthetic-hris.com`, Kaggle employee CSV) remain excluded.
- **Validation gate ([ADR-007](docs/engineering/decisions/007-evidence-layer.md#validation-gate)).**
  Commercial steps wait until 2027-06-10 practitioner validation, followed by code/brand ownership,
  privacy, security, and legal compliance design before any pilot touches real data.

## Session log

The newest three entries. Older ones are in the [full log](docs/engineering/sessions.md#session-log);
when you add an entry, move the oldest there.

| Date | Session and outcome |
| --- | --- |
| 2026-12-18 | `antigravity`: Prepared release `v0.2.0` (`package.json`, `package-lock.json`, `CITATION.cff`, dated `CHANGELOG.md`, `backlog.md`, `plan.md`, `releasing.md`, `sessions.md`, `HANDOFF.md`) after PR [#31](https://github.com/iarjunganesh/hur/pull/31) merged cleanly as `c357b49`. Extracted shared A2A helper in `department-client.ts`/`orchestrator-client.ts` to clear SonarCloud duplication and kept Python `3.15` across `research/`. Verified `npm run check` (101 tests, 100% coverage), `npm run eval` (5/5), `npm run lint:md` (40 files), `npm run release:notes -- v0.2.0`, `npm run test:browser` (27 tests on Version `0.2.0`), and `git diff --check`. `test:postgres` and `test:department-agents` were NOT RUN. |
| 2026-12-18 | `antigravity`: Rescanned all 40 repository Markdown files for `HUR-022`, removed stale agent-count, screenshot-caption, analyst-doc, and verification-count drift across root, architecture, release, ADR, product, session, and changelog docs, condensed oversized docs (`HANDOFF.md`, `docs/product/plan.md`, `AGENTS.md`, `CHANGELOG.md`) without losing bounds or measurements, included Python `3.15` in `research/`, and merged PR [#31](https://github.com/iarjunganesh/hur/pull/31) (`c357b49`). On Node.js 26.15.0, `npm run check` passed 101 tests with 100% domain and task-machine coverage, `npm run eval` passed 5/5, `npm run lint:md` passed (0 issues across 40 files), `npm run test:browser` passed 27 Chromium/axe tests, `git diff --check` passed, and all PR #31 remote checks (including SonarCloud and Codecov) passed. `test:postgres` and `test:department-agents` were NOT RUN. |
| 2026-12-18 | `antigravity`: Implemented HUR-022 aligning HuR across all product-vision rubrics and archived HR-contributor/analyst docs to `.local/hr-analyst-docs/`: preserved superseded evidence references and `disputedBy` across `actOnTask`, `restoreWorkspace`, Case activity, and JSON/Markdown evidence packets (`evidenceHistory`), added `verifier`/`escalateTo`/`escalationAfterDays`, `escalationAlerts` in Workforce overview, `caseExecutiveSummary` in `CasePanel`, `Employee` and `External provider` tasks, `HR operational case` playbook, 1-click `Load dispute scenario` (`demo-scenario`), aligned `vision.md`, `competitive-landscape.md`, `overview.md`, `plan.md`, and `ADR-007`, moved `hr-lead.md`, `interview-guide.md`, `contributions.md`, `UAT.md`, `kpis.md`, `process.md`, `requirements.md`, and `ba-case-study.md` to `.local/hr-analyst-docs/` while cleaning all links and `src/web/views.tsx`, refreshed `system.svg` and `evidence-gate.svg` (`npm run render`) + `src/web/lib/diagrams.ts`, and retook `lifecycle.png`, `lifecycle-dark.png`, and `overview.png` in Chromium 160.0.8195.19. On Node.js 26.15.0, `npm run check` passed 101 tests with 100% domain and task-machine coverage, `npm run eval` passed 5/5, `npm run lint:md` passed (0 issues in 41 files), `npm run test:browser` passed 27 Chromium/axe tests, and `git diff --check` passed. `test:postgres` and `test:department-agents` were NOT RUN. |
