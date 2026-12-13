# ADR-005: AGPL-3.0 for code, CC BY 4.0 for documentation and data, the brand reserved

**Status:** Accepted 2026-12-06
**Traces to:** the maintainer's decision of 2026-12-06: "AGPL for code, CC BY 4.0 for docs/data,
public".

## Decision

| What | Licence | File |
| --- | --- | --- |
| **Code:** `src/`, `scripts/`, `tests/`, the site's HTML, CSS and configuration in `public/`, the workflows and the root configuration | GNU Affero General Public License, version 3 or (at your option) any later version: `AGPL-3.0-or-later` | [`LICENSE`](../../../LICENSE) |
| **Documentation, diagrams and synthetic data:** every Markdown file, `docs/` with its SVG diagrams and screenshots, `public/data/` and `huggingface/` | Creative Commons Attribution 4.0 International: `CC-BY-4.0` | [`LICENSE-DOCS`](../../../LICENSE-DOCS) |
| **The brand:** the HuR name, the H∪R wordmark, and the logo, lockup, icon, banner and social-card files in `public/assets/brand/` | Not licensed. All rights reserved. `tokens.css` and `tokens.json` are code. | None |

The repository is public.

## Why

- **Copying.** No licence protects an idea: copyright covers the code and the text. The AGPL is
  the strongest open-source option for code. Anyone who distributes HuR, or runs a modified copy
  as a network service, must offer users its complete source under the same licence. That
  discourages closed copies, while recruiters and reviewers can still read, run and study it.
  MIT was weighed on 2026-12-06 and not chosen: it would let anyone take the code into a closed
  product. While the maintainer is the sole author, the code can still move to a more permissive
  licence later; a version released under MIT could not be taken back.
- **Documentation and data.** CC BY 4.0 lets anyone reuse the documents, diagrams and synthetic
  data with credit. That suits a portfolio, and it suits a Hugging Face dataset later.
- **The brand.** Reserving the name and logo means a fork must rebrand. It cannot present itself
  as HuR.

## Consequences

- The site's footer links its source code. The AGPL asks this of a modified version that is
  served over a network, and the link carries over to forks.
- **Contributions arrive under the same licences**, inbound equal to outbound, as
  [CONTRIBUTING.md](../../../CONTRIBUTING.md) states. As the sole author today, the maintainer can
  also license HuR commercially. Once others contribute, doing that needs their consent or a
  contributor licence agreement. No such agreement is adopted, and that is a later decision.
- **The dependencies stay compatible.**
  - TypeScript (Apache-2.0) and `@types/node` (MIT) are development tools and are not shipped.
  - Next.js, React, React DOM, Zod and XState are MIT-licensed dependencies; browser code includes the
    application dependencies.
  - `@xstate/graph` (MIT) is a development-only path-testing dependency and is not shipped.
  - In the HUR-002 branch, Transformers.js (Apache-2.0) is bundled and ONNX Runtime
    Web (MIT) is included in the export. The model is fetched from Hugging Face, not redistributed.
  - The Xenova conversion does not declare its own licence; the upstream base model declares MIT.
    Resolve conversion provenance and licensing before any model publication (AGENTS.md).
- **Third-party data** enters only under terms that allow redistribution under CC BY 4.0, such as
  CC0 or CC BY. Anything else stays out of the repository.
- `CITATION.cff` and Zenodo archiving come with the first release
  ([delivery plan](../../product/plan.md)).
