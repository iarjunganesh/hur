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

What the site does to limit harm:

- **Saved state is untrusted.** Restored workflow state is validated against the synthetic seed
  and falls back to it when malformed (`restoreWorkflows` in `src/web/lib/domain.ts`).
- **Output is escaped.** Every value the UI renders passes through an HTML escape.
- **Response headers.** `vercel.json` sets a Content-Security-Policy (no inline scripts or
  styles; outside hosts limited to the model library and model files), HSTS, `X-Frame-Options:
  DENY`, `nosniff`, `no-referrer`, a Permissions-Policy and COOP. The local server sends the same
  headers. They are configured, not yet observed on a deployment.
- **Pattern checks.** `npm run check` scans every deployable file, and the browser TypeScript
  compiled into the site, for personal-data and secret shapes and for hosts outside an allowlist.
- **No runtime npm code.** The site's own JavaScript is compiled from `src/web/`; the npm
  packages (TypeScript and the Node.js types) are development tools, pinned exactly in
  `package-lock.json`, with Dependabot security updates enabled.

The optional model mode loads JavaScript from cdn.jsdelivr.net and model files from Hugging Face.
The library version and model revision are pinned, but a dynamic import cannot carry
Subresource Integrity, so the CDN is trusted. Review provenance, integrity and licences before
any production use. Production use would need its own threat model, authorization, privacy and
legal assessment and operational controls.

## Supported versions

Only the `main` branch receives fixes.
