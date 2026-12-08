# Ten launch gates for agent-facing APIs

[Documentation index](README.md) · [Original workshop assignment](https://docs.google.com/document/d/1uCLrKzwTSRdp24_aHqv23Kc9_t21mH6UAo4_RQZk94U/edit)

Use this companion review sheet with the talk's assignment. Each gate needs an owner, evidence, and a decision: **pass**, **blocked**, or **exception with expiry**. A score is not a substitute for a resolved correctness defect.

| Gate | Questions to answer | Evidence to attach |
| --- | --- | --- |
| 1. Consumer and persona | Who can invoke this capability? What may the agent decide, prepare, or execute? | Actor/authority map and prohibited-action cases |
| 2. Machine contract | Are inputs strict, outputs documented, and examples valid? | OpenAPI schema, contract checks, compatibility report |
| 3. Discoverability | Does the tool name describe intent? Are prerequisites, side effects, and stop conditions discoverable? | Tool catalog entry and tool-selection evaluation |
| 4. Deterministic response | Can a client distinguish success, pending, rejection, and unknown outcome? | Response examples and state-transition tests |
| 5. Idempotency | Are keys scoped and tied to intent? What happens under a race, restart, or expired key? | Duplicate/race tests, transaction design, retention policy |
| 6. Structured errors | Which failures are retryable? Who owns retries, deadlines, and escalation? | Error matrix and retry-amplification experiment |
| 7. Security scopes | Does the service enforce tenant boundaries, permissions, approvals, and budgets? | Cross-tenant negative tests and approval-binding evidence |
| 8. Capability boundary | Who owns each invariant, workflow, outbox, and compensation? | Sequence diagram and crash/recovery experiments |
| 9. Observability | Can operators trace intent to effect and explain latency, backlog, and cost? | Trace sample, dashboards, incident drill |
| 10. Lifecycle governance | Can old workflows finish safely? Can the capability be disabled and migrated? | Version policy, stop-control drill, deprecation plan |

## Review record

```text
Capability / version:
Service owner:
Review date:
Intended users and authorized actions:
Gate decisions with evidence links:
Unresolved defects:
Exceptions, approvers, and expiry dates:
Pilot traffic and autonomy limits:
Rollback / stop procedure:
Next review date:
```

## Failure cases that should be demonstrated

- [ ] Duplicate requests and simultaneous duplicates preserve the business invariant.
- [ ] A changed payload under the same key is rejected.
- [ ] Another tenant cannot read, replay, or mutate the first tenant's operation.
- [ ] A crash before commit leaves no partial mutation or stray event.
- [ ] A crash after event delivery permits safe redelivery.
- [ ] Unknown payment status enters reconciliation without a second charge.
- [ ] Failed compensation remains visible and has an accountable recovery path.
- [ ] Saturating one dependency leaves protected traffic usable.
- [ ] A revoked permission or expired approval prevents a new action.
- [ ] A contract revision does not silently change an in-flight workflow's semantics.

The included demo covers a subset of these cases in memory. Passing its tests alone is not a production launch decision.
