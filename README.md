# HuR (H∪R) — Project 0x4852

![HuR wordmark](public/assets/brand/logo-light.svg)

**Technology as a resource for humans.** An open-source-intended workforce intelligence and responsible HR automation portfolio. Working name, license and commercial rights pending owner approval. All data fictional.

## Run locally (Windows / macOS / Linux)

Node.js 22+ is required. No package install, API key, account or subscription needed for baseline.

```sh
npm run check
npm run eval
npm run dev
```

Open http://localhost:3000. Use the sidebar. Workflow state persists in the current browser; reset on lifecycle page. Policy retrieval defaults to offline keyword matching after local assets load. Optional HF embeddings download external assets and run in-browser; not validated in this scaffold environment. First download may be substantial. No actual recruitment automation or generated answers.

## Features and boundaries
- Workforce analytics and synthetic employee roster.
- Onboarding/offboarding workflows: reported vs verified, simulated evidence, local event history.
- English/Swedish source retrieval: keyword baseline, optional Transformers.js multilingual-e5-small adapter.
- Separate BA and engineering views; editable BA starter docs in `docs/ba`.
- No authenticated API, production database, real connectors, production security or independent verification. Next.js/TypeScript/Postgres deferred; see ADR-001.

## Brand assets

Editable path-based SVG logos, lockups, PNGs, favicon, social preview and design tokens are in `public/assets/brand/`. Read `docs/brand/GUIDELINES.md` before changing visual identity. The header, favicon and social metadata are wired into the demo. Upload the social card to GitHub only after approval.

## Shared AI-agent sessions

Read AGENTS.md and HANDOFF.md first. Codex reads AGENTS.md; Claude Code uses CLAUDE.md imports; Copilot uses .github/copilot-instructions.md. The durable state is tracked Markdown + Git, not vendor chat histories.

```sh
npm run session:status
npm run session:start -- --agent codex --task HUR-001
# Do the task, run checks, update HANDOFF.md and backlog.
npm run session:end -- --summary "Reviewed workflow" --checks "npm run check passed" --next "HUR-002"
```

For Claude use `--agent claude`, for Copilot `--agent copilot`. One writer per checkout. Lock is local, not distributed. Review and commit changed code, handoff and session record before switching machines/branches. Manual journal available when shell unavailable. See docs/sessions/README.md. Never record private chat transcripts or secrets.

## Layout

```
public/                  browser app and synthetic data
  lib/                   domain and AI adapter
scripts/                 server, checks, eval, session CLI
tests/                   Node unit tests
docs/ba/                 BA templates and contribution record
docs/architecture/       architecture and migration seams
docs/decisions/          ADRs
docs/sessions/           durable per-agent journals
huggingface/             dataset and Space publishing plans
.github/                 CI, Copilot instructions, resume prompt
AGENTS.md                canonical agent rules
CLAUDE.md                Claude bridge
HANDOFF.md               current state and next task
```

## Deployment (not yet done)

Create repository under your own GitHub account. Commit after review. Import in Vercel, use Other/static framework, output directory `public` (vercel.json included), add `hur.arjunganesh.dev` and follow DNS instructions. Verify host plan allows personal non-commercial use and limits before deployment. For HF Static Space see huggingface/space/README.md. No paid inference or hosted database required for this slice.

## License and attribution

No open-source license has been assigned by the scaffold. Before making public, choose an appropriate license (e.g. Apache-2.0 after reviewing dependencies/model licenses), confirm contributor permissions and name availability. No commercial use rights implied by the scaffold. Do not claim analyst work until genuinely completed. See SECURITY.md and docs/ba/CONTRIBUTIONS.md.

## Reference documentation
- Codex: https://developers.openai.com/codex/guides/agents-md/
- Claude Code: https://code.claude.com/docs/en/memory
- Copilot: https://docs.github.com/en/copilot/concepts/prompting-and-context/custom-instructions
- Transformers.js: https://huggingface.co/docs/transformers.js/en/pipelines
