# Process modelling — draft, analyst review pending

As-is hypothesis (not observed at a real company): HR sends tasks; departments report completion;
HR marks the case closed. To-be proposal: a report is reviewed against an evidence reference before
the task is verified, and the case closes only when every required task is verified.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="offboarding-process-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="offboarding-process-light.svg">
    <img width="100%" src="offboarding-process-light.svg" alt="As-is: HR requests offboarding; IT, payroll and operations report done; HR marks the case complete, so a report is taken as proof. To-be: start offboarding, assign required tasks, a department reports done, then check whether an evidence reference was reviewed. If not, the task stays open and evidence is requested; if so, the task is verified. When all required tasks are verified the demo workflow closes; otherwise the remaining tasks are assigned again. An animation runs one case through each: the as-is case closes straight through on reports; the to-be task is sent back once for evidence, then verified and closed.">
  </picture>
</p>

The diagram's master is [`offboarding-process.svg`](offboarding-process.svg); edit it, then run
`npm run render`.

Analyst: identify handoff pain points, owner/SLA, exception routes and assumptions; refine using draw.io, Word or Visio if preferred. Real verification is outside v0.1.
