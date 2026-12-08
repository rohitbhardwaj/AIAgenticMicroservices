# DreamMart correctness demo

[Repository home](../README.md) · [Guided labs](../labs/README.md)

Run with Node.js 22 or newer:

```bash
node examples/dreammart.mjs
node --test
```

No install step or API credentials are required. Every run starts with five units of `SHOE-RED` inventory and synthetic cart/run identifiers.

## Expected observations

```text
1. Duplicate request: {"sameResponse":true,"reservations":1,"stockRemaining":4}
2. Changed intent: IDEMPOTENCY_CONFLICT
3. Simulated relay failure: Injected relay failure after delivery, before acknowledgement
   Recovery: {"redelivered":1,"effectsApplied":1}
4. Declined payment: {"status":"RELEASED","stockRestored":5}
5. Unknown payment: {"reservationId":"res-2","status":"HELD","paymentOutcome":"UNKNOWN","nextAction":"CHECK_PAYMENT_STATUS"}
   Reconciled: CONFIRMED
```

## Read the code

| Component | Models |
| --- | --- |
| `DreamMart.reserve` | Scoped idempotency, input binding, stock check, and one local commit |
| `DreamMart.publishPending` | At-least-once delivery and the lost-acknowledgement window |
| `InboxConsumer.accept` | One local commit for dedupe receipt and consumer effect |
| `DreamMart.resolvePayment` | Trusted outcome handling, compensation, and reconciliation |
| `DreamMart.getStatus` | Current state, separated from replay of an earlier response |

## Deliberate boundaries

This is a synchronous, **single-process in-memory simulation**, not a service implementation. Copying and swapping state demonstrates a local atomic boundary. It does not demonstrate crash durability, database isolation, multiple workers, or real concurrent requests.

- All data is lost when the process exits. Fault injection throws inside the model; it is not an operating-system crash test.
- The `tenantId` argument stands in for a verified identity from an authentication layer. There is no authentication server here.
- Inventory is a shared catalog; idempotency and reservation access are tenant-scoped. The model does not implement per-tenant stock ownership.
- No live LLM, payment provider, message broker, external API, or HTTP server is contacted.
- The consumer effect is a local record. An external effect needs an idempotent remote API or reconciliation workflow of its own.
- Keys and consumer receipts have no expiry. Event IDs are unique only within one simulated store. Production IDs must remain unique across replicas and restarts.
- Reservation expiry, durable timers, retry backoff, circuit breakers, bulkheads, telemetry exporters, and operator escalation are design topics in the guides, not implemented runtime features.
- The [OpenAPI file](../api/openapi.json) is a proposed HTTP boundary around these concepts. It is not served by the demo.

To move toward production, replace the local commit with a database transaction and uniqueness constraints, then test duplicate races, process restarts, relay leasing, event ordering, retention, and provider reconciliation. Use the [launch gates](../docs/launch-gates.md).
