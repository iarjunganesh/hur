# ADR-001: A dependency-free first scaffold

**Status:** Accepted provisionally 2026-12-05. **Superseded in part by
[ADR-004](004-typescript-and-target-stack.md) on 2026-12-06.**

The current site uses the Next.js static export and serves its browser bundle with generated
CSP headers. [ADR-009](009-static-export-csp.md) records that change. This page preserves the
original decision and its reasoning.

## Original decision (2026-12-05, superseded)

Plain JavaScript ES modules (`.mjs`) run by the Node.js that environment had (the 22 line), and
static browser modules, so the tests could run without downloading anything from npm.

## Why it was made

The environment the scaffold was generated in could not reach the npm registry, so TypeScript,
a framework or a test library could not be installed. This deliberately deviated from the
intended Next.js, TypeScript and PostgreSQL stack.

## What it cost

- Benefits: easy setup on Windows, nothing to install, no infrastructure bills.
- Costs: not full-stack software, browser-only persistence, no authentication, no framework
  tooling and no type checking.

## What changed (2026-12-06)

The registry is reachable, and the maintainer asked for TypeScript, the latest Node.js LTS and the
target stack. [ADR-004](004-typescript-and-target-stack.md) records the change: the `.mjs`
modules became `.ts`, the browser code moved to `src/web/`, and Node.js 26 became the floor.
That build originally compiled browser code into `public/`; the later Next.js migration exports
the application separately. The static, free and serverless parts of this record still hold until
a later pull request in the [delivery plan](../../product/plan.md) changes them with its own record.
