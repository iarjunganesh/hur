# HuR handoff

Public shared state. Follow [AGENTS.md](AGENTS.md). Keep private material in the ignored
`.local/` directory.

Last update: 2026-12-10. The local lifecycle platform and the evidence-layer documents are in
[GitHub #14](https://github.com/iarjunganesh/hur/pull/14). The maintainer approved merging it into
`main` with a merge commit, which keeps its commits; Git shows the merge.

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

## Current state — 2026-12-10

- **Git.** `main` was at `648ac14`, the squash merge of
  [GitHub #13](https://github.com/iarjunganesh/hur/pull/13), when
  [GitHub #14](https://github.com/iarjunganesh/hur/pull/14) opened from
  `local-platform-and-evidence-layer`. Its commits: `21f4424` the platform, UAT record and docs
  reorganisation; `332e387` the handoff shortening, ADR-007, ADR-008 and the HR process lead
  guides; `c9b3b3c` the PR record; `bb72825` the owner-sort fix; `6ea95e0` the restore fix; and
  this update.
- **#14 checks.** On `6ea95e0` all six checks passed: the four required ones (Checks and tests
  on Node.js 26, Documentation, Secret scan, No AI attribution), Browser and accessibility tests
  and SonarCloud Code Analysis. SonarQube's gate failed on `332e387` on one
  `typescript:S2871` finding, a `.sort()` without a compare function; `bb72825` fixed it.
- **#14 review.** The Codex review bot reported no findings. Copilot left two comments on
  `src/web/lib/workspace.ts`: saved progress restored a verified task whose reference live
  verification rejects, and the restore of saved cases had no unit tests. `6ea95e0` makes that
  restore fail closed and adds `tests/workspace.test.ts`. Both comments are answered and
  resolved on GitHub.
- **HUR-006.** The static TypeScript app opens on a case queue. A simulated HR reviewer can
  create cases from the fictional roster, verify references, return tasks with a reason and
  reopen verified work. Task owners submit references by team. Progress and activity live in
  browser storage. The existing workforce, policy and portfolio views are available.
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
- **Hosting.** There is no public demo or published release. The local server uses the CSP
  declared in `vercel.json`. [Claims](docs/product/claims.md) describes the tested boundaries.

Latest check results: [sessions](docs/engineering/sessions.md#latest-check-results).

**NOT RUN:** Live hosting headers, release and dependency
refresh workflows on a release tag, screen-reader testing, mobile on a real device, and reduced
motion for README images under a real system preference. The real SCB archive was unavailable
for rerunning the derivation after its folder restriction. PR 1 was checked as a final tree.

## Next step

Confirm in Git that #14 merged into `main`, and record its merge commit here. Then start the
Next.js static export in [planned PR 4](docs/product/plan.md). Apply the approval rules in [AGENTS.md](AGENTS.md).
In parallel, the HR process lead can start the discovery interviews (HUR-009); they need a
person, not an agent.

## Decisions already made

See the [decision records](docs/engineering/decisions/README.md).

## Open items

- **Release and hosts.** v0.2.0, citation metadata, Zenodo, Vercel, the custom domain and hosted
  PostgreSQL await approval. See [releasing](docs/engineering/releasing.md) and the [plan](docs/product/plan.md).
- **Repository settings.** Decide whether SonarQube Cloud should be required, whether to add
  `CODECOV_TOKEN` and `DEPS_BOT_TOKEN`, and whether to extend the Claude command allowlist.
  When the CI Node line changes, rename its required check in the ruleset.
- **Local Node.** The default shell used a v27 prerelease. A portable Node.js 26.14.0 was used
  for verification. A system installation needs administrator access.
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
| 2026-12-10 | `claude`: HUR-016 gave the task-owner sort in `src/web/lib/workspace-view.ts` a `localeCompare` compare function, with the maintainer's go-ahead, to clear SonarQube's `typescript:S2871` finding on [#14](https://github.com/iarjunganesh/hur/pull/14); the five seed owners keep their order. On the local Node.js v27.0.0-alpha pre-release, `npm run check` passed (60 tests, 100% domain coverage), `npm run eval` 5 of 5, `npm run lint:md` 0 issues in 42 files and `npm run test:browser` 13 passed (Playwright 1.65.2, Chromium headless shell). |
| 2026-12-10 | `claude`: HUR-006 fixed both Copilot comments on [#14](https://github.com/iarjunganesh/hur/pull/14) with the maintainer's go-ahead. Saved progress now fails closed when a verified task's reference fails the check live verification uses, and `tests/workspace.test.ts` adds eight tests for it and for the restore of saved cases; the two reference tests failed on the code before the fix. On the local Node.js v27.0.0-alpha pre-release, `npm run check` passed (68 tests, 100% domain coverage), `npm run eval` 5 of 5, `npm run lint:md` 0 issues in 42 files and `npm run test:browser` 13 passed. |
| 2026-12-10 | `claude`: HUR-010, with the maintainer's go-ahead, answered and resolved Copilot's two comments on [#14](https://github.com/iarjunganesh/hur/pull/14), each pointing to `6ea95e0`, and recorded that all six checks passed on it. The maintainer approved merging #14 with a merge commit, which keeps the separate commits; this entry was written before the merge, so Git shows the merge commit. `npm run check:docs` and `npm run lint:md` passed for this record on the local Node.js v27.0.0-alpha pre-release. |
