# Capability card

Copy this template for one business operation. [Example contract](../api/README.md) · [Launch gates](../docs/launch-gates.md)

| Field | Your design |
| --- | --- |
| Stable operation ID | |
| Business purpose | |
| Owning service and team | |
| Authorized actor / tenant boundary | |
| Required permission or approval | |
| Evidence and version preconditions | |
| Inputs and validation | |
| Side effects and business invariant | |
| Success / pending / rejected / unknown outcomes | |
| Reason codes and allowed next actions | |
| Idempotency scope and intent fingerprint | |
| Key retention and expiry behavior | |
| Status lookup | |
| Local transaction boundary | |
| Events, delivery, and consumer deduplication | |
| Compensation and irreversible boundary | |
| Total deadline and attempt budget | |
| Fan-out / concurrency / cost limits | |
| Trace fields and outcome metrics | |
| Stop control and escalation owner | |
| Compatibility, deprecation, and migration | |
| Review evidence | |

## Lost-response walkthrough

The action succeeds, but its response never reaches the caller. Describe how the caller identifies the original intent, learns its state, and avoids a second business effect.

## Evidence gaps

List assumptions that still need a race test, crash test, provider contract, or operational drill.
