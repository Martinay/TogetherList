# 0038 On-demand Completed history

Implementation and [coverage inventory](../e2e-coverage.md#on-demand-completed-history) are ready for review in this worktree. Review [proposed REQ-0035](../requirements/0035_on-demand-completed.md) and its clarification to REQ-0017. Acceptance is pending. No new storage format or service is required.

The existing list read accepts an active projection with count, a completed sort-key index and completed ID pages. The original full read remains available to existing consumers. Replay can ask for specific target fields via the corresponding item records. The browser checks revisions, keeps downloaded rows for offline use and stores history order separately.

Next review the mobile disclosure, keyboard behavior and translations on devices. The parent handles delivery.

## Verification on 2027-01-02

- Production frontend, Go and JSONL E2E passed twice, 90/90 across 16 files in 249.73s and 248.76s. Both JUnit reports passed the policy check with zero skips. All five policy self-tests passed.
- Frontend passed 134/134 in 15 files with one worker and coverage. Statements 64.20%, branches 60.09%, functions 63.00%, lines 66.36%. Build, lint and localization passed for 21 locales and 224 catalog variants. Vite warned about the main chunk over 500 kB.
- Go passed 152 tests/subtests across 12 tested packages both normally and with race detection. Build, vet, Staticcheck 2026.2.2 and gosec 2.31.0 passed with zero security issues.
- The initial environment had exhausted swap, low available RAM and a Chromium process from the interrupted run. The original crash cause is unconfirmed. Final runs used a short disk-backed temporary path and serialized checks. Playwright host validation was disabled for the locally extracted headless libraries. WebKit ran the real TLS scenario both times.
