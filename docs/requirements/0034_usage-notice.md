---
id: REQ-0034
status: Proposed
type: Functional
priority: P1
source: Operator request for combined usage guidance
created: 2026-12-31
updated: 2026-12-31
links:
  adr: []
  requirements: [0033_public-imprint.md]
tags: [privacy]
---

# REQ-0034 Usage guidance

## Context

Creators need to know about availability and removal before submitting their list.

## Requirement (EARS)

When a visitor reaches the final list creation step, the system shall link to the localized usage section of the [public imprint](0033_public-imprint.md).

## Rationale

A single notice keeps the creation flow and footer consistent.

## Acceptance Criteria

- The footer links to the combined imprint and usage guidance in each supported language.
- The creation step opens usage and privacy in separate tabs to preserve the draft.
- The guidance covers seven days’ advance notice for planned closure and individual removal, urgent exceptions, management links and statutory rights.

## Verification

See the [coverage inventory](../e2e-coverage.md).

## Dependencies and Relationships

The [operator procedure](../retention.md) covers manual review. There is no scheduling or notification feature.
