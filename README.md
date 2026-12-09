<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/assets/brand/banner-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="public/assets/brand/banner-light.svg">
    <img width="100%" src="public/assets/brand/banner-light.svg" alt="HuR, H∪R: Technology as a resource for humans. HR workflows that close on evidence, not reports. Workforce analytics on synthetic data. Project 0x4852.">
  </picture>
</p>

<p align="center">
  <strong>HR workflows that close on evidence, not on reports.</strong><br>
  A workforce-intelligence and responsible-HR-automation prototype in strict TypeScript, on synthetic
  data only.<br>
  No accounts, no API keys, and no automated decisions about people.
</p>

<p align="center">
  <a href="https://github.com/iarjunganesh/hur/actions/workflows/ci.yml"><img src="https://github.com/iarjunganesh/hur/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://sonarcloud.io/summary/new_code?id=iarjunganesh_hur"><img src="https://sonarcloud.io/api/project_badges/measure?project=iarjunganesh_hur&metric=alert_status" alt="SonarQube Cloud quality gate"></a>
  <a href="https://codecov.io/gh/iarjunganesh/hur"><img src="https://codecov.io/gh/iarjunganesh/hur/graph/badge.svg" alt="Codecov coverage"></a>
  <a href="https://github.com/iarjunganesh/hur/releases"><img src="https://img.shields.io/github/v/release/iarjunganesh/hur?include_prereleases&label=release" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/code-AGPL--3.0--or--later-3D7E9A" alt="Code licence: AGPL-3.0-or-later"></a>
  <a href="LICENSE-DOCS"><img src="https://img.shields.io/badge/docs%20%26%20data-CC%20BY%204.0-EF9421" alt="Documentation and data licence: CC BY 4.0"></a>
</p>

<details>
<summary><strong>Toolchain</strong></summary>
<br>
<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-7.0.2-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Node.js-26_LTS-5FA04E?logo=nodedotjs&logoColor=white" alt="Node.js LTS">
  <img src="https://img.shields.io/badge/Transformers.js-4.3.2-FFD21E?logo=huggingface&logoColor=black" alt="Transformers.js">
  <img src="https://img.shields.io/badge/model-multilingual--e5--small-FFD21E?logo=huggingface&logoColor=black" alt="Embedding model: multilingual-e5-small">
  <img src="https://img.shields.io/badge/tests-node%3Atest-339933?logo=nodedotjs&logoColor=white" alt="Tests: the Node.js test runner">
  <img src="https://img.shields.io/badge/runtime%20npm%20code-none-555555" alt="Runtime npm code: none">
</p>
<p align="center"><sub>Every pin is exact and on its latest stable release. After each release a
reviewed pull request moves them on (<a href="docs/RELEASING.md">RELEASING.md</a>).</sub></p>
</details>

## Why HuR

An offboarding checklist can close on reports alone. IT says access is revoked, payroll says the
final pay is handled, operations says the laptop is back, and the case is marked complete. Nothing
in that process checks that any of it happened.

HuR is a portfolio prototype built around the opposite rule: **reported is not verified.** A task
moves from *reported* to *verified* only with an evidence reference, and a workflow completes only
when every required task is verified. Around that rule sit a small workforce overview and a policy
library in English and Swedish that retrieves passages and never generates advice.

The name is the set union H∪R, humans ∪ resources; its engineering codename, 0x4852, is the ASCII
bytes of H and R.

## What you can do in the demo

| View | What it does |
| --- | --- |
| **Overview** | Headcount, joiners and leavers, verified workflows and headcount by team, computed from eight synthetic people |
| **Lifecycle and assurance** | Move onboarding and offboarding tasks through pending, reported and verified; verifying needs a reference; every change lands in a local event history. The evidence-gate diagram below is there too, and each part explains itself when you click it |
| **Policy retrieval** | Search eight fictional policies in English and Swedish with an offline keyword baseline, or opt in to multilingual embeddings that run in your browser |
| **Business analysis** | The requirements, process, KPI and UAT templates the analyst works from, and the offboarding process diagram with clickable parts |
| **Engineering** | How the prototype is built, with a clickable system diagram, and what is planned |

<p align="center">
  <img src="docs/screenshots/overview.png" width="49%" alt="The overview: headcount 8, active 6, one joining and one leaving, 0 of 2 workflows verified, headcount by team, and the start of the roster of fictional people, beginning with Thomas Sjöberg and Elisabeth Johansson.">
  <img src="docs/screenshots/knowledge.png" width="49%" alt="Policy retrieval: the keyword baseline finds the fictional annual-leave policy for the query annual leave.">
</p>

## How a workflow completes

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/architecture/evidence-gate-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="docs/architecture/evidence-gate-light.svg">
    <img width="100%" src="docs/architecture/evidence-gate-light.svg" alt="A task moves from pending to reported, and to verified only with an evidence reference of at most 120 characters; reopening returns it to pending and clears the reference. A workflow is complete only when every required task is verified; review while any is reported or verified; pending when nothing is reported; blocked with no required task. The reference is simulated, and saved state that does not match the seed is discarded. An animation follows one task: reported, held at the gate until it has a reference, verified, then reopened.">
  </picture>
</p>

The rules are pure functions in [`src/web/lib/domain.ts`](src/web/lib/domain.ts), covered to 100%
of lines, branches and functions. Saved browser state that does not match the seed is discarded,
not trusted. The evidence reference is typed by a person, so in this demo it is **simulated, not
independent proof**, and the event history is local and editable, not an audit trail.

<details>
<summary><strong>The lifecycle view, full page</strong></summary>
<br>
<p align="center">
  <img src="docs/screenshots/lifecycle.png" width="80%" alt="The lifecycle view: onboarding for the fictional Gun Andersson in review with one task verified, one reported and one pending; offboarding for the fictional Simon Nilsson complete with every task verified against a demo reference; the clickable evidence-gate diagram; and the local event history.">
</p>
</details>

## What works today, and what doesn't

[`docs/CLAIMS.md`](docs/CLAIMS.md) bounds every public claim; this is the short version.

| Area | Works today | Not yet |
| --- | --- | --- |
| Evidence-gated workflows | Two demo workflows; nothing completes without a verified reference; rules at 100% coverage | Real connectors, authenticated reviewers and independently observed evidence |
| Saved state | Kept in the browser, validated on load, resettable | A server, a database or a tamper-evident audit log |
| Keyword retrieval | English and Swedish, 5 of 5 synthetic smoke cases (`npm run eval`) | A benchmark: five cases are a smoke test |
| Semantic retrieval | Opt-in [multilingual-e5-small](https://huggingface.co/Xenova/multilingual-e5-small) at a pinned revision, run by Transformers.js in the browser; seen working once in Edge 158 | Measured latency and accuracy, and an automated test ([HUR-002](docs/BACKLOG.md)) |
| Security headers | A strict Content-Security-Policy and the usual headers, in `vercel.json` and sent by the local server | Observed on a host: nothing is deployed yet |
| Synthetic workforce | A [100-person workforce](huggingface/dataset/README.md) generated from a fixed seed, with no protected characteristics and no pay; `npm run check` fails if the file drifts from its generator | Used by the site, which still counts its eight demo people; published on Hugging Face |
| Fictional people | Realistic names on the site and in the dataset: a first name and a surname drawn independently from names that at least 200 people in Sweden carry (Statistics Sweden, 2020), with nothing else depending on the name. Each name on the site is one an estimated 20 or more people share ([ADR-006](docs/decisions/006-realistic-names.md)) | A guarantee: each common name is also some real people's, and a pasted real record made of two listed parts would pass the name check |
| Accessibility | axe checks all five views against its WCAG 2.2 AA rules in headless Chromium; Playwright exercises the keyboard skip link; declared colour pairs are checked for the site and both diagram themes | Full accessibility audit |
| Stack | TypeScript, strict, compiled to a static site | Next.js, React, Zod, XState, PostgreSQL with pgvector, Python research (planned) |

## Where HuR is heading

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/architecture/stack-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="docs/architecture/stack-light.svg">
    <img width="100%" src="docs/architecture/stack-light.svg" alt="Technology boundaries. HuR application: TypeScript built, Next.js and React planned. Business logic: TypeScript domain rules built, Zod and XState planned. AI inference: Transformers.js and Hugging Face built as an opt-in adapter. Persistence: PostgreSQL and pgvector planned. AI research and evaluation: Python, PyTorch and Hugging Face planned.">
  </picture>
</p>

Solid chips are built; dashed ones are planned. The target is set in
[ADR-004](docs/decisions/004-typescript-and-target-stack.md), and
[`docs/PR-PLAN.md`](docs/PR-PLAN.md) orders it into one reviewable pull request per step: browser
tests first, then Next.js and React, Zod at every boundary, XState for the lifecycle, a bundled and
measured embedding model, PostgreSQL with pgvector, and Python research and evaluation.

## Architecture

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/architecture/system-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="docs/architecture/system-light.svg">
    <img width="100%" src="docs/architecture/system-light.svg" alt="How the site runs today. Build: npm run build compiles src/web TypeScript into public/app.js and public/lib, and Vercel runs it on deploy. In the browser, the UI uses the pure domain rules, localStorage with simulated state validated on load, the synthetic seed, and the opt-in embedding adapter, which downloads Transformers.js at an exact version from jsDelivr and model files at a pinned revision from Hugging Face. The checks run on the current Node.js LTS.">
  </picture>
</p>

A static site: no server, no accounts and no API keys. The browser code is strict TypeScript in
[`src/web/`](src/web/), compiled into `public/`, and the site ships no npm code. More in
[`docs/architecture/OVERVIEW.md`](docs/architecture/OVERVIEW.md).

## Quick start

Requires Node.js 26+. Works the same in PowerShell, Git Bash, macOS and Linux.

```sh
npm ci --ignore-scripts  # installs the pinned development tools
npm run dev   # builds, then serves http://localhost:3000 with the headers vercel.json declares
```

Use the sidebar. Workflow state persists in this browser, and the lifecycle view can reset it. The
keyword search works offline. Semantic search is opt-in: it downloads about 120 MB of model files
from jsDelivr and Hugging Face and runs them in your browser. Use fictional queries only.

The checks CI runs:

```sh
npm run check     # types, build, docs, site safety, contrast, diagrams, the workforce data, tests with 100% domain coverage
npm run eval      # the keyword-retrieval smoke set (5 synthetic cases; not a benchmark)
npm run lint:md   # Markdown lint
npm exec -- playwright install chromium --only-shell  # once per pinned browser version
npm run test:browser  # five views, lifecycle, search, keyboard navigation and axe
```

## Documentation

| Read | For |
| --- | --- |
| [`AGENTS.md`](AGENTS.md) | The rules, commands and definition of done, for people and coding agents alike |
| [`HANDOFF.md`](HANDOFF.md) | The current state and the next step |
| [`docs/`](docs/README.md) | Product, backlog, claims, the pull request plan, architecture, decisions, brand and the BA templates |
| [`CHANGELOG.md`](CHANGELOG.md) | What became true in each version, and how it was checked |

## Contributing

Issues and small, focused pull requests are welcome; start with
[`CONTRIBUTING.md`](CONTRIBUTING.md). Synthetic data only: never real CVs, employee or candidate
details, or personal identity numbers, in code, issues or tests. Report vulnerabilities privately,
as [`SECURITY.md`](SECURITY.md) describes.

## Licence

| What | Licence |
| --- | --- |
| The code | [AGPL-3.0-or-later](LICENSE): if you run a modified copy as a service, offer its users the source |
| The documentation, diagrams and synthetic data | [CC BY 4.0](LICENSE-DOCS): reuse them with credit |
| The name list, [`names-sweden-2020.json`](huggingface/dataset/README.md#names) | Statistics Sweden's, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), adapted to names and totals: credit Statistics Sweden (SCB) |
| The HuR name, logo, banner and icons | Not licensed: a fork must rebrand |

[ADR-005](docs/decisions/005-licensing.md) has the details. `CITATION.cff` and Zenodo archiving
of releases come with the first release.

## Disclaimer

HuR is a portfolio prototype, not HR software. Every person, policy and evidence reference in it is
fictional. It does not rank, reject or monitor anyone, and it makes no legal or regulatory
compliance claim; human review is necessary, and not a compliance guarantee. The business-analysis
documents are templates until the analyst reviews them
([`docs/ba/CONTRIBUTIONS.md`](docs/ba/CONTRIBUTIONS.md)).
