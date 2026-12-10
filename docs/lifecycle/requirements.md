# Business requirements — analyst review template

Status: DRAFT / synthetic case. Author: scaffold; analyst review pending.

Problem: HR may believe an offboarding process completed when a downstream task is only reported. Stakeholders (assumed): HR coordinator, IT, payroll, operations, employee, compliance. Validate these assumptions with the analyst; no actual client discovery yet.

| ID | Requirement | Acceptance | Owner |
| --- | --- | --- | --- |
| BR-01 | Show ownership and expected evidence for joiner and leaver tasks | Each seeded task shows an owner, status, required or optional status, timing guidance and an evidence example. | Analyst to review |
| BR-02 | Separate reported and verified | An owner can submit a reference. A simulated HR reviewer can return it with a reason or verify it. All required tasks need verified references before closure. Reopening clears the reference and returns a closed case to review. | Analyst to review |
| BR-03 | Track changes | Case activity shows time, transition, simulated actor and any recorded reason. Reload preserves valid state and reset restores the seed. | Analyst to review |
| BR-04 | Show workforce KPIs | Counts reconcile to synthetic roster | Analyst to review |
| BR-05 | Retrieve policy sources | Results show policy ID and excerpt; no generated legal advice | Analyst to review |

Non-functional: keyboard operability, understandable Swedish/English source passages, no personal data, no mandatory paid API. Add measurable acceptance criteria after review. Note stakeholder disagreements, assumptions and out-of-scope items.

Open decisions for the analyst include who can verify or reopen a task, what qualifies as an
accepted handoff, which exceptions block closure, and what due times or escalation rules should
apply. The demo references are simulated. Timing guidance is informational and payroll tasks
represent handoffs.
