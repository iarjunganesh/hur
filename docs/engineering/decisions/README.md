# HuR decision records

These records capture the decisions that constrain the implementation. They are short by design;
[`../architecture/overview.md`](../architecture/overview.md) explains how they fit together. A
record that a later decision changes is amended in place, with a dated note, so the reasoning
stays readable.

| ADR | Decision | Status |
| --- | --- | --- |
| [001](001-runtime.md) | A dependency-free static first slice: plain JavaScript modules, no build, no install | Accepted 2026-12-05; **superseded in part by ADR-004 on 2026-12-06**: TypeScript on Node.js 26 now |
| [002](002-evidence.md) | A workflow completes only when every required task is verified with an evidence reference; a report alone never closes it | Accepted 2026-12-05 |
| [003](003-repository-standard.md) | Adopt the maintainer's repository standard: no AI attribution, Codecov and SonarQube Cloud, theme-aware SVG renders instead of Mermaid, and the latest stable versions | Accepted 2026-12-06; Codecov reports and SonarQube Cloud was imported, both on 2026-12-07 |
| [004](004-typescript-and-target-stack.md) | TypeScript on Node.js 26, with the target stack arriving one pull request at a time, each at its latest stable version | Accepted 2026-12-06. Static export merged in #16; Zod in #17; XState in #18; embedding worker in #19; local database mode in [#20](https://github.com/iarjunganesh/hur/pull/20). |
| [005](005-licensing.md) | AGPL-3.0-or-later for code, CC BY 4.0 for documentation and synthetic data, the HuR name and logo reserved; the repository is public | Accepted 2026-12-06 |
| [006](006-realistic-names.md) | Realistic, fictional names in place of "Demo Person": a first name and surname drawn independently, weighted by carriers, from Statistics Sweden's 2020 name statistics (CC BY 4.0), with no country of birth and nothing else depending on the name | Accepted 2026-12-06 |
| [007](007-evidence-layer.md) | HuR is positioned as an evidence layer between HR, IT and payroll systems: AI gathers evidence and never decides about people; commercial use waits for a validation gate | Accepted 2026-12-10; the evidence layer is **planned, not built** |
| [008](008-department-agents-a2a.md) | Local IT, Payroll and Operations agents use fixed rules and report synthetic evidence for human review over A2A | Accepted 2026-12-10 (`#23`, `69834d5`). Amended 2026-12-17 by [ADR-011](011-multi-department-agents-and-orchestrator.md) (expanded to 5 departments + Orchestrator) |
| [009](009-static-export-csp.md) | Hash reviewed framework bootstrap scripts at build time and package document-specific CSP headers with the Next.js static export | Merged in #16; custom-domain headers verified |
| [010](010-composable-playbooks-and-handoffs.md) | Composable declarative playbooks, DAG dependencies, cross-case stakeholder inbox, synthetic evidence packets, and retention of synthetic data | Local implementation verified for `HUR-018` and `HUR-019`; Phase 3 live connectors and production deployment gated by ADR-007 |
| [011](011-multi-department-agents-and-orchestrator.md) | Five A2A department agents (`IT`, `Payroll`, `Operations`, `Security`, `Finance`), A2A Case Orchestrator, and Phase 3 synthetic building blocks | Local implementation verified for `HUR-020` and `HUR-021`; production deployment gated by ADR-007 |
| [012](012-case-briefing-nemotron.md) | Keep HuR's A2A layer instead of NVIDIA's discontinued agent toolkit, and add an opt-in agent that drafts case briefings with an open-weight Nemotron model | Accepted 2026-12-28 as an experiment; implemented on a branch, not merged. Local model NOT RUN |

New decisions take the next number. Status distinguishes planned components, implementations
in an open pull request, and merged components. An implementation in review is not described as merged.
