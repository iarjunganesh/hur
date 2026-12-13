# Backlog

The Next.js export merged in [#16](https://github.com/iarjunganesh/hur/pull/16), and Zod boundaries
merged in [#17](https://github.com/iarjunganesh/hur/pull/17). XState lifecycle machines merged in
[#18](https://github.com/iarjunganesh/hur/pull/18). The embedding worker merged in
[#19](https://github.com/iarjunganesh/hur/pull/19). The [handoff](../../HANDOFF.md) records current work, and the
[delivery plan](plan.md) defines PR order and acceptance criteria.

## Open

| ID | Status | Work |
| --- | --- | --- |
| HUR-008 | Later | Build a held-out synthetic set and a reproducible Python evaluation (PR 9). |
| HUR-004 | Open | Finish analyst deliverables and link reviewed materials from the portfolio. |
| HUR-005 | Publication pending | Vercel and `hur.arjunganesh.dev` are planned for PR 10; first release, citation metadata and Zenodo also await approval. |
| HUR-007 | Planned | Department agents over A2A as mock connectors, with receipts, replay rejection, idempotency and fault tests ([ADR-008](../engineering/decisions/008-department-agents-a2a.md), PR 11 after PR 8). |
| HUR-009 | Ready for interviews | Positioning decided in [ADR-007](../engineering/decisions/007-evidence-layer.md). The [HR process lead](../lifecycle/hr-lead.md) runs about 15 discovery interviews with the [guide](../lifecycle/interview-guide.md) by 2027-06-10. Privacy and security design and a legal assessment follow before any pilot. |

## Complete

| ID | Delivered |
| --- | --- |
| HUR-006 | Static export merged in [#16](https://github.com/iarjunganesh/hur/pull/16); local PostgreSQL and pgvector mode merged in [#20](https://github.com/iarjunganesh/hur/pull/20) as `bffed7a`. |
| HUR-002 | Bundled embedding worker and retrieval observations, merged in [#19](https://github.com/iarjunganesh/hur/pull/19) as `4aa110d`. |
| HUR-012 | XState lifecycle machines, merged in [#18](https://github.com/iarjunganesh/hur/pull/18) as `398dba0`. |
| HUR-011 | Zod boundary schemas, merged in [#17](https://github.com/iarjunganesh/hur/pull/17) as `40f8ba8`. |
| HUR-001 | All seven [onboarding and offboarding UAT cases](../lifecycle/UAT.md) run on 2026-12-10. |
| HUR-003 | Playwright and axe CI, merged in [GitHub #13](https://github.com/iarjunganesh/hur/pull/13). |
| HUR-000 | Synthetic demo and checks in baseline `c85d3e3`. |
| HUR-000B | Brand assets, tokens and guidelines. |
| HUR-010 | Repository standard, TypeScript and scan fixes. |
| HUR-013 | Deterministic 100-person synthetic workforce. |
| HUR-014 | Clickable diagrams with keyboard controls. |
| HUR-015 | Statistics Sweden name draws and eligibility checks. |
| HUR-016 | SonarQube findings resolved with fixes and documented suppressions. The gate passed on `0ea15ed`. |
