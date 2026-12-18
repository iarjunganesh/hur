# ADR-003: Adopt the maintainer's repository standard

**Accepted 2026-12-06.** HuR follows the maintainer's standards for public projects.

## Decision

- [AGENTS.md](../../../AGENTS.md) governs work. [HANDOFF.md](../../../HANDOFF.md) records current state,
  decisions and sessions. Private material belongs in `.local/`. Scratch belongs in `.tmp/`.
- The [docs index](../../README.md) groups reference material by purpose. Product planning and
  public claims go in `docs/product/`, lifecycle diagrams in `docs/lifecycle/diagrams/` (HR-contributor guides stay locally in `.local/`), architecture,
  decisions and release operations in `docs/engineering/`, and visual references in `docs/design/`.
- The [claim matrix](../../product/claims.md) bounds public wording. The [changelog](../../../CHANGELOG.md)
  records outcomes and the checks that support them.
- CI pins Actions to commit SHAs, disables credential persistence, and checks secrets, attribution,
  Markdown and tests. Dependabot opens security updates only. The static export packages the
  strict CSP and other response headers used by the static preview server. [ADR-009](009-static-export-csp.md)
- The Node test runner enforces 100% domain and task-machine line, branch and function coverage. Codecov receives
  `lcov.info`. SonarQube Cloud automatic analysis uses `.sonarcloud.properties`.
- Use editable SVG masters with light and dark palettes. `npm run render` writes their variants.
  Checks enforce well-formed SVG, current variants, declared WCAG AA contrast and reduced motion.
  The [brand guidelines](../../design/brand.md) describe their motion and usage.
- Pin tools and dependencies to exact stable versions. The release workflow proposes updates,
  including major changes, and runs verification. Merging remains a maintainer decision.
  [Release guide](../releasing.md).

## Status

Codecov began receiving uploads without a token on 2026-12-07. SonarQube Cloud analysed PR 1
and reported 14 findings. HUR-016 fixed seven and documented seven approved suppressions. The
maintainer restored the app's repository access on 2026-12-09, and the gate passed on
`0ea15ed` and subsequent checked pull requests.

`DEPS_BOT_TOKEN` is configured and ran in `v0.1.0` Release run `49820013370` (opening `#27`,
merged `eeff394`). `CITATION.cff` shipped in `v0.1.0`; Zenodo archiving remains open.
[Releasing](../releasing.md).
