# ADR-009: Build-time CSP hashes for the Next.js static export

**Status:** Implemented for HUR-006 and merged in #16. Expected headers and document-specific CSP
were verified on the custom domain for HUR-005.

## Context

The [delivery plan](../../product/plan.md#pr-4-nextjs-and-react-shell-hur-006-part-1) keeps HuR
as a static site. The App Router export can include inline bootstrap code and route data.
Next.js applies fresh nonces during dynamic rendering and leaves response headers for static
exports to the host. Subresource Integrity checks external assets and serves a different purpose
from authorizing a document's inline bootstrap.
[Next.js CSP guide](https://nextjs.org/docs/app/guides/content-security-policy) ·
[Next.js static exports](https://nextjs.org/docs/app/guides/static-exports)

## Decision

- Build with `output: 'export'`. After the final HTML is written, parse each document and compute
  base64 SHA-256 digests of the reviewed framework-generated inline script bodies. Preserve the
  browser-parsed script text, including whitespace. Deduplicate the hashes within each document
  and add them to its HTTP `script-src` directive.
  [MDN script-src reference](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/script-src)
- Derive the export's headers from the [base policy](../../../scripts/static-headers.json).
  Retain the current directives and approved origins. Fail the build on
  unexpected inline scripts, HTML event handlers or inline styles. Keep the final HTML and its
  header metadata together so a rebuild cannot pair new HTML with old hashes.
- Allow one application inline script: the theme script (`THEME_INIT_SCRIPT` in
  [theme.ts](../../../src/web/lib/theme.ts)), which sets the light or dark theme and any stored
  seasonal palette before first paint. The build accepts it only when its body matches that
  constant byte for byte and hashes it like the framework scripts; the source scan exempts only
  its one line in the root layout (HUR-017).
- Serve the same policy locally and in the static deployment artifact. For Vercel, use the
  Build Output API route headers generated alongside the static files. Match headers to the
  document that is served, including the fallback page. Live hosting verification belongs to
  the approved deployment step. [Vercel Build Output Configuration](https://vercel.com/docs/build-output-api/configuration#routes)

## Acceptance

- Inspect the pinned Next.js build output for every HTML document, including the 404. Verify
  each response's policy lists only the needed bootstrap hashes and retains the base restrictions
  and security headers.
- Run the existing Playwright and axe suite against the served production export. Verify React
  becomes interactive with zero unexpected CSP violations and that the browser blocks an
  unlisted inline script in a test fixture.
- Run the repository checks, including the source safety scan and full domain and task-machine coverage, plus the
  five keyword smoke cases and Markdown lint. Verify old browser-local cases by loading the saved
  state through the existing restore rules.
