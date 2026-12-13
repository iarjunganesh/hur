# HuR handoff

Public shared state. Follow [AGENTS.md](AGENTS.md). Keep private material in the ignored
`.local/` directory.

Last update: 2026-12-13. The Next.js and React static export (HUR-006, planned PR 4) is open
for review in [#16](https://github.com/iarjunganesh/hur/pull/16).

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

- **Git.** Local and GitHub `main` are at `de59227`, the merge of the handoff update
  [GitHub #15](https://github.com/iarjunganesh/hur/pull/15). The HUR-006 export was initially committed
  as `61dc58e` and pushed on `hur-006-nextjs-static-export`; the maintainer approved squashing
  the branch into one commit, including the CSP-sort fix. [#16](https://github.com/iarjunganesh/hur/pull/16)
  is open against `main`. The maintainer squash-merged
  [GitHub #14](https://github.com/iarjunganesh/hur/pull/14) as `6f45337` on 2026-12-10. Its files match
  `ba994ee`, the branch's last commit, on which all seven checks passed: the four required ones
  (Checks and tests on Node.js 26, Documentation, Secret scan, No AI attribution), Browser and
  accessibility tests, SonarCloud Code Analysis and codecov/patch. `main` holds one commit for
  #14; the pull request lists its six. GitHub deleted its branch, and the local copy was deleted
  at the maintainer's request.
- **#14 review.** SonarQube's gate failed once, on one `typescript:S2871` finding, fixed in
  `bb72825`. Copilot's two comments, on restoring verified references and on tests for saved
  cases, were fixed in `6ea95e0`, then answered and resolved. The Codex review bot reported no
  findings.
- **#16 review.** On `b321a90`, six checks passed and SonarCloud Code Analysis failed on
  `typescript:S2871` in the CSP-hash sort. The sort now uses `localeCompare`; local checks
  and all 16 Chromium tests passed. SonarCloud must reanalyse the fix before it is confirmed.
- **HUR-006.** The workspace merged in #14 opens on a case queue. A simulated HR reviewer can
  create cases from the fictional roster, verify references, return tasks with a reason and
  reopen verified work. Task owners submit references by team. Progress and activity live in
  browser storage. The local migration uses Next.js 16.5.1 and React 19.3.1 for all five views,
  retaining hash navigation and the same storage key. The build pairs each exported HTML
  document with hashes of its framework bootstrap scripts. Local review found no issues;
  repository checks, retrieval smoke cases, Markdown lint and 16 production-export browser tests
  passed. [ADR-009](docs/engineering/decisions/009-static-export-csp.md)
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

**PENDING:** GitHub CI and SonarCloud reanalysis of the sort fix for
[#16](https://github.com/iarjunganesh/hur/pull/16).

**NOT RUN:** Live hosting headers, real embedding inference after the
migration, release and dependency refresh workflows on a release tag, screen-reader testing,
mobile on a real device, and reduced
motion for README images under a real system preference. The real SCB archive was unavailable
for rerunning the derivation after its folder restriction. PR 1 was checked as a final tree.

## Next step

Check [#16](https://github.com/iarjunganesh/hur/pull/16) for CI and review results; obtain
maintainer approval before merging. Start the Zod work (HUR-011) after the export lands.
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
| 2026-12-13 | `copilot`: HUR-006 reviewed the local Next.js and React static-export diff; no issues found. On local Node.js v27.0.0-alpha.0.0.0, `npm run check` passed (69 tests, 100% domain coverage), `npm run eval` passed 5 of 5, `npm run lint:md` found 0 issues in 43 files, `npm run test:browser` passed all 16 production-export tests, and `git diff --check` passed. Git and GitHub main both remain at `de59227`; there are no open PRs. No commit or GitHub write was made; PR 4 awaits explicit maintainer approval. |
| 2026-12-13 | `copilot`: HUR-006 committed the reviewed export as `61dc58e`, pushed `hur-006-nextjs-static-export` and opened [#16](https://github.com/iarjunganesh/hur/pull/16) with maintainer approval. On Node.js v27.0.0-alpha.0.0.0, `npm run check` passed 69 tests with 100% domain coverage, `npm run eval` passed 5 of 5, `npm run lint:md` found 0 issues in 43 files, and `npm run test:browser` passed 16 Chromium tests. GitHub checks were queued or in progress on `61dc58e`; merge was not requested. Live hosting and real embedding inference were NOT RUN. |
| 2026-12-13 | `copilot`: HUR-006 addressed SonarCloud issue `AaJw0dAcAs383l2yB3MA` (`typescript:S2871`) on [#16](https://github.com/iarjunganesh/hur/pull/16) by adding a `localeCompare` comparator to the CSP-hash sort. On Node.js v27.0.0-alpha.0.0.0, `npm run check` passed 69 tests with 100% domain coverage, `npm run eval` passed 5 of 5, `npm run test:browser` passed all 16 Chromium tests, `npm run check:docs` passed and `npm run lint:md` found 0 issues in 43 files. The maintainer approved committing the fix without AI attribution, squashing the PR branch into one commit and a force-with-lease push, while keeping #16 open. A local backup branch preserves the pre-squash history. SonarCloud reanalysis is pending; no merge or manual issue-resolution action was requested. |
