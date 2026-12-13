# The HR process lead

A one-page guide for the HR professional who owns the HR side of HuR. You need no technical
knowledge: the maintainer builds, you make the HR decisions. Earlier documents call this role
"the analyst".

## What HuR is, in HR terms

When someone joins or leaves, many people have to do something: IT creates or closes accounts,
payroll starts or stops pay, operations hands out or collects equipment, the manager plans the
first week or the handover. Most systems record that someone *said* a task was done. HuR closes a
demo case only after a person verifies a simulated reference for each required task. Those
references are not independent proof that work was done.

The direction is an evidence layer between the systems an organisation already has
([decision](../engineering/decisions/007-evidence-layer.md)). In that planned layer, AI would
help collect evidence and chase people. It would never decide anything about a person.

## What you own

- **The evidence rules.** For each onboarding and offboarding task: what must be proven, by whom,
  by when, what counts as evidence, and when to escalate. The [process](process.md) and the
  [requirements](requirements.md) hold them.
- **The policy library.** The fictional English and Swedish policies the demo searches. Make them
  realistic for Swedish practice; they stay fictional.
- **Requirements and KPIs** from an HR point of view ([KPIs](kpis.md)).
- **HR review.** Look at each new screen and say whether an HR person would trust it.
- **Discovery interviews** with HR, IT and payroll practitioners, using the
  [interview guide](interview-guide.md).

## How we work

- One hour a week. The maintainer shows what changed; you decide the HR rules.
- The maintainer records what you did in the [contribution record](contributions.md), and you
  approve each entry before it counts.
- If you want, edit documents yourself in GitHub's browser editor from your own account. Your
  commits then show your work directly.

## On your CV

Describe it as a collaborative open-source project, never as employment or paid client work, and
list only what the contribution record shows. For example:

> HR process lead (volunteer), HuR, an open-source HR workflow project, 2026: defined the evidence
> rules for onboarding and offboarding; ran acceptance testing of seven scenarios; interviewed
> HR practitioners about offboarding controls.

Use each part only once you have done it.

## Rules to keep

- **Synthetic data only.** Never put a real employee, candidate, company or document into HuR.
- **Interview notes stay private.** Only anonymised findings, approved by the maintainer, go into
  the repository.
- **No legal claims.** HuR is not legal advice and makes no compliance claim.
- **Consent first.** Your name appears publicly only if you agree.
