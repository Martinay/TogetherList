---
status: Proposed
date: 2026-12-30
deciders: User review pending
---

# AD: Count saved actions in the backend

## Context and Problem Statement

This draft supersedes [ADR 0027](0027_public-page-analytics.md) and the consent design in [task 0031](../tasks/0031_clarity-analytics.md). Browser recording can expose capability links. HTTP success includes retries and reads. We need aggregate activity counts across REST and MCP with no browser tracking.

## Decision Drivers

Protect private lists, recognize durable retries, bound cardinality and reuse [backend observability](0028_backend-observability.md).

## Considered Options

### 1. Observe successful storage transitions

#### Cost evaluation

- Building — instrument two commit points and test both protocols.
- Running — one extra periodic reader and bounded delta series through the existing Collector.
- Externalities — standard OTLP, no client SDK or stable user identifiers. Storage changes require regression tests.

### 2. Retain opt-in browser analytics

#### Cost evaluation

- Building — maintain consent, revocation, localization and route exclusions.
- Running — client downloads, vendor configuration and ongoing privacy review.
- Externalities — replay and URL exposure risk, consent bias and missing API operations.

### 3. Count successful HTTP responses

#### Cost evaluation

- Building — reuse middleware but duplicate mutation and retry logic.
- Running — low incremental export cost, ongoing reconciliation of retries and RPC results.
- Externalities — transport-specific semantics distort totals and encourage correlation identifiers.

## Decision Outcome

Choose option 1. The existing JSONL lock already distinguishes a new append from a retry. The store passes a fixed action enum to the observer. Only the persisted completion flag and edit event type select additional labels. A separate delta reader leaves HTTP measurements unchanged and makes product totals additive across replicas.

## Consequences

No consent banner or browser tracking. Saved-list, identity, offline and management storage remain functional. Counters are best effort and cannot measure individual users or unsynced work. See the [inventory and queries](../backend-observability.md#product-actions).
