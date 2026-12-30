---
id: REQ-0031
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

# REQ-0031: Browser privacy

## Context

This draft supersedes [REQ-0025](0025_optional-analytics-consent.md) and [REQ-0026](0026_analytics-privacy-boundary.md).

## Requirement (EARS)

The system shall provide a localized privacy disclosure without browser analytics or analytics consent controls.

## Rationale

[ADR 0029](../adr/0029_backend-product-metrics.md) limits measurement to aggregate activity without exposing private lists.

## Acceptance Criteria

A fresh or previously opted-in browser receives no tracker. The no-referrer privacy link works on shared lists and offline.

## Verification

Production privacy and language-support browser suites.
