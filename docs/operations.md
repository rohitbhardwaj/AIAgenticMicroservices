# Operations and incident playbook

[Documentation index](README.md)

## Measure the work behind the prompt

Use downstream **edges per second (EPS)** as a capacity lens alongside latency, concurrency, queue age, and resource utilization:

```text
EPS ≈ runs/second × logical tool calls/run × downstream edges/tool × attempt multiplier
```

For example, `40 × 6 × 3 × 1.25 = 900` edge attempts per second. This is a planning estimate, not a queueing model or a substitute for measured traces. Avoid double-counting when a measured tool-call count already includes retries.

## Minimum telemetry contract

| Field | Purpose | Handling |
| --- | --- | --- |
| `traceparent` | Distributed trace context | Use standard propagation and trust-boundary rules |
| `agent_run_id` | Correlate steps in one run | Validate format; treat as correlation, not identity |
| `operation_id`, `schema_version` | Identify tool contract | Stable, bounded values |
| `attempt`, `outcome`, `reason_code` | Explain retries and stopping | Structured values, not prose parsing |
| `workflow_id`, `event_id` | Trace durable work | Traces/logs; avoid unbounded metric labels |
| Verified tenant/principal reference | Attribute authorized activity | Derive from auth; follow access and retention policy |
| Model/tool/policy versions | Reproduce a decision boundary | Record immutable versions where possible |
| Latency, fan-out, cost | Explain performance and economics | Record units and estimation method |

Use [OpenTelemetry context propagation](https://opentelemetry.io/docs/concepts/context-propagation/) across synchronous calls; retain causal links through asynchronous messages. Do not forward credentials or private data as unrestricted baggage. Run IDs and customer IDs are usually unsuitable Prometheus labels because their cardinality grows without bound.

## First dashboard

| Signal | Definition | Why it matters |
| --- | --- | --- |
| Business success ratio | Completed intended outcomes / eligible started workflows | HTTP success alone misses failed goals |
| Attempt amplification | All attempts / logical operations | Exposes retries and repeated work |
| Tool latency p95/p99 | Duration distribution by operation and outcome | Finds slow dependencies |
| Active and oldest workflows | Count plus age of unresolved runs | Finds stuck work |
| Outbox age | Age of the oldest unpublished event | Detects delivery backlog |
| Compensation backlog | Pending/failed compensation count and age | Exposes incomplete recovery |
| Cost per completed outcome | Attributed total spend / completed business outcomes | Includes the cost of failed runs |
| Rejected or paused work | Counts by policy or capacity reason | Shows whether controls are active |

Define zero-denominator handling for ratios. Set targets from measured workloads and business requirements; no universal p99 or retry threshold fits every capability. Separate agent and human workload classes without putting arbitrary run IDs in metric labels.

## Retry storm runbook

1. Identify affected operations, dependencies, tenants, and versions using traces and queue age.
2. Stop amplification: lower admission and concurrency limits; apply the coordinated retry budget.
3. Protect critical traffic using reserved capacity and dependency-specific pools.
4. Reconcile uncertain writes before issuing new ones. Preserve idempotency records and pending events.
5. Resume with bounded probes, jitter, and a measured queue-drain rate.
6. Record the trigger, business effects, rejected work, recovery evidence, and the policy change needed.

Do not automatically scale on retry volume alone: additional workers can intensify a bottleneck downstream. Scaling, load shedding, and dependency capacity must be considered together.

## Lifecycle and deployment

- Publish a compatibility policy covering input/output schemas, enum changes, operation IDs, and behavioral semantics.
- Pin long-lived workflows to supported contract versions, with a migration path and explicit sunset window.
- Run contract checks and failure experiments before exposing a new tool revision.
- Evaluate tool choice, valid arguments, permission boundaries, recovery behavior, and successful business outcomes separately.
- Exercise stop controls and reconciliation with synthetic data before relying on them during an incident.

The local demo prints example outcomes; it does not export telemetry or implement this control plane.
