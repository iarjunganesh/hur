# ADR-008: Department agents over A2A, local first, without big-cloud services

**Accepted 2026-12-10.** Merged in [GitHub #23](https://github.com/iarjunganesh/hur/pull/23) as `69834d5`.
**Amended 2026-12-17 by [ADR-011](011-multi-department-agents-and-orchestrator.md):** expanded
local A2A simulation from three departments to five (`IT`, `Payroll`, `Operations`, `Security`,
`Finance`) plus the Case `Orchestrator` (`4310`).
**Amended 2026-12-28 by [ADR-012](012-case-briefing-nemotron.md):** an optional model drafts case
briefings, which are not logged because they change no task. The simulated connectors follow the direction in
[ADR-007](007-evidence-layer.md) and add a layer to the target stack in
[ADR-004](004-typescript-and-target-stack.md). HUR-007 is PR 11 in the
[delivery plan](../../product/plan.md) and builds on [ADR-002](002-evidence.md).

## Decision

- **Agents.** IT, Payroll and Operations each run as a separate A2A agent with its own Agent
  Card, running as a local Node.js process on synthetic data with fixed rules. They need no
  language model. HR and line-manager tasks stay with people: no agent stands in for a manager.
- **Flow.** HuR's server is the A2A client. When the reviewer requests an agent report, it sends
  the eligible task to the department's agent. A
  completed reply with an evidence artifact makes the task **reported**, never verified. Only the
  HR reviewer verifies, through the task state machine introduced in
  [#18](https://github.com/iarjunganesh/hur/pull/18) (PR 6, merged).
- **State mapping.**

  | A2A state | HuR task |
  | --- | --- |
  | `submitted`, `working` | Keeps current state and records dispatch |
  | `completed` with a valid evidence artifact | **reported** |
  | `completed` without a valid artifact | Keeps current state and records the invalid reply |
  | `input-required`, `auth-required` | Keeps current state and records what the agent needs |
  | `failed`, `rejected`, `canceled` | Keeps current state and records the outcome |
  | any state | never **verified** |

- **Receipts.** Each artifact carries the case ID, the task ID and the A2A task ID of the attempt,
  as ADR-002 asks of a future server. A replayed or duplicate reply is rejected. A valid receipt
  still only makes a task reported.
- **Fail closed.** A missing or malformed artifact, an unknown agent, an Agent Card that does not
  match, or a timeout leaves the task unchanged and records the error.
- **Library and transport.** The server pins `@a2a-js/sdk` 1.3.0 (Apache-2.0), implementing A2A 1.0.
  The agents use JSON-RPC over HTTP and Zod to validate the supported message and receipt shapes.
  HuR checks each Agent Card against the expected department and loopback endpoint before dispatch.
- **Models.** Optional and opt-in, for example a summary of an agent's report. Local models
  (Ollama or llama.cpp) come first, and model output is labelled. A paid API needs the
  maintainer's approval.
- **No big-cloud services.** HuR's product uses no service, account or SDK from Microsoft Azure,
  AWS or Google Cloud. Hosts that run on such hardware, such as Vercel or Hugging Face, are
  allowed. Development services (GitHub, which Microsoft owns, Codecov and SonarQube Cloud) are
  outside this rule.

## Security and data

- Synthetic data only. The agents listen on localhost; hosting them would need authentication
  and a separate decision. The public static demo does not run them.
- An agent's output is untrusted input to HuR: never an instruction and never a verification.
- Every dispatched request records its outcome with the case, task and request ID in the
  append-only event log. Receipts also carry the A2A task ID. A request and its result are
  handled in one workspace transaction with a 2.5-second transport deadline. The fixed-rule demo
  uses synchronous requests and has no background polling.

## Checks

- Unit tests: no A2A state produces verified, and the domain rules keep 100% coverage.
- An integration test runs the three agents locally through W01 and W02: agent replies leave tasks
  reported, and only the reviewer completes a case.
- Fail-closed tests: a missing or malformed artifact, a replayed reply, an unknown agent and a
  timeout each leave the task unchanged.
- A browser test: agent reports are labelled as reported by a simulated agent.
- Claims: simulated department agents that use A2A 1.0. No claim of working with real HR or IT
  systems, or with other A2A implementations, until that is tested.

## Alternatives

- **Function calls inside one application.** Simpler, but loses the boundary between departments
  that ADR-007 is about.
- **MCP.** It gives one agent tools and context; it does not connect independent agents. It may
  later serve policy retrieval as a tool.
- **An agent framework on a big-cloud platform.** Ruled out by the maintainer's choice above.
- **Model-driven department agents by default.** They add cost and unpredictable results, and
  nothing in the flow needs them.

## Consequences and limits

- `npm run dev:database -- --agents` originally started three processes under `#23`; since
  [ADR-011](011-multi-department-agents-and-orchestrator.md), it starts five department processes
  plus the Case `Orchestrator`.
- The public site is static; local agent mode is not hosted.
- A2A 1.0 is recent; specification and SDK changes arrive through the dependency refresh.
- Reversible: the orchestrator can call the departments in-process instead.
