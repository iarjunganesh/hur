# ADR-001 — Dependency-free first scaffold
Accepted provisionally: 2026-12-05.

Node 22 ESM and static browser modules enable reproducible tests without npm downloads. The build environment cannot resolve npm registry. This intentionally deviates from the suggested Next.js, TypeScript, PostgreSQL stack. Benefits: easy Windows setup, zero install, no infrastructure bills. Costs: not full-stack production software, limited persistence, no auth, no framework tooling. Revisit after analyst review and dependency access. Do not present future components as implemented.
