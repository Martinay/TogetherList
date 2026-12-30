---
id: REQ-0032
status: Proposed
type: Constraint
priority: P0
source: Backend product metrics request
created: 2026-12-30
updated: 2026-12-30
links:
  adr: [0029_backend-product-metrics.md]
tags: [privacy, telemetry]
---

# REQ-0032: Persisted action counts

## Context

[REQ-0029](0029_backend-telemetry-privacy.md) continues to govern request signals.

## Requirement (EARS)

When telemetry is enabled and a new product action is persisted, the system shall increment its allowlisted backend counter once independently of trace sampling.

## Rationale

[ADR 0029](../adr/0029_backend-product-metrics.md) limits measurement to aggregate activity without exposing private lists.

## Acceptance Criteria

Every point carries only the server-selected `source` (`rest` or `mcp`) plus the following applicable dimension. Completion changes add `direction` (`completed` or `reopened`) from the saved boolean. Item edits add `field` (`title` or `description`) from the event type. Retries with matching operation IDs, conflicts, failed writes, reads, replays and repeated deletes add nothing.

## Verification

TestPersistedProductMetricsWithoutTraces and the pinned Collector stub verify the [counter inventory](../backend-observability.md#product-actions).
