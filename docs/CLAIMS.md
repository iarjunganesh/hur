# Claim matrix

- **Reviewed:** 2026-12-06, against the working tree of PR 1 (not yet committed or deployed).
- **Purpose:** the gate for every public statement about HuR: the README, the site, a CV, a post
  or a Hugging Face card. `Implemented` and `Tested` describe the code; `Observed` means someone
  watched it work in a real browser or deployment and the handoff says so.
  A claim marked **No** in the last column must not be made; a **Narrowed** claim must use the
  wording in the final column.
- `npm run check:docs` rejects a short list of claims HuR must never make (for example
  tamper-proof, GDPR-compliant, production-ready, bias-free) unless the sentence negates them.

| Claim | Implemented | Tested | Observed | Safe to claim? | Evidence boundary and safe wording |
| --- | :---: | :---: | :---: | :---: | --- |
| A workflow completes only when every required task is verified with an evidence reference | Yes | Yes | Yes (local) | Yes | `src/web/lib/domain.ts`, 100% line, branch and function coverage. Say **the demo's rules require a verified state and a reference**. The reference is typed by a person: never call it independent evidence or proof. |
| Saved state that does not match the seed is discarded | Yes | Yes | Yes (local) | Yes | `restoreWorkflows` and its tests. Say **fails closed on malformed saved state**. Browser storage can still be edited into another valid state: it is not tamper-proof and not an audit log. |
| The event history | Yes | Yes | Yes (local) | Narrowed | Say **a local, simulated event history, capped at 200 entries**. It is in the browser, editable, and not an audit trail. |
| English and Swedish keyword retrieval | Yes | Yes | Yes (local) | Yes | `lexicalSearch`, five-case smoke set (`npm run eval`, 5 of 5). Say **a keyword baseline**; the score is the share of query terms found, not relevance or confidence. Five cases are not a benchmark. |
| Opt-in semantic retrieval with Transformers.js | Yes | No | Once (local) | Narrowed | The adapter pins the library version and the model revision. On 2026-12-06 one Swedish query loaded the model under the site's CSP in Edge 158 on a local server and returned the two Swedish policies first ([HANDOFF.md](../HANDOFF.md)). One query is an observation, not a measurement: no automated test, no latency or accuracy figures yet (HUR-002). Say **an opt-in embedding adapter, seen working once, not yet measured**. It retrieves passages; it generates nothing, and its scores are similarities, not confidence. |
| Synthetic data only | Yes | Yes | Not applicable | Narrowed | `check-site` scans for personal-data shapes. It and `check:data` require every name to be a unique pair of a first name and a surname from the Statistics Sweden name list, drawn at random ([ADR-006](decisions/006-realistic-names.md)); `check-site` also requires each of the site's names to be shared by an estimated 20 or more people. `check:data` requires the exact column set, which has no protected characteristics and no pay. A real person's name made of two listed parts would pass, and every common name is also some real people's: never say a name is unique to the demo. A dataset name pairs common parts but can itself be rare. Say **fictional people with first names and surnames common in Sweden, checked by pattern scans and a name list**, or **synthetic data, checked by pattern scans**; a scan reduces risk and does not prove absence. |
| Security headers and a strict CSP | Yes | Yes | Yes (local) | Narrowed | Declared in `vercel.json`, sent by the local server, checked by `check-site`. Not deployed, so not observed on a host. Say **configured**, not **enforced in production**. |
| Accessible to WCAG 2.2 AA | Partly | Partly | Partly | Narrowed | `npm run test:browser` runs the axe WCAG 2.2 AA rules across all five views in headless Chromium and tests keyboard access to the skip link. Declared colour pairs pass AA in the site and in both themes of every diagram (`check-contrast`, `check:assets`). The animated diagrams stop under reduced motion when opened as a page; behaviour inside a README `<img>` is unverified. Say **automated accessibility and contrast checks cover the demo; a full accessibility audit is pending**. |
| Written in TypeScript | Yes | Yes | Yes | Yes | `npm run typecheck`, strict. The browser code, the scripts and the tests. |
| Next.js, React, Zod, XState, PostgreSQL, pgvector, Python and PyTorch | No | No | No | No, as built | Planned in [ADR-004](decisions/004-typescript-and-target-stack.md) and [PR-PLAN.md](PR-PLAN.md). Say **planned** until the pull request that builds each one merges. |
| Deployed at `hur.arjunganesh.dev` | No | No | No | No | The URL appears in metadata as the intended address. Nothing is deployed. |
| Business-analysis work by the analyst | No | Not applicable | No | No | The BA documents are templates. Claim nothing until [`ba/CONTRIBUTIONS.md`](ba/CONTRIBUTIONS.md) records reviewed work. |
| Legal or regulatory compliance; hiring decisions | No | No | No | No | HuR makes no compliance claim and automates no candidate rejection, ranking or employee surveillance. |
