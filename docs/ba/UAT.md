# UAT — to be executed by the analyst

These are planned scenarios, not actual analyst results.

Run the cases in order. Before UAT-01, open **Lifecycle & assurance**, choose **Reset synthetic
workspace** and confirm: the browser keeps the demo's state from earlier visits, which could change
W02's starting point.

| ID | Requirement | Steps | Expected | Actual / result |
| --- | --- | --- | --- | --- |
| UAT-01 | BR-02 | Open **Lifecycle & assurance**. In W02 (Offboarding · Simon Nilsson), find the IT task "Revoke account access" | The task is reported, with no evidence reference; the workflow shows review, not complete | NOT RUN |
| UAT-02 | BR-02 | On that task choose **Verify demo evidence**, leave the reference empty and choose OK; try again with only spaces | "Evidence reference required"; the task stays reported | NOT RUN |
| UAT-03 | BR-02 | Verify the IT task with a fictional reference such as DEMO-IT-007. On "Confirm asset return" choose **Report done**, then **Verify demo evidence** with DEMO-OPS-003 | The workflow stays review until the last required task is verified, then shows complete; the local event history lists each change | NOT RUN |
| UAT-04 | BR-04 | Open **Overview**; count the roster rows and add up the headcount by team | Eight rows; the team totals, and active plus joining plus leaving, each come to eight; verified workflows 1 / 2, W02 being complete since UAT-03 | NOT RUN |
| UAT-05 | BR-05 | Open **Policy retrieval**; with the keyword baseline, search "annual leave", then "semester" | P01-EN, then P01-SV | NOT RUN |
| UAT-06 | BR-03 | Open **Lifecycle & assurance** again and reload the page; then choose **Reset synthetic workspace** and confirm | W02 is still complete after the reload, and back to review after the reset | NOT RUN |

Record date, browser, test evidence, actual outcome and defects. Do not record personal data. The analyst adds their own scenarios and signs off only on executed cases.

The steps were checked against the demo on 2026-12-07 so that each can be carried out as written,
in order, from a browser that had used the demo before; UAT-01 used to ask for a report the seed
already holds. That check is not a UAT result.
