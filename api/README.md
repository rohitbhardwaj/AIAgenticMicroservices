# Agent-facing inventory contract

[Repository home](../README.md) · [OpenAPI JSON](openapi.json)

This **OpenAPI 3.1 design example** describes an HTTP boundary around inventory reservations. The local JavaScript demo does not start an HTTP server. The `.invalid` server address is intentionally non-routable.

## Operations

| Method and path | Stable operation ID | Purpose |
| --- | --- | --- |
| `POST /v1/reservations` | `reserveInventoryForCart` | Hold stock for a cart under a stable idempotency key |
| `GET /v1/reservations/{reservationId}` | `getInventoryReservationStatus` | Read the current result under the authenticated tenant |

The service must verify bearer credentials, derive tenant identity, enforce the required permission, and re-authorize every request before looking up an idempotency record. A tenant ID is not accepted in the request body. `X-Agent-Run-Id` provides correlation only.

## Example request

```http
POST /v1/reservations HTTP/1.1
Authorization: Bearer <access-token>
Content-Type: application/json
Idempotency-Key: reserve-cart-101-v1
X-Agent-Run-Id: run-101

{"cartId":"cart-101","sku":"SHOE-RED","quantity":1}
```

An HTTP implementation would return `201 Created` with a `Location` header pointing to the status resource:

```json
{
  "data": {
    "reservationId": "res-1",
    "status": "HELD",
    "paymentOutcome": "PENDING",
    "nextAction": "AUTHORIZE_PAYMENT"
  },
  "error": null,
  "meta": { "agentRunId": "run-101", "schemaVersion": "inventory.v1" }
}
```

The caller may take a suggested next action only if separately authorized. A response does not grant permission to charge a payment instrument.

## Replay and status semantics

- Scope keys by verified tenant, operation, and key. Compare canonical business inputs: cart ID, SKU, and quantity.
- Persist a successful original response with the mutation; replay that body and status for matching retries, including its original run metadata.
- Reject a changed intent under the same key with `409 IDEMPOTENCY_CONFLICT`.
- Replay remains the original result even if the workflow later progresses. Use the GET operation for current status.
- The teaching contract has no key expiry. A production version must specify a retention window, expired-key behavior, and business uniqueness rules.
- For concurrent identical requests, a production implementation must serialize or return a documented in-progress outcome. The synchronous demo has no concurrent execution.

## Error decisions

| HTTP status | Code | Retryable | Next action |
| --- | --- | --- | --- |
| 400 | `MALFORMED_REQUEST` | No | `FIX_INPUT` |
| 401 | `UNAUTHENTICATED` | No | `AUTHENTICATE` |
| 403 | `FORBIDDEN` | No | `ESCALATE` |
| 404 | `NOT_FOUND` | No | `REVIEW_INTENT` |
| 409 | `IDEMPOTENCY_CONFLICT` | No | `REVIEW_INTENT` |
| 409 | `OUT_OF_STOCK` | No | `SHOW_ALTERNATIVES` |
| 422 | `INVALID_INPUT` / `UNKNOWN_SKU` | No | `FIX_INPUT` |
| 429 | `RATE_LIMITED` | Yes, within budget | `RETRY_LATER` |
| 503 | `TEMPORARILY_UNAVAILABLE` | Yes, within budget | `RETRY_LATER` |

For the retryable responses above, the server must reject admission before mutation and include `Retry-After`. A lost connection or missing response gives no such assurance: preserve the original key, reconcile status, and follow the total deadline. This table describes the proposed HTTP service; the demo implements only domain-level outcomes.

## Validate and extend

`node scripts/check-docs.mjs` checks JSON parsing, local references, unique operation IDs, closed object schemas, and required documented operations. It is a focused repository check, not a full OpenAPI validator. Before deploying an implementation, add full schema validation, authenticated integration tests, request/response example tests, and concurrent duplicate tests.

Schema source: [OpenAPI 3.1.0 specification](https://spec.openapis.org/oas/v3.1.0.html). Version 3.1.0 is an intentional compatibility choice, not a claim that it is the newest specification.
