# Dependency refresh

Refresh after `v0.1.0`, 2026-12-16. Every pin moved to its latest stable release; majors are
marked for review. The pull request that carries this report ran every gate, and the
maintainer merges it or not. Nothing merges automatically.

## Updates

| What | From | To | Kind | Where |
| --- | --- | --- | --- | --- |
| next | 16.5.1 | 16.5.2 | minor or patch | package.json (exact) |
| @types/react | 19.3.3 | 19.3.4 | minor or patch | package.json (exact) |
| peter-evans/create-pull-request | v8.1.3 | v8.1.4 | minor or patch | workflows (commit SHA) |

## Already current

- Node.js 26 (latest LTS line)
- @a2a-js/sdk 1.3.0
- @huggingface/transformers 4.3.2
- pg 8.23.1
- react 19.3.1
- react-dom 19.3.1
- xstate 5.33.5
- zod 4.6.7
- @axe-core/playwright 4.14.1
- @playwright/test 1.66.0
- @types/node 26.6.12
- @types/pg 8.23.1
- @types/react-dom 19.3.0
- @xstate/graph 3.0.4
- parse5 8.1.1
- typescript 7.0.2
- markdownlint-cli2 0.24.2
- actions/checkout v7.0.1
- actions/setup-node v7.2.0
- codecov/codecov-action v7.1.1
- DavidAnson/markdownlint-cli2-action v25.1.0
- gitleaks/gitleaks-action v3.0.0

## Notes

- The embedding model revision is the latest.

Gates in the refresh job (npm run check, eval, lint:md): success.

Run: <https://github.com/iarjunganesh/hur/actions/runs/49820013370>
