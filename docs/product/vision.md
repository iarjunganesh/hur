# HuR — Product direction and guiding principles

HuR helps HR teams coordinate employee lifecycle operations through accountable stakeholders,
evidence-based verification, and traceable resolution workflows.

## 1. Core philosophy

HR professionals do not execute every operational step themselves. They coordinate handoffs across
HR, IT Operations, Payroll, Finance, Operations/Facilities, Security, Line managers, Employees, and
External providers. HuR reduces manual chasing and spreadsheet forensics while keeping authorized
humans in control of verification and consequential decisions.

## 2. Core workflows

1. **Employee onboarding:** start confirmation, IT provisioning, payroll setup, equipment/remote
   delivery, security MFA/encryption, employee documentation acknowledgement, and manager induction.
2. **Employee offboarding:** departure cutoff, work handover, IT revocation, asset/courier return,
   security VPN/MFA revocation, finance card/expense clearance, external provider closure, payroll
   handover, and optional exit interview.
3. **Role changes and operational cases:** internal transfers (`Role change`) and accountable
   operational resolution workflows (`HR operational case`).

## 3. Evidence-gated accountability, disputes, and reopening

- A stakeholder claim (`reported`) is never equal to verified completion (`verified`).
- Every important task carries an accountable owner, requirement flag, relative due offset,
  prerequisite dependencies (`dependsOn`), expected evidence kind, verification authority
  (`verifier`), and escalation target (`escalateTo`, `escalationAfterDays`).
- Reopening a verified task or returning a submitted task preserves prior evidence references
  (`previousEvidence`), who initiated the dispute (`disputedBy`), and the chronological transition
  history in both the workspace activity view and exported JSON/Markdown evidence packets.

## 4. Agent restraint and deterministic core

Workflow transitions, prerequisite checks, role permissions (`reviewer`, `owner`, `auditor`),
escalations, and audit history belong to deterministic domain and database layers—never to an LLM
or agent prompt. HuR keeps its local A2A footprint capped at the five operational department agents
(`IT`, `Payroll`, `Operations`, `Security`, `Finance`) and the Case Orchestrator (`Orchestrator`)
defined in [ADR-011](../engineering/decisions/011-multi-department-agents-and-orchestrator.md),
with HR, Line manager, Employee, and External provider steps remaining human-owned.

## 5. Validation, Demo Mode, and Pilot Mode

Adoption follows **Explore -> Validate -> Pilot -> Adopt**:

- **Demo Mode (current):** Synthetic company, Statistics Sweden fictional names
  ([ADR-006](../engineering/decisions/006-realistic-names.md)), preloaded onboarding/offboarding/transfer/operational playbooks,
  and a 1-click illustrative dispute, return, reopen, and escalation scenario (`Load dispute scenario`).
- **Validation (`HUR-009`):** Initial target of **5–10 HR professionals across Sweden and India**
  (HR Operations Specialists, HRBPs, People Ops Managers, HR Tech, and independent HR consultants)
  as the first milestone toward the [ADR-007 validation gate](../engineering/decisions/007-evidence-layer.md#validation-gate)
  (practitioner interview guides are kept locally in `.local/` rather than published in the repo).
- **Pilot Mode (post-gate, planned):** Authenticated roles, per-case persistence, zero-seat scoped
  links, and read-only connectors; real employee data enters only after privacy, security, GDPR/DPDP,
  and contractual review. Today's prototype is not production-ready and does not claim legal
  compliance.

## 6. Guiding principles

1. Solve real HR operational coordination pain before adding technical complexity.
2. Deterministic workflow reliability matters more than agent count.
3. A completion claim is never the same as verified completion.
4. Evidence must stay bound to its task, and disputes/reopening must preserve prior history.
5. Every required step has an explicit owner, verifier, deadline, and escalation path.
6. Human authority stays explicit; AI assists with retrieval and summaries, never people decisions.
7. Synthetic data enables safe exploration until validation and privacy controls justify real pilots.
