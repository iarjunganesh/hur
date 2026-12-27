# HuR handoff

Public shared state. Follow [AGENTS.md](AGENTS.md). Keep private material in the ignored
`.local/` directory.

Last update: 2026-12-28. Public static demo is live on `https://hur.arjunganesh.dev`;
[v0.2.0](https://github.com/iarjunganesh/hur/releases/tag/v0.2.0) is published from `fccfdc1`
([#32](https://github.com/iarjunganesh/hur/pull/32)). `HUR-023` is merged as `d00c8cb`
([#34](https://github.com/iarjunganesh/hur/pull/34)).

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

## Current state — 2026-12-28

- **Git & releases.** `main` is at `cbf92b0` ([#35](https://github.com/iarjunganesh/hur/pull/35), after `HUR-023` in
  [#34](https://github.com/iarjunganesh/hur/pull/34)). `.local/` files stay preserved outside Git.
- **Delivered since `v0.2.0`: `HUR-023`.** An opt-in agent drafts AI case briefings with a Nemotron model
  ([ADR-012](docs/engineering/decisions/012-case-briefing-nemotron.md)). The hosted
  source works, including against PostgreSQL. Testing the local source is postponed. The feature is
  labelled an experiment and is absent from the static site ([assessment](docs/engineering/decisions/012-case-briefing-nemotron.md#assessment)).
- **Awaiting a pull request.** The local branch `hur-023-stale-briefing` fixes the Codex finding on `#34`:
  a briefing is discarded if the workspace changed while the model was writing.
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
- **Remote checks.** On `#34` (HEAD `5381805`) CI, Browser and accessibility, Documentation, Secret
  scan, No AI attribution, Codecov and Vercel passed. SonarCloud did not report there, but
  passed on the merge commit `d00c8cb`. Codex posted one finding after the merge, fixed on
  `hur-023-stale-briefing`. All nine checks passed on `#35`. All PR checks (CI, Browser and accessibility, Documentation, Secret scan, No AI
  attribution, SonarCloud, Codecov, Vercel) passed on `#17`–`#31` (HEAD `6981d22`), and Release run
  `49820013370` (`v0.1.0`) passed all jobs.

Latest check results: [sessions](docs/engineering/sessions.md#latest-check-results).

**NOT RUN:** `HUR-023` local model (`--briefing=local`); real-model database smoke/restart recovery for `HUR-007`; third-party A2A
interoperability, screen-reader testing, real mobile device checks, and reduced motion inside README
images.

## Next step

Ask the maintainer before pushing `hur-023-stale-briefing` and opening its pull request. Then run the
`HUR-009` practitioner interviews across Sweden and India (guide and notes stay in `.local/`). They now also ask what form proof arrives in, which decides whether an AI evidence
reader or read-only connectors deserve attention.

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
| 2026-12-28 | `claude`: HUR-023 fixed the Codex finding on [#34](https://github.com/iarjunganesh/hur/pull/34) after the maintainer merged [#35](https://github.com/iarjunganesh/hur/pull/35) as `cbf92b0`: a case briefing is discarded when the workspace changed while the model was writing. The new unit test failed before the fix. On Node.js 26.15.0, `npm run check` passed 109 tests with 100% domain and task-machine coverage, `npm run eval` passed 5/5, `npm run lint:md` found 0 issues in 41 files, and 28 Chromium/axe tests passed. Against a temporary PostgreSQL 19 database, `test:postgres` passed and a second connection's change mid-draft caused the draft to be refused, using a stand-in model. `test:department-agents`, `test:briefing` and remote checks were NOT RUN for this fix. Committed locally with approval; not pushed. |
| 2026-12-28 | `claude`: HUR-023 kept HuR's A2A 1.0 layer after confirming that NVIDIA's NeMo Agent Toolkit is discontinued, and added an opt-in Case briefing agent (`127.0.0.1:4316`) that uses a Nemotron model locally or through NVIDIA's trial API ([ADR-012](docs/engineering/decisions/012-case-briefing-nemotron.md)). Moved the department agents and `Orchestrator` onto one shared A2A server. On Node.js 26.15.0, `npm run check` passed 108 tests with 100% domain and task-machine coverage, `npm run eval` passed 5/5, `npm run lint:md` found 0 issues in 41 files, and `npm run test:browser` passed 28 Chromium/axe tests. A Chromium run with a stand-in API covered the draft, six failures, a stale draft, role limits, axe and 390 px. Real hosted drafts passed HuR's checks but contained factual errors, recorded in ADR-012. After Docker recovered, `test:postgres`, `test:department-agents` and `test:briefing` (hosted) passed against temporary PostgreSQL 19 databases. The local model was NOT RUN and is postponed; the briefing is now labelled an experiment. The maintainer squash-merged [#34](https://github.com/iarjunganesh/hur/pull/34) as `d00c8cb`; its listed checks, `main` CI and the production deploy passed. SonarCloud did not report, and the Codex review had not finished at merge. |
| 2026-12-18 | `antigravity`: Prepared release `v0.2.0` (`package.json`, `package-lock.json`, `CITATION.cff`, dated `CHANGELOG.md`, `backlog.md`, `plan.md`, `releasing.md`, `sessions.md`, `HANDOFF.md`) after PR [#31](https://github.com/iarjunganesh/hur/pull/31) merged cleanly as `c357b49`. Extracted shared A2A helper in `department-client.ts`/`orchestrator-client.ts` to clear SonarCloud duplication and kept Python `3.15` across `research/`. Verified `npm run check` (101 tests, 100% coverage), `npm run eval` (5/5), `npm run lint:md` (40 files), `npm run release:notes -- v0.2.0`, `npm run test:browser` (27 tests on Version `0.2.0`), and `git diff --check`. `test:postgres` and `test:department-agents` were NOT RUN. |
