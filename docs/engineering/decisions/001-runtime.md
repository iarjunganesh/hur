# ADR-001: A dependency-free first scaffold

**Status:** Accepted provisionally 2026-12-05. **Superseded in part by
[ADR-004](004-typescript-and-target-stack.md) on 2026-12-06.**

**What holds today:** the code is TypeScript on Node.js 26 (the current LTS), with exact-pinned
development dependencies; the site is still static, ships no npm code and needs no server,
account or paid infrastructure. The rest of this page records the original decision as it was
made, so the reasoning stays readable.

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
modules became `.ts`, the browser code moved to `src/web/` and is compiled into `public/`, and
Node.js 26 became the floor. The static, free and serverless parts of this record still hold until
a later pull request in the [delivery plan](../../product/plan.md) changes them with its own record.
