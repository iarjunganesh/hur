# ADR-007: An evidence layer between HR, IT and payroll

**Accepted 2026-12-10.** The maintainer chose this position for HuR. The evidence layer and live
connectors are planned. Today's synthetic prototype includes simulated department agents, a
static demo and an opt-in local database mode merged in [#20](https://github.com/iarjunganesh/hur/pull/20), as
[ADR-004](004-typescript-and-target-stack.md) describes. [Claim boundary](../../product/claims.md).

## Decision

- **Position.** HuR is an evidence layer for the employee lifecycle. It sits between the systems
  that already run HR, IT and payroll, and checks that what they report as done was done. It
  does not hold the employee record, run payroll or replace an HR platform.
- **Rule.** [ADR-002](002-evidence.md) stays the core: a report never closes a task, and a person
  verifies the evidence.
- **Where AI works.** Agents gather evidence from the systems that own each task, chase task
  owners, summarise what holds a case up, answer policy questions with citations and show where
  processes stall. Output from a model is labelled as such, and none of it verifies a task.
- **Where AI never works.** No screening, ranking or selection of candidates, no performance
  scoring, no monitoring of employees and no decisions about promotion or termination. This is
  already a rule in [AGENTS.md](../../../AGENTS.md); here it is also the product's position.
- **Models.** Model use stays opt-in. Local and in-browser models come first; a paid API needs the
  maintainer's approval.

## Context

- HR platforms are systems of record. They hold employee data and run processes inside their own
  product, and their task lists record that a task was marked done.
- The hypothesis: the costly failures happen between systems. A leaver's accounts stay active,
  equipment is not returned, payroll is not stopped, or a joiner has no access on day one, and no
  single system owns the proof. The hypothesis is **not yet validated**; the discovery
  interviews in HUR-009 test it.
- As AI agents take on more HR and IT work, more tasks will be reported done by software.
  Checking those reports is HuR's job, so its position does not rest on a model feature that HR
  platforms can add themselves.
- The EU AI Act lists AI used for recruitment and for decisions that affect work relationships
  among its high-risk uses. HuR is designed to stay outside those uses. Whether a particular
  deployment does is a legal question; HUR-009 includes a legal assessment before any public
  statement about it.

## Validation gate

By 2027-06-10, before any commercial step:

- start with an initial milestone of 5–10 HR practitioner interviews across Sweden and India, expanding
  to about 15 discovery interviews across people who run or check onboarding, offboarding, and
  operational HR cases (the discovery interview guide is kept locally in `.local/`);
- most of them describe the cross-system evidence problem in their own words;
- two or three organisations are willing to run a pilot;
- ideally, one is willing to pay.

If the gate is not met, HuR stays a portfolio project. Commercial use also needs, each decided
separately by the maintainer: who owns the code and the brand, a trademark check, and a privacy
and security design before any pilot touches real personal data. The synthetic-data rule stands
until then.

## Consequences

- The [product overview](../../product/overview.md) describes HuR as an evidence layer. Agents are
  allowed for evidence work only, and commercial use waits for the gate.
- The maintainer owns the product scope and validation discovery notes; HR-contributor guides
  are kept locally in `.local/` rather than published in the repository.
- [ADR-008](008-department-agents-a2a.md) defines the implemented local agent simulation.
  Live connectors would require an independent source of evidence.
- Interview notes are about real people. Raw notes stay outside the repository; only anonymised
  findings that the maintainer approves enter it.

## Alternatives

- **Another HR platform.** It would compete with large vendors on breadth. Rejected.
- **AI features as the product** (policy chat, writing help). HR platforms are adding these
  themselves. Kept as features, not as the position.
- **AI that screens or ranks people.** Ruled out by AGENTS.md, and a high-risk use under the AI
  Act.
