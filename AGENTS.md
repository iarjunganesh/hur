# HuR — shared instructions for coding agents

Applies to Codex, Claude Code, GitHub Copilot and human maintainers. This file is the canonical instruction set. Project identity: HuR (H∪R), engineering codename 0x4852. English docs; Swedish and English fictional policies. User owns decisions.

## Start every session
1. Read `HANDOFF.md`, `docs/PRODUCT.md`, `docs/BACKLOG.md` and relevant ADRs. Inspect `git status --short --branch`, `git log -5 --oneline` and current diff. Never assume a previous agent's changes were committed.
2. If a local session is active, coordinate with the human; do not overwrite another agent's work. Run `npm run session:status`. Start a session with `npm run session:start -- --agent codex --task HUR-001` (replace agent/task). For read-only questions do not acquire a session.
3. Choose one task; state scope and acceptance criteria. For a different task or architecture, update backlog/ADR explicitly. No unrelated refactor.

## Engineering contract
- Preserve the canonical HuR brand assets and tokens in `public/assets/brand/`. Read `docs/brand/GUIDELINES.md` before modifying identity, and record brand changes in the handoff.
- Node 22+, ESM, dependency-free first slice. `npm run check` and `npm run eval`. Read architecture before adding services; prefer portable domain functions, small diffs and tests.
- Keep free-tier/no paid API default; ask human before new recurring costs, accounts, publishing, remote pushes, migrations or paid infrastructure.
- Only synthetic HR data. No secrets, real CVs, employee details, permit records or personal identifiers in repository, tests, sessions or HF uploads.
- No automated candidate rejection, ranking, employee surveillance or consequential decisions. Human review is necessary but not a compliance guarantee.
- A reported task is not verified. Do not mark workflows complete until every required task has evidence. Demo evidence is simulated, not independently verified. Fail closed on missing/malformed evidence; do not describe the browser history as tamper-proof.
- Keep model use opt-in; label retrieval vs generation, and model scores vs confidence. No fabricated benchmark results, no production security/compliance claims. Record licenses, revisions and observed limitations before model publication.
- BA documents are templates until the analyst reviews/contributes; attribute honestly. Avoid claiming employment or client experience from portfolio work.
- Preserve user edits. No destructive git commands, force push, remote modifications, or automatic commits without authorization. Do not overwrite credentials.

## End every session (including incomplete work)
1. Run relevant checks and record exact outcomes, including failures/not run. Inspect `git diff` and changed files.
2. Update `HANDOFF.md` with current state, actual evidence, open blockers and one concrete next step. Update `docs/BACKLOG.md` and decisions if applicable.
3. Run `npm run session:end -- --summary "what changed" --checks "commands and outcomes" --next "next task"`. It writes a durable per-session Markdown record and releases the local lock. Commit the handoff and session record with changes when the human approves. For another checkout, synchronize via reviewed Git commits.
4. If interrupted, the next agent must reconcile filesystem + git with the handoff. Session locks are local, not distributed; never run multiple writers on the same checkout. Do not put secret data or model chat logs into the handoff.
