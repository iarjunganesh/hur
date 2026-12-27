# Architecture

## Static and local modes

HuR's default build is a static React application. The optional local Next.js server uses
PostgreSQL and can run five simulated department agents and an A2A Case `Orchestrator` for
lifecycle work.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="system-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="system-light.svg">
    <img width="100%" src="system-light.svg" alt="The static export runs in the browser with local storage and an opt-in embedding worker. In local database mode, Next.js requests reports from five department agents (IT, Payroll, Operations, Security, Finance) and the Case Orchestrator over A2A and records outcomes in PostgreSQL. An optional briefing agent drafts AI text that changes no task. HR verifies the resulting evidence separately.">
  </picture>
</p>

| Mode | Entry point | Where work happens |
| --- | --- | --- |
| Static export | `npm run dev` | The browser applies workflow rules and stores synthetic case progress. The build packages document-specific CSP headers with the export. [ADR-009](../decisions/009-static-export-csp.md) |
| Local database | `npm run dev:database` | The Next.js server validates commands against versioned PostgreSQL state and records events. It uses pgvector for opt-in policy similarity search. |
| Local database with agents | `npm run dev:database -- --agents` | The same server coordinates five fixed-rule department agents (`IT`, `Payroll`, `Operations`, `Security`, `Finance`) and an A2A Case `Orchestrator` over loopback. [ADR-008](../decisions/008-department-agents-a2a.md), [ADR-011](../decisions/011-multi-department-agents-and-orchestrator.md) |
| Local agents with briefings | `npm run dev:database -- --agents --briefing=local` or `--briefing=nvidia` | One more loopback agent asks a Nemotron model, on the user's GPU or through NVIDIA's trial API, to draft a case briefing for the reviewer. [ADR-012](../decisions/012-case-briefing-nemotron.md) |

Both modes use a fictional seed, Zod boundary validation and XState task transitions. Keyword
search runs locally. The opt-in embedding worker uses a bundled runtime and fetches model files
and tokenizer metadata at one pinned revision. See the [retrieval observations](../../product/plan.md#pr-7-transformersjs-bundled-and-measured-hur-002).
Local roles are simulated. The [claim matrix](../../product/claims.md) records the limits of testing.

## Local A2A flow

1. The simulated reviewer requests a report on an eligible department task, or runs the Case
   `Orchestrator` to dispatch eligible unblocked department tasks concurrently. The Next.js server
   validates each target agent's card and loopback endpoint (`IT`, `Payroll`, `Operations`,
   `Security`, `Finance`, plus `Orchestrator`). `HR`, `Line manager`, `Employee`, and
   `External provider` tasks remain human-owned.
2. HuR sends an A2A 1.0 JSON-RPC request to the agent or orchestrator. Fixed-rule processes
   return synthetic receipts with the case, task and attempt identifiers without a language model.
3. HuR checks each receipt and rejects duplicates. A valid reply moves the task to **reported**.
   A malformed reply or timeout leaves task progress unchanged. PostgreSQL records the outcome
   in the same transaction as any task update.
4. HR reviews and verifies each reference using a separate workspace action. Returning or reopening
   clears active verification while preserving prior references in case activity and evidence
   packets; the case closes only after HR verifies every required task.

With briefings enabled, the reviewer can also request an AI draft. The server sends the briefing agent
task facts without names, checks the citations in the reply and shows the current task statuses beside
it. The draft changes no task, is not evidence and is not stored.

The [local setup](../../../CONTRIBUTING.md#optional-local-database-mode) includes the integration
test. It checks HuR's own agents. Interoperability with other A2A systems remains untested.

## Evidence gate

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="evidence-gate-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="evidence-gate-light.svg">
    <img width="100%" src="evidence-gate-light.svg" alt="A simulated owner or agent reports a task. HR verifies it with an evidence reference. A case closes only after every required task is verified. Returning or reopening clears active verification while preserving prior references in activity and evidence packets.">
  </picture>
</p>

The [offboarding diagram](../../lifecycle/diagrams/offboarding-process.svg) shows the business workflow. The
[stack decision](../decisions/004-typescript-and-target-stack.md) and [delivery plan](../../product/plan.md)
track technology choices and future work.

Edit the SVG masters and run `npm run render` to regenerate the theme variants and browser assets.
The app's clickable regions are defined in [diagrams.ts](../../../src/web/lib/diagrams.ts).
Update their rectangles when a diagram's layout changes.
