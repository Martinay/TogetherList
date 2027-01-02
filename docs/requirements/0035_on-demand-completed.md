---
id: REQ-0035
status: Proposed
type: Functional
priority: P1
source: Approved Completed mockup and on-demand history request
created: 2027-01-02
updated: 2027-01-02
links:
  adr: []
  requirements: [0017_uncompleted_item_sorting.md, 0024_pull-to-refresh.md]
tags: [completed, sorting, offline]
---

# REQ-0035 On-demand Completed history

## Context

A long history can dwarf the active shopping list.

## Requirement (EARS)

When a participant opens Completed, the system shall display that list’s history in globally sorted pages using the device’s saved history preference.

## Rationale

Participants can start shopping immediately and retrieve older items when needed.

## Acceptance Criteria

- Every visit starts collapsed. Initial reads and ordinary polls return active items and a completed count. Hide the disclosure for zero grouped items and show All caught up when only history remains.
- Opening starts history loading. Closing cancels outstanding reads. History errors and retry stay within the section and leave active edits available.
- Default to recently completed. Offer oldest completed first and the same four added-date and name options as active items. Apply the order before paging. Changing it starts at page one.
- Store the choice separately per device and list. Keep active sorting, identity and sharing independent.
- Preserve delayed grouping of local checkoffs and show downloaded or locally checked items offline. Indicate incomplete offline history and replay reopened items on reconnect.

## Verification

Run the [browser and storage scenarios](../e2e-coverage.md#on-demand-completed-history).

## Dependencies and Relationships

See [active sorting](0017_uncompleted_item_sorting.md) and [manual refresh](0024_pull-to-refresh.md).
