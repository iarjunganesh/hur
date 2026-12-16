# AGENTS.md

Instructions for coding agents (Claude Code, Codex, GitHub Copilot) and for humans working on HuR.
This file is canonical: [`CLAUDE.md`](CLAUDE.md) and
[`.github/copilot-instructions.md`](.github/copilot-instructions.md) only point here, and
[`CONTRIBUTING.md`](CONTRIBUTING.md) is its short version. The user owns every decision.

Read [`HANDOFF.md`](HANDOFF.md) next for the current state and the next step, then
[`docs/product/overview.md`](docs/product/overview.md), [`docs/product/backlog.md`](docs/product/backlog.md) and the relevant
[decision records](docs/engineering/decisions/README.md).

## What HuR is

HuR (H∪R, engineering codename 0x4852) is a workforce-intelligence and responsible-HR-automation
portfolio: a static browser app with a synthetic workforce, evidence-gated onboarding and
offboarding workflows, and English/Swedish policy retrieval with a keyword baseline and an
opt-in in-browser embedding model. Next.js and React export the TypeScript prototype to static files.
Zod validates seed data, saved progress, evidence and search input, with schema-inferred types.
XState models task progress and evidence-gated transitions using pure snapshots.
The static export has no application server, accounts or database. The opt-in local
server mode uses PostgreSQL and pgvector; it has no authentication and is for synthetic data only.
The local server can start simulated department agents over A2A. The
[delivery plan](docs/product/plan.md) tracks the Python retrieval evaluation and other layers
in [ADR-004](docs/engineering/decisions/004-typescript-and-target-stack.md). HuR's direction is an evidence layer between
HR, IT and payroll systems, where AI gathers evidence and never decides about people
([ADR-007](docs/engineering/decisions/007-evidence-layer.md)); that layer is planned, not built.
English documentation; Swedish and English fictional policies.

## Rules that must not be broken

- **Synthetic data only.** No real CVs, employee or candidate details, permit records, personal
  identity numbers or other personal identifiers in the repository, tests, the handoff, issues or
  Hugging Face uploads. `scripts/check-site.ts` scans the deployable files for these shapes;
  the scan reduces risk and proves nothing. Every person is fictional. Names come only from the
  Statistics Sweden list, drawn at random by `scripts/lib/names.ts`, never typed in or chosen
  ([ADR-006](docs/engineering/decisions/006-realistic-names.md)), and no column records origin.
- **No consequential automation.** No automated candidate rejection, ranking, employee
  surveillance or consequential decisions. Human review is necessary but not a compliance
  guarantee.
- **Reported is not verified.** A workflow completes only when every required task is verified
  with an evidence reference. Fail closed on missing or malformed evidence or saved state. Demo
  evidence is simulated, not independently verified; never describe the browser history as
  tamper-proof.
- **Honest model claims.** Model use stays opt-in. Label retrieval versus generation, and model
  scores versus confidence. No fabricated benchmark results and no production security or
  compliance claims. Record licences, revisions and observed limitations before any model
  publication. [`docs/product/claims.md`](docs/product/claims.md) bounds every public claim.
- **Honest attribution.** BA documents are templates until the analyst reviews or contributes to
  them; attribute honestly and never claim employment or client experience from portfolio work.
- **No AI attribution.** Commits, pull request descriptions and review replies credit no AI
  assistant: no `Co-authored-by` trailer naming one and no "Generated with" footer.
  `.claude/settings.json` turns Claude Code's default off; the Attribution workflow fails a pull
  request that carries one.
- **Docs match the code.** README, `docs/`, `docs/product/claims.md` and the brand guidelines describe
  what the code does today; planned work is labelled as planned. Update them in the same change.
- **Free by default.** No paid API, recurring cost, account, migration or paid infrastructure
  without the maintainer's approval in the current session.
- **Nothing reaches GitHub without a go-ahead.** Pushing, opening or merging pull requests,
  tagging, releasing, publishing (Vercel, Hugging Face) and changing repository settings each need
  the maintainer's explicit OK in the current session.
- **Preserve work.** Preserve user edits and other agents' work. No destructive Git commands,
  force pushes, history rewrites or commits without authorization. Never overwrite credentials.

## Secrets

- Never print, log or commit `.env` files, API keys, tokens or connection strings. HuR needs none.
- If a secret leaks anywhere (terminal output, a commit, a log), say so immediately and name what
  must be rotated.

## Start every session

1. Read `HANDOFF.md` and run its start-of-session check. Never assume a previous agent's changes
   were committed.
2. If another session is active, coordinate with the human; never overwrite another agent's work.
   Run `npm run session:status`. Read-only questions need no session.
3. Choose one task, in the order the handoff's start-of-session check gives, then run
   `npm run session:start -- --agent claude --task HUR-001` (your agent label and that task).
   State its scope and acceptance criteria. A different task or architecture needs an explicit
   backlog or decision-record update. No unrelated refactors.

## Commands

Node.js 26 (the current LTS) or later runs the TypeScript scripts and tests directly.
Dependencies are pinned exactly in `package-lock.json`. Next.js builds the React application and
the build packages the reviewed bootstrap hashes with the static export
([ADR-009](docs/engineering/decisions/009-static-export-csp.md)). Every command runs the same in
PowerShell, Git Bash and CI.

```sh
npm ci --ignore-scripts # once, and after package-lock.json changes, as in CI
npm run check          # files, types, build, docs, site safety, contrast, diagrams, data, domain and machine coverage
npm run eval           # keyword-retrieval smoke set (5 synthetic cases; not a benchmark)
npm run lint:md        # markdownlint, as CI's Documentation job runs it (downloads the linter)
npm run dev            # build, then serve the export with its CSP at http://localhost:3000
npm run dev:database   # opt-in local Next.js server; configure Docker and HUR_DATABASE_URL first
npm run dev:database -- --agents # add the three simulated local department agents
npm run test:postgres  # requires a dedicated empty hur_test database
npm run test:department-agents # requires an agents-enabled test server, empty hur_test and Chromium
npm run typecheck      # tsc over scripts/, tests/ and src/ (no output)
npm run build          # export to out/ and package the static deployment in .vercel/output/
npm run render         # write the light and dark variants of every SVG master (banner and diagrams)
npm run generate:workforce   # write the 100-person synthetic workforce CSV from its fixed seed
npm test               # the tests alone
npm run test:browser   # Playwright and axe, after npm exec -- playwright install chromium --only-shell
npm run refresh:deps   # report what the post-release dependency refresh would move (changes nothing else)
npm run release:notes -- vX.Y.Z   # check a release tag and write its notes (docs/engineering/releasing.md)
```

`npm run check` runs `check-docs`, `check-site`, `check-contrast`, the diagram check and the
workforce check individually as `npm run check:docs`, `check:site`, `check:contrast`,
`check:assets` and `check:data`. Edit the
application code in `src/app/` and `src/web/`. The build directories are ignored. Edit an SVG
master, never its `-light` or `-dark` variant or its copy in `public/assets/diagrams/`, then run
`npm run render`; if the master's layout moved, move its clickable regions in
`src/web/lib/diagrams.ts` too. Change the workforce generator, never
`huggingface/dataset/workforce.csv`, then run `npm run generate:workforce`. Diagrams are theme-aware
SVG, never Mermaid. Dependencies, Node.js and Actions are pinned; the post-release refresh proposes
stable updates for review ([docs/engineering/releasing.md](docs/engineering/releasing.md)).

## Definition of done

A change is done when:

1. `npm run check`, `npm run eval` and `npm run lint:md` pass. The pure domain rules in
   `src/web/lib/domain.ts` and `src/web/lib/task-machine.ts` stay at 100% line, branch and function coverage: new rules arrive with
   their tests.
2. `CHANGELOG.md` has an `[Unreleased]` entry that says **what became true and how it was
   checked**, not which files moved.
3. A renamed or moved file is followed by a search of the whole repository for its old path.
4. UI changes were checked in a browser, and the handoff says which browser, or they are covered
   by an automated test. A check that was not run is recorded as NOT RUN.
5. Commits stay small: moves separate from edits, formatting separate from logic.

## Repository map

| Path | What it holds |
| --- | --- |
| `src/` | Next.js routes in `app/`, local PostgreSQL repository in `server/`, React views in `web/`, and domain rules, task machine and embedding adapter in `web/lib/` |
| `public/` | Static inputs copied into the export: styles, synthetic seed, brand, diagram copies, manifest, robots and sitemap |
| `scripts/` | TypeScript run by Node: the local server, the checks (`check*.ts`), the SVG renderer, the workforce generator, the name-list derivation, the evaluation, the session CLI, release notes, the dependency refresh and the attribution check; `lib/` holds their shared helpers |
| `tests/` | Node test runner suites for the domain rules and scripts, and Playwright and axe suites for the browser |
| `docs/` | Product, backlog, roadmap, claims, releasing and the dependency refresh report, the pull request plan, architecture diagrams, decisions, brand, BA templates and screenshots; indexed in `docs/README.md` |
| `huggingface/` | The synthetic retrieval smoke set, the generated 100-person synthetic workforce, the Statistics Sweden name list it draws on, and the plans for an optional dataset and Space |
| `research/` | The uv-locked bilingual retrieval evaluation, held-out synthetic queries and results |

`scripts/check-docs.ts` fails if a top-level directory is missing from this table, or if the
table lists one that doesn't exist. Dot-folders hold tool settings: `.github/` (CI, templates,
Copilot), `.vscode/` (shared tasks and extensions) and `.claude/` (shared Claude Code settings).
The root holds `LICENSE` (AGPL-3.0-or-later, the code), `LICENSE-DOCS` (CC BY 4.0, the docs
and data; [ADR-005](docs/engineering/decisions/005-licensing.md)), `CITATION.cff` (citation metadata), `tsconfig.json` (type checking),
`tsconfig.next.json` and `next.config.ts` (the static export), `vercel.json` (deployment build settings), `codecov.yml` and
`.sonarcloud.properties` (the coverage service and the code-quality service).

## Brand

Preserve the canonical brand assets and tokens in `public/assets/brand/`. Read
[`docs/design/brand.md`](docs/design/brand.md) before changing the visual identity, and
record brand changes in the handoff.

## Shared state and private material

- [`HANDOFF.md`](HANDOFF.md) is the shared record for every tool and person: start-of-session
  check, current state, next step, open items and the newest three session-log entries;
  [`docs/engineering/sessions.md`](docs/engineering/sessions.md) holds the session prompt, the
  latest check results and older entries. Conversation history does not move between tools. It is tracked and public: write only public-safe state, no
  account or billing details, no private correspondence and no chat transcripts.
- `npm run session:start` takes a local lock, the ignored `.hur-session.lock`, so that two writers
  never share a checkout. The agent label names the tool that held it; it is not authorship. The
  session log, in the handoff and in `docs/engineering/sessions.md`, is the only record of a
  session: nothing else is written.
- `.local/` is the ignored home for what cannot be published: account and billing notes, private
  measurements, notes about one machine. It is durable: never delete or clear it without the
  maintainer asking, and never commit it.
- `.tmp/` is disposable scratch that anyone may empty.
- `check-docs.ts` fails if `.env`, `.local/`, `.tmp/` or the session lock is committed.

## End every session (including incomplete work)

1. Run the relevant checks and record exact outcomes, including failures and checks not run.
   Inspect the diff and the changed files.
2. Update `HANDOFF.md`: current state, open items, one concrete next step and a session-log entry
   with the actual evidence. Move the oldest entry past three to `docs/engineering/sessions.md` and
   keep its latest check results current. Update `docs/product/backlog.md`, `CHANGELOG.md` and
   decision records if applicable.
3. Run `npm run session:end`. It refuses until the handoff has changed, then releases the local
   lock. Commit the handoff with the changes only when the maintainer approves.
4. If a session was interrupted, the next agent reconciles the files and Git with the handoff
   (`npm run session:abandon -- --confirm yes` only after checking no one else is editing). Locks
   are local, not distributed: never run two writers on one checkout.
