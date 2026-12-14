# HuR — product vision

H∪R: technology as a resource for humans. Engineering codename 0x4852.

HuR is designed as an **evidence layer for the employee lifecycle**, intended to sit between the
systems that run HR, IT and payroll and close onboarding and offboarding on evidence, not reports
([ADR-007](../engineering/decisions/007-evidence-layer.md)). It does not replace an HR platform.
Today it is a collaborative HR domain and applied AI portfolio on synthetic data. The local demo
can request reports from simulated IT, Payroll and Operations agents. Live connectors are planned.
Target roles include HR operations, HRIS, BA and SDE. Business
use waits for the validation gate in ADR-007.

The static Next.js/React prototype and Zod boundaries are merged; XState lifecycle machines merged
in [#18](https://github.com/iarjunganesh/hur/pull/18), preserving the existing simulated
review flow and browser storage. The opt-in embedding worker merged in
[#19](https://github.com/iarjunganesh/hur/pull/19). The [public demo](https://hur.arjunganesh.dev/)
is a static export.
An opt-in local server mode stores synthetic progress in PostgreSQL and opt-in policy
embeddings in pgvector; the static export still uses browser storage.

## v0.1 scope

1. Employee lifecycle: a case queue with two sample workflows, new cases from synthetic roster
   templates, and simulated task-owner and HR reviewer views. Owners submit evidence. Reviewers
   verify it, return it with a reason, or reopen a task. The static export stores case activity
   in the browser; the opt-in local server uses PostgreSQL.
2. Analytics: reconciled headcount, active/joining/leaving, team counts and verified-workflow coverage.
3. Policy retrieval: synthetic English/Swedish text, lexical baseline, optional browser embeddings, source IDs, visible limitations.
4. Analyst deliverables: stakeholder assumptions, process maps, BRD, KPIs, traceability, UAT, contribution record.

## Direction (planned)

- **Live connectors** would gather evidence from systems that own each task for human review.
  The local simulation uses [fixed-rule agents](../engineering/decisions/008-department-agents-a2a.md).
- **AI where it is safe:** gathering evidence, chasing task owners, summarising what holds a case
  up, cited policy answers and finding where processes stall. Opt-in, labelled, local models
  first.
- **Discovery:** the [HR process lead](../lifecycle/hr-lead.md) interviews practitioners with the
  [interview guide](../lifecycle/interview-guide.md) to test the problem before any commercial
  step (HUR-009).

## Non-goals

Production hiring, automated selection or ranking, employee monitoring, decisions about people,
payroll processing, live employee data, certification, model training, and replacing an HR
platform such as Workday or Teamtailor. Agents never verify a task, and nothing changes an
external system without a person's approval. Commercial use waits for the validation gate. A
production evidence layer needs independently observed effects, authenticated reviewers and
verified integrations.

## Success criteria

Recruiter can view a working demo without sign-in; user can reproduce the baseline without API keys; every required task needs evidence for complete; the HR process lead (the analyst in earlier documents) can independently explain requirements, KPIs and actual UAT. Publish only consented, synthetic data and honest attribution.
