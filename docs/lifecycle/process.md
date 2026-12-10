# Process modelling — draft, analyst review pending

As-is hypothesis (not observed at a real company): HR sends tasks; departments report completion;
HR marks the case closed. To-be proposal: a report is reviewed against an evidence reference before
the task is verified, and the case closes only when every required task is verified.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="diagrams/offboarding-process-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="diagrams/offboarding-process-light.svg">
    <img width="100%" src="diagrams/offboarding-process-light.svg" alt="As-is: HR requests offboarding; IT, payroll and operations report done; HR marks the case complete, so a report is taken as proof. To-be: start offboarding, assign required tasks, a department reports done, then check whether an evidence reference was reviewed. If not, the task stays open and evidence is requested; if so, the task is verified. When all required tasks are verified the demo workflow closes; otherwise the remaining tasks are assigned again. An animation runs one case through each: the as-is case closes straight through on reports; the to-be task is sent back once for evidence, then verified and closed.">
  </picture>
</p>

The diagram's master is [`offboarding-process.svg`](diagrams/offboarding-process.svg); edit it, then run
`npm run render`.

## Workflow assumptions for review

| Window | Joiner W01 | Leaver W02 |
| --- | --- | --- |
| Before start or departure | HR confirms the start and notifies the teams. IT and Operations prepare approved access and equipment. | HR confirms the last day and access cutoff. The manager assigns receiving owners for open work. |
| First or last working day | IT confirms role-appropriate access and Operations confirms equipment readiness. | IT confirms revocation against the scoped systems. Operations reconciles equipment and badges against a receipt. |
| Follow-through | Payroll acknowledges setup by the agreed cutoff. The manager records first-week induction. A first-month check-in is optional for closure. | Payroll acknowledges the final handoff. A receiving owner acknowledges the manager's transfer. The exit interview is optional for closure. |

The timing windows are fictional company choices for discussion. The demo shows task ownership,
timing guidance and the expected evidence type. It supports human review with simulated references.

- If an account is reported ready and a required application is missing, keep access in review
  and ask IT to correct the approved access checklist.
- If an asset is in transit or a receiving owner has yet to acknowledge a handover, leave the
  applicable required task unverified.
- If evidence is later disputed, reopen the task. Reopening clears the reference and returns a
  completed case to review. The analyst can propose who authorizes reopening or escalation.

Drafting references covered role induction, workplace safety orientation, handoff of
responsibilities and property, and timing against joiner and leaver events.
[CIPD employee induction](https://www.cipd.org/en/knowledge/guides/employee-induction/) ·
[Acas induction checklist](https://www.acas.org.uk/template-checklist-for-induction-of-new-staff) ·
[Arbetsmiljöverket introduction checklist](https://www.av.se/globalassets/filer/arbetsmiljoarbete-och-inspektioner/systematiskt-arbetsmiljoarbete-exempel-startpaket-handbok-06-1-kunskaper-checklista-introduktion.pdf) ·
[SHRM India offboarding toolkit](https://www.shrm.org/in/topics-tools/tools/toolkits/employee-offboarding---exit-toolkit) ·
[Microsoft Entra workflow timing](https://learn.microsoft.com/entra/id-governance/lifecycle-workflow-execution-conditions)
