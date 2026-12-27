<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/assets/brand/banner-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="public/assets/brand/banner-light.svg">
    <img width="100%" src="public/assets/brand/banner-light.svg" alt="HuR, technology as a resource for humans">
  </picture>
</p>

<p align="center">
  <a href="https://github.com/iarjunganesh/hur/actions/workflows/ci.yml"><img src="https://github.com/iarjunganesh/hur/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://sonarcloud.io/summary/new_code?id=iarjunganesh_hur"><img src="https://sonarcloud.io/api/project_badges/measure?project=iarjunganesh_hur&amp;metric=alert_status" alt="SonarQube Cloud quality gate"></a>
  <a href="https://codecov.io/gh/iarjunganesh/hur"><img src="https://codecov.io/gh/iarjunganesh/hur/graph/badge.svg" alt="Codecov coverage"></a>
  <a href="https://github.com/iarjunganesh/hur/releases/latest"><img src="https://img.shields.io/badge/release-latest-2ea44f?logo=github&amp;logoColor=white" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/code-AGPL--3.0--or--later-3D7E9A" alt="Code licence: AGPL-3.0-or-later"></a>
  <a href="LICENSE-DOCS"><img src="https://img.shields.io/badge/docs%20%26%20data-CC%20BY%204.0-EF9421" alt="Documentation and data licence: CC BY 4.0"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-7.1.2-3178C6?logo=typescript&amp;logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Next.js-16.5.3-222222?logo=nextdotjs&amp;logoColor=white" alt="Next.js">
  <img src="https://img.shields.io/badge/React-19.3.1-146A83?logo=react&amp;logoColor=white" alt="React">
  <img src="https://img.shields.io/badge/Node.js-26_LTS-5FA04E?logo=nodedotjs&amp;logoColor=white" alt="Node.js LTS">
  <img src="https://img.shields.io/badge/Transformers.js-4.3.2-FFD21E?logo=huggingface&amp;logoColor=black" alt="Transformers.js">
  <img src="https://img.shields.io/badge/model-multilingual--e5--small-FFD21E?logo=huggingface&amp;logoColor=black" alt="Embedding model: multilingual-e5-small">
  <img src="https://img.shields.io/badge/tests-node%3Atest-339933?logo=nodedotjs&amp;logoColor=white" alt="Tests: the Node.js test runner">
</p>

# Who verified that the leaver's access was revoked?

An offboarding case can collect reports across IT, Security, Finance, Payroll and Operations while a required task
still needs review. **HuR makes that gap visible.** A task owner or a simulated agent submits an
evidence reference. The HR reviewer can verify it, return it with a reason, or reopen it later.
The case closes only after HR verifies every required task.

HuR is a working portfolio project for HR operations and software engineering. All people,
policies and evidence are synthetic. Try the [public static demo](https://hur.arjunganesh.dev/)
or run it locally with no account or API key.

[Run the demo](#run-the-demo) · [Try the department agents](#try-the-department-agents) ·
[See the architecture](docs/engineering/architecture/overview.md) · [Read the product vision](docs/product/vision.md)

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/design/screenshots/lifecycle-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="docs/design/screenshots/lifecycle.png">
    <img src="docs/design/screenshots/lifecycle.png" width="100%" alt="Open offboarding case W02 in the static export with HR reviewer, Task owner and Auditor views, dispute scenario control, operational summary, packet exports and per-task verifier and escalation metadata.">
  </picture>
</p>

*Static export demo (`W02` offboarding). Shows `HR reviewer`, `Task owner` and read-only `Auditor`
views, operational summary, JSON/Markdown evidence packet exports, per-task verifier and escalation
metadata, and the `Load dispute scenario` walkthrough.*

## Run the demo

Requires Node.js 26+.

```sh
npm ci --ignore-scripts
npm run dev
```

Open <http://localhost:3000/#lifecycle/W02>. This is the static demo, which saves progress in your
browser. In the **W02** offboarding case:

1. As **HR reviewer**, return **Revoke account access** with the reason **Evidence incomplete**.
2. Switch to **Task owner**, select **IT**, and submit `DEMO-IT-007`. The task moves to **Awaiting review**.
3. Switch back to **HR reviewer** and verify the reference. The case stays open while other required
   tasks await review. Open **Case activity** to see who reported and who verified the task.

Use **Reset synthetic workspace** to repeat the walkthrough.

## Try the department agents

Follow the [local PostgreSQL setup](CONTRIBUTING.md#optional-local-database-mode), then start the
agents-enabled mode:

```sh
npm run dev:database -- --agents
```

In **W02**, choose **Request agent report** on an eligible department task or **Run department
orchestrator** for the case. HuR's Next.js server sends requests over A2A 1.0 to the local
`Orchestrator` agent and five department agents (`IT`, `Payroll`, `Operations`, `Security`,
`Finance`). Each department returns a synthetic receipt matching the case, task and attempt; the
report appears in the review queue for separate HR verification. Duplicate receipts are rejected,
and a failed reply leaves task progress unchanged.

As an **experiment**, the HR reviewer can also request an AI-drafted case briefing. Add `--briefing=local` (a Nemotron model on
your own NVIDIA GPU, not yet tested) or `--briefing=nvidia` (NVIDIA's hosted trial API, with your own key). Drafts can
be wrong, are never evidence and are not saved. See the [setup](CONTRIBUTING.md#optional-case-briefings-experiment)
and the [decision and observed errors](docs/engineering/decisions/012-case-briefing-nemotron.md).

The department agents and orchestrator use fixed rules on loopback. Live system connectors and
interoperability with third-party A2A agents are outside the demonstrated scope.
[Architecture](docs/engineering/architecture/overview.md) · [Agent decisions](docs/engineering/decisions/008-department-agents-a2a.md) · [Multi-agent & orchestrator ADR](docs/engineering/decisions/011-multi-department-agents-and-orchestrator.md)

## What the project demonstrates

| Question | Where to look |
| --- | --- |
| What evidence should HR expect, and what happens when it's incomplete? | The [product vision](docs/product/vision.md) and [evidence-gate diagram](docs/engineering/architecture/overview.md#evidence-gate) explain the controls and reopening rules. |
| How does the demo track cases and workforce status? | **Lifecycle** shows declarative playbooks, cross-case stakeholder inbox queues, task ownership, review, dispute/reopen history, and JSON/Markdown evidence packet exports. **Workforce** summarises headcount, handoff bottlenecks and escalations on the eight-person roster; a separate [100-person synthetic dataset](huggingface/dataset/README.md) is available for analysis. |
| How do two search methods handle the same policies? | **Policies** searches fictional English and Swedish policies. Try `annual leave` or `semester` with the offline keyword baseline, then opt into browser embeddings to compare results. The [five-case smoke comparison](docs/product/plan.md#pr-7-transformersjs-bundled-and-measured-hur-002) records where they differed. |

## Engineering and verification

The static export uses Next.js, React and browser storage. The optional local server stores
synthetic progress and events in PostgreSQL. Both modes use Zod to validate inputs and XState to
enforce the evidence gate. The optional Transformers.js worker retrieves policy passages.

```sh
npm run check
npm run eval
npm run lint:md
npm exec -- playwright install chromium --only-shell
npm run test:browser
```

The repository check enforces full line, branch and function coverage for the domain rules and
task machine. Playwright and axe exercise the exported application. Database and A2A integration
tests have their own [local setup](CONTRIBUTING.md#optional-local-database-mode). See the
[claim matrix](docs/product/claims.md) for what the checks support.

The [held-out retrieval evaluation](research/README.md) compares the app's keyword search with
a CPU PyTorch E5 checkpoint on 40 synthetic English and Swedish queries.

## Project links

- [Docs index](docs/README.md), [delivery plan](docs/product/plan.md), and [changelog](CHANGELOG.md)
- [Contributing](CONTRIBUTING.md), [repository rules](AGENTS.md), and [handoff](HANDOFF.md)
- [Private vulnerability reporting](SECURITY.md)

## Licence

Code is [AGPL-3.0-or-later](LICENSE). Docs, diagrams and synthetic data are
[CC BY 4.0](LICENSE-DOCS). The adapted [name list](huggingface/dataset/README.md#names) requires
credit to Statistics Sweden. The HuR name and brand assets are reserved.
[Licensing decision](docs/engineering/decisions/005-licensing.md)
