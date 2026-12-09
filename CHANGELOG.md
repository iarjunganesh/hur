# Changelog

Notable changes to HuR, in the [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format.
Versions follow [Semantic Versioning](https://semver.org/). Each entry says what became true and
how it was checked. No version has been tagged or released yet ([docs/RELEASING.md](docs/RELEASING.md)).

## [Unreleased]

Checked on 2026-12-06 with `npm run check`, `npm run eval` and `npm run lint:md` on Node.js
26.14.0, the minimum and CI's line, and on the local Node.js v27.0.0-alpha pre-release, and on
2026-12-07 by CI on GitHub for PR 1 and `main`. Also checked in Microsoft Edge 158 against
`npm run dev`. The outcomes are in [HANDOFF.md](HANDOFF.md).

### Added

- **Browser and accessibility tests (HUR-003).** Ten Playwright scenarios passed in headless
  Chromium 159 on Node.js 26.14.0. They exercise navigation, evidence gating, persistence and reset,
  corrupted saved state, bilingual keyword search and the keyboard skip link. The five axe scans
  found zero violations under the WCAG 2.2 AA rules tested. CI has a browser job for the suite.
- **The maintainer's repository standard** ([ADR-003](docs/decisions/003-repository-standard.md)):
  AGENTS.md as the one rulebook for people and coding agents, CONTRIBUTING, SECURITY with private
  vulnerability reporting, a code of conduct, issue and pull request templates, CODEOWNERS, and a
  handoff with a start-of-session check. `check-docs` fails if the repository map, the docs index,
  the versions or the handoff sections drift from the tree.
- **A claim matrix**, [docs/CLAIMS.md](docs/CLAIMS.md), that bounds every public statement. The
  docs check rejects claims HuR must never make (tamper-proof, GDPR-compliant, production-ready
  and others) in the Markdown, the site's HTML and its TypeScript, unless the sentence negates them.
- **CI that fails closed**: actions pinned to commit SHAs, credentials not persisted, a gitleaks
  secret scan, Markdown lint, Dependabot for security updates only, and an Attribution workflow
  that fails a pull request crediting an AI assistant. `.claude/settings.json` turns Claude Code's
  own attribution off for everyone who clones the repository.
- **Codecov and SonarQube Cloud.** The test run writes `lcov.info`, CI uploads it, and
  `codecov.yml` reports the same 100% bar. Codecov already reports: with no `CODECOV_TOKEN` secret
  it processed the uploads for PR 1 and for `main`, gave PR 1 a `codecov/patch` status of 100% of
  the diff covered, and the README badge shows 100%. `.sonarcloud.properties` scopes SonarQube
  Cloud's automatic analysis. The maintainer imported the project on 2026-12-07; it analysed
  `main` at the licence commit and PR 1, then nothing until `main` at `842de3c`, whose analysis
  confirmed seven fixes and failed the quality gate on the seven findings since suppressed (under
  Security). Pushes reached it only after the maintainer gave its GitHub app access to the
  repository on 2026-12-09; its analysis of `main` at `0ea15ed` then passed the quality gate, and
  it has analysed pull requests since, starting with #11.
- **Theme-aware SVG diagrams and a README banner** in place of the Mermaid diagrams. Each master
  holds a light and a dark palette; `npm run render` writes the variants, and `npm run check:assets`
  fails if a variant is stale or a declared colour pair misses WCAG AA in either theme.
- **Animated diagrams.**
  - The evidence gate follows one task: reported, held at a closed gate until it has a reference,
    verified, then reopened along a solid return path that both reported and verified feed.
  - The offboarding process runs an as-is case straight through on reports, beside a to-be task
    that is sent back once for evidence.
  - The system diagram pulses along the build and the UI's calls; the stack's planned chips move.
  - The banner draws its ∪ once.
- **Clearer banner lines.** Under the tagline, the banner now says "HR workflows that close on
  evidence, not reports." and "Workforce analytics on synthetic data.", in place of a line ending
  "Reported is not verified.", which out of context read like a disclaimer about HuR's own data.
  The rule keeps its name in the README and the evidence-gate diagram. Both variants were
  rendered in Edge 158, light and dark, with every line inside the banner and no console message,
  and the README's alt text matches. The site's description, its social-sharing description and
  the web app manifest's description now say the same, in place of "a synthetic workforce
  intelligence and responsible automation lab" and "a synthetic HR and responsible AI portfolio";
  Edge 158 read all three from `npm run dev`, with no console message.

  Frames were checked in Edge 158 through an `<img>`, as GitHub shows them. `check:assets` now
  also fails a master that is not well-formed XML, or that moves without a
  `prefers-reduced-motion` rule. That rule was seen to stop the motion with the SVG opened as a
  page; inside an `<img>`, it is not verified.
- **A release workflow**: a `vX.Y.Z` tag reruns CI, checks the tag against `package.json` and the
  changelog, and publishes that version's section as the GitHub Release notes.
- **A dependency refresh after each release.** The release workflow moves every pin to its latest
  stable release, majors included (development dependencies, the Node.js LTS line, the
  Transformers.js CDN version, markdownlint-cli2, every Action SHA and the README badges), runs
  every gate and opens a pull request for review; nothing merges on its own. `npm run refresh:deps`
  reports the same locally. It needs a `DEPS_BOT_TOKEN` secret before it can run. Unit tests cover
  the version arithmetic, the pin rewrites and the report.
- **The pull request plan**, [docs/PR-PLAN.md](docs/PR-PLAN.md), from this scaffold to the target
  stack in [ADR-004](docs/decisions/004-typescript-and-target-stack.md), one reviewable step at a
  time.
- **Site files**: a 404 page, a web manifest, robots.txt and a sitemap. `check-site` checks them.
- **Screenshots** of three views in [docs/screenshots/](docs/screenshots/README.md), taken in
  Edge 158 on 2026-12-06.

- **A 100-person synthetic workforce**,
  [`huggingface/dataset/workforce.csv`](huggingface/dataset/README.md), generated by
  `npm run generate:workforce` from a fixed seed: six teams, each under a head with no manager,
  five people joining and five leaving, and no protected characteristics and no pay.
  `check:data`, inside `npm run check`, fails if the file drifts from its generator or breaks a
  rule (unique IDs and names, managers who exist and lead their team, dates that match the
  status). Unit tests hold every rule for the shipped seed and 25 others, and 24 broken rows. It
  is not uploaded to Hugging Face, and the site does not use it yet.
- **Realistic, fictional names** ([ADR-006](docs/decisions/006-realistic-names.md)) in place of
  "Demo Person", on the site and in the workforce.
  - **Source.** Each name is a first name and a surname drawn independently, weighted by how many
    people carry them, from the names at least 200 people in Sweden carried on 31 December 2020.
    The list comes from Statistics Sweden (CC BY 4.0), via Dahlgren (2021); the archive's SHA-256
    matched its catalogue entry.
  - **Derivation.** `scripts/derive-names.ts` reads only names and totals, never country of birth.
    The list records the licence's URL, a note of how it was adapted and the source's total
    carriers, and `check:data` fails without them; the dataset README and the README's licence
    table link the licence and say the list is adapted.
  - **Independence.** Names come from their own seeded sequence. A test swaps the name list and
    finds no other column changed.
  - **The site.** Its eight people are the first eight draws from a fixed seed that an estimated
    20 or more people in Sweden share (first-name carriers × surname carriers ÷ all surname
    carriers), and a test holds them to it. `check-site` fails on a site name below 20. The rule
    replaced two earlier draws, estimated at about 10 and 4, so the people joining and leaving are
    now Gun Andersson and Simon Nilsson. The dataset is not held to it: 75 of its 100 names fall
    below 20, which ADR-006 and the dataset README record.
  - **Exclusions.** Thirty-seven names of well-known Swedes are never drawn.
  - **Checks.** `check-site` and `check:data` now require listed, unique, non-excluded names.
    Unit tests cover the estimate, the drawer's rule and every new list problem.
  - **Attribution.** The overview says every person is invented, and the footer credits
    Statistics Sweden.
  - **Verification.** Checked in Edge 158, and the overview and lifecycle screenshots were
    retaken.
- **Clickable diagrams on the site.** The lifecycle, business-analysis and engineering views show
  the evidence gate, the offboarding process and the system diagram. Clicking a part, or its
  matching button, explains it beneath the image. `npm run render` copies each light variant into
  `public/assets/diagrams/`, and `check:assets` fails if a copy is stale. Unit tests check that
  every region lies inside its image and that each image is a current copy of its master. Checked
  in Edge 158: a click on a region and Enter on a button both show the text, the regions are not
  focusable, and the console is clean at 1280 and 390 pixels wide.
- **A session prompt** at the top of [HANDOFF.md](HANDOFF.md) to paste into any coding agent.
  The agent chooses its task itself: unfinished work that Git or GitHub confirms first, then the
  first open step in the pull request plan, passing one that waits for a person only where the
  plan allows. `check-docs` requires the section.
- **Licences** ([ADR-005](docs/decisions/005-licensing.md)): AGPL-3.0-or-later for the code
  (`LICENSE`) and CC BY 4.0 for the documentation, diagrams and synthetic data (`LICENSE-DOCS`).
  Both are the unmodified texts from gnu.org and creativecommons.org. The HuR name and logo are not
  licensed. `package.json` declares the code licence, contributions come under the same licences,
  and the site's footer links its source code. `check` requires both licence files. MIT was weighed
  for the code and not chosen; ADR-005 records why.

### Changed

- **TypeScript instead of JavaScript modules.** The browser app, the scripts and the tests are
  strict TypeScript. Node.js runs the scripts and tests directly; `npm run build` compiles
  `src/web/` into `public/`, Vercel runs that build on deploy, and the site still ships no npm code.
  Checked by `npm run typecheck` and the build, both inside `npm run check`.
- **Node.js 26 LTS is the minimum** (it was 22), in `engines`, the CI matrix and every workflow.
  The docs check fails if the README, `engines` and CI disagree.
- **Every tool is on its latest stable release**, pinned exactly: TypeScript 7.0.2,
  `@types/node` 26.6.11, Transformers.js 4.3.2, markdownlint-cli2 0.24.2, and each Action at the
  commit of its latest release. `npm run refresh:deps` on 2026-12-06 found nothing to move, and
  `check-docs` now fails if a README toolchain badge disagrees with a pin.
- **[ADR-001](docs/decisions/001-runtime.md) is superseded.** The dependency-free JavaScript was a
  workaround for an environment that could not install packages; it now records what holds today.
- **The README** now shows what works today and what does not, the evidence gate, the target
  stack and the architecture, all matching the claim matrix.
- **The Swedish offboarding policy** (P03-SV) now says, like the English one, that a reported
  success is not enough on its own.
- **No session records.** At the maintainer's request `docs/sessions/` is gone, with its
  per-session records, README and template, which Git keeps. `npm run session:end` now refuses
  until the handoff has changed and then releases the lock, without writing a file or taking
  flags, and `session:abandon` releases the lock the same way. The handoff's session log is the
  only record of a session. Checked by running `session:start` and `session:end` and by
  `npm run check`, which no longer requires the folder's README.

### Fixed

- **The UAT script can be carried out as written** (HUR-001, before the analyst's walk-through).
  UAT-01 asked the tester to report W02's IT task, which the seed already holds as reported, so
  there was no button for it. Each step now names the view, task and button the demo shows, and
  the expected results its counts. A dry run of all six in Edge 158 against `npm run dev` matched
  every expected result. No step has been run by the analyst.
  - **In order, from any browser.** Copilot's review of #8 found two gaps: the browser keeps the
    demo's state from earlier visits, which could change W02's starting point, and UAT-06 reloaded
    on Policy retrieval, where W02 and the reset button are not shown. The script now resets the
    workspace before UAT-01 and returns to Lifecycle & assurance for UAT-06. A second dry run,
    from a browser left with W02's IT task verified and on Policy retrieval, ran all six in table
    order and matched every expected result.
- **Saved state fails closed.** Browser state that does not match the seed (unknown workflows or
  tasks, invalid states, a verified task without evidence) is discarded, not trusted. Evidence
  references are trimmed and capped at 120 characters, and the event history at 200 entries. The
  domain rules are at 100% line, branch and function coverage.
- **Semantic search works under the Content-Security-Policy.** Transformers.js re-served the ONNX
  Runtime factory from a `blob:` URL, which the CSP refuses; its WASM cache is now off. Seen working
  once in Edge 158: "Hur många semesterdagar har jag?" returned P01-SV, P02-SV and P01-EN. This is
  an observation, not a measurement (HUR-002).
- **Every Markdown file passes markdownlint.** The BA templates, the product brief and the roadmap
  had table and heading-spacing errors; `npm run lint:md` now reports 0 issues in 47 files.
- **The claim check reads wrapped prose.** A negation on the line before a wrapped claim now
  counts, but a negation from another sentence does not. Unit tests cover both cases.
- **The JSON check reads the TypeScript configs**, which allow comments, instead of failing on them.
- **The checks no longer stop on a file deleted but not yet staged.** Inside Git they listed every
  tracked file, so deleting a tracked Markdown, JSON or site file without staging the deletion
  made the check that reads it fail with "no such file". They now read only files that exist, and
  the never-committed check still looks at every tracked file, deleted or not. Seen on this
  repository: with `docs/ROADMAP.md` deleted, `check-docs` stopped on the missing file before the
  fix and reported the broken link to it after; a staged, then deleted `.env` file is still
  reported. A unit test covers both lists in a throwaway Git repository.
- **The site no longer scrolls sideways on a phone.** Below 750 pixels the one-column grid grew to
  fit the navigation's unwrapped links, so every page was 633 pixels wide in a 390-pixel viewport.
  The column can now shrink and the navigation scrolls on its own. Checked in Edge 158 at 390
  pixels on all five views.

### Security

- **A strict Content-Security-Policy and security headers** (HSTS, COOP, Permissions-Policy,
  nosniff, frame denial, no referrer) in `vercel.json`, sent by the local server too.
  `check-site` verifies the policy, and the browser walkthrough saw no CSP violation. They are not
  yet observed on a host, because nothing is deployed.
- **Accessibility**: a skip link, focus moved to the main region on navigation, `aria-current`
  on the active view, and every declared colour pair at WCAG AA (`check-contrast`). The skip link
  and the current-view marker were checked in Edge 158. There is no full audit yet (HUR-003).
- **`main` takes changes only through a pull request** whose Checks and tests (Node.js 26),
  Documentation, Secret scan and No AI attribution checks pass. A repository ruleset with no
  bypass enforces it, and also blocks force pushes to `main` and deleting it. Private
  vulnerability reporting, which SECURITY.md relies on, and Dependabot alerts and security updates
  are on. All set on 2026-12-07 and read back through GitHub's API.
- **SonarQube Cloud's findings on PR 1, fixed where the code was at fault** (HUR-016): seven of
  the 14.
  - **No install scripts in CI.** `npm ci`, and the refresh job's `npm install` and `npm update`,
    run with `--ignore-scripts`. No dependency has an install script (`package-lock.json`), and
    `npm run check` passes after such an install.
  - **Three checks no longer slow down on crafted input.** The e-mail shape in `check-site`, and
    the custom properties and contrast pairs in `check-contrast`, re-read a long run of
    characters from every position in it: 100,000 characters took 48 seconds. Each now reads it
    once, in 13 milliseconds, and a test fails if that regresses. They find what they found
    before, except a name such as `a--b`, which is not a custom property.
  - **The name derivation reads only inside the repository.** `scripts/derive-names.ts` refuses a
    folder outside it, such as `../x` or an absolute path elsewhere, with a test.
  - **The other seven are suppressed in the code, at the maintainer's request,** each with
    `NOSONAR` on its line and the reason in a comment beside it. Accepted: running `git` from the
    `PATH` in four places in the scripts, which must find Git wherever it is installed, and the
    refresh job's two commands that resolve new versions, which is its purpose (now one step
    each, so each comment sits on its command's line). A false positive: the `http://` XML
    namespace names the site check exempts. SonarQube for IDE stopped reporting all seven, and
    SonarQube Cloud's analysis of `main` at `0ea15ed` closed all seven and passed the quality gate,
    with no open finding.

## [0.1.1] - 2026-12-05

### Added

- The brand kit: path-based H∪R wordmarks for light and dark surfaces, monochrome versions,
  lockups, PNG and ICO icons, a social preview, design tokens and usage guidelines, wired into the
  site's header, favicon and social metadata. Checked with the scaffold's `npm run check` (12 of 12
  tests) and `npm run eval` (5 of 5); the SVGs parsed and the PNGs were inspected.

## [0.1.0] - 2026-12-05

### Added

- The first scaffold: a synthetic workforce, onboarding and offboarding workflows with an evidence
  gate, a local event history, English and Swedish fictional policies with keyword retrieval and an
  opt-in embedding adapter, BA templates, a session CLI, a handoff and decision records. Checked
  with 12 of 12 Node tests and 5 of 5 keyword smoke cases. Browser use and model inference were
  not run.

[Unreleased]: https://github.com/iarjunganesh/hur/commits/main
[0.1.1]: https://github.com/iarjunganesh/hur/commits/main
[0.1.0]: https://github.com/iarjunganesh/hur/commits/main
