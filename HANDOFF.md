# HuR handoff

Public shared state. Follow [AGENTS.md](AGENTS.md). Keep private material in the ignored
`.local/` directory.

Last update: 2026-12-18. Public static demo is live on `https://hur.arjunganesh.dev`, and
[v0.1.0](https://github.com/iarjunganesh/hur/releases/tag/v0.1.0) is published from `6b91d7d`
([#26](https://github.com/iarjunganesh/hur/pull/26)).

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

- **Git & releases.** `main` is at `a2e3b70` (`#30`, automatic Vercel deploy on `main`, after `#29`
  `HUR-017` `c90b113`). [v0.1.0](https://github.com/iarjunganesh/hur/releases/tag/v0.1.0) published
  from `6b91d7d` (`#26`, Release run `49820013370`) with dependency refresh `#27` (`eeff394`).
  Pre-existing `.local/` files remain preserved outside Git, while `research/` Python 3.15
  updates are included in PR `#31`.
- **Delivered baseline (`v0.1.0`, `#29`, `#30`).** Next.js 16.5.2 / React 19.3.1 static export
  live on `https://hur.arjunganesh.dev` ([ADR-009](docs/engineering/decisions/009-static-export-csp.md)),
  light/dark theme toggle + five seasonal palettes (Snowless Winter Charcoal default) + hashed
  `THEME_INIT_SCRIPT` + dark SVG variants (`HUR-017`, `#29`), automatic Vercel deploy workflow
  (`.github/workflows/deploy.yml`, `#30`), Zod 4.6.7 schemas, XState 5.33.5 task lifecycle, opt-in
  Transformers.js 4.3.2 worker ([measurements](docs/product/plan.md#pr-7-transformersjs-bundled-and-measured-hur-002)),
  opt-in local PostgreSQL 19 / pgvector mode, A2A agent framework ([ADR-008](docs/engineering/decisions/008-department-agents-a2a.md)),
  40-query Python eval ([research](research/README.md)), and Playwright/axe CI. All roles and
  evidence are synthetic.
- **Local uncommitted (`HUR-018`–`HUR-019`).** Added declarative playbooks (`Onboarding`,
  `Offboarding`, `Role change`), conditions (`employmentType`, `workMode`), Zod acyclic
  `dependsOn`, computed UTC deadlines, `StakeholderInbox`, team handoff bottlenecks, client-side
  JSON/Markdown evidence packets, HMAC server intake (`src/server/evidence-adapters.ts`), and
  retention of synthetic data (`HUR-018`, `HUR-019`, [ADR-010](docs/engineering/decisions/010-composable-playbooks-and-handoffs.md)).
- **Local uncommitted (`HUR-020`–`HUR-022` & doc rescan).** Expanded A2A agents to five
  departments (`IT`, `Payroll`, `Operations`, `Security`, `Finance`) plus A2A Case `Orchestrator`
  (`4310`), pure `canPerformRoleAction` and `planOrchestration`, read-only `Auditor` view,
  per-case Postgres tables (`hur_cases`, `hur_case_tasks`, `hur_scoped_token_redemptions`), HMAC
  scoped task links, and five read-only synthetic probes (`HUR-020`, `HUR-021`,
  [ADR-011](docs/engineering/decisions/011-multi-department-agents-and-orchestrator.md)). Added
  preserved dispute/reopen `evidenceHistory` and `disputedBy`, per-task `verifier`/`escalateTo`,
  Workforce `escalationAlerts`, `caseExecutiveSummary`, `HR operational case`,
  `Employee`/`External provider` tasks, `Load dispute scenario`, `vision.md` /
  `competitive-landscape.md`, refreshed `system.svg`/`evidence-gate.svg` and 2026-12-18 Chromium
  screenshots, archived eight HR/analyst guides to `.local/hr-analyst-docs/`, included `research/`
  Python 3.15 updates (`requires-python >=3.13`, `.python-version = 3.15`, `uv.lock`), extracted
  shared A2A helper `sendA2ADataRequest` between `department-client.ts` and `orchestrator-client.ts`
  to clear SonarCloud duplication, and completed a full rescan across all 40 repository Markdown
  files (`HUR-022`).
- **Remote checks.** All seven GitHub checks (including SonarQube Cloud and Codecov) passed on
  `#17` (`e245477`), `#18` (`900bc47`), `#19` (`31b2b62`), `#20` (`46ab816`), `#23` (`886aeb9`),
  `#24` (`07f42a0`), `#25` (`cb37928`), `#26` (`7a27bfa`), `#27` (`428505e`), and Release run
  `49820013370`.

Latest check results: [sessions](docs/engineering/sessions.md#latest-check-results).

**NOT RUN:** Local PostgreSQL and A2A integration suites (`test:postgres`, `test:department-agents`)
and remote CI for uncommitted `HUR-018`–`HUR-022`, real-model database smoke/restart recovery for
`HUR-007`, third-party A2A interoperability, screen-reader testing, real mobile device checks, and
reduced motion inside README images.

## Next step

Review and merge PR `#31` for `HUR-018`–`HUR-022` (with Python 3.15 `research/` updates and `.local/`
preserved outside Git). `HUR-009` practitioner interviews across Sweden and India wait on outreach
(notes stay in `.local/`).

## Decisions already made

See the [decision records](docs/engineering/decisions/README.md).

## Open items

- **Hosting & releases.** Custom domain `hur.arjunganesh.dev` is live; Vercel warns its hosted build
  image does not accept Node.js 26 (`engines`), so deployed static builds run locally (Git-based
  deployment undecided). Zenodo DOI archiving and optional hosted PostgreSQL wait separately.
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
| 2026-12-18 | `antigravity`: Rescanned all 40 repository Markdown files for `HUR-022`, removed stale agent-count, screenshot-caption, analyst-doc, and verification-count drift across root, architecture, release, ADR, product, session, and changelog docs, condensed oversized docs (`HANDOFF.md`, `docs/product/plan.md`, `AGENTS.md`, `CHANGELOG.md`) without losing bounds or measurements, and preserved `research/` and `.local/`. On Node.js 26.15.0, `npm run check` passed 101 tests with 100% domain and task-machine coverage (`check-docs` across 40 files), `npm run eval` passed 5/5, `npm run lint:md` passed (0 issues across 40 files), `npm run test:browser` passed 27 Chromium/axe tests, and `git diff --check` passed. `test:postgres`, `test:department-agents` and remote CI were NOT RUN. |
| 2026-12-18 | `antigravity`: Implemented HUR-022 aligning HuR across all product-vision rubrics and archived HR-contributor/analyst docs to `.local/hr-analyst-docs/`: preserved superseded evidence references and `disputedBy` across `actOnTask`, `restoreWorkspace`, Case activity, and JSON/Markdown evidence packets (`evidenceHistory`), added `verifier`/`escalateTo`/`escalationAfterDays`, `escalationAlerts` in Workforce overview, `caseExecutiveSummary` in `CasePanel`, `Employee` and `External provider` tasks, `HR operational case` playbook, 1-click `Load dispute scenario` (`demo-scenario`), aligned `vision.md`, `competitive-landscape.md`, `overview.md`, `plan.md`, and `ADR-007`, moved `hr-lead.md`, `interview-guide.md`, `contributions.md`, `UAT.md`, `kpis.md`, `process.md`, `requirements.md`, and `ba-case-study.md` to `.local/hr-analyst-docs/` while cleaning all links and `src/web/views.tsx`, refreshed `system.svg` and `evidence-gate.svg` (`npm run render`) + `src/web/lib/diagrams.ts`, and retook `lifecycle.png`, `lifecycle-dark.png`, and `overview.png` in Chromium 160.0.8195.19. On Node.js 26.15.0, `npm run check` passed 101 tests with 100% domain and task-machine coverage, `npm run eval` passed 5/5, `npm run lint:md` passed (0 issues in 41 files), `npm run test:browser` passed 27 Chromium/axe tests, and `git diff --check` passed. `test:postgres`, `test:department-agents` and remote CI were NOT RUN. Changes remain local and uncommitted; pre-existing `research/` and `.local/` edits were preserved. |
| 2026-12-18 | `antigravity`: Implemented HUR-020 and HUR-021 under [ADR-011](docs/engineering/decisions/011-multi-department-agents-and-orchestrator.md): expanded A2A department agents to five (`IT`, `Payroll`, `Operations`, `Security`, `Finance`), added the A2A `Orchestrator` agent (`4310`), pure `canPerformRoleAction` and `planOrchestration` in `domain.ts`, read-only `Auditor` workspace role, normalized per-case PostgreSQL tables (`hur_cases`, `hur_case_tasks`, `hur_scoped_token_redemptions`), HMAC zero-seat scoped task links (`src/server/scoped-links.ts`), and five read-only synthetic department probes (`src/server/evidence-probes.ts`). On Node.js 26.15.0, `npm run check` passed 99 tests with 100% domain and task-machine coverage, `npm run eval` passed 5/5, `npm run lint:md` passed (0 issues in 46 files), `npm run test:browser` passed 26 Chromium/axe tests, and `git diff --check` passed. `test:postgres`, `test:department-agents` and remote CI were NOT RUN. Changes remain local and uncommitted; pre-existing `research/` edits were preserved. |
