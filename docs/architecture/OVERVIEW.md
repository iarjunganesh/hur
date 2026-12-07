# Architecture

```mermaid
flowchart TD
  B[Browser UI] --> D[Pure domain rules]
  B --> L[LocalStorage: simulated workflow state]
  B --> S[Synthetic JSON]
  B --> A[Optional embedding adapter]
  A --> H[Hugging Face model files / CDN library]
  T[Node test runner] --> D
  E[Offline evaluation] --> D
```

The local Node server serves static files only. Vercel can serve the same public directory; no build dependencies. Data stays browser-local except downloads of public assets and optional model files. No API keys. The external JS library runs in the browser; it is not a vetted security boundary. Do not input personal data. User can reset browser state.

## Extension seams
- Extract browser state repository interface; replace with authenticated server API and PostgreSQL transactions. Never rely on client controls for RBAC.
- Version domain contracts and schemas; keep behavior tests. Add server-side validation, event IDs and idempotency before real integrations.
- Evidence: define expected effect per task; bind receipt to task, subject, correlation ID and attempt. A separate observer checks effect. Simulated references do NOT meet this future contract.
- AI: pin model revision, license and dependency hashes; compare multilingual retrieval with a held-out evaluation set. Add abstention/quality criteria and avoid confidence claims.
- Possible Next.js/TypeScript migration after validating scope, not assumed necessary for v0.1.
