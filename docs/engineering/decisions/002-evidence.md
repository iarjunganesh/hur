# ADR-002: Separate reporting from verification

**Status:** Accepted provisionally 2026-12-05

## Decision

A required task completes only in the verified state with a non-empty evidence reference of at
most 120 characters. A report alone never closes a workflow, and a workflow with no required
tasks is blocked. Saved workflow progress that does not match its synthetic seed template is
discarded (fail closed); seed-owned metadata is restored from the template.

## Context

The failure HuR is built around: a system reports that work happened, and nobody checks. The
domain rules (`src/web/lib/domain.ts`) make reported and verified different states. The XState
task machine in [#18](https://github.com/iarjunganesh/hur/pull/18) models these transitions through
pure snapshots, with the same evidence guard and clearing on return or reopening. Tests cover
every line, branch and function of both the domain rules and the task machine.

## Consequences

- A simulated task owner or department agent can submit a reference for human review.
  Browser storage can be edited by anyone using the browser.
- The [local agent mode](008-department-agents-a2a.md) binds simulated receipts to a case, task
  and attempt and rejects replay. A live integration would require authenticated receipts
  bound to the subject and independent observation of the result.
