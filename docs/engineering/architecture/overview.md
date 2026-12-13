# Architecture

## Static and local modes

HuR's default build is a static React application. The optional local Next.js server uses
PostgreSQL and can run three simulated department agents for lifecycle work.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="system-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="system-light.svg">
    <img width="100%" src="system-light.svg" alt="The static export runs in the browser with local storage and an opt-in embedding worker. In local database mode, Next.js requests reports from IT, Payroll or Operations over A2A and records outcomes in PostgreSQL. HR verifies the resulting evidence separately.">
  </picture>
</p>

| Mode | Entry point | Where work happens |
| --- | --- | --- |
| Static export | `npm run dev` | The browser applies workflow rules and stores synthetic case progress. The build packages document-specific CSP headers with the export. [ADR-009](../decisions/009-static-export-csp.md) |
| Local database | `npm run dev:database` | The Next.js server validates commands against versioned PostgreSQL state and records events. It uses pgvector for opt-in policy similarity search. |
| Local database with agents | `npm run dev:database -- --agents` | The same server coordinates separate fixed-rule IT, Payroll and Operations processes over loopback. [ADR-008](../decisions/008-department-agents-a2a.md) |

Both modes use a fictional seed, Zod boundary validation and XState task transitions. Keyword
search runs locally. The opt-in embedding worker uses a bundled runtime and fetches model files
and tokenizer metadata at one pinned revision. See the [retrieval observations](../../product/plan.md#pr-7-transformersjs-bundled-and-measured-hur-002).
Local roles are simulated. The [claim matrix](../../product/claims.md) records the limits of testing.

## Local A2A flow

1. The simulated reviewer requests a report on an eligible department task. The Next.js server
   identifies the owner and validates that agent's card and loopback endpoint.
2. HuR sends an A2A 1.0 JSON-RPC request to that agent. The fixed-rule process returns a synthetic
   receipt with the case, task and attempt identifiers. The report path uses no language model.
3. HuR checks the receipt and rejects duplicates. A valid reply moves the task to **reported**.
   A malformed reply or timeout leaves task progress as it was. PostgreSQL records the outcome
   in the same transaction as any task update.
4. HR reviews and verifies the reference using a separate workspace action. The case closes
   only after HR has verified every required task.

The [local setup](../../../CONTRIBUTING.md#optional-local-database-mode) includes the integration
test. It checks HuR's own agents. Interoperability with other A2A systems remains untested.

## Evidence gate

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="evidence-gate-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="evidence-gate-light.svg">
    <img width="100%" src="evidence-gate-light.svg" alt="A simulated owner or agent reports a task. HR verifies it with an evidence reference. A case closes only after every required task is verified. Returning or reopening a task clears its reference.">
  </picture>
</p>

The [offboarding process](../../lifecycle/process.md) shows the business workflow. The
[stack decision](../decisions/004-typescript-and-target-stack.md) and [delivery plan](../../product/plan.md)
track technology choices and future work.

Edit the SVG masters and run `npm run render` to regenerate the theme variants and browser assets.
The app's clickable regions are defined in [diagrams.ts](../../../src/web/lib/diagrams.ts).
Update their rectangles when a diagram's layout changes.
