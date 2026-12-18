# ADR-011: Multi-department A2A agents, case orchestrator, and Phase 3 synthetic building blocks

**Status:** Local implementation verified for `HUR-020` and `HUR-021` (synthetic data, local-first). Live third-party
HRIS/IdP connectors, production SSO, and commercial deployment wait for the
[ADR-007 validation gate](007-evidence-layer.md#validation-gate) (2027-06-10).

## Context

[ADR-008](008-department-agents-a2a.md) introduced three local A2A 1.0 department agents (`IT`,
`Payroll`, `Operations`), while [ADR-010](010-composable-playbooks-and-handoffs.md) added
composable playbooks, prerequisite dependencies, and planned Phase 3 building blocks. Two practical
gaps remained in the multi-agent and Phase 3 technical architecture:

1. Cross-functional joiner, leaver, and transfer cases also involve **Security** (endpoint, MFA, VPN,
   and privileged access revocation) and **Finance** (corporate card, expense, and budget authority
   handover), and reviewers needed a single **Case Orchestrator** to dispatch eligible unblocked
   department tasks together without waiting on manual per-task clicks.
2. Phase 3 primitives—normalized per-case PostgreSQL tables, expiring single-task stakeholder links,
   role separation including a read-only `Auditor` view, and read-only evidence probes—needed clean
   synthetic implementations so they can be verified locally before any post-gate production work.

## Decision

### 1. Five department agents plus an A2A Case Orchestrator (`HUR-020`)

- Expand `DepartmentSchema` from three to five operational departments, each running as its own
  loopback A2A 1.0 JSON-RPC process (`scripts/department-agent.ts`):
  - `IT` on `127.0.0.1:4311`
  - `Payroll` on `127.0.0.1:4312`
  - `Operations` on `127.0.0.1:4313`
  - `Security` on `127.0.0.1:4314`
  - `Finance` on `127.0.0.1:4315`
- Add a dedicated A2A 1.0 **Case Orchestrator** (`Orchestrator` on `127.0.0.1:4310`,
  `scripts/orchestrator-agent.ts`, client in `src/server/orchestrator-client.ts`) launched by
  `npm run dev:database -- --agents`.
- Pure `planOrchestration` in `src/web/lib/domain.ts` partitions a case's tasks into
  `dispatchable` (unblocked, not yet reported or verified, owned by one of the five departments),
  `blocked`, `awaitingReview`, `humanOwned` (`HR`, `Line manager`, `Employee`, and
  `External provider` tasks), and `alreadyVerified`.
- The Orchestrator fans out `requestAgentReport` concurrently to the eligible department agents and
  returns a single validated A2A artifact containing per-task receipts or failure outcomes.
- **Invariants preserved:** Human-owned stakeholder tasks (`HR`, `Line manager`, `Employee`,
  `External provider`) stay human-owned; neither the Orchestrator nor any department agent ever
  verifies a task ([ADR-002](002-evidence.md)).

### 2. Phase 3 synthetic technical building blocks (`HUR-021`)

- **Normalized per-case PostgreSQL tables (`src/server/migration.sql`, `src/server/postgres.ts`):**
  Add `hur_cases`, `hur_case_tasks`, and `hur_scoped_token_redemptions`, synchronized
  transactionally alongside `hur_workspace` and append-only `hur_events`.
- **Zero-seat scoped stakeholder links (`src/server/scoped-links.ts`):** Signed HMAC-SHA256,
  expiring, single-task tokens with replay protection (`tokenId` UUID) that verify `task.owner`
  match and submit strictly to `reported`, never `verified`.
- **Role separation and read-only `Auditor` view (`src/web/lib/domain.ts`, `src/web/lifecycle.tsx`):**
  Pure `canPerformRoleAction` enforces `reviewer`, `owner`, and read-only `auditor` boundaries; the
  browser workspace exposes an `Auditor` mode that allows case inspection and packet export with no
  mutation controls.
- **Read-only synthetic probe registry (`src/server/evidence-probes.ts`):** Deterministic probes for
  all five operational departments producing candidate payloads for `ingestAdapterReport` (always
  `reported`, never `verified`).

### 3. Post-gate boundary

These modules run exclusively on synthetic data with local/test secrets and loopback HTTP. Real
employee data, production authentication, live third-party HRIS/IdP APIs, and commercial hosting are
not production-ready and remain gated on [ADR-007](007-evidence-layer.md#validation-gate).

## Consequences

- `src/web/lib/domain.ts` retains 100% line, branch, and function coverage across `canPerformRoleAction`
  and `planOrchestration`.
- Existing `W01` and `W02` seed workflows stay unchanged; new `Security` and `Finance` tasks live in
  `playbooks` (`Onboarding`, `Offboarding`, `Role change`) so existing baseline checks keep working.
- No big-cloud SDKs or paid APIs are introduced ([ADR-008](008-department-agents-a2a.md)).
