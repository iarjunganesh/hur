# Joiner and leaver UAT — analyst review

**Run completed on 2026-12-10.** The maintainer and analyst ran all seven cases together on the
pre-migration app. This records that run, not a new UAT run on the Next.js export.

## Setup

In **Lifecycle**, reset the synthetic workspace and select W02, then W01. Run cases in order.
Switch to **Task owner** and select the responsible team to submit a fictional `DEMO-` reference.
Switch to **HR reviewer** to verify, return or reopen a task. For seeded reports without a
reference, enter one in the review dialog. Roles and evidence are simulated.

## W02 — remote employee departure

HR and Payroll have confirmed their handoffs. IT reports revocation with one app unchecked.
Equipment is in transit, and the receiving owner has yet to acknowledge the handover.

| Case | Exercise and expected behaviour | Discussion | Run status |
| --- | --- | --- | --- |
| UAT-01 · BR-01, BR-02 | Try to verify **Revoke account access** with a blank reference. It should be rejected. Cancel, return it as **Evidence incomplete**, then submit `DEMO-IT-007` as IT and verify as HR. IT sees the return reason and W02 stays open after verification. | Which apps belong in scope? Who follows up? | Run completed |
| UAT-02 · BR-02 | Leave **Confirm asset return** open while the parcel is in transit. Assume both items then match the issued list. Submit `DEMO-OPS-003` as Operations and verify as HR. W02 stays open because the handover still awaits review. | Who handles a missing badge? | Run completed |
| UAT-03 · BR-02, BR-04 | Assume the recipient acknowledges the handover. Verify **Transfer work and ownership** with `DEMO-MGR-002` as HR. W02 closes with **Offer exit interview** open. **Workforce** shows 1 / 2 verified workflows. | What must block closure? How should a declined interview be recorded? | Run completed |
| UAT-04 · BR-02, BR-03, BR-04 | Reopen **Revoke account access** as **Evidence disputed**. W02 returns to **In progress**, clears the reference and logs verified → pending with the reason. Reload preserves the state. **Workforce** shows 0 / 2. | Who can reopen? Who needs to know? | Run completed |

## W01 — new starter with an access mismatch

The start and equipment are confirmed. A required app is missing. Payroll setup and induction
are pending.

| Case | Exercise and expected behaviour | Discussion | Run status |
| --- | --- | --- | --- |
| UAT-05 · BR-01, BR-02 | Leave **Provision account** awaiting review until the app is fixed. Then verify with `DEMO-IT-001`. As Payroll, submit `DEMO-PAY-001` for **Confirm payroll setup**, then verify as HR. W01 stays in progress. | Which access is essential on day one? Who approves a workaround? | Run completed |
| UAT-06 · BR-02, BR-04 | As Line manager, submit `DEMO-MGR-001` for **Complete role and workplace induction**. W01 stays in progress until HR verifies. Leave the first-month follow-up open. **Workforce** shows 1 / 2 with W02 reopened. | What should induction cover? Should a missed follow-up affect closure? | Run completed |
| UAT-07 · BR-03, BR-05 | Keyword search `offboarding` and `introduktion` in **Policies** and open P03-EN and P02-SV. Return to **Lifecycle** and reset. Both cases return to review and activity clears. | Can each team identify its responsibilities from the policies? | Run completed |
