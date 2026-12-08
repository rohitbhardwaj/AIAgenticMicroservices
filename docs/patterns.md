# Pattern playbook

[Documentation index](README.md) · [Failure labs](../labs/README.md)

## 1. Capability APIs and explicit outcomes

Expose a business action such as `reserveInventoryForCart`. Describe its prerequisites, side effects, permission, response schema, and recovery path. A generic `updateRecord` tool exposes too much internal structure and makes intent hard to review.

Use stable operation IDs and strict request validation. Return machine-readable reason codes and next actions. The [OpenAPI example](../api/README.md) uses a consistent `data`, `error`, `meta` envelope; that envelope is this repository's design choice, not an OpenAPI requirement.

## 2. Idempotency: bind a key to one intent

Scope an idempotency record by **verified tenant + operation + key**. Bind it to a canonical representation of business inputs. Store the original completed response with the mutation.

| Request | Result |
| --- | --- |
| New key, valid intent | Execute and persist the result |
| Same key, same intent | Return the stored result |
| Same key, changed intent | Reject with a conflict |
| Another tenant, same key | Separate authorized namespace |
| Operation still running | Return a documented in-progress status or status URL |

Production details matter: enforce a database uniqueness constraint, serialize races, define retention, and document key expiry. The retention window must cover legitimate client retries and delayed workflows. After expiry, a new write may be possible; use business-level uniqueness where duplicates must never occur. For ambiguous payment outcomes, query the provider using its stable operation identifier.

The demo caches successful reservation responses only. It does not cache validation or stock rejections. Clients must still obey the response's `retryable` and `nextAction` fields.

## 3. Transactional outbox and idempotent consumers

Commit the domain mutation and its outbox event together. A relay publishes pending events and records acknowledgement afterward. It may send an event more than once if it crashes between these steps.

At the consumer, commit the processed-event receipt and the local business effect together. An external side effect, such as a payment-provider call, needs its own idempotency or reconciliation contract; a local inbox alone cannot make that remote effect atomic.

Track event IDs, schema versions, aggregate IDs, and sequence numbers where ordering matters. Decide how consumers reject stale versions, replay history, and handle poison events. An outbox is a delivery pattern; it does not automatically make the system event-sourced. [AWS transactional outbox reference](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html).

## 4. Saga: recover with business actions

| Completed action | Possible compensation | Evidence needed |
| --- | --- | --- |
| Hold inventory | Release that hold | Reservation ID and current ownership |
| Authorize payment | Void that authorization | Verified provider status and operation ID |
| Capture payment | Refund, if policy permits | Capture ID, amount, policy, authorization |
| Request shipment | Cancel if still possible | Carrier state and cancellation result |

Persist the coordinator state and each transition. Make compensation retryable under its own stable key, and record failures. An unknown remote outcome is a reconciliation state, not permission to execute a contradictory action. [Saga reference](https://learn.microsoft.com/en-us/azure/architecture/patterns/saga).

## 5. Coordinated retries and deadlines

Assign one layer ownership of retries for each remote operation. Propagate a total deadline and remaining attempt budget. Retry only documented transient failures, honor a valid `Retry-After`, and use bounded exponential backoff with jitter.

An **attempt** includes the initial call. Two retries mean three attempts. If three layers each allow three attempts, a single operation can cause up to `3 × 3 × 3 = 27` leaf attempts. Use observed amplification in capacity planning; do not confuse retries with total attempts.

When a write times out, prefer a status lookup under its stable identifier. Creating a fresh key can create a second business action. [AWS retry guidance](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/).

## 6. Circuit breakers, bulkheads, and backpressure

| Control | Protects against | Design question |
| --- | --- | --- |
| Deadline | Work outliving its useful window | Does cancellation propagate? |
| Circuit breaker | Repeated calls to a failing dependency | Which failures count, and how are recovery probes limited? |
| Bulkhead | One workload exhausting shared capacity | Which pools and queues are isolated? |
| Admission limit | Excess work entering the system | Can the caller distinguish rejection from an unknown write? |
| Bounded queue | Unlimited accumulation | What is the maximum age, capacity, and expiry policy? |
| Kill switch | An unsafe capability continuing to act | Can in-flight work be reconciled after new work stops? |

Breakers do not replace timeouts or concurrency limits. Bulkheads require actual resource limits, not just traffic labels. Recover with a small probe budget and controlled queue drain. See Microsoft's [circuit breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker) and [bulkhead](https://learn.microsoft.com/en-us/azure/architecture/patterns/bulkhead) references.

## 7. Framework adapters

Agentforce, LangGraph, CrewAI, or another runtime can use the same capability boundary. Map the stable operation ID to a tool name, validate arguments server-side, preserve idempotency across retries, and interpret enumerated next actions. Framework choice does not transfer ownership of authorization or transaction correctness to the model.

This repository includes no live framework integration. Add an adapter only after its tool-selection, retry, cancellation, and permission behavior can be tested against the contract.
