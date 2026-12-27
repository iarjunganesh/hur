# ADR-012: Case briefings by a Nemotron model over A2A

**Accepted 2026-12-28 as an experiment.** Merged in [#34](https://github.com/iarjunganesh/hur/pull/34) as `d00c8cb` (`HUR-023`).
The hosted model has been evaluated on eight synthetic cases and tested end to end against PostgreSQL.
The local model is NOT RUN, and testing it is postponed. It uses the optional model that [ADR-008](008-department-agents-a2a.md) allows.

## Context

The maintainer asked whether HuR should move from its own A2A layer to an NVIDIA toolkit, using open
weights and a free account, without Azure, AWS or Google Cloud.

- **NeMo Agent Toolkit** reached end of life, and NVIDIA archived its
  [repository](https://github.com/NVIDIA/NeMo-Agent-Toolkit) in December 2026. Its final
  [A2A package](https://pypi.org/project/nvidia-nat-a2a/1.10.0/) requires an A2A SDK below 1.0. HuR
  uses A2A 1.0.
- **NemoClaw** runs autonomous agents in a sandbox. HuR's agents have no shell, files or tools.
- **Nemotron** is a family of open-weight models. It adds something HuR lacks and replaces nothing.

## Decision

- **Keep the A2A layer** and its fixed-rule department agents and `Orchestrator`.
- **Add a Case briefing agent** on `127.0.0.1:4316`. For the HR reviewer, it drafts one to four English
  sentences about a case. It cannot report, verify, return or reopen a task.
- **Opt-in, with two sources.** A key on the machine enables nothing, and neither source falls back to
  the other.

  | Flag | Model | Where it runs |
  | --- | --- | --- |
  | `--briefing=local` | Nemotron 3.5 Bolt E4B, Q4_K_M, OpenMDW 1.1 | llama.cpp in Docker on the user's NVIDIA GPU |
  | `--briefing=nvidia` | Nemotron 3.5 Lightning 30B | NVIDIA's hosted trial API; needs `NVIDIA_API_KEY` |

- **Minimal data.** The model gets the case ID and type and, for each task, its ID, label, owner,
  status, blockers, return reason and whether it was disputed. Names, employee IDs, dates, evidence
  references and free text stay in HuR.
- **Checks.** HuR rejects a draft with extra fields, a sentence without a citation, or an unknown task
  or case ID. It also matches the reply to the case, request and model source. These checks cannot
  tell whether a sentence is true, so HuR shows its own task status beside each one.
- **Nothing is stored.** The request reads the workspace outside a transaction, because a slow model
  must not hold the workspace lock. This is an exception to ADR-008's rule that each dispatched
  request is logged: a briefing changes no task. The draft disappears when the case changes and is
  never exported. HuR checks the workspace version before the request and again when the draft
  arrives, and discards a draft whose workspace changed in the meantime, for example in another tab.
- **Key isolation.** Only the briefing agent process receives the key, and only for the hosted model.
  Endpoints are fixed in code, redirects are refused, and upstream errors are not passed on.

## Terms

NVIDIA's [API trial terms](https://assets.ngc.nvidia.com/products/api-catalog/legal/NVIDIA%20API%20Trial%20Terms%20of%20Service.pdf)
allow testing and evaluation, not production, and bar personal and confidential data. NVIDIA's model
pages say prompts are recorded. The hosted option is therefore for local evaluation with synthetic
data and never for the public demo.

## Observations

One run per prompt version on 2026-12-28, with `nvidia/nemotron-3.5-lightning-30b-a3b` at temperature
0 and the eight cases in `scripts/evaluate-briefing.ts`. The prompt was revised twice on these same
cases, so this is a development check, not a benchmark.

- All 8 replies passed HuR's checks in each run. In the final run latency was 753 to 3,277 ms.
- In the final run, 2 of 16 sentences were factually wrong on a first reading: W81 and W84 each
  described an unsubmitted task as awaiting review. The maintainer has not yet marked the sentences.
- A separate run sent the two seed cases through the real agent process over A2A. Two of the four
  sentences wrongly said that the optional task T6 blocks closure. HuR now marks optional tasks beside
  each sentence.
- Hosted Bolt E4B timed out in both attempts, after 90 and 60 seconds, so it is not offered.
- The Bolt model card tags Swedish but does not list it among the main post-training languages. Swedish
  briefings are out of scope.

## Assessment

The briefing stays a labelled experiment and is not a base for further features. HuR already holds task
status, blockers and owners as structured data, and its rule-based summary covers much of the same
ground without errors of this kind. The model's typical mistake, confusing work not submitted with work
awaiting review, touches the distinction HuR exists to protect.

A stronger use for a model may be reading unstructured replies and quoting the evidence for HR to accept
or reject. That is an untested idea, not a plan. The `HUR-009` interviews ask what form proof arrives in
before anything is built.

## Alternatives

- **NeMo Agent Toolkit:** discontinued, and a step back from A2A 1.0.
- **NVIDIA's suggested successors:** NeMo Fabric runs agent harnesses and NeMo Relay instruments model
  calls. Neither README describes A2A support.
- **Model-driven department agents:** rejected again. Fixed rules give the same receipt every time.
- **Generated policy answers:** possible later, and would need Swedish evaluation first.

## Consequences

- HuR has its first generated text and its first optional secret. Both exist only in local agent mode.
- The local model needs an NVIDIA GPU and a 6.2 GB download.
- Reversible: removing the flag, the agent and one panel restores the previous behaviour.
