# Claim matrix

Use these bounds when describing HuR in the README, portfolio, CV or a public post.
The [handoff](../../HANDOFF.md) records verification and `npm run check:docs` flags unsupported claims.

| Area | Safe claim | Limit |
| --- | --- | --- |
| Evidence gate | Every required task needs a verified reference before closure. XState task machines and domain rules have full line, branch and function coverage, including generated lifecycle paths. | A simulated owner or agent can submit a reference for human review. References are synthetic. XState merged in [#18](https://github.com/iarjunganesh/hur/pull/18). |
| Lifecycle workspace | Local case queue, synthetic case creation and simulated owner and reviewer views. | Roles are selected by the visitor. Timing guidance is illustrative. |
| Saved state and activity | Malformed saved state fails closed, including a verified task whose reference live verification would reject. Browser activity is capped at 200 events; the local database mode also records commands in an append-only table. | Browser storage and the local database can be modified by their users; they are not tamper-proof. |
| Input boundaries | Zod validates seed, saved progress, evidence and policy-search input with inferred types. Invalid seed data blocks rendering; malformed browser-saved workflows restore defaults with a notice. Invalid database workflows block loading. | Optional malformed history and notes are discarded. Shape validation does not prove evidence or prevent browser-storage edits. |
| Keyword retrieval | English and Swedish keyword search passed 5 of 5 synthetic smoke cases. | The score counts term overlap. The cases are not a benchmark. |
| Semantic retrieval | The HUR-002 worker retrieved the expected top passage for 4/4 answerable synthetic smoke cases in local Chromium 159; keyword search also matched 4/4 and returned no result for the unrelated fifth case. The model returned a passage for that case. | One local run, not a benchmark. No relevance threshold: the model returns the nearest three passages when available. Scores are similarities, not confidence. See the [plan](plan.md#pr-7-transformersjs-bundled-and-measured-hur-002) for measurements and licence limits. |
| Synthetic data | Fictional people use randomly drawn name parts from a credited Statistics Sweden list. Tests check eligible names, record shape and the site's sharing threshold. | Matching names can belong to real people. Pattern scans reduce risk. [ADR-006](../engineering/decisions/006-realistic-names.md). |
| Security headers | The static export carries the base policy and document-specific bootstrap hashes. Chromium verifies local CSP enforcement. | The proposed host, `hur.arjunganesh.dev`, is undeployed. |
| Accessibility | Five views have automated axe WCAG 2.2 AA checks, keyboard skip-link coverage and contrast checks. | A full audit and reduced motion inside README images remain unverified. |
| Stack | Next.js and React export the TypeScript site as static files. An opt-in local server uses PostgreSQL and pgvector. | Hosted persistence and Python research are planned. [PR plan](plan.md). |
| Simulated agents | In local database mode, IT, Payroll and Operations return synthetic reports over A2A 1.0 for HR review. | Tested with HuR's own agents. Real HR and IT systems, independent verification and interoperability with other A2A implementations are outside the evidence. [ADR-008](../engineering/decisions/008-department-agents-a2a.md). |
| Positioning | HuR is designed as an evidence layer between HR, IT and payroll systems ([ADR-007](../engineering/decisions/007-evidence-layer.md)). | Live connectors are planned. Discovery interviews will test the problem hypothesis. |
| Analyst contribution | The analyst and maintainer completed seven synthetic onboarding and offboarding UAT cases. | Cite the [contribution record](../lifecycle/contributions.md) for what the analyst did. |
| Decisions about people | HuR is a synthetic workflow portfolio with human review. | No compliance claim or automated rejection, ranking or employee surveillance. |
