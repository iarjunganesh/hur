# Changelog

Notable changes to HuR, in the [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format.
Versions follow [Semantic Versioning](https://semver.org/). Each entry says what became true and
how it was checked. Releases are tagged on `main` after preparation ([docs/engineering/releasing.md](docs/engineering/releasing.md)).

## [Unreleased]

### Added

- **Experimental, opt-in AI case briefings (HUR-023).** In local agent mode, the HR reviewer can request a short
  draft written by a Nemotron model, either on the user's own NVIDIA GPU (`--briefing=local`) or
  through NVIDIA's hosted trial API (`--briefing=nvidia`). The draft cites tasks, appears beside their
  current statuses, changes nothing and is not saved. The model receives no names, employee IDs, dates
  or evidence references. Checked with unit tests against a fake model (bad replies, HTTP errors,
  timeout, key isolation), a Chromium run with a stand-in API, eight synthetic cases on the hosted
  model, and `npm run test:briefing`, where a real hosted draft left PostgreSQL unchanged. The local
  model is NOT RUN
  ([ADR-012](docs/engineering/decisions/012-case-briefing-nemotron.md)).

### Changed

- **The agent processes share one A2A server.** The department agents and `Orchestrator` moved to
  `scripts/lib/agent-server.ts` with the same limits and replies. Checked by running the IT, Finance and
  `Orchestrator` processes together: two reports, one unavailable agent and one rejected
  task. `npm run test:department-agents` also passed against PostgreSQL.

### Fixed

- **A case briefing can no longer be based on an outdated case (HUR-023).** If another tab changed the
  workspace while the model was writing, HuR could show a draft of the earlier version. It now checks
  the version again when the draft arrives and asks the reviewer to reload. Checked with a unit test
  that failed before the fix, and against PostgreSQL 19 with a stand-in model and a second connection
  that changed the workspace mid-draft.

## [0.2.0] - 2026-12-18

### Added

- **Product-vision alignment: preserved dispute history, escalations, and operational cases
  (HUR-022).** Reopening or returning a task preserves superseded evidence references and optional
  `disputedBy` attribution across `workspace.audit`, Case activity, and JSON/Markdown evidence
  packets (`evidenceHistory`). Added per-task `verifier`, `escalateTo` / `escalationAfterDays`,
  `escalationAlerts` in Workforce overview, `caseExecutiveSummary` per case panel, `Employee` and
  `External provider` stakeholder tasks, an `HR operational case` playbook, and a 1-click
  `Load dispute scenario` demo walkthrough (`demo-scenario`). Added `docs/product/vision.md` and
  `docs/product/competitive-landscape.md`, refreshed `system.svg` / `evidence-gate.svg`
  (`npm run render` + `src/web/lib/diagrams.ts`), and retook `lifecycle.png`, `lifecycle-dark.png`,
  and `overview.png` in Chromium 160.0.8195.19. Checked with `npm run check` (101 tests, 100% domain
  and task-machine coverage), `npm run eval` (5/5), `npm run lint:md` (0 issues in 40 files), and
  `npm run test:browser` (27 Chromium/axe tests).
- **Five A2A department agents, Case Orchestrator, and Phase 3 synthetic building blocks
  (HUR-020, HUR-021).** Expanded simulated A2A 1.0 department agents to five operational
  departments (`IT` 4311, `Payroll` 4312, `Operations` 4313, `Security` 4314, `Finance` 4315)
  plus an A2A 1.0 `Orchestrator` agent (`4310`, `scripts/orchestrator-agent.ts`,
  `src/server/orchestrator-client.ts`), with pure `planOrchestration` and `canPerformRoleAction`
  rules. Added read-only `Auditor` mode, normalized per-case PostgreSQL tables (`hur_cases`,
  `hur_case_tasks`, `hur_scoped_token_redemptions`), HMAC-SHA256 expiring scoped task links
  (`src/server/scoped-links.ts`), and five read-only synthetic department probes
  (`src/server/evidence-probes.ts`). Checked locally (`HUR-022` verification baseline above).
- **Composable playbooks, cross-case inbox, bottlenecks, and evidence packets
  (HUR-018, HUR-019).** Added declarative `playbooks` (`Onboarding`, `Offboarding`, `Role change`)
  with conditional tasks (`employmentTypes`, `workModes`), Zod acyclic `dependsOn` validation, UTC
  relative deadlines (`dueOffsetDays`, `taskScheduleState`), prerequisite-gated verification,
  `stakeholderQueue` cross-case inbox, `handoffBottlenecks` overview table, client-side
  JSON/Markdown `buildEvidencePacket` downloads, and replay-checked HMAC-SHA256 server intake
  (`src/server/evidence-adapters.ts`, transitions strictly to `reported`). Checked locally (`HUR-022`
  verification baseline above).
- **Light/dark themes, seasonal palettes, UI/UX refresh, and root brand reset (HUR-017).** Added
  OS-following theme with sun/moon header toggle, Snowless Winter Charcoal default plus five
  seasonal palettes (`Winter charcoal`, `Nordic frost`, `Fjord teal`, `Forest pine`, `Deep cobalt`),
  reviewed pre-paint `THEME_INIT_SCRIPT` hashed into static-export CSP, matching dark SVG variants,
  25 × 10 contrast checks, root-URL reset on clicking the HuR brand link, and theme-aware `README.md`
  screenshots (`<picture>`). Checked with `npm run check` and `npm run test:browser`.
- **Automatic production deployment workflow (HUR-005).** Added `.github/workflows/deploy.yml` to
  build the Node.js 26 static export and deploy the prebuilt artifact to Vercel on pushes to `main`
  once Vercel repository secrets are configured.

### Changed

- **Archived HR-contributor guides locally, updated `research/` to Python 3.15, deduplicated A2A
  client transport, and completed full documentation rescan.** Moved eight HR/analyst templates and
  deliverables (`hr-lead.md`, `interview-guide.md`, `contributions.md`, `UAT.md`, `kpis.md`,
  `process.md`, `requirements.md`, `ba-case-study.md`) into `.local/hr-analyst-docs/`, cleaned
  `src/web/views.tsx`, kept `research/` pinned on Python 3.15 (`requires-python >=3.13`, locked
  in `research/uv.lock`), extracted shared `buildA2ACard`/`sendA2ADataRequest` helpers in
  `src/server/department-client.ts` for `src/server/orchestrator-client.ts`, removed stale
  agent/verification references across all 40 repository Markdown files, and tightened oversized docs.
  Checked with `npm run check` (101 tests, 100% domain and task-machine coverage), `npm run eval`
  (5/5), `npm run lint:md` (0 issues in 40 files), and `npm run test:browser` (27 Chromium/axe
  tests).

## [0.1.0] - 2026-12-16

See the [verification record](docs/engineering/sessions.md#latest-check-results) for current
check results and the session log for historical results.

### Added

- **First release preparation (`v0.1.0`, HUR-005).** Added [CITATION.cff](CITATION.cff) with
  author and ORCID metadata for Zenodo archiving, set the package version to `0.1.0`, and dated
  the `0.1.0` changelog section. Verified with `npm run check`, `npm run eval`, `npm run lint:md`,
  `npm run test:browser` and `npm run release:notes -- v0.1.0`.
- **Documentation rescan.** Corrected stale hosting and held-out evaluation descriptions against
  the current deployment and research record; documentation checks and Markdown lint passed.
- **HUR-005 public static demo.** The custom domain serves the static demo. Six production
  responses matched saved verified-preview bodies and their expected security headers; Chromium
  checked workspace hydration and keyword search.
- **HUR-005 deployment preview.** The protected Vercel preview serves the static export. Its
  homepage, direct HTML routes, 404 fallback and WASM runtime matched the locally built artifact
  and security headers.
- **HUR-008 retrieval evaluation.** A uv-locked comparison uses the app's keyword search and a
  pinned CPU E5 checkpoint across 40 held-out synthetic English and Swedish queries. The expected
  passage ranked in the top three for 23/32 keyword and 30/32 embedding queries. No-result counts
  on eight unanswerable queries were 6/8 and 0/8. A cached offline rerun reproduced the report.
  The evaluator emits JSON on stdout and rejects CLI output paths. The offline report still
  matches the recorded results.
  [Evaluation](research/README.md)
- **HUR-007 local department agents.** The optional database mode can request synthetic evidence
  from IT, Payroll and Operations over A2A 1.0. HR review remains a separate action. PostgreSQL
  records outcomes and rejects duplicate receipts. Protocol fault tests and an isolated PostgreSQL
  and Chromium run covered request validation, both workflows, replay rejection and report labelling.
  One system diagram now shows both runtime modes and the local A2A path. The Chromium suite
  checks the diagram's interactive explanations, including the separate HR verification action.
  The README walks through the static and A2A demos, with a Chromium capture of an open case
  awaiting HR review after a synthetic IT report.
- **Resume skill.** The manually invoked repository skill replaces the resume prompt and retains
  the shared handoff workflow; documentation checks and the repository checks passed.
- **Database configuration errors.** Malformed connection URLs fail with a generic error without
  exposing credentials; launcher regression tests cover malformed and non-loopback URLs.
- **Local database boundary.** Launcher and API reject connection-string host overrides; regression
  tests cover encoded, duplicate and socket overrides.
- **Pre-release documentation cleanup.** Consolidated unreleased work into one section and
  corrected current-mode descriptions; documentation checks and version-check tests passed.
- **Initial scaffold and brand kit (2026-12-05).** A synthetic workforce, lifecycle evidence gate,
  local event history, bilingual keyword retrieval, opt-in embedding adapter, BA templates,
  session CLI, handoff and decision records. The brand kit added light and dark wordmarks,
  lockups, icons, social preview, design tokens and guidelines. The scaffold passed 12 Node tests
  and five keyword smoke cases; SVGs parsed and PNGs were inspected. Browser use and model
  inference were not run for the initial scaffold.
- **README walkthrough.** The problem, evidence-review flow and prototype boundaries now lead
  the introduction; Markdown lint and documentation checks validate the links and structure.
- **HUR-006 local database mode (merged in #20).** The static export keeps browser storage; an opt-in local
  Next.js server uses PostgreSQL 19 and pgvector with guarded transactional commands and an
  append-only event table. Isolated database and Chromium tests checked concurrency, evidence,
  failure handling, vector search and recovery after a database restart. One real-model
  Chromium search stored embeddings and returned the expected synthetic passage.
- **Development dependencies.** Updated Playwright to 1.66.0 and Node types to 26.6.12;
  `npm run check` passed 78 tests and the Chromium browser suite passed 21 tests.
- **Documentation audit.** Clarified what is merged, what remains local and where hosting is
  planned; retained historical results and the model measurements. Checked with repository
  documentation checks and Markdown lint.
- **Bundled embedding worker (HUR-002, merged in #19).** Transformers.js and its ONNX
  runtime are served from the export; opt-in model inference runs in a worker. Local Chromium
  exercised real inference and failure fallback; `npm run check` passed 78 tests with full domain
  and task-machine coverage, and `npm run test:browser` passed 21 tests. The worker now fixes the
  remote path to the model revision, including the tokenizer metadata probe; a Chromium regression
  test and real inference checked it. A dedicated-worker origin false positive is suppressed:
  Chromium confirmed the worker message origin is empty, and all 21 browser tests passed.
  The Engineering diagram describes the pinned metadata request; a browser test checks its detail.
  See the [measurements](docs/product/plan.md#pr-7-transformersjs-bundled-and-measured-hur-002).
- **Lifecycle state machines (HUR-012, merged in [#18](https://github.com/iarjunganesh/hur/pull/18)).** Exact-pinned XState models task progress through pure
  snapshots with an evidence guard; workflow status is derived from required-task snapshots.
  Generated graph paths from each task state, self-transitions and rejected verification are
  tested. Immutable domain functions, browser-storage shape and simulated workspace permissions
  are preserved. `npm run check` passed 78 tests with 100% domain and machine coverage;
  `npm run eval` passed 5/5, and `npm run test:browser` passed all 18 Chromium tests under the
  unchanged CSP.
- **Boundary validation (HUR-011).** Exact-pinned Zod schemas validate the seed, saved progress,
  evidence and policy-search input, with inferred domain types. Invalid seed data blocks the
  workspace and malformed saved workflows restore defaults with a notice. Seed-owned metadata,
  valid legacy state, and optional-history sanitization are preserved. Focused tests cover
  invalid shapes, IDs, references and the 250-character search boundary. Repository checks
  passed 73 tests with 100% domain coverage, retrieval passed 5/5, and all 18 Chromium tests
  passed under the unchanged CSP with Zod's JIT disabled.
- **Position and discovery (HUR-009).** [ADR-007](docs/engineering/decisions/007-evidence-layer.md)
  positions HuR as a planned evidence layer between HR, IT and payroll systems, where AI gathers
  evidence and never decides about people, with a validation gate due 2027-06-10. A guide for the
  HR process lead (`docs/lifecycle/hr-lead.md`) and a discovery interview guide
  (`docs/lifecycle/interview-guide.md`) prepared the interviews (both later archived to
  `.local/hr-analyst-docs/`). The documentation checks and Markdown lint passed; no code changed.
- **Lifecycle workspace (HUR-006).** Create synthetic cases, switch between simulated team and
  HR reviewer views, and submit, return, verify or reopen evidence. Playwright checked the
  handoffs, persistence, case creation and filters, and mobile layout.
- **Joiner and leaver UAT (HUR-001).** Tasks show the owner, timing guidance and expected evidence.
  The maintainer confirmed the analyst workshop ran all seven cases on 2026-12-10.
- **Browser and accessibility checks (HUR-003).** Exact-pinned Playwright and axe cover the five
  views, keyboard navigation, malformed saved state, reset and bilingual keyword search. CI
  installs Chromium through the locked Playwright binary.
- **Repository and release checks.** CI verifies attribution, secrets, documentation and tests.
  Codecov reports coverage and SonarQube Cloud reports quality. The release workflow checks tags
  and proposes dependency updates. Tag workflows have yet to run.
- **Brand and diagrams.** Theme-aware SVGs show evidence gating, offboarding and the current and
  planned architecture. The site has clickable regions with keyboard equivalents. Asset checks
  verify variants, contrast and reduced-motion rules.
- **Synthetic workforce.** A seeded generator produces 100 fictional records. Statistics Sweden
  name data supplies the draws. Checks enforce attribution, valid names and the site's sharing
  threshold. [ADR-006](docs/engineering/decisions/006-realistic-names.md).

### Changed

- **Merged-state documentation.** Audited all public Markdown documents after #14, #16 and #17.
  Updated stale build and dependency instructions, delivery and decision statuses, and the
  optional Space export plan. Screenshots, UAT and the one real model observation are explicitly
  historical, not fresh verification. The handoff records the checks.

- **Next.js static export (HUR-006).** React renders the five views, with the existing hash links
  and browser storage. The build hashes reviewed bootstrap scripts and packages each HTML
  document with its CSP. Chromium checked the five views, restored pre-migration state,
  blocked an unlisted inline script and verified that the embedding module loads only on opt-in
  using a simulated adapter. [ADR-009](docs/engineering/decisions/009-static-export-csp.md)
- The handoff, which Claude Code loads into every session, keeps only the start-of-session
  check, current state, next step, open items and the newest three session-log entries (130 to
  89 lines). The session prompt, the latest check results and older entries moved word for word
  to [docs/engineering/sessions.md](docs/engineering/sessions.md). The documentation checks and
  Markdown lint passed.
- Put open work first in the backlog and moved completed items into a compact record.
- Grouped documentation into Product, HR Lifecycle, Engineering and Design. The repository checks
  resolved the updated links and verified the regenerated diagrams.
- Condensed the handoff, plan and reference docs. All 37 Markdown files passed lint and the
  documentation checks.
- Converted the browser, scripts and tests to TypeScript on Node.js 26 LTS. The site uses
  compiled browser modules. The unit test gate retains 100% domain coverage.
- The session CLI keeps a local lock. [HANDOFF.md](HANDOFF.md) is the shared record.
- Matched the banner, site and sharing descriptions. Added a 404, manifest, robots and sitemap.
- Licensed code under AGPL-3.0-or-later and docs and synthetic data under CC BY 4.0. The HuR
  brand is reserved. [ADR-005](docs/engineering/decisions/005-licensing.md).

### Fixed

- CSP hashes use a `localeCompare` comparator, addressing SonarCloud's `typescript:S2871`
  finding on #16 without changing the authorized scripts. Repository checks (69 tests, 100%
  domain coverage), retrieval (5/5) and all 16 Chromium browser tests passed.
- Saved progress fails closed when a verified task carries a reference that live verification
  would reject, such as `NOT-A-DEMO-REFERENCE`; it could close a case before. New unit tests
  cover that rule and the restore of saved cases: invalid dates, unknown workflow types or
  people, duplicates, mismatched IDs and malformed lists. The repository checks (68 tests) and
  the browser suite passed.
- The task-owner list sorts with `localeCompare`, which clears SonarQube's reliability finding
  `typescript:S2871` on #14. The order of the five seed owners is unchanged; the repository
  checks and the browser suite passed.
- Moved the UAT worksheet under HR lifecycle and repaired punctuation in the handoff and docs.
  Repository link checks and Markdown lint passed.
- Browser state fails closed when it diverges from the seed. Evidence references have a length
  limit. The earlier analyst script now resets before the first case and follows table order.
- Fixed phone-width overflow and keyboard navigation. The opt-in embedding adapter worked under
  the local CSP once in Edge 158. Comparative model evaluation remains planned.
- Docs and file checks handle wrapped claims, TypeScript config comments and unstaged deletions.
  The Swedish offboarding policy now states the same evidence rule as the English one.

### Security

- Local responses use the strict CSP and security headers from `scripts/static-headers.json`;
  the export carries per-document bootstrap hashes. The site check scans for personal-data and
  secret patterns. Live hosting verification is pending.
- GitHub protects `main` with four required checks, enabled Dependabot security updates and
  private vulnerability reporting. Settings were verified when configured.
- **HUR-016.** Fixed seven SonarQube findings with install scripts disabled in CI, linear pattern
  checks and a repository-local name-derivation path. Seven findings have maintainer-approved
  suppressions with reasons in code. The cloud quality gate passed after app access was restored.

[Unreleased]: https://github.com/iarjunganesh/hur/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/iarjunganesh/hur/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/iarjunganesh/hur/releases/tag/v0.1.0
