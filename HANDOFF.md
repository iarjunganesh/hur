# HuR handoff

Public shared state. Follow [AGENTS.md](AGENTS.md). Keep private material in the ignored
`.local/` directory.

Last update: 2026-12-10. The local lifecycle platform is verified and uncommitted.
The analyst UAT run is complete. Review the local changes before the framework migration.

## Session prompt

Paste this into any coding agent (Claude Code, Codex, GitHub Copilot) to start a session. The
agent chooses the task itself, by the start-of-session check below; to give it a different task,
name it after the prompt.

```text
Resume HuR from the shared repository state.
1. Read AGENTS.md and HANDOFF.md, and run the start-of-session check in HANDOFF.md, including
   the session lock. Use claude, codex or copilot as your agent label.
2. Compare the latest entries in the handoff's session log, its Current state and Next step with
   Git, GitHub and docs/product/backlog.md, whichever agent wrote them. An ended session alone does not
   mean its task is complete.
3. Resume verified unfinished work first. Otherwise select the first unfinished step in
   docs/product/plan.md order. If it needs a person or an approval, report the blocker, and take a
   later step only if the plan lets it start first.
4. Start the session with the selected task ID. Report the task, its scope, its acceptance
   criteria and the result of npm run check. Then work on that task only.
5. Ask me before anything that writes to GitHub, publishes, costs money or needs an account.
6. Before you stop, follow "End every session" in AGENTS.md.
```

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

- **Git.** Local `main` tracks `origin/main` at `648ac14`, the squash merge of
  [GitHub #13](https://github.com/iarjunganesh/hur/pull/13). The platform and documentation
  changes are in the working tree. Only `main` remains. The merge passed all six checks.
- **HUR-006.** The static TypeScript app opens on a case queue. A simulated HR reviewer can
  create cases from the fictional roster, verify references, return tasks with a reason and
  reopen verified work. Task owners submit references by team. Progress and activity live in
  browser storage. The existing workforce, policy and portfolio views are available.
- **HUR-001.** The maintainer and analyst ran all seven [UAT cases](docs/lifecycle/UAT.md) on
  2026-12-10. The worksheet records completion. The [contribution record](docs/lifecycle/contributions.md)
  credits participation.
- **HUR-003.** Playwright and axe run in the browser CI job. The installer uses the locked
  Playwright binary. The suite blocks external browser requests.
- **Hosting.** There is no public demo or published release. The local server uses the CSP
  declared in `vercel.json`. [Claims](docs/product/claims.md) describes the tested boundaries.

### Evidence

| Check | Latest recorded result |
| --- | --- |
| Repository checks | Node.js 26.14.0, 60 tests passed with 100% domain line, branch and function coverage. |
| Browser suite for the local platform | Chrome Headless Shell 159.0.8154.6, 13 passed. Five views, the new-case dialog and a mobile task-owner view passed axe checks. |
| Layout | Chromium at 1440 and 390 pixels. No horizontal overflow at 390 pixels. [Screenshots](docs/design/screenshots/README.md). |
| Retrieval | Keyword smoke set: 5 of 5. One Swedish embedding query worked in Edge 158 on 2026-12-06. Model evaluation is planned. |
| Markdown and diff | Markdown lint found zero issues across 37 files. `git diff --check` passed. |
| Remote checks | On `648ac14`: Checks and tests (Node.js 26), browser and accessibility, Documentation, Secret scan, No AI attribution and SonarCloud Code Analysis all passed. |

**NOT RUN:** GitHub CI for the local platform, live hosting headers, release and dependency
refresh workflows on a release tag, screen-reader testing, mobile on a real device, and reduced
motion for README images under a real system preference. The real SCB archive was unavailable
for rerunning the derivation after its folder restriction. PR 1 was checked as a final tree.

## Next step

Review the uncommitted local platform and documentation before starting the Next.js static
export in [planned PR 4](docs/product/plan.md). Apply the approval rules in [AGENTS.md](AGENTS.md).

## Decisions already made

- [ADR-002](docs/engineering/decisions/002-evidence.md) defines the evidence gate and its simulation boundary.
- [ADR-003](docs/engineering/decisions/003-repository-standard.md) governs CI, coverage, SonarQube Cloud,
  theme-aware SVG and the dependency refresh.
- [ADR-004](docs/engineering/decisions/004-typescript-and-target-stack.md) sets the stack. The maintainer
  approved the local TypeScript platform before the framework migration.
- [ADR-005](docs/engineering/decisions/005-licensing.md) covers AGPL-3.0-or-later code, CC BY 4.0 docs and data,
  and the reserved brand. Citation metadata and Zenodo are planned for the first release.
- [ADR-006](docs/engineering/decisions/006-realistic-names.md) defines Statistics Sweden name draws and checks.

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
- **Other data sources.** Statistics Sweden is the only external name source adopted.
  Synthetic-hris.com requires an account and lacked redistribution permission. The CC0 Kaggle
  employee dataset could inform research after review. Its names and generator do not meet
  HuR's current rules.
- **Retrieval.** Transformers.js still loads from a CDN. Bundling and comparative evaluation
  are tracked in the plan.

## Session log

Earlier details are available in Git. Separate session files stopped at `0ea15ed`.

| Date | Session and outcome |
| --- | --- |
| Dec 5–7, 2026 | `claude`: scaffold, repository standard, TypeScript, diagrams, synthetic workforce, Statistics Sweden names, licence, and repository settings. Baseline `c85d3e3`, licences `63088fd`, PR 1 `c6f34e7`, and follow-ups #2–#4. |
| Dec 7–9, 2026 | `claude`: HUR-016 fixed seven SonarQube findings in #5 and recorded seven approved suppressions in #9. Restored the SonarQube check after the maintainer fixed app access. #10 corrected UAT order and removed separate session files. #11–#12 updated handoff and task selection. |
| 2026-12-09 | `codex`: HUR-003 built and verified browser CI, fixed the installer invocation after SonarQube flagged it, and opened #13. Ten browser tests passed on the merge. Verified and deleted the merged feature branch, with a recovery bundle kept locally. |
| Dec 9–10, 2026 | `codex`: HUR-001 expanded the two synthetic workflows and seven workshop cases. 11 local browser tests passed on that iteration. |
| 2026-12-10 | `codex`: HUR-006 redesigned the local platform. Repository checks, 13 browser tests, five keyword smoke cases and Markdown lint passed. Desktop and mobile inspected in Chromium. GitHub CI was NOT RUN. |
| 2026-12-10 | `codex`: HUR-001 recorded completion of all seven analyst UAT cases. Repository checks, retrieval smoke cases and Markdown lint passed. Automated browser tests were NOT RUN for the record update. |
| 2026-12-10 | `codex`: HUR-010 shortened the largest docs and kept the resume instructions. `npm run check` passed (60 tests, 100% domain coverage), `npm run eval` passed 5 of 5, and `npm run lint:md` found zero issues across 37 files. Browser tests were NOT RUN for this docs-only change. |
| 2026-12-10 | `codex`: HUR-010 moved the UAT worksheet to [HR lifecycle](docs/lifecycle/UAT.md) and repaired punctuation from the earlier edit. Searched for old references and checked all seven completed run statuses. Repository checks (60 tests, 100% domain coverage), evaluation (5 of 5) and Markdown lint (37 files) passed. Browser tests were NOT RUN. |
| 2026-12-10 | `codex`: HUR-010 reorganized [docs](docs/README.md) by purpose, moved 36 files, updated paths and regenerated SVGs. No stale paths remained. Repository checks (60 tests, 100% domain coverage), browser suite (13 in Chromium 159), retrieval smoke set (5 of 5) and Markdown lint (37 files) passed. GitHub CI and release workflow were NOT RUN. |
| 2026-12-10 | `codex`: HUR-010 shortened the [backlog](docs/product/backlog.md), kept all 18 task IDs and put open work first. Repository checks (60 tests, 100% domain coverage), retrieval smoke set (5 of 5) and Markdown lint (37 files) passed. Browser tests were NOT RUN for this docs-only change. |
