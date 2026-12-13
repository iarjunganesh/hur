# HuR handoff

Public shared state. Follow [AGENTS.md](AGENTS.md). Keep private material in the ignored
`.local/` directory.

Last update: 2026-12-13. The Next.js export merged in
[#16](https://github.com/iarjunganesh/hur/pull/16). Zod boundary validation (HUR-011, planned PR 5)
is committed and open for review in [#17](https://github.com/iarjunganesh/hur/pull/17).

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
6. Run `npm ci` if `node_modules/` is missing or `package-lock.json` changed, then
   `npm run check`.

## Current state — 2026-12-13

- **Git.** Local and GitHub `main` are at `916fbf6`, the maintainer's squash merge of
  [#16](https://github.com/iarjunganesh/hur/pull/16). Its tree matches `91b57f6`, where all seven
  checks passed. HUR-011 is open in [#17](https://github.com/iarjunganesh/hur/pull/17).
  The merged remote feature branch was deleted; the local feature
  and backup branches were removed at the maintainer's request after both trees matched main.
  HUR-011 implementation commit `d33ec9e` is pushed on `hur-011-zod-boundaries`.
  Existing customization edits (the removed resume prompt and new resume skill) remain local
  and are excluded from #17; three skill links were corrected with approval.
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
- **HUR-011.** Zod 4.6.7 schemas validate the seed, saved progress, evidence and search input.
  Domain types are inferred. Seed-owned metadata, valid legacy state and optional-history
  sanitization are preserved. Malformed seed data blocks rendering; search errors are shown
  without silently truncating input. Zod runs jitless under the unchanged strict CSP. Local
  checks passed 73 tests with full domain coverage; all 18 Chromium tests passed.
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
- **Hosting.** There is no public demo or published release. The local server reads the static
  artifact and its generated CSP from `.vercel/output/`. [Claims](docs/product/claims.md)
  describes the tested boundaries.

Latest check results: [sessions](docs/engineering/sessions.md#latest-check-results).

**Remote checks for HUR-011:** GitHub CI was queued or in progress on `d33ec9e` in #17.
SonarCloud and Codecov results were not yet reported. No passing result is claimed for #17.

**NOT RUN:** Live hosting headers, real embedding inference after the
migration, release and dependency refresh workflows on a release tag, screen-reader testing,
mobile on a real device, and reduced
motion for README images under a real system preference. The real SCB archive was unavailable
for rerunning the derivation after its folder restriction. PR 1 was checked as a final tree.

## Next step

Check CI and review [#17](https://github.com/iarjunganesh/hur/pull/17), then obtain merge approval.
Keep the separate resume customization edits local unless approved.
Start XState (HUR-012) after the schema work lands.
The HR process lead owns the discovery interviews (HUR-009).

## Decisions already made

See the [decision records](docs/engineering/decisions/README.md).

## Open items

- **Release and hosts.** v0.2.0, citation metadata, Zenodo, Vercel, the custom domain and hosted
  PostgreSQL await approval. See [releasing](docs/engineering/releasing.md) and the [plan](docs/product/plan.md).
- **Repository settings.** Decide whether SonarQube Cloud should be required, whether to add
  `CODECOV_TOKEN` and `DEPS_BOT_TOKEN`, and whether to extend the Claude command allowlist.
  When the CI Node line changes, rename its required check in the ruleset.
- **Local Node.** The default shell uses a v27 prerelease. A checksum-verified portable Node.js
  26.14.0 was used for the export checks.
- **Names.** Review the eight site and 100 workforce draws for recognisable people. Add any
  exclusions in `scripts/lib/names.ts` and regenerate. Check the HuR name and trademark before launch.
- **Other data sources.** Only Statistics Sweden's name list is adopted. Synthetic-hris.com
  (needs an account, no redistribution licence) and the CC0 Kaggle employee dataset (its names
  fail HuR's rules) were assessed and not adopted.
- **Validation gate.** Commercial steps wait for the gate in ADR-007 (2027-06-10). Then the
  maintainer decides who owns the code and the brand, and the privacy and security design for a
  pilot.
- **Retrieval.** Transformers.js still loads from a CDN. Bundling and comparative evaluation
  are tracked in the plan.

## Session log

The newest three entries. Older ones are in the [full log](docs/engineering/sessions.md#session-log);
when you add an entry, move the oldest there.

| Date | Session and outcome |
| --- | --- |
| 2026-12-13 | `copilot`: HUR-006 addressed SonarCloud issue `AaJw0dAcAs383l2yB3MA` (`typescript:S2871`) on [#16](https://github.com/iarjunganesh/hur/pull/16) by adding a `localeCompare` comparator to the CSP-hash sort. On Node.js v27.0.0-alpha.0.0.0, `npm run check` passed 69 tests with 100% domain coverage, `npm run eval` passed 5 of 5, `npm run test:browser` passed all 16 Chromium tests, `npm run check:docs` passed and `npm run lint:md` found 0 issues in 43 files. The maintainer approved committing the fix without AI attribution, squashing the PR branch into one commit and a force-with-lease push, while keeping #16 open. A local backup branch preserves the pre-squash history. SonarCloud reanalysis is pending; no merge or manual issue-resolution action was requested. |
| 2026-12-13 | `copilot`: Verified #16 merged as `916fbf6` with all seven checks passing on `91b57f6`; fast-forwarded main and removed the delivered local feature and backup branches after matching their trees. Started HUR-011 and implemented Zod schemas with inferred types, preserving legacy-state and evidence rules. The first baseline failed on three links in the new resume skill; corrected only those links with approval and the baseline then passed. The first browser run found the Next.js announcer in a new assertion and Zod's eval probe; scoped the assertion and disabled JIT without changing CSP. On Node.js v27.0.0-alpha.0.0.0, `npm run check` passed 73 tests with 100% domain coverage, `npm run eval` passed 5/5, `npm run test:browser` passed all 18 Chromium tests, `npm run lint:md` found 0 issues in 43 files and `git diff --check` passed. The stack diagram was regenerated. Changes remain local and uncommitted; existing customization edits were preserved. GitHub CI and SonarCloud for HUR-011 were NOT RUN. |
| 2026-12-13 | `copilot`: Rescanned HUR-011 against Git, GitHub, the implementation and shared documentation. Main remains `916fbf6`; no open PR existed before publication. Corrected stale pre-migration bundler wording, delivered-layer statuses and the changelog's remote-check evidence; historical session entries were preserved. Fresh `npm run check` passed 73 tests with 100% domain coverage, `npm run eval` passed 5/5, `npm run test:browser` passed all 18 Chromium tests, `npm run check:docs` passed, `npm run lint:md` found 0 issues in 43 files and `git diff --check` passed on Node.js v27.0.0-alpha.0.0.0. With maintainer approval, committed HUR-011 as `d33ec9e` without AI attribution, pushed `hur-011-zod-boundaries` and opened [#17](https://github.com/iarjunganesh/hur/pull/17) against main. Separate resume customization edits remain local and excluded. GitHub CI was queued or in progress on `d33ec9e`; SonarCloud and Codecov results were not yet reported. Merge was not requested. |
