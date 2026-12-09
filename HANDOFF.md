# HuR — handoff

The shared state for every person and coding agent. It is tracked and public: write only
public-safe state, with no account or billing details, private correspondence or chat transcripts.
[AGENTS.md](AGENTS.md) holds the rules.

Last update: 2026-12-09. HUR-003 is implemented and verified locally on top of `main` at
`48c18e4`, the squashed merge of GitHub #12. That pull request changed the session prompt so it no
longer asks for today's task. The agent chooses it, by the start-of-session check: unfinished
work that Git or GitHub confirms, then the first open step in the plan, passing one that waits for
a person only where the plan allows. PR 11 merged as `56631b9`, squashed, and its branch is
deleted. SonarQube Cloud now analyses pull requests too: it passed #11 with no finding, and its
check appears beside the required ones. Before that, PR 10 merged as `0ea15ed`, squashed. It carried the UAT fix
(HUR-001): Copilot's two review comments on PR 8 were both right, so the UAT
script now starts from a reset and runs its cases in order, and a second dry run in table order
matched every expected result; both comments are answered and resolved. HUR-016 is done:
SonarQube Cloud's GitHub app had no access to this repository, so pushes never reached it; the
maintainer gave it access, and its analysis of `main` at `0ea15ed` passed the quality gate with no
open finding.
At the maintainer's request the session records in `docs/sessions/` are removed, and
`session:end` no longer writes one. Before that, PR 9 merged as `4f00b06`: the seven SonarQube
findings left are suppressed with `NOSONAR` and a reason on each line, after SonarQube Cloud
failed the quality gate on them.
Before that, HUR-001 started (PR 8, `2c6c943`): the UAT script checked against the demo and
corrected; the walk-through itself waits for the analyst. HUR-016's fixes merged as PR 5
(`20076e8`). PR 4 (`ff844cb`) recorded Step 0, and the branches
of PRs 4 and 5 are deleted; only `main` remains. Before that, Step 0 was finished. Its last
part, the repository settings: `main` takes changes only through a pull request that passes four
checks, private vulnerability reporting and Dependabot security updates are on, and the maintainer
uploaded the social preview. PR 3 recorded the settings and merged as `a44191f`, and the three
merged branches are deleted. Earlier the same day: PR 1 merged as `c6f34e7` and the follow-up
PR 2 as `35a583c`; Step 0, parts 1 to 3 (the Git repository, the baseline and licence commits,
and the public repository <https://github.com/iarjunganesh/hur>); new banner lines and
descriptions; and HUR-015's site names redrawn to widely shared ones.

## Session prompt

Paste this into any coding agent (Claude Code, Codex, GitHub Copilot) to start a session. The
agent chooses the task itself, by the start-of-session check below; to give it a different task,
name it after the prompt.

```text
Resume HuR from the shared repository state.
1. Read AGENTS.md and HANDOFF.md, and run the start-of-session check in HANDOFF.md, including
   the session lock. Use claude, codex or copilot as your agent label.
2. Compare the latest entries in the handoff's session log, its Current state and Next step with
   Git, GitHub and docs/BACKLOG.md, whichever agent wrote them. An ended session alone does not
   mean its task is complete.
3. Resume verified unfinished work first. Otherwise select the first unfinished step in
   docs/PR-PLAN.md order. If it needs a person or an approval, report the blocker, and take a
   later step only if the plan lets it start first.
4. Start the session with the selected task ID. Report the task, its scope, its acceptance
   criteria and the result of npm run check. Then work on that task only.
5. Ask me before anything that writes to GitHub, publishes, costs money or needs an account.
6. Before you stop, follow "End every session" in AGENTS.md.
```

## Start-of-session check

1. Read [AGENTS.md](AGENTS.md), then this file, then [docs/BACKLOG.md](docs/BACKLOG.md) and
   [docs/PR-PLAN.md](docs/PR-PLAN.md).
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
6. Run `npm ci` if `node_modules/` is missing or `package-lock.json` changed, then
   `npm run check`.

## Current state — 2026-12-09

**Browser and accessibility tests (HUR-003, planned PR 3).** The local changes add exact-pinned
Playwright 1.65.2 and axe 4.14.1 as development tools and a browser job in CI. Ten tests passed
in Chrome Headless Shell 159.0.8154.6 on Node.js 26.14.0 after a clean locked install.
The suite covers the five views, evidence gating, reload and reset, recovery from malformed JSON
and an invalid workflow snapshot, English and Swedish keyword retrieval and the keyboard skip
link. All five views had zero violations in the axe WCAG 2.2 AA scans. Browser requests to
external origins are blocked during the suite. GitHub confirmed #10, #11 and #12 merged and
returned no open pull requests at the start of the implementation session.
After the changes, on Node.js 26.14.0, `npm run check` passed (60 tests, 100% domain line,
branch and function coverage), `npm run eval` passed 5 of 5 smoke cases, and `npm run lint:md`
reported zero issues across 37 files. `git diff --check` passed.
On [GitHub #13](https://github.com/iarjunganesh/hur/pull/13), the browser job and all four required
checks passed on `b1f1ce6`. SonarQube Cloud flagged the browser setup's `npm exec` (S6505), so CI
now calls the locked Playwright binary installed by `npm ci --ignore-scripts`.

**Analyst walk-through, started 2026-12-07 (HUR-001).** Before the analyst runs it, the six
planned cases in [docs/ba/UAT.md](docs/ba/UAT.md) were dry-run in Edge 158 against `npm run dev`,
to check each step could be carried out as written. UAT-01 could not: it asked the tester to
report W02's IT task, which the seed already holds as reported, so the demo offers only
**Verify demo evidence** and **Reopen** on it. The steps now name the view, the task and the
button, and the expected results give the counts; every expected result matched the dry run.
The **Actual / result** column still says NOT RUN for every case: that column is the analyst's,
and the dry run is not a UAT result. [docs/ba/CONTRIBUTIONS.md](docs/ba/CONTRIBUTIONS.md) is
unchanged: no analyst contribution exists yet. The BRD, process and KPI drafts were not changed;
they change only with what the analyst finds.

Copilot's review of #8 then found two real gaps, fixed in PR 10 (`0ea15ed`): the demo restores
its state from earlier visits in the same browser, so W02 might not start as the script says, and
in table order UAT-06 reloaded on Policy retrieval, which shows neither W02 nor the reset button.
The script now says to run the cases in order after a reset, and UAT-06 returns to Lifecycle &
assurance first; UAT-04 also expects verified workflows 1 / 2, since W02 is complete by then.

**SonarQube Cloud findings, 2026-12-07 (HUR-016).** The maintainer imported the project in
SonarQube Cloud. Its automatic analysis ran once, at about 20:34 UTC: on `main`, then still the
licence commit, and on PR 1. Nothing pushed since has been analysed, so its overview shows one
finding in the baseline's `scripts/session.mjs`, a file `main` no longer has. PR 1's analysis is
the real list: 14 findings, and a failed quality gate. PR 5, merged by the maintainer at
21:31:40 UTC as `20076e8`, after its four required checks and the agent setup steps passed; then
its branch `sonarqube-findings` and PR 4's `handoff-after-pr-3` were deleted at the maintainer's
request, both already in `main`. SonarQube Cloud did not analyse PR 5 or the merge either:

- **Fixed (seven).** The installs in CI, the agent setup steps and the refresh job run with
  `--ignore-scripts`. The e-mail shape in `check-site` and the two patterns in `check-contrast`
  read a long run once instead of from every position. `derive-names.ts` takes a folder only
  inside the repository.
- **Suppressed in the code (seven).** First left for the maintainer to review in SonarQube Cloud.
  When SonarQube Cloud analysed `main` at `842de3c` (21:40:35 UTC), after PR 7, it confirmed the
  seven fixes, and its quality gate failed on these seven: security rating C on new code, where
  the gate requires A. At the maintainer's request each now carries `NOSONAR` on its line and its
  reason in a comment:
  - S4036, four times: the scripts run `git` from the `PATH`. They are development tools that
    must find Git wherever it is installed, and a `PATH` an attacker can write to is already
    lost. Accepted; the reason sits above `hasGit` in `scripts/lib/repo.ts`.
  - S5332: `http://www.w3.org/2000/svg` in `check-site.ts` is the SVG namespace's name, which
    must be `http`; nothing fetches it. A false positive.
  - S8543, twice: the refresh job's `npm install` and `npm update` resolve new versions, which is
    the job's purpose; the maintainer reviews the lockfile it proposes. Accepted. The two now run
    as separate steps, so each `# NOSONAR` is a YAML comment on its command's line.

  PR 9 carried the suppressions and merged at 21:50:42 UTC as `4f00b06`. SonarQube Cloud analysed
  nothing more until the maintainer gave its GitHub app access to this repository on 2026-12-09.
  Its analysis of `main` at `0ea15ed` (21:17:23 UTC) then closed all seven as fixed, so it read
  every `NOSONAR`, the two YAML comments included. The quality gate turned green: no open finding,
  and every condition passes, security rating A on new code among them. Its app now posts a
  "SonarCloud Code Analysis" check on GitHub, which no commit had before.

  It analyses pull requests too. The first push after the fix, to #11, was analysed at 21:22:58
  UTC, a minute later: the gate passed with no finding, and the check passed on GitHub beside the
  four required ones. It is not one of the ruleset's required checks. #11 merged as `56631b9`,
  and SonarQube Cloud's analysis of `main` there passed too.

**Session records removed, 2026-12-09.** At the maintainer's request the 27 files in
`docs/sessions/` are deleted: a record per session, the folder's README and a template, all kept
in Git. `npm run session:end` now checks that the handoff changed and releases the lock, and
writes nothing; `session:abandon` releases it the same way. The session log below is the only
record of a session. AGENTS.md, the docs index, the claims, the Copilot instructions, the
backlog, `.sonarcloud.properties`, `check.ts`, `check-docs.ts` and a test no longer name the
folder.

**SonarQube Cloud, read with the maintainer's SonarQube CLI, 2026-12-07 and 2026-12-09
(HUR-016).** The maintainer installed the CLI (1.14.0), signed in to SonarQube Cloud with the
token in the system keychain. What it shows:

- The gate failed on one condition, security rating C on new code, and its breakdown named only
  the two S8543 findings in `release.yml`, the only major ones. The five others are minor and do
  not fail it alone.
- Until the fix, SonarQube Cloud had run four analysis jobs for this project: `main` at 20:34 and PR 1 at
  20:35 on 2026-12-07; `main` at 21:39, failed with "The analysis was done with Automatic
  Analysis while Automatic Analysis is disabled"; and `main` at 21:40, which succeeded. None for
  GitHub's #2 to #10 or for any merge after `842de3c`. Automatic analysis read as enabled, so it
  was off only before about 21:40 on 2026-12-07.
- On GitHub, the Vercel, Codecov and Claude apps get a check suite on each commit to `main`;
  SonarQube Cloud's app gets none, not even on PR 1's commit, which it analysed. Its app is
  was probably not installed on this repository, or lacked access, so pushes never reached it.
  The maintainer found that it lacked access and fixed it; the next job, at 21:17:45 UTC on
  2026-12-09, analysed `0ea15ed`, and the app's check appeared on that commit.
- The CLI's secrets scan, which runs locally, found no secret in the 166 tracked files. Its
  server-side analysis of single files ("Vortex") is not available on this connection, so it
  analysed nothing.

**Repository settings, 2026-12-07 (Step 0, part 4).** At the maintainer's request, through
GitHub's API:

- the ruleset "Protect main" (ID 28968506), active on the default branch with no bypass, not even
  for the maintainer: a pull request is required, with no approving review needed, so the
  maintainer can merge their own; the checks `Checks and tests (Node.js 26)`, `Documentation`,
  `Secret scan` and `No AI attribution` must pass, each from GitHub Actions; force pushes to
  `main` and deleting it are blocked. Any merge method is allowed, and a branch need not be up to
  date with `main` first;
- private vulnerability reporting, which SECURITY.md relies on;
- Dependabot alerts and Dependabot security updates. Version updates stay off
  (`.github/dependabot.yml`);
- later the same day, **Automatically delete head branches**: GitHub deletes a pull request's
  branch when it merges (`delete_branch_on_merge` read back as `true`).

The required test check carries CI's Node.js line in its name. When the dependency refresh moves
the CI matrix to a new line, the maintainer changes the required check in the ruleset, or the
refresh's pull request cannot merge ([docs/RELEASING.md](docs/RELEASING.md)). The social preview
has no API, so the maintainer uploaded `public/assets/brand/social-card.png` (1200×630 PNG,
49 KB) under **Settings → General → Social preview**. Secret scanning and push protection were
already on, as GitHub sets them for public repositories.

**PR 3, merged on 2026-12-07,** as `a44191f`: the record of these settings, and the first pull
request to merge under the ruleset. Then, at the maintainer's request, the merged branches
`pr-1-repository-standard`, `pr-1-follow-up` and `record-repository-settings` were deleted on
GitHub and locally. Only `main` remains. The first of them held the ninth commit `a9e3a7f`, never
merged and now unreachable: PR 2 replaced its `ci.yml` comment and its handoff, and its two
session records reached `main` unchanged.

**PR 2, merged on 2026-12-07.** The follow-up described below, merged by the maintainer as
`35a583c`.

**PR 1, merged on 2026-12-07.** The maintainer merged
<https://github.com/iarjunganesh/hur/pull/1> into `main` as `c6f34e7`, and CI, Attribution and the
agent setup steps passed on `main`. It holds the eight commits [docs/PR-PLAN.md](docs/PR-PLAN.md)
lists:

  1. `ec19131` Repository standard: agent rules, templates, workflows and settings
  2. `efcccaf` Move the JavaScript sources to TypeScript paths, unchanged
  3. `2847669` TypeScript on Node.js 26: types, tsconfig, build and package
  4. `56fdc04` Fix what the scan found: headers, CSP, accessibility and site files
  5. `1526d88` Checks: documentation, site safety, contrast and attribution
  6. `1cc7de0` Theme-aware SVG diagrams, and clickable diagrams on the site
  7. `779d368` Synthetic workforce and realistic names from Statistics Sweden
  8. `1f1bde9` Documentation: README, claims, decisions, plan, changelog and handoff

The split is by file. A file that several commits change arrives whole, in its final form, in one
of them, and that commit's message says what else the file carries: for example `app.ts` arrives
with the TypeScript commit and already holds the clickable diagrams. Commit 2 moves the eight
JavaScript files to their TypeScript paths with their baseline content, so Git shows them as
renames. The tree of the last commit was checked as a whole; the intermediate commits were not
built or tested one by one.

**Follow-up, 2026-12-07.** A ninth commit, `a9e3a7f`, reached the PR 1 branch after the merge, so
it is not in `main`. It corrected the comment in `.github/workflows/ci.yml` that said the Codecov
upload fails without the `CODECOV_TOKEN` secret. The follow-up pull request from the branch
`pr-1-follow-up` carries that correction, and more: Codecov processed the uploads for PR 1 and for
`main` without a token, reported `codecov/patch` on PR 1 (100% of the diff covered), and its README
badge shows 100%. So the changelog, ADR-003, AGENTS.md and this handoff no longer call Codecov
inactive. SonarQube Cloud was not active then. PR 1's description was also corrected, to match the
eight commits that were merged.

**Step 0, parts 1 to 3, done on 2026-12-07.** The public repository
<https://github.com/iarjunganesh/hur> exists, and before PR 1 `main` held two commits:

- `c85d3e3`, the baseline: the scaffold exactly as generated on 2026-12-05, staged byte for byte
  from `.local/scaffold-original-2026-12-05/` (67 files);
- `63088fd`, the licence commit: `LICENSE` (the GNU AGPL version 3, unmodified) and
  `LICENSE-DOCS` (CC BY 4.0, unmodified), and nothing else.

Before the push the maintainer chose GitHub's private no-reply address for this repository's
commits, so that no personal e-mail address is published. The two commits were re-made with it
before they left the machine, with the same files, messages and dates; their first IDs, `60a68b3`
and `ebdca83`, survive only in this session's records. The repository's own `user.email` is the
no-reply address, so later commits here use it too. GitHub detects the licence as AGPL-3.0. The
push ran the baseline's own CI workflow, which passed. The repository's other settings are
GitHub's defaults: no description, and issues, the wiki and projects as GitHub set them.

HUR-010 is done and merged with PR 1.
It holds everything in `CHANGELOG.md` under `[Unreleased]`:

- the repository standard, the claim matrix and CI that fails closed;
- the TypeScript conversion on Node.js 26 LTS, with every tool on its latest stable release;
- the fixes from the full scan;
- Codecov, reporting without a token, and SonarQube Cloud, imported on 2026-12-07;
- theme-aware SVG diagrams and a README banner in place of Mermaid;
- the dependency refresh after each release;
- the rewritten README, the pull request plan and this handoff.

The scaffold exactly as generated on 2026-12-05 is still kept in the ignored
`.local/scaffold-original-2026-12-05/`, from which the baseline commit was made.

**Brand change, 2026-12-06:** added `public/assets/brand/banner.svg`, a master with light and dark
variants whose ∪ stroke draws itself once on load, recorded in
[docs/brand/GUIDELINES.md](docs/brand/GUIDELINES.md). The existing logos,
icons and tokens are unchanged. The offboarding diagram's amber is #8F5B00 in the light theme, so
that it passes AA.

**Brand change, 2026-12-07:** the maintainer chose new banner lines under the tagline: "HR
workflows that close on evidence, not reports." and "Workforce analytics on synthetic data." They
replace "Workforce intelligence and evidence-gated HR automation on synthetic data. Reported is
not verified.", whose last sentence had no subject on the banner and read like a disclaimer about
HuR's own data. "Reported is not verified" stays the rule's name in the README, AGENTS.md and the
evidence-gate diagram. Recorded in [docs/brand/GUIDELINES.md](docs/brand/GUIDELINES.md); the
wordmark, tagline, palette and motion are unchanged. At the maintainer's request the site's meta
description and the web app manifest's description now use the same lines, and so does the
social-sharing description, which also leads with the tagline; the maintainer confirmed keeping
that one too. The page title and manifest name,
"HuR | Workforce Intelligence Lab", are unchanged.

**Animated diagrams, 2026-12-06.** The diagrams now move, following the motion vocabulary in the
brand guidelines. The evidence gate's reopen route is now a solid return path that both reported
and verified feed: the maintainer found the old dashed swoop confusing.

**Licences, 2026-12-06 (HUR-005).** The maintainer chose AGPL-3.0-or-later for the code, CC BY 4.0
for the documentation, diagrams and synthetic data, and a public repository
([ADR-005](docs/decisions/005-licensing.md)). `LICENSE` and `LICENSE-DOCS` hold the unmodified
texts. `package.json` declares the code licence, the README and CONTRIBUTING state both, the
site's footer links the source code, and `check` requires both files. The brand is not licensed.
The maintainer weighed MIT for the code and kept AGPL-3.0-or-later on 2026-12-06.

**Synthetic workforce, 2026-12-06 (HUR-013).** `npm run generate:workforce` writes 100 people to
`huggingface/dataset/workforce.csv` from a fixed seed: six teams, each under a head with no
manager, five joining and five leaving, and no protected characteristics or pay. `check:data`
fails on drift or a broken rule. It is not uploaded, and the site still counts its eight demo
people from `public/data/seed.json`.

**Realistic names, 2026-12-06 (HUR-015, [ADR-006](docs/decisions/006-realistic-names.md)).** The
maintainer asked for realistic names in place of "Demo Person", including names from outside
Sweden, on the site as well as in the dataset. Every name is now a first name and a surname drawn
independently, weighted by carriers, from `huggingface/dataset/names-sweden-2020.json`: names
that at least 200 people in Sweden carried on 31 December 2020, from Statistics Sweden via
Dahlgren (2021), CC BY 4.0. SCB's own terms, shipped in the archive, allow redistribution with
"Statistics Sweden" as the source.
`scripts/derive-names.ts` rebuilds the list from the dataset's CSVs and never reads country of
birth. The archive is about 230 MB and not kept; its DOI and SHA-256 are in ADR-006. Only the
workforce's name column changed. Thirty-seven names of well-known Swedes are excluded. That list
is best effort, and **the maintainer should read the 108 names once** for anyone recognisable.

**Names follow-up, 2026-12-07.** The site's eight people are now the first eight draws from a
fixed seed that an estimated 20 or more people in Sweden share (first-name carriers × surname
carriers ÷ all surname carriers, an estimate that assumes random pairing). That dropped Håkan
Nordlund (about 10) and Hans Tjernström (about 4), so the eight are Thomas Sjöberg, Elisabeth
Johansson, Oskar Andersson, Agneta Jonsson, Simon Nilsson (leaving, W02), Gun Andersson (joining,
W01), Lena Nilsson and Michelle Persson, each shared by an estimated 41 to 892 people.
`check-site` fails on a site name below 20. The dataset is not held to the rule: 75 of its 100
names fall below 20 and 20 below one, which ADR-006 and the dataset README record as an accepted
risk. The name list now records the licence's URL, a note of how it was adapted from SCB's
dataset and the source's total carriers; `check:data` fails without them, and the dataset README
and the README's licence table link the licence and say the list is adapted. The eight are still
mostly Nordic names, while the workforce's 100 include many from elsewhere. Picking a seed for a
more mixed eight would mean choosing names by origin, so it was not done.

**Clickable diagrams, 2026-12-06 (HUR-014).** The lifecycle, business-analysis and engineering
views show the evidence gate, the offboarding process and the system diagram. A click on a part, or
its button, explains it. `npm run render` copies the light variants into `public/assets/diagrams/`.
If a master's layout moves, its regions in `src/web/lib/diagrams.ts` must move too; the tests catch
a region outside the image, not one that drifted inside it. Checking at phone width found that
every page overflowed sideways (633 pixels in a 390-pixel viewport) because of the navigation. That
was already true before this change, and one CSS line fixes it.

**Node.js 26.** Every check now runs on Node.js 26.14.0 as well, from a portable copy outside the
repository. The machine's default `node` is still the v27 pre-release.

### Evidence

| Check | Result |
| --- | --- |
| `npm run check` | Passed on 2026-12-09, on the branch `handoff-pr-analysis-and-prompt`, on Node.js 26.14.0 (npm 11.21.3) and again on the local v27.0.0-alpha pre-release: 60 of 60 tests; domain rules at 100% line, branch and function coverage; 13 JSON files (the ignored `.claude/settings.local.json` no longer counts now that Git lists the files), docs (37 files), site (30 files) and 23 contrast pairs pass; 5 SVG masters and 3 site copies current, with AA colour pairs in both themes; the name list valid, the 100-person workforce current and every rule holding |
| `npm run eval` | Passed on both on 2026-12-09: 5 of 5 keyword smoke cases |
| `npm run lint:md` | Passed on both on 2026-12-09: 0 issues in 37 files (markdownlint-cli2 0.24.2) |
| `npm run refresh:deps` | Ran on 2026-12-06: every pin already at its latest stable release |
| Browser, Microsoft Edge 158, local `npm run dev`, 2026-12-06 | Passed by hand: overview; the lifecycle evidence gate (report, then verify with a reference, then complete); reset; corrupted saved state discarded; keyword search in English and Swedish; skip link; `aria-current`; the 404 page; no CSP violation in the console |
| Animated diagrams, Edge 158, through an `<img>` | Frames captured at points in each loop: the task held at the gate, the reopen path, the offboarding "no" loop, the system pulses, the banner mid-draw. With the SVG opened as a page, emulated reduced motion hides the motion layer |
| Clickable diagrams, Edge 158, local `npm run dev`, scripted with Playwright, 2026-12-06 | Passed: on each of the three views a pointer click on an image region and Enter on a button both show the part's text and mark it pressed; the regions are not focusable; no console message. At 390×844 the buttons wrap (37 pixels tall) and none of the five views is wider than the viewport |
| Realistic names, Edge 158, local `npm run dev`, scripted with Playwright, 2026-12-06, and again on 2026-12-07 after the redraw | Passed: the overview roster shows the eight drawn names in order and the "every person is invented" note; the lifecycle headings name Gun Andersson and Simon Nilsson; offboarding completes after verifying with two references; the footer credits Statistics Sweden and links the dataset README's Names section; the system diagram's seed text is updated; no console message. Overview and lifecycle screenshots retaken |
| Name source, 2026-12-06 | The SCB archive and its README matched the SHA-256 values in the catalogue; SCB's terms in the archive (§6–7) grant CC BY 4.0 with "Statistics Sweden" as the source |
| Banner, Edge 158, 2026-12-07 | Both rendered variants opened as pages in light and dark at 1280×320 after the draw: the new lines are 480 and 367 pixels wide from x 510, inside the banner; no console message. `check:assets` passes the colour pairs in both themes |
| Descriptions, Edge 158, local `npm run dev`, 2026-12-07 | Passed: the served page's meta and social-sharing descriptions and the manifest's description (200, `application/manifest+json`) carry the new lines; no console message |
| Step 0, parts 1 and 2, 2026-12-07 | `git init -b main` (Git 2.56.1); the scaffold copy staged with `core.autocrlf` off: 67 files, 58 text files with LF endings and 9 binary, and `git status` of the copy against the index showed every file added unchanged. Commit `60a68b3` by the maintainer's Git identity; its message credits no assistant. No `.env`, `.local/`, `.tmp/`, session lock or `node_modules/` tracked. The copy scanned with `check-site`'s personal-data and secret patterns first: 0 hits. With Git present, `check-docs` runs its never-committed check, and it passes |
| Deleted-file fix, 2026-12-07 | Reproduced first: with the tracked `docs/ROADMAP.md` moved aside, `check-docs` stopped with "no such file". After the fix it reported the broken link to it instead; a `.env` file staged and then deleted was still reported by the never-committed check; the index was put back to the baseline afterwards. The new unit test failed before the fix and passes after |
| Licence commit, 2026-12-07 | Only `LICENSE` and `LICENSE-DOCS` staged (`git diff --cached` listed the two, nothing else); both LF text, 661 and 396 lines, SHA-256 `0d96a4ff…abcb0` and `9ba9550a…29411`, and `git status` shows them clean against the commit. Commit `ebdca83` (now `63088fd`, see below) by the maintainer's Git identity; its message credits no assistant. Nothing left staged |
| Push, 2026-12-07 | Repository created public and empty with `gh repo create`; the two commits re-made with the no-reply address by `git commit-tree`, keeping each tree, message, name and date (trees and messages compared equal); nothing reachable from `main` contains the personal address, and the committed files hold no e-mail-shaped text. `git push -u origin main` with the GitHub CLI as the credential helper for that command only. GitHub's API shows both commits with the no-reply address as author and committer, linked to the account; `main` is the default branch; the licence is detected as AGPL-3.0. The baseline's CI workflow (run 47910812834) passed `npm run check` and `npm run eval` on Node 22, with a notice that `actions/checkout@v4` and `actions/setup-node@v4` target the deprecated Node.js 20 |
| PR 1 commits, 2026-12-07 | A script assigned each of the 136 changed paths, and the session records, to exactly one commit and refused gaps or duplicates; before each commit it compared the staged paths with that commit's list. Commit 2 shows 8 renames with no content change. The final tree, built as a temporary commit and checked out in a clean worktree with `npm ci` on Node.js 26.14.0: `npm run check` passed (58 of 58 tests, domain rules at 100%, docs and site checks, 5 SVG masters, the workforce) and `npm run eval` 5 of 5. That tree differs from the committed one only in this handoff, the plan, the backlog and this session's record. `check-attribution` on the branch: no AI attribution |
| PR 1 on GitHub, 2026-12-07 | The branch pushed and PR 1 opened; for head `1f1bde9` every check passed: Checks and tests (Node.js 26), Documentation, Secret scan, No AI attribution and copilot-setup-steps (twice, for the push and the pull request); GitHub reports the pull request mergeable. The Codecov step uploaded `lcov.info` without a token, and Codecov queued it; whether Codecov processes it before the project is activated was not checked |
| PR 1 merged, 2026-12-07 | GitHub: PR 1 merged by the maintainer at 20:35:47 UTC as `c6f34e7`, before the ninth commit was pushed. On `main` CI, Attribution and the agent setup steps passed. Codecov posted `codecov/patch` on `1f1bde9` (100% of the diff hit, target 100%) and on `c6f34e7` (coverage not affected), and the README badge serves 100%, all with no token |
| Follow-up, 2026-12-07 | The branch `pr-1-follow-up` off `main`: the ninth commit's changes applied, then the Codecov wording corrected in `ci.yml`, the changelog, ADR-003 and AGENTS.md, and this handoff brought up to date. `npm run check`, `eval` and `lint:md` passed on it locally (the first rows of this table); its CI runs on the follow-up pull request |
| PR 2 merged, 2026-12-07 | GitHub: merged by the maintainer at 20:48:15 UTC as `35a583c`. On `35a583c` the check runs `Checks and tests (Node.js 26)`, `Documentation`, `Secret scan` and `No AI attribution` passed, all from GitHub Actions (app ID 15368) |
| Repository settings, 2026-12-07 | Before: no ruleset, `main` unprotected, private vulnerability reporting off, vulnerability alerts off (404), automated security fixes off. Set through `gh api`: the ruleset created (ID 28968506), and `PUT` on private vulnerability reporting, vulnerability alerts and automated security fixes, each answered 204. Read back: the rules GitHub applies to `main` are deletion, non-fast-forward, pull request and required status checks, with the four contexts above; the ruleset has no bypass actors and `current_user_can_bypass` is `never`; private vulnerability reporting `true`; vulnerability alerts 204; automated security fixes enabled and not paused; `security_and_analysis` shows Dependabot security updates, secret scanning and push protection enabled. The social preview was then GitHub's generated image (`usesCustomOpenGraphImage` false) |
| PR 3 and the branches, 2026-12-07 | On PR 3 GitHub marked all four checks required (`isRequired` true), all four passed, and it reported the pull request mergeable (`CLEAN`); the maintainer merged it at 21:01:24 UTC as `a44191f`. Before deleting, `pr-1-follow-up` (`95ed293`) and `record-repository-settings` (`78dac28`) were ancestors of `main`; `pr-1-repository-standard` (`a9e3a7f`) was not, and of its four files the two session records match `main` and the other two were superseded by PR 2. `git push origin --delete` removed all three, and `git ls-remote --heads origin` lists only `main`. The social preview: `usesCustomOpenGraphImage` true, and the image GitHub serves is 1200×630 with the same SHA-256 as `public/assets/brand/social-card.png`. Automatic deletion of head branches on merge is off |
| SonarQube Cloud on `main` and the suppressions (HUR-016), 2026-12-07 | Public API: `main` analysed at 21:40:35 UTC on `842de3c` (quality gate red: security rating 3 on new code, threshold 1; the other four conditions pass); 7 open findings, exactly the seven left for review (S8543 at `release.yml` 111 and 112, S4036 at `check-attribution.ts` 31, `lib/repo.ts` 28 and 34 and `session.ts` 48, S5332 at `check-site.ts` 35), and none of the seven fixed ones; no hotspot. After `NOSONAR` was added, SonarQube for IDE in VS Code showed no SonarQube diagnostic on any of the five files, where it had shown S8543 on both refresh lines and S5332 before. SonarQube Cloud's verdict waits for its next analysis of `main` |
| PR 10 merged, 2026-12-09 | GitHub: squashed and merged by the maintainer at 21:04:11 UTC as `0ea15ed` (head `57491d8`); on `0ea15ed` the four required checks passed, all from GitHub Actions (app ID 15368), and `codecov/patch` passed; CI and Attribution passed on `main`. GitHub deleted the branch `uat-run-order`, and `git ls-remote --heads origin` lists only `main`; the local branch, whose tree matched `main`'s, was deleted at the maintainer's request. Copilot's two comments on #8 answered and both threads resolved (`isResolved` true). SonarQube Cloud: no check on #10 and no analysis job since 2026-12-07 21:40:56 UTC |
| SonarQube Cloud on PR 11 and its merge, 2026-12-09 | SonarQube CLI: `api/ce/activity` shows PR 11 analysed from a job submitted at 21:22:58 UTC, a minute after the push, and `main` from one at 21:24:04 UTC; `sonar qg status --pull-request 11`: passed; `sonar list issues --pull-request 11`: 0; `api/project_analyses/search`: `main` analysed at 21:23:43 UTC on `56631b9`, and `sonar qg status` on `main` passed. GitHub: on #11 the check "SonarCloud Code Analysis" passed beside the four required checks, and on `56631b9` all five passed. The ruleset's required checks are still the four |
| SonarQube Cloud after the app's access was fixed (HUR-016), 2026-12-09 | SonarQube CLI: `api/ce/activity` shows a job submitted at 21:17:45 UTC, succeeded; `api/project_analyses/search` shows `main` analysed at 21:17:23 UTC on `0ea15ed`, with the event "QUALITY_GATE: Green (was Red)". `sonar qg status --all`: passed, all five conditions, security rating A on new code. `sonar list issues` on `main`: 0 open; `api/issues/search` with status closed lists the seven as FIXED at 21:17:23 UTC. GitHub: on `0ea15ed` a check suite from `sonarqubecloud` and its check run "SonarCloud Code Analysis", success |
| SonarQube CLI 1.14.0 (HUR-016), 2026-12-07 and 2026-12-09 | Signed in to SonarQube Cloud, organisation `iarjunganesh`. `sonar list issues` on `main`: the seven findings above, from the `842de3c` analysis. `sonar qg status`: failed on security rating on new code (C), its breakdown naming only S8543 at `release.yml` 111 and 112; reliability, maintainability, duplication and hotspots pass. `api/ce/activity`: four jobs, the last at 21:40:56 UTC on 2026-12-07, one failed because automatic analysis was disabled; queue empty on both days; `api/navigation/component`: `autoscanEnabled` true. GitHub's check suites on `4f00b06`, `842de3c` and `1f1bde9`: Vercel, Codecov, Claude and GitHub Actions, no SonarQube Cloud. `sonar analyze secrets` over the 166 tracked files: no secret. `sonar analyze` on the five suppressed files: skipped, Vortex not available |
| UAT dry run in table order (HUR-001), Edge 158, local `npm run dev`, scripted with Playwright, 2026-12-07 | Not a UAT result. The browser first left as an earlier visit might: W02's IT task verified, the page on Policy retrieval, where there is no reset button. Following the script: Lifecycle & assurance, then Reset synthetic workspace, returned the IT task to reported ("IT · Required", no evidence line). UAT-01 to UAT-06 then in table order: blank and spaces each "Evidence reference required"; W02 review after IT, review after the report, complete after the last, 3 history rows; 8 roster rows, teams 2 + 3 + 2 + 1, Active 6, joining 1, leaving 1, verified workflows 1 / 2; "annual leave" P01-EN, "semester" P01-SV; back on Lifecycle & assurance, complete after the reload and review after the reset. No console message |
| UAT dry run (HUR-001), Edge 158, local `npm run dev`, scripted with Playwright, 2026-12-07 | Not a UAT result. From cleared storage: W02 "Offboarding · Simon Nilsson" in review, IT reported, Operations pending, Payroll verified; the IT task offers Verify demo evidence and Reopen. An empty reference and one of spaces each showed "Evidence reference required" and left the task reported; cancelling the prompt changed nothing. DEMO-IT-007 verified IT (workflow still review); Report done, then DEMO-OPS-003, verified Operations, and the workflow became complete; the history listed the three changes. Complete after a reload, review after Reset synthetic workspace. Overview: 8 roster rows; teams 2 + 3 + 2 + 1; Active 6, joining 1, leaving 1; verified workflows 0 / 2. Keyword search: "annual leave" gave P01-EN, "semester" P01-SV. No console message |
| SonarQube Cloud findings (HUR-016), 2026-12-07 | Read through SonarQube Cloud's public API: `main` analysed once, at 20:34:34 UTC on `63088fd`, with one finding (S4036 in the baseline's `scripts/session.mjs`, a file `main` no longer has); PR 1 analysed once, on `1f1bde9`, with 14 findings and a failed quality gate (security rating C); nothing analysed since, on `main` or on PRs 2 to 4, and no SonarQube Cloud check or status on GitHub. Fixed: `--ignore-scripts` on the three flagged installs and the refresh job's `npm update` (no package in `package-lock.json` has an install script; `npm ci --ignore-scripts` in a clean worktree of `bf3cc24`, then `npm run check`, passed 58 of 58); the three regular expressions (100,000 characters: 48 s before, 13 ms after; the new test fails on the old patterns and passes on the new; SonarQube for IDE in VS Code stopped reporting S8786 on both files); `sourceFolder` in `derive-names.ts`, with a test of eight paths outside the repository. Whether SonarQube Cloud agrees is unconfirmed until it analyses again |
| Semantic search, same browser | Seen working once: "Hur många semesterdagar har jag?" returned P01-SV, P02-SV and P01-EN. The first model load took 4.9 s. Transformers.js 4.3.2 under the site's CSP |

NOT RUN:

- other browsers, and mobile widths on a real device (390 pixels was emulated in Edge);
- a screen reader on the clickable diagrams;
- the release workflow and its dependency refresh job on GitHub, which run only for a release
  tag;
- the name derivation on the real Statistics Sweden files after HUR-016's folder rule: the archive
  is not kept, and only the unit test ran;
- the headers on a host, because nothing is deployed;
- the analyst walk-through (HUR-001): only the developer's dry run of its steps has run;
- the checks on each intermediate commit of PR 1: only the final tree was checked;
- reduced motion inside an `<img>`: neither Playwright's emulation nor Edge's launch switch passed
  the preference into the image, so the behaviour with a real system setting is unknown.

## Next step

Review the HUR-003 browser-test pull request, [GitHub #13](https://github.com/iarjunganesh/hur/pull/13).
The maintainer approved opening it on 2026-12-09.

HUR-001 still needs **the analyst** to run the six cases in [docs/ba/UAT.md](docs/ba/UAT.md), starting with
W02's offboarding (UAT-01 to UAT-03), and records the date, browser, actual results, defects and
feedback. The maintainer decides how the analyst reaches the demo. Then the requirements the
analyst changes are revised, and their contribution is recorded once it is real and reviewed.
The later steps wait for HUR-001 under [docs/PR-PLAN.md](docs/PR-PLAN.md).

## Decisions already made

- [ADR-002](docs/decisions/002-evidence.md): the evidence reference is simulated and never
  presented as independent proof.
- [ADR-003](docs/decisions/003-repository-standard.md): the maintainer's repository standard.
  - Codecov and SonarQube Cloud.
  - Theme-aware SVG diagrams, never Mermaid.
  - Every tool on its latest stable release.
  - A dependency refresh after each release, which opens a pull request for review and never
    merges on its own.
  - `CITATION.cff` and Zenodo come with the first release.
- [ADR-004](docs/decisions/004-typescript-and-target-stack.md): TypeScript now, on Node.js 26 LTS.
  - The target stack is Next.js and React, Zod and XState, Transformers.js with Hugging Face,
    PostgreSQL with pgvector, and Python with PyTorch.
  - [docs/PR-PLAN.md](docs/PR-PLAN.md) gives the order.
- [ADR-005](docs/decisions/005-licensing.md): AGPL-3.0-or-later for the code, CC BY 4.0 for the
  documentation, diagrams and synthetic data, the brand not licensed, and a public repository.
- [ADR-006](docs/decisions/006-realistic-names.md): realistic, fictional names drawn at random from
  Statistics Sweden's 2020 name statistics, with no country of birth and nothing else depending
  on the name. The checks require listed, unique, non-excluded names.
- [ADR-001](docs/decisions/001-runtime.md) is superseded: the dependency-free JavaScript was a
  workaround for an environment that could not install packages.
- No AI attribution in commits, pull requests or review replies. No paid infrastructure, real
  personal data or automated decisions about people.

## Open items

These need the maintainer:

- **Step 0.**
  - Done 2026-12-07: the Git repository, the baseline commit `c85d3e3`, the licence commit
    `63088fd`, the public GitHub repository, PR 1 merged as `c6f34e7`, PR 2 as `35a583c`, PR 3
    as `a44191f`, PR 4 as `ff844cb`, the settings (the ruleset on `main`, private vulnerability
    reporting, Dependabot security updates and the social preview), and the merged branches
    deleted.
  - When CI moves to a new Node.js line, the ruleset's required `Checks and tests (Node.js 26)`
    must be renamed to match ([docs/RELEASING.md](docs/RELEASING.md)).
- **Two sets of pull request numbers.** [docs/PR-PLAN.md](docs/PR-PLAN.md) and the backlog number
  the planned pull requests (PR 2 is the analyst walk-through, PR 3 the browser tests), while this
  handoff's "PR 2" to "PR 5" are GitHub's numbers, and GitHub's #2 to #5 were follow-ups outside
  the plan. Only PR 1 is both. The maintainer decides whether to rename the plan's steps (for
  example "Plan 2") or to write GitHub's as `#n`.
- **Real public data and open-source systems** in place of some synthetic parts: the maintainer is
  weighing the options. The only public data adopted so far is Statistics Sweden's name list
  (ADR-006), and the synthetic-data rule stands. Assessed on 2026-12-06:
  - **synthetic-hris.com**: a commercial generator of synthetic HRIS data with an MCP endpoint. Its
    terms give no licence to redistribute the output, so it cannot go into this CC BY 4.0
    repository without written permission, and it needs an account. Not adopted.
  - **The Kaggle "Employee Records Dataset"** (smayanj): synthetic and CC0, so its licence fits.
    Its generated names would fail the name checks, which accept only names from the Statistics
    Sweden list. It is not Swedish, and its generator is not documented. A possible input for the
    research set in PR 9, without the names.
- **Whether to require SonarQube Cloud's check.** `SonarCloud Code Analysis` now runs on every
  pull request, but the ruleset does not require it. Requiring it would also block merges
  whenever SonarQube Cloud is slow or down.
- **Whether to add the `CODECOV_TOKEN` secret** anyway: Codecov has processed every upload so far
  without it.
- **The `DEPS_BOT_TOKEN` secret** for the dependency refresh ([docs/RELEASING.md](docs/RELEASING.md)).
- **The Vercel project and the domain** (PR 10), and **PostgreSQL hosting** (PR 8).
- **Allowlist.** `.claude/settings.json` does not pre-approve `npm run render`,
  `npm run check:assets`, `npm run check:data`, `npm run generate:workforce` or
  `npm run refresh:deps`. An agent may not widen its own permissions, so the maintainer adds them
  if wanted.
- **The system Node.js.** This machine's `node` is a v27 pre-release. Installing Node.js 26 LTS
  system-wide needs an administrator: the official installer from nodejs.org, or
  `winget install OpenJS.NodeJS.LTS`.
- **A trademark and name check** for HuR before any public launch.
- **Read the 108 drawn names** (the site's eight in `public/data/seed.json`, the workforce's 100 in
  `huggingface/dataset/workforce.csv`) for anyone recognisable. Add any such name to
  `EXCLUDED_NAMES` in `scripts/lib/names.ts`, run `npm run generate:workforce`, and redraw the
  site's eight if needed (a test says which).

Known limits, tracked in the backlog:

- Transformers.js comes from a CDN without Subresource Integrity until PR 7 bundles it.
- Semantic retrieval is not measured (HUR-002).

## Session log

Until 2026-12-09 each session also wrote a record in `docs/sessions/`. At the maintainer's request
those records were removed then, and Git keeps them; this log is now the only record of a session.

- 2026-12-05, initial scaffold.
- 2026-12-05, brand kit (HUR-000B).
- 2026-12-05 to 2026-12-06, agent label `claude`, HUR-010:
  - the full scan, the repository standard and the TypeScript conversion;
  - Node.js 26 and the latest versions;
  - the scan fixes, Codecov, SonarQube Cloud and the SVG diagrams;
  - the dependency refresh after each release;
  - the README, the changelog, the claims and this handoff.

  The checks are under Evidence above.
- 2026-12-06, agent label `claude`, HUR-010, continued:
  - the diagrams animated, with a motion vocabulary and a reduced-motion rule enforced by
    `check:assets`;
  - a well-formedness check for SVG masters;
  - the evidence gate's reopen route redrawn.
- 2026-12-06, agent label `claude`, HUR-005:
  - the licences (ADR-005), with the footer's source link checked in Edge 158;
  - synthetic-hris.com and the Kaggle employee records assessed as data sources, neither adopted;
  - the Node.js claims corrected to the local v27 pre-release.
- 2026-12-06, agent label `claude`, HUR-013 and HUR-014:
  - the 100-person synthetic workforce, its generator, `check:data` and tests;
  - the clickable diagrams on the site, checked in Edge 158, and the phone-width overflow fixed;
  - every check run on Node.js 26.14.0;
  - the session prompt at the top of this file; MIT weighed and AGPL-3.0-or-later kept.
- 2026-12-06, agent label `claude`, HUR-015:
  - ADR-006 and the Statistics Sweden name list, with its derivation, licence check and checksums;
  - realistic names on the site and in the workforce, with the checks, tests, attribution and
    retaken screenshots;
  - the "everyone but the CEO" error in the workforce description corrected to six team heads.
- 2026-12-06 to 2026-12-07, agent label `claude`, HUR-015, continued:
  - the site's names held to an estimated 20 or more people sharing each, enforced by
    `check-site`, and the eight redrawn;
  - the name list's licence URL, adaptation note and source totals, enforced by `check:data`;
  - ADR-006, the dataset README, the README, the claims, the changelog and the backlog updated;
    the overview and lifecycle screenshots retaken in Edge 158.
- 2026-12-07, agent label `claude`, HUR-010: the banner's lines under the tagline replaced with the
  maintainer's choice, the variants rendered and checked in Edge 158, the README's alt text, the
  brand guidelines and the changelog updated.
- 2026-12-07, agent label `claude`, HUR-010: the site's meta description, social-sharing
  description and manifest description matched to the banner, checked in Edge 158.
- 2026-12-07, agent label `claude`, HUR-010: the maintainer's confirmation of the social-sharing
  description recorded; no code changed.
- 2026-12-07, agent label `claude`, HUR-005: Step 0, parts 1 and 2, at the maintainer's go-ahead:
  `git init` and the baseline commit, then `60a68b3`; this handoff, the plan and the backlog
  updated.
- 2026-12-07, agent label `claude`, HUR-010: the checks no longer stop on a tracked file deleted
  but not yet staged, with a unit test; the never-committed check still sees every tracked file.
- 2026-12-07, agent label `claude`, HUR-005: the licence commit, then `ebdca83`, at the
  maintainer's go-ahead; this handoff, the plan and the backlog updated.
- 2026-12-07, agent label `claude`, HUR-005: Step 0, part 3, at the maintainer's go-ahead: the
  public repository created, the two commits re-made with GitHub's no-reply address (now
  `c85d3e3` and `63088fd`), and `main` pushed; the baseline's CI passed.
- 2026-12-07, agent label `claude`, HUR-010: PR 1's eight commits made locally on the branch
  `pr-1-repository-standard`, split by file; the final tree checked in a clean worktree.
- 2026-12-07, agent label `claude`, HUR-010: the branch pushed and PR 1 opened at the
  maintainer's go-ahead; every check passed.
- 2026-12-07, agent label `claude`, HUR-010: the Codecov comment in `ci.yml` corrected, this
  handoff committed to the PR 1 branch and pushed, and the pull request description corrected, at
  the maintainer's go-ahead.

  PR 1 had been merged before that push, so the commit is not in `main`.
- 2026-12-07, agent label `claude`, HUR-010: the follow-up branch `pr-1-follow-up` and its pull
  request, at the maintainer's go-ahead: the Codecov wording corrected across the repository and
  this handoff brought up to date after the merge.
- 2026-12-07, agent label `claude`, HUR-005: Step 0, part 4, at the maintainer's request: the
  ruleset on `main`, private vulnerability reporting and Dependabot security updates set through
  GitHub's API and read back; the social preview left to the maintainer; this handoff, the plan,
  the backlog, CONTRIBUTING, RELEASING and the changelog updated on the branch
  `record-repository-settings`.
- 2026-12-07, agent label `claude`, HUR-005: PR 3 merged; the three merged branches deleted on
  GitHub and locally at the maintainer's request, after checking each against `main`; the
  maintainer's social preview checked against the social card; this handoff, the plan and the
  backlog updated on the branch `handoff-after-pr-3`.
- 2026-12-07, agent label `claude`, HUR-016: SonarQube Cloud's 14 findings on PR 1 read through
  its public API; seven fixed on the branch `sonarqube-findings` (install scripts off in CI, three
  regular expressions made linear, the name derivation confined to the repository), with tests;
  seven left for the maintainer's review, with reasons.
- 2026-12-07, agent label `claude`, HUR-016: PR 5 merged; the merged branches `handoff-after-pr-3`
  and `sonarqube-findings` deleted on GitHub and locally at the maintainer's request, after
  checking both against `main`; this handoff and the backlog updated on the branch
  `handoff-after-pr-5`.
- 2026-12-07, agent label `claude`, HUR-001, started: the six planned UAT cases dry-run in Edge
  158 against `npm run dev`; UAT-01 corrected to the seed and every step made to name what the
  demo shows; the walk-through left to the analyst, on the branch `hur-001-uat-steps`.
- 2026-12-07, agent label `claude`, HUR-016, continued: SonarQube Cloud's first analysis of
  `main` since PR 1 read through its public API; at the maintainer's request the seven findings it
  failed the quality gate on suppressed with `NOSONAR` and a reason on each line, on the branch
  `sonarqube-nosonar`.
- 2026-12-07, agent label `claude`, HUR-001, continued: Copilot's two review comments on PR 8
  checked and both found right; the UAT script now starts from a reset, runs in order and returns
  to Lifecycle & assurance for UAT-06, and a second dry run in table order in Edge 158 matched
  every expected result; on the branch `uat-run-order`. SonarQube Cloud had not analysed PR 9's
  merge by 21:55 UTC.
- 2026-12-07 to 2026-12-09, agent label `claude`, HUR-016: SonarQube Cloud read with the
  maintainer's SonarQube CLI (the gate, its findings, its analysis history and the missing GitHub
  check suites); at the maintainer's request the session records removed and `session:end` made
  to write none; committed on the branch `uat-run-order` with the UAT fix, at the maintainer's
  go-ahead.
- 2026-12-09, agent label `claude`, HUR-001: PR 10's squashed merge recorded, the merged local
  branch deleted at the maintainer's request, on the branch `handoff-after-pr-10`.
- 2026-12-09, agent label `claude`, HUR-016: after the maintainer gave SonarQube Cloud's GitHub app
  access, its analysis of `main` read with the CLI (gate passed, no open finding) and recorded in
  this handoff, the backlog and the changelog, on the branch `handoff-after-pr-10`.
- 2026-12-09, agent label `claude`, HUR-010: SonarQube Cloud's analysis of PR 11 and of its merge
  recorded; the session prompt and the start-of-session check made to choose the task themselves,
  from the handoff, Git and the plan's order, with AGENTS.md, the plan and the changelog to
  match, on the branch `handoff-pr-analysis-and-prompt`.
- 2026-12-09, agent label `codex`, HUR-003: reconciled Git and GitHub through #12, then took the
  browser tests while analyst UAT waited. Added the local Playwright and axe suite and its CI
  job. The initial restricted Windows run passed all ten tests after the local server was stopped
  manually. The Node.js 26.14.0 run exited cleanly with ten passing tests and zero axe
  violations on the five views. GitHub Actions and analyst UAT were NOT RUN.
- 2026-12-09, agent label `codex`, HUR-003: resumed with the maintainer's approval to commit,
  push and open the browser-test pull request. The session-start `npm run check` passed again
  with 60 tests and 100% domain coverage. Opened GitHub #13. Its first browser job and the four
  required checks passed. Updated the CI installer invocation after SonarQube Cloud flagged it.
  On Node.js 26.14.0, `npm run check` passed again (60 tests, 100% domain coverage) and
  `npm run lint:md` found zero issues across 37 files. The locked Playwright binary reported
  the expected headless Chromium build in a Windows installer dry run.
