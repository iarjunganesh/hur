# ADR-008: Department agents over A2A, local first, without big-cloud services

**Accepted 2026-12-10; planned, not built.** It defines the connectors that
[ADR-007](007-evidence-layer.md) plans (HUR-007, PR 11 in the [delivery plan](../../product/plan.md))
and adds a layer to the target stack in [ADR-004](004-typescript-and-target-stack.md). It builds on
[ADR-002](002-evidence.md).

## Decision

- **Agents.** IT, Payroll and Operations each become a separate A2A agent with its own Agent
  Card, running as a local Node.js process on synthetic data with fixed rules. They need no
  language model. HR and line-manager tasks stay with people: no agent stands in for a manager.
- **Flow.** HuR's server is the A2A client. It sends each task to the department's agent. A
  completed reply with an evidence artifact makes the task **reported**, never verified. Only the
  HR reviewer verifies, through the task state machine introduced in
  [#18](https://github.com/iarjunganesh/hur/pull/18) (PR 6, merged).
- **State mapping.**

  | A2A state | HuR task |
  | --- | --- |
  | `submitted`, `working` | pending, shown as sent to the agent |
  | `completed` with a valid evidence artifact | **reported** |
  | `completed` without a valid artifact | stays pending, with the error in the activity log |
  | `input-required`, `auth-required` | pending, with a note that the agent needs something |
  | `failed`, `rejected`, `canceled` | pending, with the reason in the activity log |
  | any state | never **verified** |

- **Receipts.** Each artifact carries the case ID, the task ID and the A2A task ID of the attempt,
  as ADR-002 asks of a future server. A replayed or duplicate reply is rejected. A valid receipt
  still only makes a task reported.
- **Fail closed.** A missing or malformed artifact, an unknown agent, an Agent Card that does not
  match, or a timeout leaves the task unchanged and records the error.
- **Library and transport.** The A2A JavaScript SDK (`@a2a-js/sdk`, implementing A2A 1.0), pinned
  exactly at its latest stable release when PR 11 is written. Keep the SDK on the server.
  The agents will use JSON-RPC over HTTP and Zod to validate every inbound message.
  Browser-boundary Zod schemas already merged in [#17](https://github.com/iarjunganesh/hur/pull/17);
  A2A message schemas remain planned for this agent layer.
- **Models.** Optional and opt-in, for example a summary of an agent's report. Local models
  (Ollama or llama.cpp) come first, and model output is labelled. A paid API needs the
  maintainer's approval.
- **No big-cloud services.** HuR's product uses no service, account or SDK from Microsoft Azure,
  AWS or Google Cloud. Hosts that run on such hardware, such as Vercel or Hugging Face, are
  allowed. Development services (GitHub, which Microsoft owns, Codecov and SonarQube Cloud) are
  outside this rule.

## Security and data

- Synthetic data only. The agents listen on localhost; a hosted deployment needs authentication,
  decided with PR 10.
- An agent's output is untrusted input to HuR: never an instruction and never a verification.
- Every A2A exchange is planned to go into the append-only event log. PR 8's proposed local
  database mode records workspace commands; it does not yet record A2A exchanges.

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

- Local development runs several processes; a script to start them arrives with PR 11.
- Any public site stays static until PR 10 decides hosting.
- A2A 1.0 is recent; specification and SDK changes arrive through the dependency refresh.
- Reversible: the orchestrator can call the departments in-process instead.
