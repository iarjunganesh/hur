# Backlog

Review the local platform before starting the Next.js migration. The [handoff](../../HANDOFF.md)
records current work, and the [delivery plan](plan.md) defines PR order and acceptance criteria.

## Open

| ID | Status | Work |
| --- | --- | --- |
| HUR-006 | Local platform verified | Migrate to Next.js and React static export under the strict CSP (PR 4). Add local PostgreSQL and pgvector later (PR 8). |
| HUR-011 | Planned | Validate seed, saved state, evidence and search input with Zod (PR 5). |
| HUR-012 | Planned | Model the lifecycle with XState and test its paths (PR 6). |
| HUR-002 | Planned | Bundle embeddings in a browser worker and measure bilingual retrieval against keyword search (PR 7). |
| HUR-008 | Later | Build a held-out synthetic set and a reproducible Python evaluation (PR 9). |
| HUR-004 | Open | Finish analyst deliverables and link reviewed materials from the portfolio. |
| HUR-005 | Publication pending | Repository and licences are in place. First release, citation metadata, Zenodo, Vercel and the domain await approval. |
| HUR-007 | Later | Mock connectors, independent receipts, replay, idempotency and fault tests. |
| HUR-009 | Later | Customer discovery, privacy and security design, and legal assessment. |

## Complete

| ID | Delivered |
| --- | --- |
| HUR-001 | All seven [onboarding and offboarding UAT cases](../lifecycle/UAT.md) run on 2026-12-10. |
| HUR-003 | Playwright and axe CI, merged in [GitHub #13](https://github.com/iarjunganesh/hur/pull/13). |
| HUR-000 | Synthetic demo and checks in baseline `c85d3e3`. |
| HUR-000B | Brand assets, tokens and guidelines. |
| HUR-010 | Repository standard, TypeScript and scan fixes. |
| HUR-013 | Deterministic 100-person synthetic workforce. |
| HUR-014 | Clickable diagrams with keyboard controls. |
| HUR-015 | Statistics Sweden name draws and eligibility checks. |
| HUR-016 | SonarQube findings resolved with fixes and documented suppressions. The gate passed on `0ea15ed`. |
