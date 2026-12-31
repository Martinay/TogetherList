---
id: REQ-0033
status: Proposed
type: Functional
priority: P0
source: Operator request for public notices
created: 2026-12-31
updated: 2026-12-31
links:
  adr: []
  requirements: [0031_browser-privacy.md]
tags: [privacy]
---

# REQ-0033 Public imprint

## Context

The operator needs to configure public contact details without committing a personal address.

## Requirement (EARS)

When a visitor opens the imprint or privacy notice, the system shall display the public operator contact configured at build time.

## Rationale

Both pages use the same public details, including when cached offline.

## Acceptance Criteria

- Both notices are reachable from the global footer.
- Blank fields are omitted. Neither field has a default. A supplied address displays as plain text with separate lines.
- The imprint includes usage guidance and the privacy notice explains processing and rights.

## Verification

Automated tests and manual build inspection as listed in the [coverage inventory](../e2e-coverage.md).

## Dependencies and Relationships

Extends [browser privacy](0031_browser-privacy.md).
