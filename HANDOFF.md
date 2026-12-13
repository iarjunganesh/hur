# HuR handoff

Public shared state. Follow [AGENTS.md](AGENTS.md). Keep private material in the ignored
`.local/` directory.

Last update: 2026-12-13. HUR-002 merged in
[#19](https://github.com/iarjunganesh/hur/pull/19) as `4aa110d`. HUR-006 local PostgreSQL
and pgvector is implemented and tested locally; review and merge remain.
HUR-006 is open for review in [#20](https://github.com/iarjunganesh/hur/pull/20).

## Session prompt

The prompt to paste into any coding agent is in [sessions](docs/engineering/sessions.md#session-prompt).

## Start-of-session check

1. Read [AGENTS.md](AGENTS.md), then this file, then [docs/product/backlog.md](docs/product/backlog.md) and
   [docs/product/plan.md](docs/product/plan.md).
2. Run `git status` and `git log --oneline -5`, and list the open pull requests on GitHub if you
   can. Compare them with the latest session-log entries, Current state and Next step below.
   Never assume a change was committed, pushed or merged until Git or GitHub shows it, and an
   ended session does not mean its task is done.
3. Run `npm run session:status`. If another session holds the lock, stop and ask the maintainer.
4. Choose one task. First, unfinished work that this file describes and Git or GitHub confirms,
   such as an open pull request. Otherwise, the first step in the plan's status table that is not
   done. If that step needs a person or an approval, report what blocks it, and take the first
   later step the plan lets start before it. A task the maintainer names comes first.
5. Run `npm run session:start -- --agent <label> --task <ID>` with that task's ID.
6. Run `npm ci --ignore-scripts` if `node_modules/` is missing or `package-lock.json` changed, then
   `npm run check`.

## Current state — 2026-12-13

- **Git.** Local and GitHub `main` are at `4aa110d`, the squash merge of #19, with the same
  tree as `31b2b62`. The remote feature branch was already deleted. Local feature and backup
  branches were removed after their histories were saved in a verified Git bundle. HUR-006 starts
  on `hur-006-postgresql-persistence`, opened as #20 against `main`.
  The removed resume prompt and new resume skill remain
  separate local edits.
- **#14 review.** SonarQube's gate failed once, on one `typescript:S2871` finding, fixed in
  `bb72825`. Copilot's two comments, on restoring verified references and on tests for saved
  cases, were fixed in `6ea95e0`, then answered and resolved. The Codex review bot reported no
  findings.
- **#16 review.** SonarCloud initially failed on `typescript:S2871` in the CSP-hash sort.
  The `localeCompare` fix was included in `91b57f6`; all seven checks passed before merge.
- **HUR-006.** The workspace merged in #14 opens on a case queue. A simulated HR reviewer can
  create cases from the fictional roster, verify references, return tasks with a reason and
  reopen verified work. Task owners submit references by team. Progress and activity live in
  browser storage. The migration merged in #16 uses Next.js 16.5.1 and React 19.3.1 for all five views,
  retaining hash navigation and the same storage key. The build pairs each exported HTML
  document with hashes of its framework bootstrap scripts. Local review found no issues;
  repository checks, retrieval smoke cases, Markdown lint and 16 production-export browser tests
  passed. [ADR-009](docs/engineering/decisions/009-static-export-csp.md)
  The separate local server now uses PostgreSQL, transactional commands,
  append-only events and pgvector; the static export retains browser storage. Dedicated database
  integration, browser and real-model smoke tests passed, including database restart recovery.
  Roles are simulated and evidence is not independently verified. The README now leads with the
  problem and review walkthrough; the screenshot remains pre-migration.
- **HUR-011.** Merged in #17. Zod 4.6.7 schemas validate the seed, saved progress, evidence and search input.
  Domain types are inferred. Seed-owned metadata, valid legacy state and optional-history
  sanitization are preserved. Malformed seed data blocks rendering; search errors are shown
  without silently truncating input. Zod runs jitless under the unchanged strict CSP. Local
  checks passed 73 tests with full domain coverage; all 18 Chromium tests passed.
- **HUR-012.** Merged in #18. XState 5.33.5 models pending, reported and verified tasks through pure snapshots.
  Evidence guards and clearing on return or reopening preserve the domain API and storage shape.
  Workflow status derives from required-task snapshots. Graph-generated paths from each state,
  self-transitions and rejected verification are tested. Simulated workspace controls still
  require HR to reopen verified work before owner resubmission. `npm run check` passed 78 tests
  with 100% domain and task-machine coverage; all 18 Chromium browser tests passed.
- **HUR-002.** The worker merged in #19 bundles Transformers.js 4.3.2 and serves its ONNX runtime from the
  export. Real Chromium inference and the five-case keyword comparison ran; measurements and
  licence limitations are in the [plan](docs/product/plan.md#pr-7-transformersjs-bundled-and-measured-hur-002).
  The worker fixes Transformers.js's tokenizer metadata probe to the same pinned revision;
  a browser regression test and real inference checked it.
- **Documentation and repository metadata.** Audited all 43 existing Markdown documents against
  the current checkout and preserved historical records. The changelog has one unreleased section;
  package version `0.1.1` is not a release. Updated merge-status references after #19.
  With approval, filled the repository About description and ten domain/current-stack topics;
  the homepage stays blank because there is no public demo.
- **HUR-001.** The maintainer and analyst ran all seven [UAT cases](docs/lifecycle/UAT.md) on
  2026-12-10. The worksheet records completion. The [contribution record](docs/lifecycle/contributions.md)
  credits participation.
- **HUR-003.** Playwright and axe run in the browser CI job. The installer uses the locked
  Playwright binary. The suite blocks external browser requests.
- **HUR-009.** [ADR-007](docs/engineering/decisions/007-evidence-layer.md) positions HuR as a
  planned evidence layer between HR, IT and payroll systems, with a validation gate due
  2027-06-10. The [HR process lead guide](docs/lifecycle/hr-lead.md) and the
  [interview guide](docs/lifecycle/interview-guide.md) are ready; the interviews need the HR
  process lead.
- **HUR-007.** [ADR-008](docs/engineering/decisions/008-department-agents-a2a.md) plans IT,
  Payroll and Operations as local A2A agents whose replies only report a task, with no
  big-cloud service. It is PR 11 in the plan and runs after PR 8.
- **Hosting.** There is no public demo or published release. The static preview server reads the
  artifact and its generated CSP from `.vercel/output/`. [Claims](docs/product/claims.md)
  describes the tested boundaries.

Latest check results: [sessions](docs/engineering/sessions.md#latest-check-results).

**Remote checks:** All seven checks, including SonarCloud and Codecov, passed on `e245477` in #17,
final head `900bc47` in #18, and final head `31b2b62` in #19.

**NOT RUN:** Live hosting headers, release and dependency
refresh workflows on a release tag, screen-reader testing,
mobile on a real device, and reduced
motion for README images under a real system preference. The real SCB archive was unavailable
for rerunning the derivation after its folder restriction. PR 1 was checked as a final tree.

## Next step

Follow #20's checks and review threads after the approved review fix is pushed; do not merge without approval.
The static export remains on browser storage; hosted services need approval.
Keep the separate resume customization edits local unless approved.
The HR process lead owns the discovery interviews (HUR-009).

## Decisions already made

See the [decision records](docs/engineering/decisions/README.md).

## Open items

- **Release and hosts.** Vercel and `hur.arjunganesh.dev` are planned for PR 10 (HUR-005).
  v0.2.0, citation metadata, Zenodo, hosting and hosted PostgreSQL await approval. See
  [releasing](docs/engineering/releasing.md) and the [plan](docs/product/plan.md).
- **Repository settings.** Decide whether SonarQube Cloud should be required, whether to add
  `CODECOV_TOKEN` and `DEPS_BOT_TOKEN`, and whether to extend the Claude command allowlist.
  When the CI Node line changes, rename its required check in the ruleset.
- **Local Node.** The default shell uses a v27 prerelease. A checksum-verified portable Node.js
  26.14.0 was used for earlier export checks; Node.js 26.15.0 is a newer LTS security release.
- **Dependency refresh.** On 2026-12-13, Playwright and `@types/node` were updated locally to
  1.66.0 and 26.6.12. All direct npm dependencies checked were current, including
  Transformers.js 4.3.2. Transformers.js pins a prerelease
  ONNX Runtime Web 1.31.0 development build, although 1.31.1 is stable; it is transitive, not
  independently selected. Assess the runtime when the library changes.
- **Names.** Review the eight site and 100 workforce draws for recognisable people. Add any
  exclusions in `scripts/lib/names.ts` and regenerate. Check the HuR name and trademark before launch.
- **Other data sources.** Only Statistics Sweden's name list is adopted. Synthetic-hris.com
  (needs an account, no redistribution licence) and the CC0 Kaggle employee dataset (its names
  fail HuR's rules) were assessed and not adopted.
- **Validation gate.** Commercial steps wait for the gate in ADR-007 (2027-06-10). Then the
  maintainer decides who owns the code and the brand, and the privacy and security design for a
  pilot.
- **Retrieval.** The worker is merged. Held-out evaluation is planned for PR 9;
  the model conversion's licensing needs resolution before model publication.

## Session log

The newest three entries. Older ones are in the [full log](docs/engineering/sessions.md#session-log);
when you add an entry, move the oldest there.

| Date | Session and outcome |
| --- | --- |
| 2026-12-13 | `copilot`: Addressed #20's review finding: malformed database URLs now produce a generic error without the URL or original exception. A launcher regression test checks malformed and non-loopback inputs. On Node.js 26.14.0, `npm run check` passed 80 tests with full domain and machine coverage, `npm run eval` passed 5/5, `npm run lint:md` and `git diff --check` passed. All seven remote checks passed on `2606d07`; checks on the updated head were NOT RUN at this record. Database integration was NOT RUN again. The maintainer approved squashing and force-pushing the PR; the review thread still needs follow-up. |
| 2026-12-13 | `copilot`: All seven remote checks passed on squashed #20 head `de7a434`. A further review identified that a URL query `host` overrides its loopback hostname in node-postgres. The uncommitted fix rejects host overrides in both launcher and API, including encoded, duplicated and socket forms; existing URL parse errors remain generic. On Node.js 26.14.0, `npm run check` passed 81 tests with full domain and machine coverage, `npm run eval` passed 5/5, and `npm run lint:md` and `git diff --check` passed. Database integration and updated-head remote checks were NOT RUN. The three review threads remain open; committing, pushing and replying await approval. |
| 2026-12-13 | `copilot`: The maintainer approved squashing and pushing the host-override fix and replying to the three review threads. Before the push, `npm run check` passed 81 tests on Node.js 26.14.0 with full domain and machine coverage. Updated-head remote checks and review replies were NOT RUN at this record; database integration was NOT RUN again. |
