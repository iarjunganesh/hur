# ADR-004: TypeScript now, and the target stack one pull request at a time

**Status:** Accepted 2026-12-06. The TypeScript part is built; the target stack is **planned**.
**Supersedes in part:** [ADR-001](001-runtime.md) (the language and the build).

## Decision

**Now.** All code is TypeScript:

- The browser code is in `src/web/` and `tsc -p tsconfig.web.json` compiles it into `public/`
  (`npm run build`). The output is ignored by Git; Vercel runs the build on deploy.
- The scripts and tests are `.ts` files that Node.js runs directly by stripping the types
  (no flag since 22.18; HuR requires 26). `tsc -p tsconfig.json` type checks everything with
  no output (`npm run typecheck`).
- The configuration is strict (`strict`, `noUncheckedIndexedAccess`), and `erasableSyntaxOnly`
  keeps every file runnable by type stripping: no enums, namespaces or parameter properties.
- Imports carry their `.ts` extension; the browser build rewrites them to `.js`.
- The direct packages are exact-pinned development dependencies. TypeScript and the Node.js
  types support the build, and Playwright and axe support the browser suite. The site ships
  no npm code; the opt-in model adapter imports
  Transformers.js 4.3.2 from the jsDelivr CDN at that exact version.

**Target.** HuR grows into this stack, each layer in its own pull request with its own tests and
documentation in the [delivery plan](../../product/plan.md). **Every layer enters at its latest stable
release, pinned exactly**, read again from the registry when its pull request is written; the
versions below are the latest stable ones on 2026-12-06.

On 2026-12-10 the maintainer approved building the focused local platform with provisional
workflow rules ahead of the analyst workshop. The workspace uses the current static
TypeScript build and browser storage. The Next.js and React migration follows as a separate
slice. This keeps the current CSP available for verifying the new workflow.

On 2026-12-10 the maintainer also added department agents over A2A to the target, local first
and without big-cloud services ([ADR-008](008-department-agents-a2a.md)).

| Layer | Technology | Latest stable on 2026-12-06 | Status |
| --- | --- | --- | --- |
| HuR application | Next.js · React · TypeScript | Next.js 16.5.0, React 19.3.1, TypeScript 7.0.2 | TypeScript built; Next.js and React planned |
| Business logic | TypeScript · Zod · XState | Zod 4.6.7, XState 5.33.4 | TypeScript built; Zod schemas and XState machines planned |
| AI inference | Transformers.js · Hugging Face | Transformers.js 4.3.2 | Built as an opt-in browser adapter; one Swedish query observed in Edge 158 |
| Persistence | PostgreSQL · pgvector | Chosen when PR 8 is written | Planned; browser storage today |
| AI research and evaluation | Python · PyTorch · Hugging Face | Chosen when PR 9 is written | Planned; a five-case keyword smoke set today |
| Department agents | A2A · `@a2a-js/sdk` | Chosen when PR 11 is written | Planned ([ADR-008](008-department-agents-a2a.md), added 2026-12-10) |
| Browser tests | Playwright · axe | Playwright 1.65.2, axe 4.14.1 | Implemented locally in PR 3 (HUR-003) |

## Context

The scaffold was `.mjs` only because the environment it was generated in could not install npm
packages (ADR-001). That constraint is gone, and the maintainer asked for TypeScript and for the
stack above. Moving everything at once would mix a language change, a framework migration, a
state-machine rewrite and a database into one unreviewable change.

## Consequences

- Node.js 26, the current LTS line, is the floor (`engines`, CI, `@types/node` 26). Type
  stripping itself needs only 22.18; the maintainer chose the latest LTS so local runs, CI and
  Vercel (whose default for new projects is 26) agree.
- `npm ci` is now a setup step locally, in CI and on Vercel.
- The domain rules keep 100% line, branch and function coverage through the change: the same
  tests, now in TypeScript.
- PostgreSQL needs hosting. Local development can use a container; any hosted database is a
  recurring cost or an account and needs the maintainer's approval first (AGENTS.md).
- Each planned layer is described as planned in README, `docs/` and
  [`docs/product/claims.md`](../../product/claims.md) until it ships.
