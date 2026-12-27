# Contributing to HuR

HuR is a collaborative portfolio project on synthetic data. [`HANDOFF.md`](HANDOFF.md) says what is
in progress and [`docs/product/backlog.md`](docs/product/backlog.md) lists the next tasks. Issues and small,
focused pull requests are welcome.

[`AGENTS.md`](AGENTS.md) is the rulebook for humans and coding agents alike: the rules that must
not be broken, the commands, the definition of done and a map of the repository. This page is the
short version.

## Set up

Install [Node.js](https://nodejs.org/) 26 (the current LTS) or later. No accounts or API keys are
needed. The lockfile pins the application and development dependencies, including Next.js, React,
Zod, XState and Transformers.js.

```sh
npm ci --ignore-scripts  # once, as in CI
npm run dev    # builds and serves the static export at http://localhost:3000
```

The Next.js routes live in `src/app/`, and the React views and domain code live in `src/web/`.

## Optional local database mode

The static export above remains the default. For local server mode, use Docker and
stable Node.js 26. The following PowerShell commands keep the password out of the command history;
choose and remember a local password, and never enter real data:

```powershell
$secret = Read-Host 'Local database password' -AsSecureString
$env:HUR_DB_PASSWORD = [System.Net.NetworkCredential]::new('', $secret).Password
$env:HUR_DATABASE_URL = 'postgresql://hur:' + [uri]::EscapeDataString($env:HUR_DB_PASSWORD) + '@127.0.0.1:54329/hur'
docker compose -f scripts\db\compose.yml up -d --wait
npm run dev:database
```

Open <http://127.0.0.1:3000>. Stop the server with Ctrl+C and stop the database with
`docker compose -f scripts\db\compose.yml stop`. The named volume persists; changing the password
variable later does not change the password already stored in that volume. Re-enter the same password
in each new shell. Do not remove the volume unless its data can be discarded. The server and database
listen only on loopback; connection URLs cannot override the host in query parameters. Roles are
simulated, and the mode is not production security.

Run `npm run dev:database -- --agents` to add the five simulated department agents (`IT`,
`Payroll`, `Operations`, `Security`, `Finance`, ports 4311–4315) and the `Orchestrator` agent
(port 4310). Open a case as the simulated HR reviewer and select **Request agent report** on an
eligible task or **Run department orchestrator** for the case. Review submitted references
separately. The agents run fixed rules on synthetic tasks and use no model, external system or
account.

The database tests require a **dedicated empty database named `hur_test`**, never an existing
workspace. Set `HUR_TEST_DATABASE_URL` to that database and run `npm run test:postgres`.
The separate browser integration test also needs `HUR_DATABASE_URL` set to the same test database,
`HUR_TEST_SERVER_URL` set to the loopback test server and `npm run test:database:browser`.
`npm run test:database:model` uses another empty test database and downloads the opt-in model
to exercise actual embeddings; it is a smoke check rather than a benchmark.
For `npm run test:department-agents`, use the same test variables and Chromium setup with a fresh
`hur_test` and start the test server with `npm run dev:database -- --agents`.

## Optional case briefings (experiment)

An opt-in agent (port 4316) drafts a short AI summary of a case for the HR reviewer
([ADR-012](docs/engineering/decisions/012-case-briefing-nemotron.md)). It needs the local database
mode above and one of two model sources.

**On your own NVIDIA GPU (not yet tested).** Download the model (6.2 GB) at its pinned revision to a folder outside the
repository, compare its SHA-256 with the value below, and start llama.cpp:

```powershell
$env:HUR_MODEL_DIR = "$HOME\hur-models"
hf download nvidia/NVIDIA-Nemotron-3.5-Bolt-E4B-4GB Nemotron-3.5-Bolt-E4B-Q4_K_M.gguf --revision f42033d1f1cbbb6c01610ee05d33644e7a611f49 --local-dir $env:HUR_MODEL_DIR
(Get-FileHash "$env:HUR_MODEL_DIR\Nemotron-3.5-Bolt-E4B-Q4_K_M.gguf").Hash
docker compose -f scripts\briefing\compose.yml up -d --wait
npm run dev:database -- --agents --briefing=local
```

Expected SHA-256: `813360d24b7a366bd376f6ad479d4064d33c00568a9ca69eee514832f31f6514`.

**NVIDIA's hosted trial API.** Set `NVIDIA_API_KEY` in your environment, never in a file here, then run
`npm run dev:database -- --agents --briefing=nvidia`. The trial is for evaluation only and records
prompts, so use synthetic data only.

`node scripts/evaluate-briefing.ts local` (or `nvidia`) prints drafts for eight synthetic cases to mark
by hand. `npm run test:briefing` checks the full flow with the `hur_test` database variables above and
a test server started with `--briefing`.

## Licences of your contribution

By contributing, you agree that your code is licensed under [AGPL-3.0-or-later](LICENSE), and
your documentation and data under [CC BY 4.0](LICENSE-DOCS), the same licences as the rest of HuR
([ADR-005](docs/engineering/decisions/005-licensing.md)). Contribute only work you have the right to license
that way, and never real personal data.

## Before you open a pull request

Run the same checks as CI:

```sh
npm run check
npm run eval
npm run lint:md
npm exec -- playwright install chromium --only-shell
npm run test:browser
```

Playwright starts the local demo and blocks external requests during browser tests. On Linux,
add `--with-deps` to the browser install command if system dependencies are missing.

`main` takes changes only through pull requests, and one merges only when CI's Checks and tests,
Documentation, Secret scan and No AI attribution checks pass.

- **Tests come with the code.** The domain rules in `src/web/lib/domain.ts` and task machine in
  `src/web/lib/task-machine.ts` keep 100% line, branch and function coverage, enforced by CI.
- **Add a `CHANGELOG.md` entry** under `[Unreleased]` that says what became true and how you
  checked it.
- **Keep the docs true.** README, `docs/` and [`docs/product/claims.md`](docs/product/claims.md) describe what the
  code does today.
- **Data is synthetic.** Never add a real person, CV, personal identity number or employer policy,
  in code, tests or issues.
- **No AI attribution.** Commits and pull request descriptions credit no AI assistant.

## Security issues

Please don't open a public issue for a vulnerability. See [`SECURITY.md`](SECURITY.md).

## Conduct

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).
