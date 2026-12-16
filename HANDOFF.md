# HuR handoff

Public shared state. Follow [AGENTS.md](AGENTS.md). Keep private material in the ignored
`.local/` directory.

Last update: 2026-12-16. The HUR-005 static demo is live on the custom domain, and the first
GitHub Release [v0.1.0](https://github.com/iarjunganesh/hur/releases/tag/v0.1.0) is published
from `6b91d7d` ([#26](https://github.com/iarjunganesh/hur/pull/26)).

## Session prompt

The prompt to paste into any coding agent is in [sessions](docs/engineering/sessions.md#session-prompt).

## Start-of-session check

1. Read [AGENTS.md](AGENTS.md), then this file, then [docs/product/backlog.md](docs/product/backlog.md) and
   [docs/product/plan.md](docs/product/plan.md).
2. Run `git status` and `git log --oneline -5`, and list the open pull requests on GitHub if you
   can. Compare them with the latest session-log entries, Current state and Next step below.
   Never assume a change was committed, pushed or merged until Git or GitHub shows it, and an
   ended session does not mean its task is done.
3. Run `npm run session:status`. If another session holds the lock, stop and ask the maintainer.
4. Choose one task. First, unfinished work that this file describes and Git or GitHub confirms,
   such as an open pull request. Otherwise, the first step in the plan's status table that is not
   done. If that step needs a person or an approval, report what blocks it, and take the first
   later step the plan lets start before it. A task the maintainer names comes first.
5. Run `npm run session:start -- --agent <label> --task <ID>` with that task's ID.
6. Run `npm ci --ignore-scripts` if `node_modules/` is missing or `package-lock.json` changed, then
   `npm run check`.

## Current state — 2026-12-16

- **Git.** `main` is at `c90b113` (`#29`). Local branch `hur-005-auto-deploy` holds uncommitted
  `.github/workflows/deploy.yml` for automatic prebuilt Vercel deploys on `main` pushes. Both
  earlier merged feature branches (`hur-005-prepare-first-release` and `deps/after-v0.1.0`) were
  removed; `hur-005-prepare-first-release` is preserved in a verified local recovery bundle.
- **#14 review.** SonarQube's gate failed once, on one `typescript:S2871` finding, fixed in
  `bb72825`. Copilot's two comments, on restoring verified references and on tests for saved
  cases, were fixed in `6ea95e0`, then answered and resolved. The Codex review bot reported no
  findings.
- **#16 review.** SonarCloud initially failed on `typescript:S2871` in the CSP-hash sort.
  The `localeCompare` fix was included in `91b57f6`; all seven checks passed before merge.
- **HUR-006.** The workspace merged in #14 opens on a case queue. A simulated HR reviewer can
  create cases from the fictional roster, verify references, return tasks with a reason and
  reopen verified work. Task owners submit references by team. Progress and activity live in
  browser storage. The migration merged in #16 uses Next.js 16.5.1 and React 19.3.1 for all five views,
  retaining hash navigation and the same storage key. The build pairs each exported HTML
  document with hashes of its framework bootstrap scripts. Local review found no issues;
  repository checks, retrieval smoke cases, Markdown lint and 16 production-export browser tests
  passed. [ADR-009](docs/engineering/decisions/009-static-export-csp.md)
  The separate local server now uses PostgreSQL, transactional commands,
  append-only events and pgvector; the static export retains browser storage. Dedicated database
  integration, browser and real-model smoke tests passed, including database restart recovery.
  Roles are simulated and evidence is not independently verified.
- **HUR-011.** Merged in #17. Zod 4.6.7 schemas validate the seed, saved progress, evidence and search input.
  Domain types are inferred. Seed-owned metadata, valid legacy state and optional-history
  sanitization are preserved. Malformed seed data blocks rendering; search errors are shown
  without silently truncating input. Zod runs jitless under the unchanged strict CSP. Local
  checks passed 73 tests with full domain coverage; all 18 Chromium tests passed.
- **HUR-012.** Merged in #18. XState 5.33.5 models pending, reported and verified tasks through pure snapshots.
  Evidence guards and clearing on return or reopening preserve the domain API and storage shape.
  Workflow status derives from required-task snapshots. Graph-generated paths from each state,
  self-transitions and rejected verification are tested. Simulated workspace controls still
  require HR to reopen verified work before owner resubmission. `npm run check` passed 78 tests
  with 100% domain and task-machine coverage; all 18 Chromium browser tests passed.
- **HUR-002.** The worker merged in #19 bundles Transformers.js 4.3.2 and serves its ONNX runtime from the
  export. Real Chromium inference and the five-case keyword comparison ran; measurements and
  licence limitations are in the [plan](docs/product/plan.md#pr-7-transformersjs-bundled-and-measured-hur-002).
  The worker fixes Transformers.js's tokenizer metadata probe to the same pinned revision;
  a browser regression test and real inference checked it.
- **Documentation and repository metadata.** Rescanned all 43 Markdown documents for HUR-007,
  updated agent, evidence and static-preview claims, and preserved historical records in the
  session log. Package version `0.1.0`, `CITATION.cff` (with author and ORCID metadata) and the
  dated `0.1.0` changelog section merged in [#26](https://github.com/iarjunganesh/hur/pull/26) as
  `6b91d7d`; [v0.1.0](https://github.com/iarjunganesh/hur/releases/tag/v0.1.0) was published by
  Release run `49820013370`.
  With approval, filled the repository About description and ten domain/current-stack topics;
  the homepage was left blank at that time.
- **HUR-001.** The maintainer and analyst ran all seven [UAT cases](docs/lifecycle/UAT.md) on
  2026-12-10. The worksheet records completion. The [contribution record](docs/lifecycle/contributions.md)
  credits participation.
- **HUR-003.** Playwright and axe run in the browser CI job. The installer uses the locked
  Playwright binary. The suite blocks external browser requests.
- **HUR-009.** [ADR-007](docs/engineering/decisions/007-evidence-layer.md) positions HuR as a
  planned evidence layer between HR, IT and payroll systems, with a validation gate due
  2027-06-10. The [HR process lead guide](docs/lifecycle/hr-lead.md) and the
  [interview guide](docs/lifecycle/interview-guide.md) are ready; the interviews need the HR
  process lead.
- **HUR-007.** `npm run dev:database -- --agents` runs IT, Payroll and Operations as local
  A2A 1.0 agents. Reports carry synthetic receipts and wait for HR verification. PostgreSQL
  records outcomes and rejects duplicate receipts. The [system diagram](docs/engineering/architecture/overview.md)
  shows both runtime modes and the local agent path. The evidence-gate diagram explains closure.
  The README walks through each runtime and shows theme-aware static-export Lifecycle captures
  (`lifecycle.png` and `lifecycle-dark.png`).
  See [ADR-008](docs/engineering/decisions/008-department-agents-a2a.md).
- **HUR-008.** The [Python retrieval evaluation](research/README.md) compares HuR's keyword
  search and CPU E5 across 40 held-out synthetic queries. The expected passage appeared in the
  top three on 23/32 and 30/32 answerable queries respectively. Keyword returned no result on
  6/8 unanswerable queries and E5 on 0/8. An offline rerun reproduced the report.
- **HUR-017.** Added light/dark themes following the OS preference with a sun/moon header toggle
  (`hur-theme`) and five seasonal colour palettes (`hur-palette`: **Winter charcoal** default,
  `Nordic frost`, `Fjord teal`, `Forest pine`, `Deep cobalt`), dark SVG diagram copies via
  `npm run render`, contrast checks across all 10 theme/palette combinations (25 pairs × 10), and a
  reviewed pre-paint inline script hashed into the static export CSP
  ([ADR-009](docs/engineering/decisions/009-static-export-csp.md)). Fixed the HuR brand link so
  clicking it resets the URL to `/` and restores the default Lifecycle view. Elevated UI/UX across
  all themes, aligned all brand SVGs, PNGs, `favicon.ico`, `tokens.css`/`.json`,
  `manifest.webmanifest` and all four SVG masters (`banner.svg`, `evidence-gate.svg`, `system.svg`,
  `offboarding-process.svg`) to Snowless Winter Charcoal, retook `docs/design/screenshots/` captures (including `lifecycle-dark.png`) in
  Chromium 160.0.8195.19, and switched `README.md` to `<picture>` with `prefers-color-scheme`. All
  24 Playwright + axe tests passed.
- **Hosting.** The Vercel CLI deployed the prebuilt static artifact from `4dfe7de` to a protected
  preview. The homepage, direct HTML routes, fallback and WASM asset matched the local bodies and
  security headers. Vercel promoted the first deployment despite the explicit preview target and
  assigned a public generated alias. With approval, that deployment was deleted and the CLI's
  verification credential was revoked. The old alias returned 404 and the separate preview
  retained sign-in protection. The interrupted Codex session subsequently created a ready
  production deployment. The custom domain serves responses matching the saved preview bodies;
  their expected security headers and a Chromium smoke test passed.

Latest check results: [sessions](docs/engineering/sessions.md#latest-check-results).

**Remote checks:** All seven checks, including SonarCloud and Codecov, passed on `e245477` in #17,
final head `900bc47` in #18, `31b2b62` in #19, `46ab816` in #20, `886aeb9` in #23,
`07f42a0` in #24, `cb37928` in #25, `7a27bfa` in #26 and `428505e` in #27. Release run
`49820013370` (`v0.1.0`) completed green across all jobs after `DEPS_BOT_TOKEN` was configured.

**NOT RUN:** Release and dependency refresh workflows on a release tag, screen-reader testing,
mobile on a real device, and reduced
motion for README images under a real system preference. The real SCB archive was unavailable
for rerunning the derivation after its folder restriction. PR 1 was checked as a final tree.
Third-party A2A interoperability, real-model database smoke and database restart recovery were
NOT RUN for HUR-007. The [PR checks](https://github.com/iarjunganesh/hur/pull/23/checks) show
the current CI status.

## Next step

Configure `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` in GitHub Actions secrets, then
open and merge the `hur-005-auto-deploy` PR so pushes to `main` deploy automatically to
`hur.arjunganesh.dev`. Remaining open backlog items (HUR-004 analyst deliverables and HUR-009
discovery interviews) wait on human review and interviews.

## Decisions already made

See the [decision records](docs/engineering/decisions/README.md).

## Open items

- **HUR-005 hosting.** The custom domain is live. Vercel warns that its hosted build image does
  not accept the repository's Node.js 26 engine range. The verified preview was built locally
  with Node.js 26.14.0; Git-based deployment remains undecided. A fresh rebuild differs in HTML
  bytes from the saved deployment responses; it was not used for byte identity.
- **Release and hosts.** The public static domain is live and
  [v0.1.0](https://github.com/iarjunganesh/hur/releases/tag/v0.1.0) is published (Release run
  `49820013370` passed all jobs including the post-release dependency refresh merged in
  [#27](https://github.com/iarjunganesh/hur/pull/27) as `eeff394`). Zenodo DOI record and
  optional hosted PostgreSQL follow separately. See [releasing](docs/engineering/releasing.md)
  and the [plan](docs/product/plan.md).
- **Repository settings.** Codecov is connected and `DEPS_BOT_TOKEN` is configured. Decide
  whether SonarQube Cloud should be required, and whether to extend the Claude command allowlist.
  When the CI Node line changes, rename its required check in the ruleset.
- **Local Node.** The default shell runs Node.js 26.15.0 LTS. A checksum-verified portable Node.js
  26.14.0 was used for earlier export checks.
- **Dependency refresh.** Post-release refresh [#27](https://github.com/iarjunganesh/hur/pull/27)
  (`eeff394`) updated `next` to `16.5.2`, `@types/react` to `19.3.4` and
  `peter-evans/create-pull-request` to `v8.1.4`. Transformers.js 4.3.2 pins a prerelease
  ONNX Runtime Web 1.31.0 development build, although 1.31.1 is stable; it is transitive, not
  independently selected. Assess the runtime when the library changes.
- **Names.** Review the eight site and 100 workforce draws for recognisable people. Add any
  exclusions in `scripts/lib/names.ts` and regenerate. Check the HuR name and trademark before launch.
- **Other data sources.** Only Statistics Sweden's name list is adopted. Synthetic-hris.com
  (needs an account, no redistribution licence) and the CC0 Kaggle employee dataset (its names
  fail HuR's rules) were assessed and not adopted.
- **Validation gate.** Commercial steps wait for the gate in ADR-007 (2027-06-10). Then the
  maintainer decides who owns the code and the brand, and the privacy and security design for a
  pilot.
- **Retrieval.** The browser model conversion's licensing needs resolution before model publication.

## Session log

The newest three entries. Older ones are in the [full log](docs/engineering/sessions.md#session-log);
when you add an entry, move the oldest there.

| Date | Session and outcome |
| --- | --- |
| 2026-12-16 | `claude`: Verified GitHub Release [v0.1.0](https://github.com/iarjunganesh/hur/releases/tag/v0.1.0) published at `2026-12-16T14:30:11Z` by run `49820013370` (validation, all 4 CI jobs and release publication passed; `refresh-deps` stopped on missing `DEPS_BOT_TOKEN`). Updated the `README.md` release badge to keep the text as `release` / `latest` while linking to `releases/latest`, and updated release status docs. On Node.js 26.15.0, `npm run check` passed 82 tests with 100% domain and task-machine coverage, `npm run eval` passed 5/5, `npm run lint:md` passed (0 issues in 44 files) and `git diff --check` passed. Browser and database suites were NOT RUN for this documentation update. Changes remain local and uncommitted awaiting approval. |
| 2026-12-16 | `claude`: Confirmed `DEPS_BOT_TOKEN` enabled `Release v0.1.0` (`49820013370`) to finish green and open [#27](https://github.com/iarjunganesh/hur/pull/27) (`deps: refresh after v0.1.0`). With maintainer approval, squash-merged #27 as `eeff394` after all seven checks passed on `428505e`, synced `main`, ran `npm ci --ignore-scripts` and prepared `hur-005-release-badge-and-record` with the README `release` / `latest` badge and `v0.1.0` / #27 status updates. On Node.js 26.15.0, `npm run check` passed 82 tests with 100% domain and task-machine coverage, `npm run eval` passed 5/5, `npm run lint:md` passed (0 issues in 44 files) and `git diff --check` passed. Browser and database suites were NOT RUN again. |
| 2026-12-16 | `antigravity`: HUR-017 added light/dark themes (sun/moon header toggle), **Winter charcoal** as default palette plus a 5-palette seasonal selector (`Winter charcoal`, `Nordic frost`, `Fjord teal`, `Forest pine`, `Deep cobalt`), pre-paint `THEME_INIT_SCRIPT` hashed into the static CSP, dark SVG diagram copies in `public/`, 10-combination contrast checks (25 pairs × 10), root-URL reset on clicking the HuR brand link, an across-the-board UI/UX refresh, and theme-aware `README.md` screenshots (`<picture>`). `npm run check` (84 tests, 100% domain and task-machine coverage), `npm run eval` (5/5), `npm run lint:md` (0 issues in 44 files) and `npm run test:browser` (24 Chromium/axe tests) passed. Local database suites and remote CI were NOT RUN. Changes remain local and uncommitted on `hur-017-theme-toggle`. |
