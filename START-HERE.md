# Start here

Welcome to **AIAgenticMicroservices**, the companion repository for Rohit Bhardwaj's talk **Architecting Microservices for Agentic AI Integration**.

**Repository to bookmark or put on a slide:**

<https://github.com/rohitbhardwaj/AIAgenticMicroservices>

**Original slides and assignments:** [tinyurl.com/AIMicroservices](https://tinyurl.com/AIMicroservices)

## Choose your path

| Time available | What to do | Take away |
| --- | --- | --- |
| 5 minutes | Read the [architecture](docs/architecture.md) and [launch gates](docs/launch-gates.md) | Questions for your next architecture review |
| 15 minutes | Run the [DreamMart demo](examples/README.md), then inspect [the API contract](api/README.md) | A concrete retry and recovery model |
| 45 minutes | Complete [the labs](labs/README.md) | Evidence from failure experiments and a capability design |
| After the talk | Fill in a [capability card](templates/capability-card.md) and [decision record](templates/architecture-decision.md) | A proposal you can review with your team |

## One idea to remember

An uncertain response does not prove an operation failed. Before retrying a write, determine its identity, its recorded status, and the rules for recovering an unknown outcome.

The demo is intentionally small and uses simulated payment decisions. It does not connect to an LLM, payment provider, database, or message broker.

[Back to the README](README.md) · [All documentation](docs/README.md) · [Session details](https://archconf.com/session/53261/architecting_microservices_for_agentic_ai_integration)
