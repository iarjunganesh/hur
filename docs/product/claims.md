# Claim matrix

Use these bounds when describing HuR in the README, portfolio, CV or a public post.
The [handoff](../../HANDOFF.md) records verification and `npm run check:docs` flags unsupported claims.

| Area | Safe claim | Limit |
| --- | --- | --- |
| Evidence gate | Every required task needs a verified reference before closure. XState task machines and domain rules have full line, branch and function coverage, including generated lifecycle paths. | A person supplies the simulated reference. It is not independent proof. XState is in review in [#18](https://github.com/iarjunganesh/hur/pull/18). |
| Lifecycle workspace | Local case queue, synthetic case creation and simulated owner and reviewer views. | Roles are selected by the visitor. Timing guidance is illustrative. |
| Saved state and activity | Malformed saved state fails closed, including a verified task whose reference live verification would reject. Local activity is capped at 200 events. | Browser storage is editable. |
| Input boundaries | Zod validates seed, saved progress, evidence and policy-search input with inferred types. Invalid seed data blocks rendering; malformed saved workflows restore defaults with a notice. | Optional malformed history and notes are discarded. Shape validation does not prove evidence or prevent browser-storage edits. |
| Keyword retrieval | English and Swedish keyword search passed 5 of 5 synthetic smoke cases. | The score counts term overlap. The cases are not a benchmark. |
| Semantic retrieval | Opt-in embedding search worked for one Swedish query in Edge 158 on the pre-migration app. The static export checks opt-in loading with a simulated adapter. | A real model run after migration and comparative measurements are pending. It retrieves passages and scores are similarities. |
| Synthetic data | Fictional people use randomly drawn name parts from a credited Statistics Sweden list. Tests check eligible names, record shape and the site's sharing threshold. | Matching names can belong to real people. Pattern scans reduce risk. [ADR-006](../engineering/decisions/006-realistic-names.md). |
| Security headers | The static export carries the base policy and document-specific bootstrap hashes. Chromium verifies local CSP enforcement. | The proposed host, `hur.arjunganesh.dev`, is undeployed. |
| Accessibility | Five views have automated axe WCAG 2.2 AA checks, keyboard skip-link coverage and contrast checks. | A full audit and reduced motion inside README images remain unverified. |
| Stack | Next.js and React export the TypeScript site as static files. Zod boundaries are merged; XState task machines are in review in [#18](https://github.com/iarjunganesh/hur/pull/18). | PostgreSQL, pgvector, department agents over A2A and Python research are planned. [PR plan](plan.md). |
| Positioning | HuR is designed as an evidence layer between HR, IT and payroll systems ([ADR-007](../engineering/decisions/007-evidence-layer.md)). | Connectors and agents are planned. The problem it addresses is a hypothesis until the discovery interviews report. |
| Analyst contribution | The analyst and maintainer completed seven synthetic onboarding and offboarding UAT cases. | Cite the [contribution record](../lifecycle/contributions.md) for what the analyst did. |
| Decisions about people | HuR is a synthetic workflow portfolio with human review. | No compliance claim or automated rejection, ranking or employee surveillance. |
