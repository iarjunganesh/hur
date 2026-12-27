# Security policy

## Reporting a vulnerability

Report vulnerabilities privately, through GitHub's private vulnerability reporting: the
repository's **Security** tab → **Report a vulnerability**. Don't open a public issue. Include
what you found, how to reproduce it and what an attacker could do with it. You should get an
acknowledgement within a week.

**Never include real personal data** in a report, a reproduction or a test case.

## Scope and boundaries

HuR is a public synthetic prototype: no authentication, no access control, no production data and
no real external actions. Browser storage and the event history can be altered by anyone using
the browser; they are not audit-grade. Never paste CVs or personal records, and never enter
credentials or secrets.

The database mode is local-only, binds the server and database to loopback, and checks
the request origin. It has no authenticated roles and is not suitable for real people or production.
Its event table rejects ordinary updates and deletes, but database owners can change it. The static
export's CSP packaging described below does not apply to the separate Next.js server mode.
The optional department agents also bind to loopback. The server checks their cards and
receipts, correlates replies to its requests and rejects duplicate receipts. Each reply is a
simulated report for human review.

The optional briefing agent sends task facts, without names, to a local model or to NVIDIA's hosted
trial API. Only that agent's process receives `NVIDIA_API_KEY`, and only in hosted mode. Its endpoints
are fixed in code, redirects are refused and upstream errors are not shown. Model text is untrusted:
React escapes it, HuR checks its citations, and it cannot change a task.

What the site does to limit harm:

- **Saved state is untrusted.** Restored workflow state is validated against the synthetic seed
  and falls back to it with a notice when malformed. Zod validates seed and saved-state shapes,
  evidence and search input (`src/web/lib/schemas.ts`); restoration still takes labels, owners
  and required flags from the seed. Optional malformed history and notes are discarded.
- **Output is escaped.** React renders application data as text.
- **Response headers.** The [base policy](scripts/static-headers.json) includes a CSP, HSTS,
  frame denial, `nosniff`, `no-referrer`, Permissions-Policy and COOP. The build hashes reviewed
  framework bootstrap scripts from each HTML document and packages the headers with the static
  files. Playwright checks local enforcement. The protected Vercel preview matched the
  packaged headers for the homepage, HTML error pages, the 404 fallback and the WASM runtime.
  The public custom domain returned the same bodies and expected security headers for those paths.
  [ADR-009](docs/engineering/decisions/009-static-export-csp.md)
- **Pattern checks.** `npm run check` scans public assets and application source for personal-data
  and secret shapes and hosts outside the allowlist. The export validates generated HTML
  separately for inline styles, event handlers and unexpected scripts.
- **Bundled code.** Next.js, React, Zod, XState and Transformers.js are exact-pinned in
  `package-lock.json`. Dependabot security updates are enabled.

The optional model mode loads the bundled library and ONNX runtime locally
and model files from Hugging Face. A fixed remote path pins both model files and the tokenizer
metadata probe. Review provenance, integrity and licences before production use, which also needs
a threat model, authorization, privacy and legal assessment, and operational controls.

## Supported versions

Only the `main` branch receives fixes.
