---
id: REQ-0030
status: Proposed
type: Functional
priority: P1
source: User-approved compact list redesign
created: 2026-12-07
updated: 2026-12-07
links:
  adr: []
  requirements: [REQ-0003, REQ-0004, REQ-0013]
tags: [participants, collaboration, sharing]
---

# REQ-0030: Add a participant to an existing list

## Context

The participant roster supplies the display names used for identity selection and item assignment. The list URL grants access.

## Requirement (EARS)

When a participant using an existing display name submits a new name in the collaboration dialog while connected, the system shall persist the new name in that list's roster.

## Acceptance criteria

- Blank names and case-insensitive duplicates leave the roster unchanged.
- Requests that fail leave the draft available for retry.
- A successful addition keeps the dialog open, confirms the new name and offers the share link.
- The roster is available after reload and to other visitors with the link. Adding a display name sends no notification.

## Verification

[Production E2E inventory](../e2e-coverage.md) covers validation, concurrent writes, retries, sharing, identity selection and disk reconstruction.

## Related requirements

[Sharing](0003_list_sharing.md), [list identity](0004_user_identity.md), [initial roster](0013_participant_definition.md).
