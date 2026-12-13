# Architecture

## Today

Every diagram here is a hand-placed SVG master with a light and a dark palette;
`npm run render` writes the `-light` and `-dark` files the `<picture>` elements show, and
`npm run check` fails if they are stale, broken, or a declared colour pair misses WCAG AA. The
diagrams move: balls follow the arrows the work takes, and the evidence gate holds a task until it
has a reference. They stop for readers who ask for reduced motion
([brand guidelines](../../design/brand.md#motion)).

The site shows three of them, the system, the evidence gate and the offboarding process, with
clickable parts. `npm run render` also copies their light variants into `public/assets/diagrams/`,
which Next.js copies into the static export. `src/web/lib/diagrams.ts` holds each part's rectangle, in the
master's own coordinates, and what it means. Each part also has a button, so a keyboard or screen
reader reaches the same text, and the image regions are hidden from assistive technology.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="system-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="system-light.svg">
    <img width="100%" src="system-light.svg" alt="The Next.js build exports the React application and packages static files with CSP headers. In the browser, the UI uses pure domain rules, validated browser storage, the synthetic seed and the opt-in embedding adapter. The checks run on Node.js LTS.">
  </picture>
</p>

- **The domain rules** (`src/web/lib/domain.ts`) are pure functions with no network, UI or storage
  access: workflow status, task transitions with the evidence gate, restoring saved state, the
  metrics and keyword retrieval. Tests keep them at 100% line, branch and function coverage.
- **Boundary schemas** (`src/web/lib/schemas.ts`) validate the seed, saved progress, evidence and
  search input with Zod. Types are inferred; template matching remains a domain restoration rule.
- **The task machine** (`src/web/lib/task-machine.ts`) uses XState's pure snapshots for pending,
  reported and verified progress, with a guard on evidence. Resetting clears the reference when
  work is returned or reopened. Domain functions retain their immutable API, and workflow status
  is derived from required-task snapshots. There are no background actors or saved actor snapshots;
  browser storage and the simulated reviewer/owner controls are unchanged.
- **The UI** (`src/web/application.tsx`) renders five hash-routed views. The lifecycle workspace has a case
  queue, simulated owner and reviewer views, and case history. `workspace.ts` restores local state
  against synthetic templates. The user can reset it, and malformed saved state is discarded.
- **The embedding adapter** (`src/web/lib/ai.ts`) starts a worker only on opt-in.
  The build bundles the pinned Transformers.js package and serves its
  ONNX runtime locally. Its fixed remote path pins model files and tokenizer metadata to the same
  revision; see [measurements and limitations](../../product/plan.md#pr-7-transformersjs-bundled-and-measured-hur-002).
  Transformers.js's WASM cache is off so the CSP need not allow a `blob:` script.
- **Hosting** is planned as static; no public demo is deployed. The build packages the export
  with its response headers in `.vercel/output/`. The local server reads that artifact and
  enforces the document-specific policy.
  [ADR-009](../decisions/009-static-export-csp.md)
- **Local database mode** is opt-in. The same repository interface has a browser
  storage implementation and a local PostgreSQL implementation behind a Next.js endpoint.
  Commands execute against locked, versioned state and are recorded separately as append-only
  events. The browser worker can send synthetic policy vectors to pgvector for similarity search.
  This local mode has no authentication and does not use the static export's CSP packaging.
- Do not enter personal data: the prototype is for synthetic data only.

## Target

[ADR-004](../decisions/004-typescript-and-target-stack.md) sets the target, and
the [delivery plan](../../product/plan.md) the order. Solid chips show components in this
checkout; dashed chips show planned work.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="stack-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="stack-light.svg">
    <img width="100%" src="stack-light.svg" alt="TypeScript, Next.js and React build the static application. Domain rules, Zod, XState and the opt-in Transformers.js adapter are implemented. PostgreSQL and pgvector are available in local mode; Python research is planned.">
  </picture>
</p>

## How a workflow completes

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="evidence-gate-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="evidence-gate-light.svg">
    <img width="100%" src="evidence-gate-light.svg" alt="A task moves from pending to reported, and to verified only with an evidence reference of at most 120 characters; reopening returns it to pending and clears the reference. A workflow is complete only when every required task is verified; review while any is reported or verified; pending when nothing is reported; blocked with no required task. The reference is simulated, and saved state that does not match the seed is discarded. An animation follows one task: reported, held at the gate until it has a reference, verified, then reopened.">
  </picture>
</p>

## Extension seams

- **State.** Add authenticated roles before any real integration. Never rely on client-side
  controls for authorization; the local prototype's roles are simulated.
- **Contracts.** Zod validates browser boundaries and local server commands; version contracts
  and add authenticated event IDs and idempotency before any real integration.
- **Evidence.** Define the expected effect of each task, and bind a receipt to the task, the
  subject, a correlation ID and the attempt; a separate observer checks the effect. The simulated
  reference in the demo does not meet this future contract.
- **Agents.** IT, Payroll and Operations become local A2A agents whose replies only report a
  task; a person verifies ([ADR-008](../decisions/008-department-agents-a2a.md), planned).
- **AI.** Pin the model revision, licence and dependency hashes; compare multilingual retrieval on
  a held-out set; add abstention criteria and avoid confidence claims.
