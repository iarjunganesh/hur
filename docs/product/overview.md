# HuR — product overview

H∪R: technology as a resource for humans. Engineering codename 0x4852.

HuR helps HR teams coordinate employee lifecycle operations through accountable stakeholders,
evidence-based verification, and traceable resolution workflows. It is designed as an **evidence
layer for the employee lifecycle** ([ADR-007](../engineering/decisions/007-evidence-layer.md),
[product vision](vision.md), [competitive landscape](competitive-landscape.md)) that sits between
the systems running HR, IT, Security, Finance, Operations, and Payroll—without replacing an HR
platform.

Adoption follows **Explore -> Validate -> Pilot -> Adopt**:

- **Demo Mode (current):** Static export and opt-in local PostgreSQL demo on synthetic data with
  preloaded onboarding, offboarding, transfer, and operational case playbooks, a 1-click illustrative
  dispute/reopen/escalation scenario, simulated stakeholder roles (including read-only `Auditor`),
  local A2A department agents + Case Orchestrator, and client-side evidence packet exports.
- **Pilot Mode (planned, post-gate):** Company-specific playbooks, authenticated roles, zero-seat
  scoped links, and read-only connectors after the [ADR-007 validation gate](../engineering/decisions/007-evidence-layer.md#validation-gate)
  and privacy/legal review. Today's prototype is not production-ready.

The static Next.js/React export (`hur.arjunganesh.dev`) stores synthetic progress in browser storage,
paired with Zod boundary schemas, XState lifecycle machines, and the opt-in embedding worker. An
opt-in local server mode adds PostgreSQL, pgvector policy embeddings, and local A2A agents.

## Current scope

1. Employee lifecycle: declarative playbooks (`Onboarding`, `Offboarding`, `Role change`,
   `HR operational case`) conditioned on synthetic employee type and work mode, prerequisite-gated
   verification, computed due dates, escalation alerts, preserved dispute/reopen evidence history,
   cross-case stakeholder inbox, simulated reviewer/owner/read-only `Auditor` views, and
   client-side JSON/Markdown evidence packet downloads. Owners or local agents submit references;
   reviewers verify, return with a reason, or reopen.
2. Analytics: reconciled headcount, active/joining/leaving counts, team breakdown, handoff
   bottlenecks by team, escalations and reminders, and verified-workflow coverage.
3. Policy retrieval: synthetic English/Swedish text, lexical baseline, optional browser embeddings,
   source IDs, visible limitations.

## Direction (planned)

- **Live connectors** would gather evidence from systems that own each task for human review.
  The local simulation uses [fixed-rule agents](../engineering/decisions/008-department-agents-a2a.md)
  and the Case Orchestrator ([ADR-011](../engineering/decisions/011-multi-department-agents-and-orchestrator.md)).
- **AI where it is safe:** gathering evidence, chasing task owners, summarising what holds a case
  up, cited policy answers and finding where processes stall. Opt-in, labelled, local models
  first.
- **Discovery:** practitioner validation interviews across Sweden and India test the cross-system
  evidence hypothesis before any commercial step (HUR-009; local interview notes stay in `.local/`).

## Non-goals

Production hiring, automated selection or ranking, employee monitoring, decisions about people,
payroll processing, live employee data, certification, model training, and replacing an HR
platform such as Workday or Teamtailor. Agents never verify a task, and nothing changes an
external system without a person's approval. Commercial use waits for the validation gate. A
production evidence layer needs independently observed effects, authenticated reviewers and
verified integrations.

## Success criteria

Visitor can inspect a working demo without sign-in; user can reproduce the baseline without API keys; every required task needs evidence for complete; dispute and reopening history stays preserved without silently overwriting prior references. Publish only consented, synthetic data and honest attribution.
