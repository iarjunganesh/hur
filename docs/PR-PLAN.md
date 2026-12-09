# Pull request plan

How HuR gets from the scaffold to the target stack in
[ADR-004](decisions/004-typescript-and-target-stack.md), one reviewable pull request at a time.
It is a plan, not a commitment: the maintainer approves each step, and anything that touches
GitHub, a host, an account or money needs that approval in the session where it happens
([AGENTS.md](../AGENTS.md)).

**Order rule:** the safety net comes before the migration it protects. Browser tests land before
the Next.js move; Zod and XState land after Next.js, because the static site has no bundler to
ship npm packages to the browser.

**Waiting steps:** PR 3 may start while PR 2 waits for the analyst. The steps after PR 3 wait for
PR 2, because what the analyst finds can change PRs 4 to 6.

## Status

| Step | What | Backlog | Status |
| --- | --- | --- | --- |
| 0 | The repository: Git, a baseline commit, the GitHub repository and its settings | HUR-005 | Done 2026-12-07 |
| PR 1 | Repository standard, TypeScript and the scan fixes | HUR-010 | Merged 2026-12-07 as `c6f34e7` |
| PR 2 | Analyst walk-through: one offboarding UAT case and the requirement changes it causes | HUR-001 | Needs the analyst |
| PR 3 | Browser tests: Playwright and axe | HUR-003 | [GitHub #13](https://github.com/iarjunganesh/hur/pull/13) open for review |
| PR 4 | Next.js and React shell, as a static export | HUR-006 | Planned |
| PR 5 | Zod at every boundary | HUR-011 | Planned |
| PR 6 | XState for the task and workflow lifecycle | HUR-012 | Planned |
| PR 7 | Transformers.js bundled, in a worker, and measured | HUR-002 | Planned |
| PR 8 | PostgreSQL and pgvector, local first | HUR-006 | Planned; hosting needs approval |
| PR 9 | Python research and evaluation | HUR-008 | Planned |
| PR 10 | Deployment and the custom domain | HUR-005 | Planned; needs approval |
| Step 0, PR 1 | Licence: AGPL-3.0-or-later for code, CC BY 4.0 for docs and data ([ADR-005](decisions/005-licensing.md)) | HUR-005 | Decided 2026-12-06; on `main` since 2026-12-07 |
| First release | `CITATION.cff` and Zenodo archiving | HUR-005 | Planned |

## Step 0: the repository

Needs the maintainer's explicit go-ahead for each part. All four are done.

1. `git init` with `main` as the default branch. Done 2026-12-07.
2. **Baseline commit:** the scaffold exactly as it was generated on 2026-12-05 (a copy is kept in
   `.local/`), so PR 1 shows every change made since. The commit message credits no assistant.
   Done 2026-12-07: `c85d3e3`, 67 files.
3. Create the **public** GitHub repository (decided 2026-12-06) and push `main` with the
   baseline and, straight after it, a commit adding `LICENSE` and `LICENSE-DOCS`. Both are pushed
   together, so the public branch is never without a licence. Done 2026-12-07:
   <https://github.com/iarjunganesh/hur>, with the licence commit `63088fd`. Both commits use
   GitHub's no-reply address, so no personal e-mail address is published.
4. Repository settings, once CI exists on `main`: require a pull request and the CI, Documentation,
   Secret scan and No AI attribution checks before merging; turn on private vulnerability
   reporting (SECURITY.md relies on it) and Dependabot security updates; upload
   `public/assets/brand/social-card.png` as the social preview. Done 2026-12-07: the ruleset
   "Protect main", with no bypass, requires a pull request and those four checks (the first is
   `Checks and tests (Node.js 26)`), and also blocks force pushes and deleting `main`. Private
   vulnerability reporting, Dependabot alerts and Dependabot security updates are on. GitHub has
   no API for the social preview, so the maintainer uploaded it in the repository's settings.

## PR 1: repository standard, TypeScript and the scan fixes

Everything in the `[Unreleased]` section of [CHANGELOG.md](../CHANGELOG.md). Commits stay small
and in this order, so each is reviewable alone:

1. Repository standard: AGENTS.md, CLAUDE.md, CONTRIBUTING, SECURITY, CODE_OF_CONDUCT, the
   templates, CODEOWNERS, `.github/` workflows, editor and Markdown lint settings.
2. Moves only: `public/*.mjs` to `src/web/*.ts`, `scripts/*.mjs` and `tests/*.mjs` to `.ts`,
   with no content change.
3. TypeScript: types, the two `tsconfig` files, the build, `package.json` and the lockfile.
4. Fixes from the scan: the restore validation, evidence length, the security headers and CSP,
   accessibility (skip link, focus, contrast), the 404 page, manifest, robots and sitemap.
5. Checks: `check-docs`, `check-site`, `check-contrast`, `check-attribution` and their tests.
6. The SVG diagrams, their renderer and `check:assets`, then the clickable diagrams on the site
   (`src/web/lib/diagrams.ts`, the site copies, the styles and their tests), with the phone-width
   fix.
7. The synthetic workforce: the generator, its CSV, `check:data` and the tests; then the
   Statistics Sweden name list, its derivation, the realistic names on the site and in the
   workforce, and ADR-006.
8. Documentation: README, docs index, claim matrix, decision records, this plan, the changelog
   and the handoff.

**Done when** CI passes on the pull request, and the handoff records the browser check.

**Made on 2026-12-07**, locally, on the branch `pr-1-repository-standard`. The work had no Git
history, so the split is by file: a file that several of these commits change arrives whole, in
its final form, in one of them, and that commit's message says what else it carries. Merged on
2026-12-07 as `c6f34e7`.

## PR 2: analyst walk-through (HUR-001)

The analyst walks through W02 (offboarding) in the running demo. Record the UAT result in
[`ba/UAT.md`](ba/UAT.md), revise the requirements it changes, and record the contribution in
[`ba/CONTRIBUTIONS.md`](ba/CONTRIBUTIONS.md) only once it is real and reviewed. It comes early
because what the analyst finds can change PRs 4 to 6.

## PR 3: browser tests (HUR-003)

`@playwright/test` and `@axe-core/playwright` as exact-pinned development dependencies, and a
CI job. The tests cover the five views, the evidence gate (reported never completes; verified
needs evidence), reset, recovery from corrupted saved state, keyword search in both languages,
the skip link, and no axe violations at WCAG 2.2 AA. No test downloads the model. These tests
are the contract PR 4 must keep green without changing them.

The local suite passed in Chrome Headless Shell 159 on Node.js 26.14.0. The browser CI job
installs the pinned headless Chromium and runs `npm run test:browser`. Its first run passed
on [GitHub #13](https://github.com/iarjunganesh/hur/pull/13).

## PR 4: Next.js and React shell (HUR-006, part 1)

Next.js with React and the App Router, `output: 'export'`, so the site stays static and free on
Vercel. The five views become components; the domain rules move unchanged. **Risk to solve in
the pull request:** Next.js bootstraps with inline scripts, and the CSP forbids
`'unsafe-inline'`. Either hash the inline scripts at build time or serve with per-request nonces,
and record the choice in a decision record. Weakening the CSP is not an option.

## PR 5: Zod at every boundary (HUR-011)

Schemas for the seed, the saved browser state, the evidence reference and the search input.
Types are inferred from them, and the hand-written restore validation is replaced. Malformed input
still fails closed, and the domain rules keep 100% coverage.

## PR 6: XState for the lifecycle (HUR-012)

One machine per task (pending, reported, verified, and reopening) with the evidence guard, and
the workflow status derived from them. The existing domain tests keep passing; a model-based test
walks every path of the machine.

## PR 7: Transformers.js, bundled and measured (HUR-002)

`@huggingface/transformers` as a pinned npm dependency, bundled instead of imported from the CDN,
so the lockfile pins its integrity. Inference runs in a Web Worker. Then the measurements HUR-002
asks for: the browser, the model revision and licence, the download size, the latency and the
failures, beside the keyword baseline, recorded as observed. No invented numbers.

## PR 8: PostgreSQL and pgvector (HUR-006, part 2)

A local PostgreSQL with pgvector in a container, migrations, and Next.js server code behind a
repository interface that the browser-storage version also implements. Workflow events become a
server-side, append-only table; policy embeddings move to pgvector. **Hosting is a separate
decision:** a hosted database is an account and possibly a cost, so it waits for the maintainer.
Until then the deployed site stays static.

## PR 9: Python research and evaluation (HUR-008)

A `research/` folder managed by uv: PyTorch and Hugging Face libraries, an expanded, held-out
synthetic retrieval set in English and Swedish, and a reproducible comparison of the keyword
baseline and the embedding model. Results report numerators and denominators, and a null result
is reported as null. Publishing a dataset on Hugging Face needs approval.

## PR 10: deployment (HUR-005)

A Vercel project from the repository, `hur.arjunganesh.dev`, and a check that the deployed headers
match `vercel.json`. Only then do SECURITY.md and the claim matrix say the headers were observed.

## Licence, citation and archiving

Decided on 2026-12-06 ([ADR-005](decisions/005-licensing.md)): AGPL-3.0-or-later for code,
CC BY 4.0 for documentation and data, the brand reserved. The licence files arrive at Step 0; the
README section, the badges, `package.json` and the footer's source link arrive with PR 1.
`CITATION.cff` and Zenodo archiving come with the first release, because Zenodo archives
releases.

## Releases

`v0.2.0` after PR 3 (TypeScript, the repository standard and browser tests), then a minor release
for each layer that ships. [RELEASING.md](RELEASING.md) has the steps; pushing a tag needs
approval.
