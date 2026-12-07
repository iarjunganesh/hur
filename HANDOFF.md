# HuR — active cross-agent handoff

Last update: 2026-12-05 | baseline scaffold + brand kit | status: ready for local iteration

## Current objective
HUR-001: run the first demo locally, review it with the analyst, and record a genuine offboarding UAT case. Keep the portfolio scope small and free. This is a developer scaffold, not a released product.

## Implemented
- Synthetic workforce overview, onboarding and offboarding task transitions, evidence-gated status, local event history, browser persistence/reset.
- English/Swedish fictional policy library, deterministic lexical retrieval and opt-in Hugging Face browser embedding adapter.
- BA and engineering portfolio views; starter BA documents, evaluation data, Node tests, CI and Vercel static configuration.
- Shared agent instructions and session CLI. No real data, credentials, external account actions, or commercial operations.

- Brand kit: editable vector wordmarks, monochrome and dark/light lockups, PNG/ICO icons, social preview, tokens and guidelines. Header and metadata integrated.

## Verification
See `docs/sessions/2026-12-05-brand-kit.md` and `docs/sessions/2026-12-05-scaffold.md` for checks actually run. Model inference and interactive browser E2E are not verified unless later documented. No external deployment or HF upload has occurred.

## Decisions and constraints
- ADR-001: dependency-free ESM first slice because package installation was unavailable; Next.js/TS, Postgres and authenticated server workflows are future migration options, not present features.
- ADR-002: evidence reference is simulated; do not represent it as independent proof.
- No paid infrastructure. No PII. No automated hiring decisions. No claim of legal compliance.
- BA contribution not yet performed; templates are labelled and should not be claimed on a CV until completed.

## Next concrete action
Run `npm run dev`, open http://localhost:3000, then walk through W02 with the analyst. Record UAT results in docs/ba/UAT.md and revise the requirements based on her feedback. After that, verify actual HF model load in browser on a synthetic query. See HUR-002 and HUR-003.

## Blockers / open questions
- Need human confirmation of repository creation, public attribution, license and trademark choice.
- Browser model download needs internet; benchmark currently only lexical baseline. Model license/revision and CDN integrity need review before production.
- No auth, database, server-side audit, live connectors or recruiter decision workflow.

## Resume prompt (any coding agent)
Read AGENTS.md, HANDOFF.md and docs/BACKLOG.md. Inspect git status and diffs. Continue the next task only. Run checks, update HANDOFF.md and save a session entry before stopping.
