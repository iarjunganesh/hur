# ADR-010: Composable playbooks, cross-case handoffs, and synthetic data boundaries

**Status:** Local implementation verified for `HUR-018` and `HUR-019` (pre-gate synthetic
workspace). Commercial connectors and authenticated production multi-user links wait for the
[validation gate](007-evidence-layer.md#validation-gate) (2027-06-10).
**Note (2026-12-17):** Local synthetic building blocks for the Phase 3 items below (normalized
per-case Postgres tables, expiring HMAC scoped links, read-only `Auditor` view, and synthetic
department probes) were implemented and locally verified under [ADR-011](011-multi-department-agents-and-orchestrator.md).

## Context

Mid-market organisations often find enterprise ITSM suites (such as ServiceNow HRSD) too heavy
to configure and maintain, while traditional HRMS checklists stay rigid, linear, and isolated inside
HR's own system of record. [ADR-007](007-evidence-layer.md) already positions HuR as an evidence
layer between HR, IT, and payroll rather than a replacement HR platform.

To demonstrate that positioning concretely without crossing into commercial claims or paid
infrastructure, HuR needs:

1. **Declarative flexibility without workflow scripting:** Playbooks that adapt tasks to case
   attributes (`employmentType`, `workMode`), enforce prerequisite ordering (`dependsOn`), and
   compute relative deadlines from an effective date (`dueOffsetDays`).
2. **Operational visibility across teams and cases:** A cross-case stakeholder task inbox sorted by
   returned rework, urgency, and prerequisite readiness, plus per-team handoff bottleneck counts.
3. **Self-contained evidence packets and pluggable intake:** Deterministic JSON and Markdown case
   evidence dossiers exported directly from the browser, paired with a signed webhook/adapter intake
   contract in the local server mode alongside [A2A department agents](008-department-agents-a2a.md).

## Decision

### 1. Declarative playbooks, DAG dependencies, and computed deadlines (`HUR-018`)

- Define optional `playbooks` in `public/data/seed.json`, each validated at the Zod boundary
  (`src/web/lib/schemas.ts`) for unique task IDs, valid `dependsOn` references, and an acyclic
  dependency graph (DAG).
- Support conditional task rules (`condition.employmentTypes`, `condition.workModes`) resolved
  purely in `src/web/lib/domain.ts` (`resolvePlaybookTasks`). When an optional or conditional
  prerequisite is excluded for a case, references to it are stripped so branches never deadlock.
- Compute UTC calendar deadlines (`computeDueDate`) from a case's effective date and classify open
  tasks as `overdue`, `due-soon`, `on-track`, or `unscheduled` (`taskScheduleState`).
- Keep [ADR-002](002-evidence.md) and `src/web/lib/task-machine.ts` intact: a task still moves
  through `pending -> reported -> verified`, and `transitionTask` refuses verification while any
  required prerequisite in `dependsOn` lacks a verified reference.

### 2. Cross-case stakeholder inbox, evidence packets, and intake adapters (`HUR-019`)

- Provide pure domain selectors (`stakeholderQueue`, `handoffBottlenecks`) and deterministic case
  dossier builders (`buildEvidencePacket` returning JSON and Markdown) in `src/web/lib/domain.ts`.
  Exported packets stay client-side (`Blob` download, compatible with the strict static-export CSP
  in [ADR-009](009-static-export-csp.md)) and state explicitly that references are synthetic and not
  tamper-proof or independently verified.
- Add a local server evidence intake contract (`src/server/evidence-adapters.ts`) with HMAC-SHA256
  signature verification and replay rejection by `attempt` UUID. Any external adapter or agent
  report transitions a task strictly to `reported`, never `verified`.

### 3. Data decision: remain synthetic rather than moving to public HR datasets

- HuR keeps **synthetic employee and case data** ([AGENTS.md](../../../AGENTS.md),
  [ADR-006](006-realistic-names.md)) and does **not** migrate employee or lifecycle records to
  publicly available HR datasets.
- Public HR CSVs (such as Kaggle employee files or third-party HRIS exports) carry re-identification
  risk, incompatible or unclear redistribution licences (already assessed and rejected in
  [HANDOFF.md](../../../HANDOFF.md)), and lack multi-stakeholder task graphs or evidence receipts.
- Only **non-personal aggregate statistics** (such as Statistics Sweden CC BY 4.0 name frequencies
  in ADR-006) or **openly licensed public statutory policy guides** may be used as reference inputs.

### 4. Post-gate production scope (not production-ready)

Synthetic local building blocks for normalized per-case tables, expiring scoped links, `Auditor`
RBAC, and synthetic probes shipped locally in [ADR-011](011-multi-department-agents-and-orchestrator.md)
(`HUR-021`). Moving them to production waits until the
[ADR-007 validation gate](007-evidence-layer.md#validation-gate) passes and the maintainer approves
privacy, security, and legal designs:

- Authenticated multi-user access, live IdP/HRIS/payroll connectors, and real employee data.

## Consequences

- `src/web/lib/domain.ts` and `src/web/lib/task-machine.ts` retain 100% line, branch, and function
  coverage across all new playbook, dependency, schedule, inbox, bottleneck, and packet rules.
- `public/data/seed.json` stays backward-compatible with `W01` and `W02` while adding `playbooks`
  (`Onboarding`, `Offboarding`, `Role change`, and later `HR operational case` in `HUR-022`).
- The public static demo stays zero-cost, browser-local, and synthetic.
