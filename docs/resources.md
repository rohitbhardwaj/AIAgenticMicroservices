# Talk materials and references

[Documentation index](README.md)

## Rohit Bhardwaj's talk

- [GitHub repository](https://github.com/rohitbhardwaj/AIAgenticMicroservices)
- [ArchConf session: Architecting Microservices for Agentic AI Integration](https://archconf.com/session/53261/architecting_microservices_for_agentic_ai_integration)
- [Slides and assignments: AIMicroservices](https://tinyurl.com/AIMicroservices)
- [Slide PDF](https://drive.google.com/file/d/1beBK5Ve-hg-oDcyQgoHywZHsQb6SIy3l/view)
- [Assignment: 10 Launch-Gate Checklists for Agent-Ready APIs](https://docs.google.com/document/d/1uCLrKzwTSRdp24_aHqv23Kc9_t21mH6UAo4_RQZk94U/edit)

The shared slide collection includes extended workshop material. The repository is a concise session companion and a starting point for practice; its lab timings are suggested self-study paths.

## Workshop folders

| Material | Drive folder |
| --- | --- |
| Act 1 — Your API has a new consumer | [Open Act 1](https://drive.google.com/drive/folders/18Bh-wdCqfm90qRupkdTozrXx8bF47flN) |
| Act 2 — Machine first design | [Open Act 2](https://drive.google.com/drive/folders/1KV0e2fxzgCMt5ixxdbwtVSY0XdEOmuK2) |
| Act 3 — Reliable by Design | [Open Act 3](https://drive.google.com/drive/folders/14rGfx-YR3o8bkisCYlREQeO3_X_pWdDL) |
| Act 4 | [Open Act 4](https://drive.google.com/drive/folders/1pdcEbvDXhu_0fvIHu3Kw77s9vaRm6w2S) |
| Act 5 | [Open Act 5](https://drive.google.com/drive/folders/1w-LAX3_EvAeVwFX4bKciPRB4fn4BSKhQ) |
| Act 6 | [Open Act 6](https://drive.google.com/drive/folders/1DPIGyeAxE6b2DKX8QZ8gPq1GXgSdLhm-) |
| Act 7 | [Open Act 7](https://drive.google.com/drive/folders/19wAOco-35dDTkCSiQ4A-gIIsvAabnw16) |

Drive access follows the existing sharing settings of the source materials.

## Primary technical references

| Topic | Reference | Use it for |
| --- | --- | --- |
| API contracts | [OpenAPI 3.1 specification](https://spec.openapis.org/oas/v3.1.0.html) | The explicitly selected version used by the contract sketch |
| Retries | [AWS: Timeouts, retries, and backoff with jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/) | Deadlines, retry ownership, and load amplification |
| Event delivery | [AWS: Transactional outbox](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html) | Local atomicity, relay delivery, and duplicates |
| Partial failure | [Microsoft: Saga pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/saga) | Local transactions and compensating actions |
| Failure containment | [Microsoft: Circuit breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker) | Failure detection and controlled recovery |
| Resource isolation | [Microsoft: Bulkhead](https://learn.microsoft.com/en-us/azure/architecture/patterns/bulkhead) | Separate resource pools and workload isolation |
| Tracing | [OpenTelemetry: Context propagation](https://opentelemetry.io/docs/concepts/context-propagation/) | Causal context across service boundaries |
| Agent authority | [OWASP: Excessive Agency](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/) | Limiting exposed functions, permissions, and autonomy |

Reference links reviewed December 8, 2026. Vendor frameworks and specifications evolve; verify the version you implement. No external service is required to run the local examples.

## Continue learning

[AI Architect Circle](https://www.aiarchitectcircle.com) · [YouTube](https://www.youtube.com/@AIArchitectCircle) · [Rohit on LinkedIn](https://www.linkedin.com/in/rohit-bhardwaj-cloud)
