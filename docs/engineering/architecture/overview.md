# Architecture

## Today: a static TypeScript site

Every diagram here is a hand-placed SVG master with a light and a dark palette;
`npm run render` writes the `-light` and `-dark` files the `<picture>` elements show, and
`npm run check` fails if they are stale, broken, or a declared colour pair misses WCAG AA. The
diagrams move: balls follow the arrows the work takes, and the evidence gate holds a task until it
has a reference. They stop for readers who ask for reduced motion
([brand guidelines](../../design/brand.md#motion)).

The site shows three of them, the system, the evidence gate and the offboarding process, with
clickable parts. `npm run render` also copies their light variants into `public/assets/diagrams/`,
because only `public/` is deployed. `src/web/lib/diagrams.ts` holds each part's rectangle, in the
master's own coordinates, and what it means. Each part also has a button, so a keyboard or screen
reader reaches the same text, and the image regions are hidden from assistive technology.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="system-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="system-light.svg">
    <img width="100%" src="system-light.svg" alt="How the site runs today. Build: npm run build compiles src/web TypeScript into public/app.js and public/lib, and Vercel runs it on deploy. In the browser, the UI uses the pure domain rules, localStorage with simulated state validated on load, the synthetic seed, and the opt-in embedding adapter, which downloads Transformers.js at an exact version from jsDelivr and model files at a pinned revision from Hugging Face. The checks run on the current Node.js LTS.">
  </picture>
</p>

- **The domain rules** (`src/web/lib/domain.ts`) are pure functions with no network, UI or storage
  access: workflow status, task transitions with the evidence gate, restoring saved state, the
  metrics and keyword retrieval. Tests keep them at 100% line, branch and function coverage.
- **The UI** (`src/web/app.ts`) renders five hash-routed views. The lifecycle workspace adds a case
  queue, simulated owner and reviewer views, and case history. `workspace.ts` restores local state
  against synthetic templates. The user can reset it, and malformed saved state is discarded.
- **The embedding adapter** (`src/web/lib/ai.ts`) is opt-in. It dynamically imports a pinned
  Transformers.js version and a pinned model revision. A dynamic import cannot carry Subresource
  Integrity. The [delivery plan](../../product/plan.md) calls for bundling it in PR 7.
  It turns off Transformers.js's WASM cache, which would otherwise re-serve the ONNX Runtime
  factory from a `blob:` URL that the CSP refuses.
- **Hosting** is static. `vercel.json` declares the security headers, and the local server
  (`scripts/server.ts`) sends the same ones, so a local run meets the same CSP. Nothing runs on a
  server, and no API key exists.
- Do not enter personal data: the site is a public sandbox.

## Target

[ADR-004](../decisions/004-typescript-and-target-stack.md) sets the target, and
the [delivery plan](../../product/plan.md) the order. Solid chips show current components.
Dashed chips show planned work.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="stack-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="stack-light.svg">
    <img width="100%" src="stack-light.svg" alt="Technology boundaries. HuR application: TypeScript built, Next.js and React planned. Business logic: TypeScript domain rules built, Zod and XState planned. AI inference: Transformers.js and Hugging Face built as an opt-in adapter. Persistence: PostgreSQL and pgvector planned. AI research and evaluation: Python, PyTorch and Hugging Face planned.">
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

- **State.** Put browser state behind a repository interface, then add an authenticated server
  API with PostgreSQL transactions. Never rely on client-side controls for authorization.
- **Contracts.** Zod schemas version the domain contracts; behaviour tests stay. Add server-side
  validation, event IDs and idempotency before any real integration.
- **Evidence.** Define the expected effect of each task, and bind a receipt to the task, the
  subject, a correlation ID and the attempt; a separate observer checks the effect. The simulated
  reference in the demo does not meet this future contract.
- **Agents.** IT, Payroll and Operations become local A2A agents whose replies only report a
  task; a person verifies ([ADR-008](../decisions/008-department-agents-a2a.md), planned).
- **AI.** Pin the model revision, licence and dependency hashes; compare multilingual retrieval on
  a held-out set; add abstention criteria and avoid confidence claims.
