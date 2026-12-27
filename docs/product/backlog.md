# Backlog

The [handoff](../../HANDOFF.md) records current work. The [delivery plan](plan.md) defines PR order
and acceptance criteria.

## Open

| ID | Status | Work |
| --- | --- | --- |
| HUR-004 | Archived locally | Earlier HR/analyst templates and deliverables were moved out of the tracked repository into `.local/hr-analyst-docs/`. |
| HUR-005 | Published (`v0.2.0`) | `hur.arjunganesh.dev` serves the verified static demo and [v0.1.0](https://github.com/iarjunganesh/hur/releases/tag/v0.1.0) is published with `CITATION.cff` from `6b91d7d` ([#26](https://github.com/iarjunganesh/hur/pull/26)). [v0.2.0](https://github.com/iarjunganesh/hur/releases/tag/v0.2.0) followed from `fccfdc1` ([#32](https://github.com/iarjunganesh/hur/pull/32)). Zenodo DOI record and optional hosted PostgreSQL follow separately. |
| HUR-009 | Ready for interviews | Positioning decided in [ADR-007](../engineering/decisions/007-evidence-layer.md). Discovery interviews across Sweden and India run toward the 2027-06-10 gate (the interview guide is kept locally in `.local/hr-analyst-docs/`). Privacy and security design and a legal assessment follow before any pilot. |

## Complete

| ID | Delivered |
| --- | --- |
| HUR-023 | Opt-in, experimental AI case briefings with a Nemotron model over A2A ([ADR-012](../engineering/decisions/012-case-briefing-nemotron.md)). Hosted model evaluated and tested against PostgreSQL; the local model run is postponed. Merged in [#34](https://github.com/iarjunganesh/hur/pull/34) as `d00c8cb`. |
| HUR-022 | Preserved dispute/reopen evidence history, `disputedBy` tracking, verification authority and escalation alerts, per-case operational summaries, 1-click dispute demo scenario, `HR operational case` playbook, `Employee`/`External provider` tasks, `vision.md` / `competitive-landscape.md`, refreshed diagrams/screenshots, Python 3.15 research update, and full doc rescan. Merged in [#31](https://github.com/iarjunganesh/hur/pull/31) as `c357b49`. |
| HUR-021 | Phase 3 synthetic building blocks: normalized per-case Postgres schema, HMAC zero-seat scoped task links, read-only `Auditor` RBAC mode, and read-only synthetic probe registry (`ADR-011`). Merged in [#31](https://github.com/iarjunganesh/hur/pull/31) as `c357b49`. |
| HUR-020 | Five A2A 1.0 department agents (`IT`, `Payroll`, `Operations`, `Security`, `Finance`) plus A2A Case Orchestrator (`Orchestrator`, `ADR-011`). Merged in [#31](https://github.com/iarjunganesh/hur/pull/31) as `c357b49`. |
| HUR-019 | Cross-case stakeholder task inbox, team handoff bottleneck overview, client-side JSON/Markdown evidence packet export, and local server HMAC intake adapter contract (`ADR-010`). Merged in [#31](https://github.com/iarjunganesh/hur/pull/31) as `c357b49`. |
| HUR-018 | Declarative playbooks (`Onboarding`, `Offboarding`, `Role change`), attribute conditions (`employmentType`, `workMode`), DAG task dependencies, and computed UTC due dates (`ADR-010`). Merged in [#31](https://github.com/iarjunganesh/hur/pull/31) as `c357b49`. |
| HUR-017 | Light/dark themes, Snowless Winter Charcoal default with five seasonal palettes, brand alignment, UI refresh, and root brand reset. Merged in [#29](https://github.com/iarjunganesh/hur/pull/29) as `c90b113`. |
| HUR-008 | [Held-out bilingual retrieval evaluation](../../research/README.md) with a pinned CPU model and reproducible results. Merged in [#24](https://github.com/iarjunganesh/hur/pull/24) as `4dfe7de`. |
| HUR-007 | IT, Payroll and Operations report synthetic evidence over A2A, with receipt checks and outcomes logged for HR review. Merged in [#23](https://github.com/iarjunganesh/hur/pull/23) as `69834d5`. |
| HUR-006 | Static export merged in [#16](https://github.com/iarjunganesh/hur/pull/16); local PostgreSQL and pgvector mode merged in [#20](https://github.com/iarjunganesh/hur/pull/20) as `bffed7a`. |
| HUR-002 | Bundled embedding worker and retrieval observations, merged in [#19](https://github.com/iarjunganesh/hur/pull/19) as `4aa110d`. |
| HUR-012 | XState lifecycle machines, merged in [#18](https://github.com/iarjunganesh/hur/pull/18) as `398dba0`. |
| HUR-011 | Zod boundary schemas, merged in [#17](https://github.com/iarjunganesh/hur/pull/17) as `40f8ba8`. |
| HUR-001 | All seven onboarding and offboarding synthetic UAT cases run on 2026-12-10 (worksheet archived in `.local/hr-analyst-docs/`). |
| HUR-003 | Playwright and axe CI, merged in [GitHub #13](https://github.com/iarjunganesh/hur/pull/13). |
| HUR-000 | Synthetic demo and checks in baseline `c85d3e3`. |
| HUR-000B | Brand assets, tokens and guidelines. |
| HUR-010 | Repository standard, TypeScript and scan fixes. |
| HUR-013 | Deterministic 100-person synthetic workforce. |
| HUR-014 | Clickable diagrams with keyboard controls. |
| HUR-015 | Statistics Sweden name draws and eligibility checks. |
| HUR-016 | SonarQube findings resolved with fixes and documented suppressions. The gate passed on `0ea15ed`. |
