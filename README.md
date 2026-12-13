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
  <a href="LICENSE"><img src="https://img.shields.io/badge/code-AGPL--3.0--or--later-3D7E9A" alt="Code licence: AGPL-3.0-or-later"></a>
  <a href="LICENSE-DOCS"><img src="https://img.shields.io/badge/docs%20%26%20data-CC%20BY%204.0-EF9421" alt="Documentation and data licence: CC BY 4.0"></a>
</p>

<details>
<summary><strong>Toolchain</strong></summary>
<br>
<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-7.0.2-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Next.js-16.5.1-222222?logo=nextdotjs&logoColor=white" alt="Next.js">
  <img src="https://img.shields.io/badge/React-19.3.1-146A83?logo=react&logoColor=white" alt="React">
  <img src="https://img.shields.io/badge/Node.js-26_LTS-5FA04E?logo=nodedotjs&logoColor=white" alt="Node.js LTS">
  <img src="https://img.shields.io/badge/Transformers.js-4.3.2-FFD21E?logo=huggingface&logoColor=black" alt="Transformers.js">
  <img src="https://img.shields.io/badge/model-multilingual--e5--small-FFD21E?logo=huggingface&logoColor=black" alt="Embedding model: multilingual-e5-small">
  <img src="https://img.shields.io/badge/tests-node%3Atest-339933?logo=nodedotjs&logoColor=white" alt="Tests: the Node.js test runner">
</p>
<p align="center"><sub>Dependencies are pinned exactly; a reviewed pull request refreshes them
after each release (<a href="docs/engineering/releasing.md">release guide</a>). Some pins may
lag the latest stable versions between refreshes.</sub></p>
</details>

## The problem

An offboarding checklist can say access was removed without showing what was reviewed.
**HuR makes that distinction visible:** a reported task is not a verified task, and a case
cannot close until every required task has a verified evidence reference.

This is a synthetic portfolio prototype, not a connection to real HR, IT or payroll systems.
Its references and reviewer roles are simulated; they do not prove an action occurred.

## See it in action

<p align="center">
  <img src="docs/design/screenshots/lifecycle.png" width="100%" alt="HuR's lifecycle case queue beside the selected offboarding case, with required task progress and evidence review controls.">
</p>

The screenshot predates the Next.js migration; see the [capture notes](docs/design/screenshots/README.md).

**Try a review:**

1. Open **W02 Offboarding** and, as HR reviewer, return the access task for incomplete evidence.
2. Switch to **Task owner**, select **IT**, and submit `DEMO-IT-007`.
3. Switch back to **HR reviewer** and verify it. Each required task needs its own verified reference
   before the case closes; reopening one returns the case to review.

In the static export, state and activity stay in this browser. **Reset synthetic workspace**
restores the seed.

## What you can explore

| Area | What it demonstrates |
| --- | --- |
| **Lifecycle** | Onboarding and offboarding cases, simulated task owners, HR review, evidence gates and reopening. |
| **Workforce** | An overview of eight fictional employees and their workflows; a separate [100-person dataset](huggingface/dataset/README.md) is generated from a fixed seed. |
| **Policies** | English and Swedish fictional passages, with keyword search or opt-in browser embeddings. Try `annual leave` or `semester`. |
| **Business analysis** | A fictional case study and the [seven-case HR lifecycle UAT run](docs/lifecycle/UAT.md) completed by the maintainer and analyst. |
| **Engineering** | The evidence rule, architecture and checks behind the prototype. |

Semantic retrieval downloads model files only when selected. The local comparison with the
keyword baseline is a small smoke test, not a benchmark; see the [claim matrix](docs/product/claims.md).

## Run locally

Requires Node.js 26+.

```sh
npm ci --ignore-scripts
npm run dev
```

Open <http://localhost:3000>. This builds and serves the static export with its generated Content
Security Policy (CSP). No accounts or API keys are needed. An **opt-in local database
mode** uses Docker, PostgreSQL and pgvector; setup and limitations are in
[Contributing](CONTRIBUTING.md#optional-local-database-mode). No hosted database or public demo is deployed.

## How it works

- **Evidence before closure:** XState models reported and verified tasks; required tasks determine
  case status. An owner cannot resubmit verified work until HR reopens it.
- **Boundaries before trust:** Zod validates the synthetic seed, saved progress, evidence and
  search input. Invalid seed data blocks rendering; malformed browser state restores defaults with
  a notice. Optional malformed history and notes are discarded.
- **Retrieval, not generation:** keyword overlap is the offline baseline; the optional
  Transformers.js worker returns nearby passages and similarity scores, not confidence.
- **Local by default:** the static export uses browser storage. The separate local database mode
  validates commands server-side and records events; it has no authenticated roles.

## Verify the work

```sh
npm run check
npm run eval
npm run lint:md
npm exec -- playwright install chromium --only-shell
npm run test:browser
```

`check` enforces 100% line, branch and function coverage for the domain rules and task machine.
Playwright and axe check browser workflows and accessibility rules; `eval` is a five-case keyword
smoke set. See the [claim matrix](docs/product/claims.md) for what these checks support and
[Contributing](CONTRIBUTING.md#optional-local-database-mode) for the database integration tests.

## Documentation

- The [architecture](docs/engineering/architecture/overview.md) covers the static export and
  local database mode. The [delivery plan](docs/product/plan.md) tracks the remaining work.
- [Product overview](docs/product/overview.md) and [ADR-007](docs/engineering/decisions/007-evidence-layer.md)
  describe the direction: an evidence layer between HR, IT and payroll systems, planned, not built.
- [Docs index](docs/README.md), [changelog](CHANGELOG.md) and [handoff](HANDOFF.md) record
  decisions and current work.
- [Agent and contributor rules](AGENTS.md) cover checks, session locks and approval gates.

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

[ADR-005](docs/engineering/decisions/005-licensing.md) has the details. `CITATION.cff` and Zenodo archiving
of releases come with the first release.

## Disclaimer

HuR is a portfolio prototype, not HR software. Every person, policy and evidence reference in it is
fictional. It does not rank, reject or monitor anyone, and it makes no legal or regulatory
compliance claim; human review is necessary, and not a compliance guarantee. The business-analysis
documents are templates until the analyst reviews them
([`docs/lifecycle/contributions.md`](docs/lifecycle/contributions.md)).
