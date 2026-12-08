<p align="center">
  <img src="assets/banner.svg" alt="AI Agentic Microservices — Probabilistic planning. Deterministic execution." width="100%">
</p>

# AIAgenticMicroservices

**A practical architecture companion to _Architecting Microservices for Agentic AI Integration_ by Rohit Bhardwaj.**

Build microservices that stay correct when agents plan, fan out, retry, and re-plan. Start with a small DreamMart checkout example, then use the architecture patterns, contracts, and launch gates to review your own system.

[Start here](START-HERE.md) · [Slides & workshop materials](https://tinyurl.com/AIMicroservices) · [ArchConf session](https://archconf.com/session/53261/architecting_microservices_for_agentic_ai_integration) · [Documentation](docs/README.md) · [Hands-on labs](labs/README.md)

> The agent can choose the next step. Your services still own authorization, business invariants, and correctness.

## The talk, in one picture

```mermaid
flowchart TB
    U["User goal"] --> A["Agent runtime"]
    A --> G["Tool gateway<br/>Identity, schemas, budgets"]
    G --> C["Capability API<br/>Stable operationId, explicit outcomes"]
    C --> W["Durable workflow<br/>Status, saga, reconciliation"]
    W --> I["Inventory service"]
    W --> P["Payment service"]
    I --> D[("Inventory DB + outbox")]
    D --> R["Outbox relay"]
    R --> B["Event broker"]
    B --> N["Consumer + deduplication"]
    G -.-> O["Traces, metrics, audit, cost"]
    W -.-> O
    N -.-> O
```

This is the target architecture. The included demo is a **single-process, in-memory teaching model** of selected correctness patterns; it does not deploy this infrastructure.

## Run the demo in two minutes

Use a maintained Node.js release, **22 or newer**. No package installation, API key, account, Docker, or network connection is needed after cloning.

```bash
git clone https://github.com/rohitbhardwaj/AIAgenticMicroservices.git
cd AIAgenticMicroservices
node examples/dreammart.mjs
node --test
node scripts/check-docs.mjs
```

The demo walks through five situations:

| Situation | Behavior to look for |
| --- | --- |
| The same reservation is submitted twice | One reservation; the original response is replayed |
| A key is reused with different inputs | `IDEMPOTENCY_CONFLICT`; no second write |
| A relay fails after delivery, before acknowledgement | Redelivery occurs; the consumer applies the event once |
| Payment is explicitly declined | The inventory hold is released once |
| Payment times out and its outcome is unknown | The hold stays pending; reconcile payment status |

See [the lab guide](labs/README.md) for experiments and expected results. The [demo limitations](examples/README.md) explain which production guarantees require additional infrastructure.

## Explore by architectural question

| Your question | Start with |
| --- | --- |
| Where do the agent's authority and service boundaries end? | [Reference architecture](docs/architecture.md) |
| How do retries avoid duplicate business effects? | [Pattern playbook](docs/patterns.md) |
| What should a tool contract say? | [OpenAPI example and contract notes](api/README.md) |
| How do we detect hidden load and stop a retry storm? | [Operations and incident playbook](docs/operations.md) |
| What evidence is needed before launch? | [Ten launch gates](docs/launch-gates.md) |
| How do we document our own decisions? | [Capability card](templates/capability-card.md) and [architecture decision record](templates/architecture-decision.md) |
| Where are the original slides and assignments? | [Talk resources](docs/resources.md) |

## From the session to practice

1. **See the work graph.** Measure downstream calls, retries, and active workflows alongside incoming requests.
2. **Define capability contracts.** Give tools a stable purpose, strict inputs, explicit outcomes, and a status resource.
3. **Make retries safe.** Scope idempotency keys, reject changed intent, and coordinate retry ownership.
4. **Recover partial work.** Persist workflow progress, publish through an outbox, and design compensations.
5. **Contain failure.** Bound concurrency, deadlines, fan-out, spend, and access to each dependency.
6. **Operate the whole run.** Correlate business outcomes, traces, versions, cost, and escalation decisions.

## Repository map

```text
api/          OpenAPI 3.1 contract sketch and behavior notes
assets/       Repository artwork
docs/         Architecture, patterns, operations, launch gates, resources
examples/     Dependency-free DreamMart simulation
labs/         Guided failure experiments and discussion prompts
scripts/      Local documentation and contract checks
templates/    Reusable capability card and decision record
tests/        Correctness and failure-recovery tests
```

## About the speaker

**Rohit Bhardwaj** — AI and data architect, author, and founder of [AI Architect Circle](https://www.aiarchitectcircle.com).

[AI Architect Circle](https://www.aiarchitectcircle.com) · [YouTube](https://www.youtube.com/@AIArchitectCircle) · [LinkedIn](https://www.linkedin.com/in/rohit-bhardwaj-cloud)

## Contribute and reuse

Found a confusing contract, missing failure case, or a better experiment? See [CONTRIBUTING.md](CONTRIBUTING.md) and open an [issue](https://github.com/rohitbhardwaj/AIAgenticMicroservices/issues).

Original code and documentation in this repository are available under the [MIT License](LICENSE). Linked slides, assignments, and third-party resources retain their respective ownership and terms; this repository does not relicense them.
