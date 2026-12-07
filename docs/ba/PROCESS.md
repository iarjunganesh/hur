# Process modelling — draft, analyst review pending

As-is hypothesis (not observed at a real company): HR sends tasks; departments report completion; HR marks case closed.

```mermaid
flowchart LR
 A[HR requests offboarding] --> B[IT, payroll, operations report]
 B --> C[HR marks complete]
```

To-be proposal:
```mermaid
flowchart TD
 A[Start offboarding] --> B[Assign required tasks]
 B --> C[Department reports done]
 C --> D{Evidence reference reviewed?}
 D -- No --> E[Remain open / request evidence]
 E --> D
 D -- Yes --> F[Verify task]
 F --> G{All required tasks verified?}
 G -- No --> B
 G -- Yes --> H[Close demo workflow]
```

Analyst: identify handoff pain points, owner/SLA, exception routes and assumptions; refine using draw.io, Word or Visio if preferred. Real verification is outside v0.1.
