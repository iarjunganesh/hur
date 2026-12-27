# Pull request plan

How HuR gets from the scaffold to the target stack in
[ADR-004](../engineering/decisions/004-typescript-and-target-stack.md), one reviewable pull request at a time.
It is a plan, not a commitment: the maintainer approves each step, and anything that touches
GitHub, a host, an account or money needs that approval in the session where it happens
([AGENTS.md](../../AGENTS.md)).

**Order rule:** the safety net comes before the migration it protects. Browser tests land before
the Next.js move; Zod and XState land after Next.js, which provides the bundler the
pre-migration static app lacked for shipping npm packages to the browser. Early workshop review
steps (`PR 2`) are complete and archived locally.

## Status

| Step | What | Backlog | Status |
| --- | --- | --- | --- |
| 0 | The repository: Git, a baseline commit, the GitHub repository and its settings | HUR-005 | Done 2026-12-07 |
| PR 1 | Repository standard, TypeScript and the scan fixes | HUR-010 | Merged 2026-12-07 as `c6f34e7` |
| PR 2 | Analyst walk-through: joiner and leaver UAT, exception decisions and resulting requirements | HUR-001 | UAT run completed on 2026-12-10 |
| PR 3 | Browser tests: Playwright and axe | HUR-003 | [GitHub #13](https://github.com/iarjunganesh/hur/pull/13) merged as `648ac14` |
| PR 4 | Local lifecycle platform and a redesigned workspace, then Next.js and React static export | HUR-006 | Local platform merged in [#14](https://github.com/iarjunganesh/hur/pull/14) as `6f45337`. Static export merged in [#16](https://github.com/iarjunganesh/hur/pull/16) as `916fbf6`. |
| PR 5 | Zod at every boundary | HUR-011 | [#17](https://github.com/iarjunganesh/hur/pull/17) merged as `40f8ba8`; all seven checks passed on `e245477` |
| PR 6 | XState for the task and workflow lifecycle | HUR-012 | [#18](https://github.com/iarjunganesh/hur/pull/18) merged as `398dba0`; all seven checks passed on `900bc47` |
| PR 7 | Transformers.js bundled, in a worker, and measured | HUR-002 | [#19](https://github.com/iarjunganesh/hur/pull/19) merged as `4aa110d`; seven checks passed on `31b2b62` |
| PR 8 | PostgreSQL and pgvector, local first | HUR-006 | Merged in [#20](https://github.com/iarjunganesh/hur/pull/20) as `bffed7a`; hosting needs approval |
| PR 11 | Department agents over A2A, local first ([ADR-008](../engineering/decisions/008-department-agents-a2a.md)) | HUR-007 | [GitHub #23](https://github.com/iarjunganesh/hur/pull/23) merged as `69834d5` |
| PR 9 | Python research and evaluation | HUR-008 | [GitHub #24](https://github.com/iarjunganesh/hur/pull/24) merged as `4dfe7de` |
| PR 10 | Deployment and the custom domain | HUR-005 | Static demo live and custom-domain responses verified; deployment record merged in [#25](https://github.com/iarjunganesh/hur/pull/25) as `0fe9e4a` |
| Step 0, PR 1 | Licence: AGPL-3.0-or-later for code, CC BY 4.0 for docs and data ([ADR-005](../engineering/decisions/005-licensing.md)) | HUR-005 | Decided 2026-12-06; on `main` since 2026-12-07 |
| First release | `CITATION.cff` and Zenodo archiving | HUR-005 | [v0.1.0](https://github.com/iarjunganesh/hur/releases/tag/v0.1.0) published 2026-12-16 from `6b91d7d` ([#26](https://github.com/iarjunganesh/hur/pull/26)) |
| Themes & UI | Light/dark theme toggle, seasonal palettes, CSP init script | HUR-017 | [#29](https://github.com/iarjunganesh/hur/pull/29) merged as `c90b113` |
| Composable playbooks | Declarative playbooks, attribute conditions, DAG dependencies, UTC due dates | HUR-018 | [#31](https://github.com/iarjunganesh/hur/pull/31) merged as `c357b49` ([ADR-010](../engineering/decisions/010-composable-playbooks-and-handoffs.md)) |
| Inbox & packets | Cross-case stakeholder inbox, bottlenecks, evidence packets, HMAC intake | HUR-019 | [#31](https://github.com/iarjunganesh/hur/pull/31) merged as `c357b49` ([ADR-010](../engineering/decisions/010-composable-playbooks-and-handoffs.md)) |
| Multi-agent A2A | 5 department agents (`IT`, `Payroll`, `Operations`, `Security`, `Finance`) + `Orchestrator` | HUR-020 | [#31](https://github.com/iarjunganesh/hur/pull/31) merged as `c357b49` ([ADR-011](../engineering/decisions/011-multi-department-agents-and-orchestrator.md)) |
| Phase 3 primitives | Per-case Postgres schema, HMAC scoped links, `Auditor` RBAC, synthetic probes | HUR-021 | [#31](https://github.com/iarjunganesh/hur/pull/31) merged as `c357b49` ([ADR-011](../engineering/decisions/011-multi-department-agents-and-orchestrator.md)) |
| Vision alignment | Preserved dispute/reopen history, escalations, `HR operational case`, vision & competitor docs | HUR-022 | [#31](https://github.com/iarjunganesh/hur/pull/31) merged as `c357b49` |
| Second release | Release `v0.2.0` (`package.json`, `CITATION.cff`, `CHANGELOG.md`) | HUR-005 | [v0.2.0](https://github.com/iarjunganesh/hur/releases/tag/v0.2.0) published 2026-12-18 from `fccfdc1` ([#32](https://github.com/iarjunganesh/hur/pull/32)) |
| Case briefings (experiment) | Opt-in Nemotron drafts for the HR reviewer over A2A ([ADR-012](../engineering/decisions/012-case-briefing-nemotron.md)) | HUR-023 | [#34](https://github.com/iarjunganesh/hur/pull/34) merged as `d00c8cb`; local model run postponed |

## Step 0 and PR 1: baseline and repository standard

Baseline `c85d3e3`, licence commit `63088fd`, protected `main`, Dependabot security updates and
private vulnerability reporting preceded [PR 1](https://github.com/iarjunganesh/hur/pull/1)
(`c6f34e7`), which brought repository rules, TypeScript, scan fixes, SVGs, the 100-person
synthetic workforce and documentation. [Release guide](../engineering/releasing.md) documents
required checks.

## PR 2 and PR 3: UAT walkthrough (HUR-001) and browser tests (HUR-003)

All seven W02 and W01 UAT cases ran on 2026-12-10 (worksheets archived to
`.local/hr-analyst-docs/`). [GitHub #13](https://github.com/iarjunganesh/hur/pull/13) added
locked Playwright and axe dependencies and headless Chromium CI covering all five views, evidence
gating, reload/reset, corrupted-state recovery, bilingual search and skip links (external network
blocked).

## PR 4: Next.js and React shell (HUR-006, part 1)

Merged first as a static TypeScript workspace ([#14](https://github.com/iarjunganesh/hur/pull/14)),
then migrated to Next.js App Router (`output: 'export'`) and React components for all five views
([#16](https://github.com/iarjunganesh/hur/pull/16)). Retains hash navigation, browser storage,
domain rules, strict CSP, and per-document build-time bootstrap script hashes
([ADR-009](../engineering/decisions/009-static-export-csp.md)).

## PR 5 and PR 6: Zod boundaries (HUR-011) and XState lifecycle (HUR-012)

[#17](https://github.com/iarjunganesh/hur/pull/17) moved seed, saved-state, evidence and search
shapes to jitless Zod schemas with inferred types (malformed seeds block rendering; bad saved
progress resets cleanly). [#18](https://github.com/iarjunganesh/hur/pull/18) introduced pure XState
task snapshots with evidence guards and clearing on return or reopening, retaining 100% domain
and machine line/branch/function coverage.

## PR 7: Transformers.js, bundled and measured (HUR-002)

`@huggingface/transformers` as a pinned npm dependency, bundled instead of imported from the CDN,
so the lockfile pins its integrity. Inference runs in a Web Worker. Then the measurements HUR-002
asks for: the browser, the model revision and licence, the download size, the latency and the
failures, beside the keyword baseline, recorded as observed. No invented numbers.

Local observation on 2026-12-13: headless Chromium 159.0.8154.6 on Windows, fresh browser context,
using Transformers.js 4.3.2 and `Xenova/multilingual-e5-small` revision
`761b726dd34fb83930e26aab4e9ac3899aa1fa78`, q8 WASM. The Xenova card does not declare a
licence; its base `intfloat/multilingual-e5-small` declares MIT, and Transformers.js is Apache-2.0.
The model and tokenizer responses reported 118,308,185 and 17,082,730 bytes respectively;
the local runtime WASM is 26,861,777 bytes. First search took 5,211 ms including download and
corpus encoding; four subsequent searches took 71, 61, 61 and 61 ms. These are one run, not
reproducible performance guarantees. Both methods ranked the expected passage first on all four
answerable cases; keyword returned no result for the fifth, unrelated case, while semantic returned
`P03-EN`. This five-case smoke set is not held out or a benchmark. No model or request failures
were observed in that run. In that run, Transformers.js probed tokenizer metadata at `main`
despite pinned file downloads. The worker now fixes its remote path to the model revision; a
subsequent Chromium run observed pinned tokenizer requests and the same five top results. A
browser regression test checks the metadata request. Held-out evaluation is PR 9. The worker
and its measurements were merged in #19. Transformers.js 4.3.2
pins an ONNX Runtime Web 1.31.0 development build; stable 1.31.1 exists but is not the runtime
specified by this library version.

## PR 8 and PR 11: PostgreSQL, pgvector (HUR-006) and A2A agents (HUR-007)

[#20](https://github.com/iarjunganesh/hur/pull/20) added an opt-in local Next.js + PostgreSQL 19 /
pgvector mode (static export stays browser-stored; hosted DB waits for approval).
[#23](https://github.com/iarjunganesh/hur/pull/23) added local A2A 1.0 department agents with
fixed synthetic rules and replay-checked receipts (`reported` only, human verification preserved,
no LLM or big-cloud SDK). [ADR-011](../engineering/decisions/011-multi-department-agents-and-orchestrator.md)
expanded local `--agents` mode to five departments (`IT`, `Payroll`, `Operations`, `Security`,
`Finance`) plus a Case `Orchestrator`.

## PR 9 and PR 10: Python evaluation (HUR-008) and deployment (HUR-005)

[#24](https://github.com/iarjunganesh/hur/pull/24) compares HuR keyword search with a pinned CPU
PyTorch E5 checkpoint over 40 held-out synthetic queries ([research README](../../research/README.md));
Hugging Face dataset uploads need approval. [#25](https://github.com/iarjunganesh/hur/pull/25)
recorded custom-domain deployment at `hur.arjunganesh.dev`, verified against saved preview bodies
and security headers with Chromium hydration and search checks.

## Licence, release and archiving

AGPL-3.0-or-later covers code, CC BY 4.0 covers docs/data, and HuR brand assets are reserved
([ADR-005](../engineering/decisions/005-licensing.md)). [v0.1.0](https://github.com/iarjunganesh/hur/releases/tag/v0.1.0)
shipped `CITATION.cff` on 2026-12-16; Zenodo archiving remains open, and future releases follow the
[release guide](../engineering/releasing.md).
