# Backlog

One task at a time. [`PR-PLAN.md`](PR-PLAN.md) orders the open tasks into pull requests.

| ID | Status | Outcome and acceptance | Pull request |
| --- | --- | --- | --- |
| HUR-000 | Done | Source, synthetic demo, checks, handoff and documentation present. Verification in the session records of 2026-12-05. | Baseline |
| HUR-000B | Done | Brand SVGs, PNG icons, social preview, design tokens, guidelines and UI integration. | Baseline |
| HUR-010 | Done; merged with PR 1 | The maintainer's repository standard ([ADR-003](decisions/003-repository-standard.md)), the TypeScript conversion ([ADR-004](decisions/004-typescript-and-target-stack.md)) and the fixes from the full scan. Accepted when `npm run check`, `eval` and `lint:md` pass and the UI is checked in a browser. | PR 1 |
| HUR-013 | Done; merged with PR 1 | A 100-person synthetic workforce generated from a fixed seed, with no protected characteristics or pay. Accepted when the generator is deterministic, `check:data` fails on drift or a broken rule, and the tests hold every rule. Wiring it into the site is not part of this task. | PR 1 |
| HUR-014 | Done; merged with PR 1 | The evidence gate, offboarding and system diagrams on the site, with clickable parts and matching buttons. Accepted when a click and the keyboard both explain each part, the copies cannot go stale, and the page fits a phone. | PR 1 |
| HUR-015 | Done; merged with PR 1 | Realistic, fictional names from Statistics Sweden's name statistics in place of "Demo Person", on the site and in the workforce ([ADR-006](decisions/006-realistic-names.md)). Accepted when names are drawn, never chosen, nothing else depends on them, the checks reject unlisted, repeated or excluded names, each site name is shared by an estimated 20 or more people, the source is credited with a licence link and a note of the adaptation, and the screenshots show the new names. | PR 1 |
| HUR-001 | Next | Run the demo with the analyst; document one offboarding UAT scenario and the feedback; revise the requirements. | PR 2 |
| HUR-003 | Open | Automated browser and accessibility tests (Playwright and axe) covering the five views, the evidence gate, reset, corrupted-state recovery and keyword search. | PR 3 |
| HUR-006 | Open | Next.js and React as a static export, keeping the CSP strict; later PostgreSQL with pgvector behind a repository interface, local first. | PR 4, PR 8 |
| HUR-011 | Open | Zod schemas at every boundary (seed, saved state, evidence, search input), with types inferred and failure closed. | PR 5 |
| HUR-012 | Open | XState machines for the task and workflow lifecycle with the evidence guard, and a model-based test of every path. | PR 6 |
| HUR-002 | Open | Validate the embedding adapter on English and Swedish queries; record the browser, the model revision and licence, latency, failures and the comparison with the baseline. No invented measurements. | PR 7 |
| HUR-008 | Later | Python research and evaluation: an expanded held-out synthetic set and a reproducible comparison; publish a dataset or Space only after review and a licence decision. | PR 9 |
| HUR-005 | Licence decided; the rest waiting for the maintainer | Licence decided 2026-12-06 ([ADR-005](decisions/005-licensing.md)): AGPL-3.0-or-later for code, CC BY 4.0 for docs and data, the brand reserved, the repository public. MIT was weighed for the code and not chosen. The public repository <https://github.com/iarjunganesh/hur> exists since 2026-12-07, with the baseline and licence commits on `main`. Its settings since 2026-12-07: `main` takes changes only through a pull request that passes CI, Documentation, Secret scan and No AI attribution; private vulnerability reporting and Dependabot security updates are on; the social preview is the brand's social card. Still open: `CITATION.cff` and Zenodo at the first release, and the static Vercel deployment on the custom subdomain. | Step 0, PR 1, PR 10 |
| HUR-004 | Open | Complete the BA deliverables and the contribution record; link the reviewed documents from the portfolio view. | With PR 2 |
| HUR-007 | Later | Independent connector receipts and verification, mock integrations, replay and idempotency, and fault tests. | Not planned yet |
| HUR-009 | Later | Customer interviews, privacy and security design, legal assessment; a commercial launch only if demand and budget justify it. | Not planned |
