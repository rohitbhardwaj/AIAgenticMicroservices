# Hands-on labs

[Repository home](../README.md) · [Demo notes](../examples/README.md)

These exercises use synthetic DreamMart inventory and payment outcomes. Suggested time: 30 minutes for the failure experiments and 15 minutes for the design capstone.

## Set up

Clone the repository, enter its directory, and run:

```bash
node examples/dreammart.mjs
node --test
```

Use a maintained Node.js version, 22 or newer. No dependency installation or API key is required.

## Lab 1 — Repeat the intent

Find the `reserve` method in [dreammart.mjs](../examples/dreammart.mjs). Follow the original request and its duplicate.

**Observe:** both responses match; only one reservation exists; stock goes from five to four.

**Experiment:** change the quantity while keeping the key. Expect `IDEMPOTENCY_CONFLICT` and no stock change. Change only the run ID: it remains the same business intent and replays the original response.

**Discuss:** which fields belong in the business fingerprint? Why does a retry need the original key? How will two service replicas race safely in a database implementation?

## Lab 2 — Fail before the local commit

The test `failure before commit leaves no reservation, key, event, or stock mutation` injects a fault after preparing the draft state and before committing it.

**Observe:** stock, reservations, idempotency records, and events remain unchanged. A later attempt succeeds once.

**Discuss:** which writes must share a database transaction? What would happen if an outbox row were committed separately from the inventory hold?

## Lab 3 — Lose an event acknowledgement

The relay delivers `InventoryReserved`, then throws before marking the outbox event published. Run the relay again.

**Observe:** the event is redelivered, but the consumer records one effect. The consumer-failure test separately checks that an uncommitted receipt cannot suppress a later valid delivery.

**Discuss:** why is this still at-least-once delivery? What extra contract would be needed if the consumer effect called an external payment provider?

## Lab 4 — Compensate a known failure

The payment simulator returns `DECLINED`. Submit the same outcome a second time.

**Observe:** the reservation becomes `RELEASED`; stock returns to five only once; one release event is recorded.

**Discuss:** which compensations can fail? Which business actions cannot be reversed? Who owns unresolved recovery work?

## Lab 5 — Preserve an unknown outcome

The payment simulator returns `UNKNOWN`, then later `AUTHORIZED`.

**Observe:** inventory remains held while the result is unknown. The next action is `CHECK_PAYMENT_STATUS`. Verification then moves the reservation to `CONFIRMED`.

**Experiment:** inspect the test that reconciles `UNKNOWN` to `DECLINED`. Also inspect the contradictory terminal-result test: a decline arriving after confirmation triggers escalation without mutation.

**Discuss:** why can a blind retry under a fresh payment key double-charge? How should hold expiry interact with a payment that is still unresolved?

## Capstone — Design one bounded capability

Choose checkout, appointment booking, or another workflow you understand. Fill in the [capability card](../templates/capability-card.md) and an [architecture decision record](../templates/architecture-decision.md).

Deliver:

1. One business invariant and the service that owns it.
2. A tool name, strict input schema, side effects, and required authority.
3. Idempotency scope, retention, and a status lookup.
4. Three outcomes, including an unknown result and a safe next action.
5. A compensation or an explicit irreversible-action boundary.
6. A total deadline, attempt limit, fan-out limit, and escalation owner.
7. One trace example and evidence for the [ten launch gates](../docs/launch-gates.md).

Review with a partner: **what happens if the response is lost after the business effect succeeds?** Trace that scenario through your entire design.
