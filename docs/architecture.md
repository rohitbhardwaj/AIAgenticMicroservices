# Reference architecture: DreamMart checkout

[Documentation index](README.md)

## Start with the business invariant

A checkout assistant may compare items and prepare a purchase. A confirmed purchase still requires valid customer authority, an inventory allocation, and a known payment outcome. A model-generated plan cannot override those requirements.

Three invariants guide the design:

- Repeating one intended reservation must not consume inventory twice.
- A payment timeout must not be treated as proof of a decline.
- Every committed inventory change must remain discoverable for downstream processing.

## Give each layer a clear responsibility

| Layer | Owns | Must not assume |
| --- | --- | --- |
| Agent runtime | Planning, tool selection, bounded re-planning | Model output is authorized or accurate |
| Tool gateway | Authentication, tool allowlist, schema checks, run budgets | A valid JSON request is a valid business action |
| Capability API | Domain authorization, invariants, idempotency, response contract | A correlation header establishes identity |
| Workflow coordinator | Durable progress, deadlines, compensation, reconciliation | An HTTP timeout means no side effect occurred |
| Domain service | Local transaction, local data, concurrency control | An event will arrive exactly once |
| Relay and consumers | Delivery retries, inbox deduplication, ordering policy | Publishing once proves processing once |
| Operations | SLOs, incidents, stop controls, deployment and version policy | Gateway traffic reflects all downstream work |

The backend derives tenant and principal identity from verified credentials. An agent may supply a run ID for correlation, but it cannot use that field to choose another tenant or bypass policy.

## A successful reservation

```mermaid
sequenceDiagram
    participant A as Agent
    participant G as Gateway
    participant I as Inventory capability
    participant D as Inventory DB
    participant R as Relay
    participant C as Consumer
    A->>G: reserveInventoryForCart + idempotency key
    G->>I: Validated, authorized request
    I->>D: Commit reservation + key/result + outbox event
    D-->>I: Commit succeeds
    I-->>A: Reservation ID + HELD
    R->>D: Read pending outbox event
    R->>C: Deliver event ID
    C->>C: Commit dedupe receipt + local effect
    C-->>R: Acknowledge
    R->>D: Mark published
    A->>I: Retry original intent with same key
    I-->>A: Original recorded response
```

The service uses one database transaction for reservation, idempotency record, and outbox row. It does not open a distributed transaction with the broker. A crash after delivery can cause redelivery, so consumer deduplication belongs in the consumer's local transaction.

## Payment outcome determines the next action

```mermaid
stateDiagram-v2
    [*] --> InventoryHeld
    InventoryHeld --> Confirmed: payment authorization verified
    InventoryHeld --> Released: payment decline verified
    InventoryHeld --> AwaitingResolution: payment result unknown
    AwaitingResolution --> Confirmed: reconciliation verifies authorization
    AwaitingResolution --> Released: reconciliation verifies decline
    AwaitingResolution --> ManualReview: resolution deadline exceeded
```

A compensation is a new business action. Releasing a hold cannot retract an email, undo a shipment, or guarantee that a remote charge never happened. Record compensation progress and route unresolved work to an accountable owner. See the [Saga guidance](https://learn.microsoft.com/en-us/azure/architecture/patterns/saga).

## Bound the workflow

For each capability, declare a maximum elapsed time, attempt budget, fan-out limit, and allowed next actions. A high-impact action can require an approval record bound to the exact intent, principal, policy version, and expiry. A mutable cart requires a version check so approval of one price or item set cannot authorize another.

Separate scarce resources by dependency and workload class. For example, background agent recommendations should have their own concurrency budget rather than consuming every connection needed by checkout.

## What the repository implements

The [demo](../examples/README.md) simulates reservation commits, scoped idempotency, an outbox relay, consumer deduplication, and payment resolution. It uses one process and volatile memory to make failure cases visible.

A production implementation still needs durable storage, authenticated APIs, concurrent transaction handling, a broker, workflow scheduling, reservation expiry, reconciliation workers, and operational controls. The [launch gates](launch-gates.md) turn these into reviewable evidence.
