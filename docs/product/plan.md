# Pull request plan

How HuR gets from the scaffold to the target stack in
[ADR-004](../engineering/decisions/004-typescript-and-target-stack.md), one reviewable pull request at a time.
It is a plan, not a commitment: the maintainer approves each step, and anything that touches
GitHub, a host, an account or money needs that approval in the session where it happens
([AGENTS.md](../../AGENTS.md)).

**Order rule:** the safety net comes before the migration it protects. Browser tests land before
the Next.js move; Zod and XState land after Next.js, which provides the bundler the
pre-migration static app lacked for shipping npm packages to the browser.

**Waiting steps:** PR 3 was allowed to start while PR 2 waited for the analyst. On 2026-12-10 the
maintainer also approved building a focused local platform with provisional workflow rules.
The seven workshop cases have since been run. Revisit the workflow if the analyst proposes
changes before the subsequent schema and state-machine work.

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

## Step 0: the repository

The public repository started with baseline `c85d3e3` and licence commit `63088fd`.
The maintainer configured protected `main`, private vulnerability reporting, Dependabot
security updates and the social preview. The [release guide](../engineering/releasing.md) lists the required
checks and the update needed when CI moves Node.js lines.

## PR 1: repository standard, TypeScript and the scan fixes

Merged as `c6f34e7`. The [eight-commit PR](https://github.com/iarjunganesh/hur/pull/1) covers
repository rules, TypeScript, scan fixes, checks, SVGs, synthetic workforce and documentation.
CI and the browser walkthrough checked the final tree.

## PR 2: analyst walk-through (HUR-001)

All seven W02 and W01 cases ran on 2026-12-10.
[UAT worksheet](../lifecycle/UAT.md) and [contribution record](../lifecycle/contributions.md).

## PR 3: browser tests (HUR-003)

[GitHub #13](https://github.com/iarjunganesh/hur/pull/13) added locked Playwright and axe
dependencies and headless Chromium CI. Coverage includes five views, the evidence gate, reload
and reset, corrupted state recovery, bilingual keyword search and the skip link. External
browser requests are blocked. Subsequent lifecycle changes must preserve those behaviours and
keep CI green.

## PR 4: Next.js and React shell (HUR-006, part 1)

The first local implementation used the static TypeScript runtime. It delivered a case queue, case
creation using synthetic roster entries, simulated task-owner and HR reviewer views, evidence
submission and review, return and reopening, and a persistent browser-local history. Preserve
the workforce overview, policy retrieval, analyst workshop and keyboard access. Keep the current
strict CSP and check the provisional flow in Chromium at desktop and mobile widths.

The framework migration uses the Next.js App Router with `output: 'export'` and React components
for all five views. It retains the hash links, browser storage and existing domain rules.
The build derives document-specific CSP hashes from the generated scripts and packages the
policy with the export. [ADR-009](../engineering/decisions/009-static-export-csp.md)

## PR 5: Zod at every boundary (HUR-011)

Schemas for the seed, the saved browser state, the evidence reference and the search input.
Types are inferred from them, and the hand-written restore shape validation is replaced. Malformed
seed data blocks rendering and malformed saved workflows restore defaults with a notice.
Matching saved cases and tasks to the seed remains a domain rule. Optional malformed history
and notes are discarded as before; the domain rules keep 100% coverage.

## PR 6: XState for the lifecycle (HUR-012)

One machine per task (pending, reported, verified, and reopening) with the evidence guard, and
the workflow status derived from required-task snapshots. Pure XState transitions preserve the
immutable domain API and existing browser-storage shape. Generated simple paths from each state,
self-transitions and guard rejection tests cover the machine; workspace permissions still require
HR to reopen verified work before task-owner resubmission. Domain and machine coverage stay at 100%.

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

## PR 8: PostgreSQL and pgvector (HUR-006, part 2)

A local PostgreSQL with pgvector in a container, migrations, and Next.js server code behind a
repository interface that the browser-storage version also implements. Workflow events become a
server-side, append-only table; policy embeddings move to pgvector. **Hosting is a separate
decision:** a hosted database is an account and possibly a cost, so it waits for the maintainer.
Until then any deployed site stays static.

On 2026-12-13 the maintainer chose a separate opt-in local database-backed server mode. The static
export continues to use browser storage; neither mode is implemented as a user-visible storage
switch. The merged code connects the local Next.js server to a PostgreSQL repository, validates
commands in transactions, records append-only events and searches opt-in embeddings with pgvector.
Container and Chromium tests checked synthetic vectors,
and one real-model query returned its expected passage through pgvector. This is a smoke check,
not a benchmark.

## PR 11: department agents over A2A (HUR-007)

Added on 2026-12-10 with [ADR-007](../engineering/decisions/007-evidence-layer.md) and
[ADR-008](../engineering/decisions/008-department-agents-a2a.md); it runs after PR 8, which
brings server code. IT, Payroll and Operations become local A2A agents with fixed rules on
synthetic data. Their replies make a task reported, never verified, and only the HR reviewer
verifies through the PR 6 state machine. Receipts carry the case, task and attempt; replays,
malformed replies, unknown agents and timeouts fail closed. No language model is required, and
no big-cloud service is used. Start the optional local mode with
`npm run dev:database -- --agents`. The workspace records each request's outcome with its
case, task and correlation identifiers in the append-only event table.

## PR 9: Python research and evaluation (HUR-008)

The [research evaluation](../../research/README.md) uses uv, CPU PyTorch and Hugging Face libraries.
It compares HuR's keyword search against a pinned upstream E5 checkpoint on 40 synthetic English
and Swedish questions held out from the smoke set. It reports answerable retrieval and
unanswerable no-result counts separately. Publishing a dataset on Hugging Face needs approval.

## PR 10: deployment (HUR-005)

The protected Vercel preview used the prebuilt static artifact from `4dfe7de`. Production at
`hur.arjunganesh.dev` returned the same saved preview bodies and expected security headers for
the homepage, direct HTML files, the 404 fallback and the WASM runtime. Chromium checked live
workspace hydration and keyword search. A fresh rebuild has different HTML bytes, so it was
not used as proof of the deployed artifact's identity.

## Licence, citation and archiving

Decided on 2026-12-06 ([ADR-005](../engineering/decisions/005-licensing.md)): AGPL-3.0-or-later for code,
CC BY 4.0 for documentation and data, the brand reserved. The licence files arrive at Step 0; the
README section, the badges, `package.json` and the footer's source link arrive with PR 1.
`CITATION.cff` and Zenodo archiving come with the first release, because Zenodo archives
releases.

## Releases

`v0.1.0` is the first release (covering the TypeScript static export, browser tests, Zod, XState,
bundled embeddings, local PostgreSQL/pgvector, local A2A department agents, held-out retrieval
evaluation, live static demo and `CITATION.cff`), followed by a minor release for each new layer
that ships. The [release guide](../engineering/releasing.md) has the steps. Pushing a tag needs
approval.
