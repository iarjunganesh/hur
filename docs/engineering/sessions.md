# Sessions

What the [handoff](../../HANDOFF.md) points to: the session prompt, the latest recorded check
results, and the session log before its newest three entries, which stay in the handoff.

## Session prompt

Paste this into any coding agent (Claude Code, Codex, GitHub Copilot) to start a session. The
agent chooses the task itself, by the start-of-session check in the handoff; to give it a
different task, name it after the prompt.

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

## Latest check results

| Check | Latest recorded result |
| --- | --- |
| Repository checks | Local Node.js v27.0.0-alpha pre-release, 68 tests passed with 100% domain line, branch and function coverage. CI on Node.js 26.13.1 ran the 60 tests before the restore tests were added. |
| Browser suite for the local platform | Chrome Headless Shell 159.0.8154.6, 13 passed. Five views, the new-case dialog and a mobile task-owner view passed axe checks. |
| Layout | Chromium at 1440 and 390 pixels. No horizontal overflow at 390 pixels. [Screenshots](../design/screenshots/README.md). |
| Retrieval | Keyword smoke set: 5 of 5. One Swedish embedding query worked in Edge 158 on 2026-12-06. Model evaluation is planned. |
| Markdown and diff | Markdown lint found zero issues across 42 files. `git diff --check` passed. |
| Remote checks | On `ba994ee`, squash-merged as `6f45337` ([#14](https://github.com/iarjunganesh/hur/pull/14)): Checks and tests (Node.js 26), browser and accessibility, Documentation, Secret scan, No AI attribution, SonarCloud Code Analysis and codecov/patch passed. SonarCloud failed on `332e387` on one reliability finding (`typescript:S2871`), fixed in `bb72825`. |

The checks that have not run are listed under NOT RUN in the handoff.

## Session log

Entries older than the handoff's newest three, oldest first. Earlier details are available in
Git. Separate session files stopped at `0ea15ed`.

| Date | Session and outcome |
| --- | --- |
| Dec 5–7, 2026 | `claude`: scaffold, repository standard, TypeScript, diagrams, synthetic workforce, Statistics Sweden names, licence, and repository settings. Baseline `c85d3e3`, licences `63088fd`, PR 1 `c6f34e7`, and follow-ups #2–#4. |
| Dec 7–9, 2026 | `claude`: HUR-016 fixed seven SonarQube findings in #5 and recorded seven approved suppressions in #9. Restored the SonarQube check after the maintainer fixed app access. #10 corrected UAT order and removed separate session files. #11–#12 updated handoff and task selection. |
| 2026-12-09 | `codex`: HUR-003 built and verified browser CI, fixed the installer invocation after SonarQube flagged it, and opened #13. Ten browser tests passed on the merge. Verified and deleted the merged feature branch, with a recovery bundle kept locally. |
| Dec 9–10, 2026 | `codex`: HUR-001 expanded the two synthetic workflows and seven workshop cases. 11 local browser tests passed on that iteration. |
| 2026-12-10 | `codex`: HUR-006 redesigned the local platform. Repository checks, 13 browser tests, five keyword smoke cases and Markdown lint passed. Desktop and mobile inspected in Chromium. GitHub CI was NOT RUN. |
| 2026-12-10 | `codex`: HUR-001 recorded completion of all seven analyst UAT cases. Repository checks, retrieval smoke cases and Markdown lint passed. Automated browser tests were NOT RUN for the record update. |
| 2026-12-10 | `codex`: HUR-010 shortened the largest docs and kept the resume instructions. `npm run check` passed (60 tests, 100% domain coverage), `npm run eval` passed 5 of 5, and `npm run lint:md` found zero issues across 37 files. Browser tests were NOT RUN for this docs-only change. |
| 2026-12-10 | `codex`: HUR-010 moved the UAT worksheet to [HR lifecycle](../lifecycle/UAT.md) and repaired punctuation from the earlier edit. Searched for old references and checked all seven completed run statuses. Repository checks (60 tests, 100% domain coverage), evaluation (5 of 5) and Markdown lint (37 files) passed. Browser tests were NOT RUN. |
| 2026-12-10 | `codex`: HUR-010 reorganized [docs](../README.md) by purpose, moved 36 files, updated paths and regenerated SVGs. No stale paths remained. Repository checks (60 tests, 100% domain coverage), browser suite (13 in Chromium 159), retrieval smoke set (5 of 5) and Markdown lint (37 files) passed. GitHub CI and release workflow were NOT RUN. |
| 2026-12-10 | `codex`: HUR-010 shortened the [backlog](../product/backlog.md), kept all 18 task IDs and put open work first. Repository checks (60 tests, 100% domain coverage), retrieval smoke set (5 of 5) and Markdown lint (37 files) passed. Browser tests were NOT RUN for this docs-only change. |
| 2026-12-10 | `claude`: HUR-010 shortened this handoff from 130 to 89 lines. The session prompt, the latest check results and older log entries moved word for word to [sessions](sessions.md); AGENTS.md, the docs index, the session script's comment and the changelog point there. On the local Node.js v27.0.0-alpha pre-release, `npm run check` passed (60 tests, 100% domain coverage), `npm run eval` 5 of 5 and `npm run lint:md` 0 issues in 38 files. Node.js 26.14.0 and browser tests were NOT RUN for this docs-only change. |
| 2026-12-10 | `claude`: HUR-009 recorded the position in [ADR-007](decisions/007-evidence-layer.md): an evidence layer between HR, IT and payroll systems, AI for evidence work only, and a validation gate due 2027-06-10. Rewrote the product overview; added the HR process lead guide and the discovery interview guide; updated the claims, roadmap, backlog, README, AGENTS.md and changelog. On the local Node.js v27.0.0-alpha pre-release, `npm run check` passed (60 tests, 100% domain coverage), `npm run eval` 5 of 5 and `npm run lint:md` 0 issues in 41 files. Node.js 26.14.0 and browser tests were NOT RUN for this docs-only change. |
| 2026-12-10 | `claude`: HUR-007 recorded [ADR-008](decisions/008-department-agents-a2a.md): IT, Payroll and Operations as local A2A agents with fixed rules, whose replies only report a task, with no Microsoft Azure, AWS or Google Cloud service. Added PR 11 to the plan after PR 8 and the agent layer to ADR-004, the architecture seams, claims, backlog, AGENTS.md and changelog. On the local Node.js v27.0.0-alpha pre-release, `npm run check` passed (60 tests, 100% domain coverage), `npm run eval` 5 of 5 and `npm run lint:md` 0 issues in 42 files. Node.js 26.14.0 and browser tests were NOT RUN for this docs-only change; the stack diagram does not yet show the agent layer. |
| 2026-12-10 | `claude`: HUR-010 committed the working tree on the local branch `local-platform-and-evidence-layer` in two commits, not pushed: first the platform, UAT record and docs reorganisation as they stood before this session, then this session's handoff shortening, ADR-007, ADR-008 and HR process lead guides. The first commit's tree, checked in a separate worktree, passed `npm run check` (60 tests, 100% domain coverage), `npm run eval` 5 of 5 and `npm run lint:md` 0 issues in 37 files on the local Node.js v27.0.0-alpha pre-release. Node.js 26.14.0 and browser tests were NOT RUN. |
| 2026-12-10 | `claude`: HUR-010 pushed `local-platform-and-evidence-layer` and opened [GitHub #14](https://github.com/iarjunganesh/hur/pull/14) with the maintainer's go-ahead. On `332e387` the four required checks, browser and accessibility (13 passed) and codecov/patch passed; SonarCloud Code Analysis failed on one reliability finding (`typescript:S2871`, `src/web/lib/workspace-view.ts` line 24), left for the maintainer to decide. Recorded the PR and its checks here; GitHub CI is no longer NOT RUN. Locally on the Node.js v27.0.0-alpha pre-release, `npm run check:docs` and `npm run lint:md` passed for this record. |
| 2026-12-10 | `claude`: HUR-016 gave the task-owner sort in `src/web/lib/workspace-view.ts` a `localeCompare` compare function, with the maintainer's go-ahead, to clear SonarQube's `typescript:S2871` finding on [#14](https://github.com/iarjunganesh/hur/pull/14); the five seed owners keep their order. On the local Node.js v27.0.0-alpha pre-release, `npm run check` passed (60 tests, 100% domain coverage), `npm run eval` 5 of 5, `npm run lint:md` 0 issues in 42 files and `npm run test:browser` 13 passed (Playwright 1.65.2, Chromium headless shell). |
