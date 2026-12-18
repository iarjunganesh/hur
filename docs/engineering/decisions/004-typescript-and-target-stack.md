# ADR-004: TypeScript now, and the target stack one pull request at a time

**Status:** Accepted 2026-12-06. Updated 2026-12-13 for [#19](https://github.com/iarjunganesh/hur/pull/19) and 2026-12-17 for [ADR-010](010-composable-playbooks-and-handoffs.md) and [ADR-011](011-multi-department-agents-and-orchestrator.md).
**Supersedes in part:** [ADR-001](001-runtime.md) (the language and the build).

## Decision

**Current implementation.** Application, scripts and tests use TypeScript.

- Routes live in `src/app/` and the browser views in `src/web/`. `npm run build` exports static
  files and packages their CSP headers. [ADR-009](009-static-export-csp.md)
- The scripts and tests are `.ts` files that Node.js runs directly by stripping the types
  (no flag since 22.18; HuR requires 26). `tsc -p tsconfig.json` type checks everything with
  no output (`npm run typecheck`).
- Zod schemas in `src/web/lib/schemas.ts` validate seed data, saved progress, evidence references
  and policy-search input. Domain types are inferred from them. Restoration still checks progress
  against the seed; optional malformed history and notes are discarded as before. Zod runs with
  `jitless: true` so its JIT capability probe does not attempt eval under the unchanged strict CSP.
- XState 5.33.5 models each task through pure snapshots, with an evidence guard and clearing on
  return or reopening. The domain API remains immutable and derives workflow status from required
  task snapshots. Existing workspace permissions and browser-storage shapes stay unchanged.
  `@xstate/graph` 3.0.4 generates simple paths from each task state; tests also cover self-transitions
  and rejected verification. Domain and machine rules are both checked for full coverage.
- The configuration is strict (`strict`, `noUncheckedIndexedAccess`), and `erasableSyntaxOnly`
  keeps every file runnable by type stripping: no enums, namespaces or parameter properties.
- TypeScript supports direct Node.js execution for the scripts and domain tests.
  Exact-pinned Transformers.js is bundled and opt-in model inference
  runs in a worker that downloads model files from Hugging Face.

**Target.** HuR grows into this stack, each layer in its own pull request with its own tests and
documentation in the [delivery plan](../../product/plan.md). **Every layer enters at its latest stable
release, pinned exactly**, read again from the registry when its pull request is written; the
versions below are the latest stable ones on 2026-12-06.

On 2026-12-10 the maintainer approved building the focused local platform with provisional
workflow rules ahead of the analyst workshop. That workspace used the static TypeScript build
and browser storage. The Next.js and React migration followed as a separate slice under ADR-009.

On 2026-12-10 the maintainer also added department agents over A2A to the target, local first
and without big-cloud services ([ADR-008](008-department-agents-a2a.md)).

| Layer | Technology | Latest stable on 2026-12-06 | Status |
| --- | --- | --- | --- |
| HuR application | Next.js · React · TypeScript | Next.js 16.5.0, React 19.3.1, TypeScript 7.0.2 | Static export merged in [#16](https://github.com/iarjunganesh/hur/pull/16); refreshed to Next.js 16.5.2 in [#27](https://github.com/iarjunganesh/hur/pull/27) |
| Business logic | TypeScript · Zod · XState | Zod 4.6.7, XState 5.33.4 | Zod merged in [#17](https://github.com/iarjunganesh/hur/pull/17); XState 5.33.5 task machines merged in [#18](https://github.com/iarjunganesh/hur/pull/18) |
| AI inference | Transformers.js · Hugging Face | Transformers.js 4.3.2 | Worker and Chromium smoke observations merged in [#19](https://github.com/iarjunganesh/hur/pull/19) |
| Persistence | PostgreSQL · pgvector | PostgreSQL 19.0, pgvector 1.0.0 | Local mode merged in [#20](https://github.com/iarjunganesh/hur/pull/20); static export keeps browser storage |
| AI research and evaluation | Python · PyTorch · Hugging Face | Chosen in PR 9 | [Local retrieval evaluation](../../../research/README.md) targeting Python 3.15 (`requires-python >=3.13`), CPU PyTorch 2.15.0 and Transformers 5.27.1 |
| Department agents | A2A 1.0 · `@a2a-js/sdk` | Added on 2026-12-10 | SDK 1.3.0, merged in [GitHub #23](https://github.com/iarjunganesh/hur/pull/23) ([ADR-008](008-department-agents-a2a.md)); local expansion to 5 departments + Orchestrator verified under [ADR-011](011-multi-department-agents-and-orchestrator.md) |
| Browser tests | Playwright · axe | Playwright 1.65.2, axe 4.14.1 | Merged in [#13](https://github.com/iarjunganesh/hur/pull/13) (HUR-003) |

## Context

The scaffold was `.mjs` only because the environment it was generated in could not install npm
packages (ADR-001). That constraint is gone, and the maintainer asked for TypeScript and for the
stack above. Moving everything at once would mix a language change, a framework migration, a
state-machine rewrite and a database into one unreviewable change.

## Consequences

- Node.js 26, the current LTS line, is the floor (`engines`, CI, `@types/node` 26). Type
  stripping itself needs only 22.18; the maintainer chose the latest LTS for local runs and CI.
  Vercel's hosted build image warned that it did not accept the Node.js 26 engine range; the
  deployed static artifact was built locally.
- `npm ci` is a setup step locally and in CI. Git-based deployment remains undecided.
- The domain rules keep 100% line, branch and function coverage through the change: the same
  tests, now in TypeScript.
- PostgreSQL can run locally in a container; any hosted database is a
  recurring cost or an account and needs the maintainer's approval first (AGENTS.md).
- Each planned layer is described as planned in README, `docs/` and
  [`docs/product/claims.md`](../../product/claims.md) until it ships.
