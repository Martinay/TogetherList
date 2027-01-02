# Feature-to-test coverage inventory

## On-demand Completed history

- `pull-to-refresh.e2e.test.ts` — “loads completed pages only on disclosure, retries independently and remembers global history order” seeds 21 completions by Sam. Alex sees an empty active payload with count 21, All caught up and no initial history request. A delayed request allows active input and cancellation. Blocking history permits adding an active item, retrying page one and retrying page two without losing page one. Reordering across the page boundary and reloading checks collapse and independent saved order.
- In the same file, “sorts shared history six ways per list and reopens downloaded items offline” uses opposite creation and completion orders, checks both name directions, switches lists and identities, then reopens a cached item offline and checks the replayed server state. “regroups checked items only on a successful pull and persists the refreshed shared state” and “regroups a durable offline check on pull without losing the queued edit” cover delayed grouping and refresh.
- `uncompleted-sorting.e2e.test.ts` — “supports uncompleted sorting modes, persists after reload, and keeps completed section behavior” checks active order changes leave open history unchanged. `user-journeys.e2e.test.ts` — “copies the real shared URL and synchronizes independent participant sessions both ways” checks a peer completion through polling and disclosure.
- `offline.production.test.ts` — “reloads the production shell and durable edits offline, then automatically replays exactly once” opens queued work before and after reconnect. `persistence.e2e.test.ts` — “reconstructs all list and item fields from JSONL after restarting the Go process” opens restored history. `mcp.e2e.test.ts` — “uses every MCP tool over HTTP with the same persisted state visible in the browser” reopens an MCP completion from the UI.
- `item-description.e2e.test.ts` — “clamps overflowing collapsed descriptions to two lines with ellipsis on desktop and mobile, including completed items after reload” and “autosizes expanded descriptions on opening, viewport resize, edits and completion without clipping details” inspect read-only descriptions after disclosure.
- Remaining gaps include physical devices, screen reader announcements, very large sort indexes, quota exhaustion during page caching and simultaneous remote edits between index and page requests. The browser requests one sort key per completed item on open or re-sort for locale-aware global ordering. Full item reads are capped at 20 per page. JSONL replay still reads the whole event stream.

## Safari list creation and management

`webkit.e2e.test.ts` — “creates a solo list in WebKit and verifies ownership after reload and private link transfer” uses mobile WebKit over loopback HTTPS, the Go server and temporary JSONL storage. It checks creation and roster, origin-only referrers, Secure cookie ownership after reload, private link exchange in an isolated session, fragment removal and recipient ownership. The original null Origin caused HTTP 403. The page retains no-referrer for external navigation.

Run `./node_modules/.bin/playwright-core install --with-deps webkit` after the locked install in frontend. OpenSSL generates a disposable certificate in memory. Only the test contexts accept it. Chromium’s “transfers management privately and deletes for everyone after an offline failure” covers clipboard, sharing, offline failure and deletion. Physical Safari, WebKit clipboard and WebKit offline deletion remain unverified.

## Combined imprint and usage guidance

- `compact-list.e2e.test.ts` “switches locally opened lists and creates only after confirming the editable prefill” checks the usage fragment and privacy links before any creation request, then verifies one creation and the persisted roster.
- `language-support.e2e.test.ts` “detects browser language: ${lang}” checks exactly two localized footer labels across all 21 locales.
- `privacy.e2e.test.ts` “keeps private list edits and offline privacy navigation free of tracking” follows the imprint link offline, reloads the seven-day provision, checks referrer and content isolation and rechecks the list on the server.
- No changes to sharing, deletion, identity or offline replay. Remaining gaps include native translation review, physical devices, opening new tabs and manual notice delivery. The five new privacy keys were authored in English with German footer wording supplied by the operator.

## German homepage MCP jump

`landing-page.e2e.test.ts` — “jumps to MCP in German and keeps the hero reachable by scrolling home” clicks the localized link, checks the fragment and visible MCP heading, then scrolls the document to the top and checks that the hero heading is visible again. Previously the landing container retained a separate scroll offset. This navigation changes no list, identity, sharing or offline state. The automated regression uses desktop Chromium. Narrow widths were checked manually in Chromium. Other browser engines and physical devices remain unverified.

## Manual list deletion

- `rename-list.e2e.test.ts` — “transfers management privately and deletes for everyone after an offline failure”: real browser sessions, Go API and JSONL; covers the private management link, public sharing, cancellation, offline failure and confirmed deletion visible to collaborators.
- `persistence.e2e.test.ts` exercises deleted-list persistence across a Go restart. `backend/cmd/server/deletion_test.go::TestManualDeletion` covers server-side authorization and concurrent mutations.
- Remaining manual gaps: native mobile share sheets, physical devices, and assistive-technology output. The private link is not replaceable in this version. Existing lists do not gain a management link retroactively.

## Stable header sync status

The header reports the device-wide queue and read failures only when list data is available, including cached lists. Background replay remains global. A successful read timestamp is unavailable. The six `offline.status.*` labels were authored in English and translated into all 21 catalogs. Human language and assistive technology review remain outstanding.

| Production spec | Exact scenario and coverage |
| --- | --- |
| `language-support.e2e.test.ts` | “shows sync only on an open list and keeps the global language control when leaving” joins a real list, reopens it from home and navigates back. It checks status visibility on the list, absence on home, creation, privacy, imprint and a missing list, and the visible language control on home and both notices. |
| `language-support.e2e.test.ts` | “hides sync during a direct client-side list switch and after an uncached failure” joins a seeded list, switches via browser history without reloading, checks badge absence during a delayed read and after the missing-list error, then checks that Back restores the badge. This covers an uncached destination, not a cached offline switch. |
| `offline-recovery.e2e.test.ts` | “keeps the list and Add target fixed through disconnect and replay” measures the title, input, Add, status and profile at 320 CSS pixels. A single mouse press and release straddles disconnection at the same coordinates. Checks pending details on demand, Escape, focus, scroll and exactly one persisted item after reconnect. The original row moved all three list targets down 44 pixels. |
| `offline-recovery.e2e.test.ts` | “explains unsupported editing on demand without blocking reading” removes Web Locks and checks outside dismissal. “rejects unsafe edits when durable local storage is unavailable” checks the storage warning, retained input and unchanged backend. |
| `offline-recovery.e2e.test.ts` | “retains a genuine shared-field conflict and explicitly retries over the remote value”, “cancels and confirms discarding a conflict without overwriting shared values” and “localizes a rejected offline edit from a saved queue without exposing the API text” open failed status and exercise HTTP 409 retry, discard across reload, and Spanish HTTP 400 review. |
| `offline.production.test.ts` | “reloads the production shell and durable edits offline, then automatically replays exactly once” checks six pending edits before and after reload and the return to synced. “keeps cross-tab edits durable during a delayed acknowledgement and coalesces replay” checks Syncing while a real POST is held. |
| `pull-to-refresh.e2e.test.ts` | “ignores short pulls and input gestures and shows failure then recovers on another pull” checks unavailable details and recovery. “regroups a durable offline check on pull without losing the queued edit” checks pending counts on both sides of the gesture. |
| `language-support.e2e.test.ts`, `compact-list.e2e.test.ts` | “detects browser language: <locale>” checks the global language label and absence of sync on home, then the full synced title on a joined list in each supported locale. “keeps German settings and touch completion usable at 320 pixels with separate details controls” covers long copy, profile language choice, dark theme and horizontal fit. |

Existing identity, sharing, independent-session collaboration and JSONL restart scenarios below still exercise the unchanged list and storage paths. Geometry and pointer continuity are measured on the list route in Chromium. Other routes, every state/locale combination, physical keyboards and non-Chromium browsers lack equivalent geometry coverage.

Local verification on 2026-12-20 used Bun 1.4.5, Go 1.27.5, Chrome for Testing 159.0.8154.6 and ChromeDriver 159.0.8154.59. The initial reproduction failed with six other tests passing. All 14 targeted browser tests passed after the change. Two complete `bun run test:e2e:run` runs passed 86 tests in 15 files each (199.22 s and 200.16 s). Both JUnit reports passed the policy check with zero failures and skips.

## Dependency and toolchain refresh

The refresh updates the runtime, browser, test dependencies, and deployment tooling. WebdriverIO 10's browser session configuration preserves the existing first-match selector behavior. Product routes, actions, test selection, and assertions are unchanged. Existing end-to-end scenarios exercise the integration points most affected by these upgrades.

| Integration | Existing production scenario |
| --- | --- |
| React, animations, routing, and validation | `user-journeys.e2e.test.ts` “validates wizard fields, duplicate participants, removal and back navigation before creating” and “persists and switches per-list identity and reopens saved lists from home” |
| Translation and persistent language choice | `language-support.e2e.test.ts` covers all 21 browser locales, unsupported-language fallback, stored selection after reload, and Arabic RTL/LTR switching. |
| Sharing and collaboration | `user-journeys.e2e.test.ts` “copies the real shared URL and synchronizes independent participant sessions both ways” |
| Go HTTP and JSONL durability | `persistence.e2e.test.ts` “reconstructs all list and item fields from JSONL after restarting the Go process” |
| Offline replay and unhappy paths | `offline.production.test.ts` “reloads the production shell and durable edits offline, then automatically replays exactly once” and `offline-recovery.e2e.test.ts` “localizes a rejected offline edit from a saved queue without exposing the API text” |
| MCP and telemetry | `mcp.e2e.test.ts` “uses every MCP tool over HTTP with the same persisted state visible in the browser” and exercises legacy SSE. `go test -race ./...` covers backend telemetry, and `bash scripts/check-observability.sh` exercises the Collector against a local ingestion endpoint. |

Reviewers should assess this coverage against the refreshed integration points. The existing browser and device limitations below apply. Azure deployment and hosted ingestion are outside local E2E coverage.

Both full `bun run test:e2e:run` runs passed 84 tests across 15 files with zero failures or skips in 193.99s and 193.88s. The JUnit policy check passed for both runs. Local reports are in `frontend/e2e-artifacts-first/results.xml` and `frontend/e2e-artifacts/results.xml`.

## Dependabot React and TypeScript consolidation

PRs #148 and #154 each changed one React runtime package. Both CI runs failed while loading React DOM because the two runtime versions differed. The consolidated update pins both to 19.3.1 and applies both typing bumps. For #143, TypeScript 7.0.2 provides `tsc`. Microsoft's published `@typescript/typescript6` compatibility package re-exports the TypeScript 6.0.3 API used by the existing ESLint configuration.

This dependency-only update adds no application routes or actions. The existing production suite exercises React rendering and interactions from the landing page and list creation through shared lists. In particular, `user-journeys.e2e.test.ts` covers “persists and switches per-list identity and reopens saved lists from home” and “copies the real shared URL and synchronizes independent participant sessions both ways.” The JSONL reconstruction scenario in `persistence.e2e.test.ts` and offline replay in `offline.production.test.ts` exercise persistence and queued writes with the updated runtime. The existing suite covers the affected integration points, and the platform gaps listed below still apply.

`bun run test:e2e:run` passed 82 tests in 15 files twice, in 189.38s and 164.57s. Both JUnit policy checks reported zero skips and failures. Both builds used the same React runtime and TypeScript compiler and emitted matching asset names. The second run used the final lockfile with the TypeScript 6 compatibility package resolved. The clean frozen install, lint, type check and production build passed, as did all 136 unit tests in 14 files.

## Localization coverage

| Scenario | Production coverage |
| --- | --- |
| Language detection, accessibility names, landing, privacy and persistence | The 21 “detects browser language: <language>” cases in `language-support.e2e.test.ts` verify localized page title, language picker label, landing subtitle, MCP heading, FAQ and the privacy link, absence of the banner and localized server metrics disclosure. The same spec tests unsupported-language fallback, stored Spanish selection after reload and switching RTL in Arabic back to LTR in English. |
| Compact list language change, participant validation, offline refusal and persisted sharing | `language-support.e2e.test.ts` “localizes compact shopping, participant validation and sharing after a Spanish language change” opens a Go/JSONL-backed list as Alex, switches the profile to Spanish, checks accessible labels across reload, rejects missing names and offline additions, then persists Carmen after reconnecting and checks the interpolated share message and backend roster, and opens the localized roster with Carmen after an offline reload. |
| Narrow Arabic landing layout | `landing-page.e2e.test.ts` “renders Arabic MCP and FAQ without overflow in a narrow RTL viewport” checks the translated heading, literal endpoint, direction of translated MCP, hero, feature and FAQ copy, viewport width and absence of raw keys at 360 px. |
| Localized offline rejection | `offline-recovery.e2e.test.ts` “localizes a rejected offline edit from a saved queue without exposing the API text” feeds a saved invalid title to the real replay path, asserts the translated HTTP 400 explanation and verifies that the item was never stored. |
| Offline queue regression found while rerunning the suite | `offline.production.test.ts` “reloads the production shell and durable edits offline, then automatically replays exactly once” now also asserts that Enter queues a single title mutation. The existing six-edit count, offline reload and server replay assertions remain in place. |
| Existing adjacent coverage | `compact-list.e2e.test.ts` “keeps German settings and touch completion usable at 320 pixels with separate details controls” covers German controls with mobile emulation. “adds a participant through the shared roster, reports failures and opens the copied link in a fresh session” covers independent identities, sharing, polling, clipboard fallback, failure and retry. `persistence.e2e.test.ts` “reconstructs all list and item fields from JSONL after restarting the Go process” covers disk reconstruction. `offline-recovery.e2e.test.ts` exercises real conflict review, rejection, retry and discard. `user-journeys.e2e.test.ts` covers wizard participant removal and shared-list item assignment and completion. |

The deterministic gate covers every catalog. The browser suite samples copy on each translated landing and privacy route and verifies changed compact controls in Spanish and German. It does not inspect every string at runtime, check native share sheets or screen-reader pronunciation, exercise every localized error in every locale, or judge translation quality. See [the localization workflow](localization.md) for the review process and [the task record](tasks/0037_localization-coverage.md) for verification.


## Compact list redesign

| Scenario | Production coverage |
| --- | --- |
| Local list menu, identity isolation and editable wizard prefill | `compact-list.e2e.test.ts` “switches locally opened lists and creates only after confirming the editable prefill” checks the current link, excludes an unvisited list, restores the first list's identity and item while offline, and observes one creation request after the wizard's final submit. `user-journeys.e2e.test.ts` “persists and switches per-list identity and reopens saved lists from home” now uses the profile switch action. |
| Roster, sharing, persistence and recovery | `compact-list.e2e.test.ts` “adds a participant through the shared roster, reports failures and opens the copied link in a fresh session” covers empty and duplicate names, offline refusal, a blocked request and retry, success in the open dialog, manual copy fallback, clipboard copy, the new identity creating an item from a separate browser, polling and reload. `persistence.e2e.test.ts` “reconstructs all list and item fields from JSONL after restarting the Go process” uses the new name to join after restart. |
| Participant HTTP contract | `compact-list.e2e.test.ts` “validates participant writes and persists exactly one concurrent addition” covers invalid and missing list IDs, blank and oversized names, case-insensitive duplicates, unknown acting name, concurrent duplicates, idempotent retry and key reuse with a changed payload. |
| Narrow layout, theme, language and item controls | `compact-list.e2e.test.ts` “keeps German settings and touch completion usable at 320 pixels with separate details controls” covers desktop Chrome touch emulation, retained German and dark settings after reload, Escape and focus return, independent details, matching assignee and roster initials, and keyboard and touch completion through to JSONL. Existing item, assignment, rename and offline replay scenarios continue to exercise the compact view. |

Adding names requires connectivity. Existing item and title edits continue to use the durable offline queue. Theme changes apply to the list view. Compact control strings are available in all supported locales. Physical mobile devices, assistive-technology output and the native operating-system share sheet remain manual coverage gaps.

### Compact redesign verification

The participant API test initially returned HTTP 404. After the API was implemented, the three browser regressions still failed at the missing menu, collaboration and profile controls. The final targeted command `bun run test:e2e:run -- src/test/e2e/compact-list.e2e.test.ts src/test/e2e/item-description.e2e.test.ts` passed 7 tests across 2 files. The first complete run passed 80 of 82 tests and exposed a scrollbar-dependent description sizing bug and a browser test input-clearing issue. The corrected `bun run test:e2e:run` passed all 82 tests across 15 files twice, in 207.82s and 207.04s, with both JUnit policy checks reporting zero skips and failures.

Frontend lint, type-check and production build passed. `bun run test:run -- --coverage` passed 136 tests across 14 files. The backend quality script passed all stages with zero gosec findings, and `go test -race -json ./...` recorded 147 passing tests and subtests. The Collector check and all five policy self-tests passed. `bun pm scan` returned a malformed-advisory error. The independent `bun audit --json` reported 98 advisories in the existing dependency tree, with no manifest or lockfile changes in this redesign.

## PR #123 test dependency compatibility

This dependency-only fix aligns `vitest` with the retained `@vitest/coverage-istanbul` upgrade at exactly 5.0.3 and regenerates `frontend/bun.lock` with CI's Bun 1.4.2. No application code, test assertions, test selection or coverage configuration changes. Existing identity/sharing/collaboration, offline recovery and JSONL restart scenarios remain sufficient because application behavior is unchanged; the full existing suites validate the upgraded runner.

Before edits, CI's exact `bun run test:run -- --coverage` failed with `AssertionError: coverageFilesDirectory is required`, 14 run errors and empty coverage. The 5.0.3 provider requires Vitest 5.0.3 and expects the coverage directory in its runner callback; Vitest 4.1.11 does not supply it. After alignment, all 131 unit tests in 14 files pass with Istanbul coverage: statements 85.58%, branches 78.65%, functions 83.56%, lines 88.76%. Lint, production build, frozen install (unchanged lockfile), inventory policy and all five policy self-tests pass. Install still emits the previously documented security scanner invalid-advisories error; coverage emits a stale Browserslist data notice. Neither is changed by this narrow fix.

Both complete `bun run test:e2e:run` runs passed all 72 tests in 14 files, zero skips/failures, in 161.04s and 160.83s. Both JUnit reports pass the policy check. Evidence: `/tmp/pr123-coverage-before.log`, `/tmp/pr123-coverage-after.log`, `/tmp/pr123-lint.log`, `/tmp/pr123-build.log`, `/tmp/pr123-frozen-after.log`, `/tmp/pr123-e2e-1.log`, `/tmp/pr123-e2e-2.log`, first JUnit `/tmp/pr123-e2e-1-results.xml`, final JUnit `frontend/e2e-artifacts/results.xml`. No new feature coverage or acceptance is claimed.

Scope: current source on `test/comprehensive-e2e`. This inventory maps implemented behavior rather than the older status kanban. Tests use the built React application served by a real Go process and isolated temporary JSONL event storage; there is no SQL database or account authentication in this product. Sharing a URL grants access and each device chooses a participant display name. Authentication/authorization tests are therefore not applicable. No login, logout, delete item/list, participant removal or rename, or unknown-route recovery UI exists.

## Browser features and initial gaps

Spec paths below are relative to `frontend/src/test/e2e/`. Every named scenario is executable, not a claim of universal input/platform coverage.

| Feature / route / action | Prior coverage | Current E2E spec and scenarios |
| --- | --- | --- |
| Landing `/`, FAQ and creation navigation | Existing landing section/FAQ tests | `landing-page.e2e.test.ts`: headline, CTA, How It Works, six features, use cases, MCP workflow/transports/access warning, eight FAQs and FAQ expansion; `user-journeys.e2e.test.ts`: “validates wizard fields…” opens FAQ and navigates into creation; saved-list links in “persists and switches per-list identity…” |
| Wizard `/list/new`: list/creator names, participants, duplicates, removal, back, Enter, creator identity, empty state | Happy creation as fixture only | `user-journeys.e2e.test.ts`: “validates wizard fields, duplicate participants, removal and back navigation before creating”; rejects blank/whitespace and duplicate names, trims list name, persists real participants |
| Creation failure and offline restriction | None | `offline-recovery.e2e.test.ts`: “shows a real transport failure during creation…” retries after browser-level network blocking; “opens saved lists and refuses new-list creation…” |
| Shared deep link `/list/:id`, participant selection, switching, per-list identity isolation and reload | Mocked identity unit tests | `user-journeys.e2e.test.ts`: “persists and switches per-list identity and reopens saved lists from home”; invalid/missing shared-list load errors |
| Share, clipboard and separate participants collaborating | None | `user-journeys.e2e.test.ts`: “copies the real shared URL and synchronizes independent participant sessions both ways”; actual clipboard read, no storage shared across sessions, add/complete polling and creator/completer audit fields |
| Add items and empty/whitespace input | Happy add as fixture only | `user-journeys.e2e.test.ts`: “edits titles, cancels and rejects blanks…”; validates blank Add and real server state |
| Item title save/trim/Unicode, Escape cancellation and blank cancellation | None | `user-journeys.e2e.test.ts`: “edits titles, cancels and rejects blanks, assigns multiple people and clears assignments” |
| Item expand/collapse, description add/edit/preview/clear/reload | Existing | `item-description.e2e.test.ts`: “allows adding, editing, and previewing item description”; `offline.production.test.ts` verifies replayed description; persistence spec verifies restart |
| Multi-participant assignment, clear, collapsed preview, persistence, completed-item restrictions | Mocked unit tests | `user-journeys.e2e.test.ts`: “edits titles…” verifies multi-assign and clear against HTTP state, reload preview, disabled assignment/description and absent title editing after completion |
| Complete/uncomplete, strikethrough and audit fields | Existing | `item-completion.e2e.test.ts`: “marks an item as completed via checkbox”, “uncompletes a completed item”; independent-session completer in user journeys; MCP complete/uncomplete |
| List rename incl Unicode | Existing | `rename-list.e2e.test.ts`: initial title, standard rename, emoji/special characters; `user-journeys.e2e.test.ts`: “cancels list rename and prevents empty names…”; offline and restart specs |
| Active sort modes, stored choice, completed section | Existing partial | `uncompleted-sorting.e2e.test.ts`: “supports uncompleted sorting modes, persists after reload, and keeps completed section behavior”; newest/A–Z/Z–A and completed timestamp ordering. Oldest-first added in this change. |
| Language detection and manual switching, persistence, Arabic RTL/LTR | Existing | `language-support.e2e.test.ts`: unsupported fallback, stored manual selection, RTL switching and each of 21 supported browser languages |
| Mobile core actions | None | `user-journeys.e2e.test.ts`: “keeps core actions usable at a mobile viewport” at 390×844; asserts no horizontal overflow |
| Pull-to-refresh | Mocked gesture/unit tests only | `pull-to-refresh.e2e.test.ts`: “refreshes real shared state with a touch gesture…” and “ignores short pulls and input gestures and shows failure then recovers…” use Chrome DevTools touch input with real requests |
| Production service worker, cached shell and saved lists offline | Separate suite, not in CI | `offline.production.test.ts`: “reloads the production shell and durable edits offline, then automatically replays exactly once”; all six mutation types + reload + exactly one backend item. `offline-recovery.e2e.test.ts`: saved-list home navigation offline |
| Cross-tab queue durability and replay owner | Separate suite, not in CI | `offline.production.test.ts`: “keeps cross-tab edits durable during a delayed acknowledgement and coalesces replay”; delayed real request, two tabs, queue preserved, no duplicate replay |
| Offline field conflict, review local/shared values, retry/discard | Mocked unit tests only | `offline-recovery.e2e.test.ts`: genuine remote rename while browser offline, HTTP 409 review, explicit overwrite retry, discard confirmation/cancellation retaining shared value |
| Durable storage failure | Mocked unit tests only | `offline-recovery.e2e.test.ts`: “rejects unsafe edits when durable local storage is unavailable”; injected browser storage quota failure verifies input retained and backend unchanged |
| JSONL reconstruction across process restart | Backend unit tests only | `persistence.e2e.test.ts`: “reconstructs all list and item fields from JSONL after restarting the Go process”; real termination/restart, identical HTTP state, fresh uncached browser |

## HTTP routes and integrations

`api-contract.e2e.test.ts` checks real HTTP validation, retry deduplication, stale revisions, unchanged state on rejection, deep links and production assets. `mcp.e2e.test.ts` executes every tool via JSON-RPC HTTP and reads the same state in the browser, plus protocol/tool failures and SSE establishment.

| Server route | Coverage |
| --- | --- |
| `GET /health` | Harness startup readiness; production server must respond |
| `POST /api/v1/list/create` | Browser wizard; malformed JSON, required fields, duplicates, GET UUID validation, idempotent retry/conflict |
| `GET /api/v1/list/{id}` | Browser load/poll/reload; invalid UUID and absent-list empty projection (established API contract); browser missing-list error; restart reconstruction |
| `PUT /api/v1/list/{id}/name` | Browser rename/cancel/blank validation; stale revision rejection; offline conflict/retry/discard |
| `POST /api/v1/list/{id}/participants` | Roster addition, validation, duplicate races and idempotent retries in the compact spec; restart and joining with the persisted name in the persistence spec |
| `POST /api/v1/list/{id}/items` | Browser add/blank validation; idempotent replay; invalid idempotency key |
| `PUT /api/v1/list/{id}/items/{itemId}/title` | Browser edit/cancel/blank; real API blank rejection and offline replay |
| `PUT /api/v1/list/{id}/items/{itemId}/description` | Browser description save/edit/preview; offline replay; restart |
| `PUT /api/v1/list/{id}/items/{itemId}/completed` | Browser complete/uncomplete; collaboration/audit; invalid item UUID; offline replay |
| `PUT /api/v1/list/{id}/items/{itemId}/assigned-to` | Browser multi-assign/clear/disabled; HTTP unknown participant and missing item rejection |
| `POST /api/v1/mcp`, `POST /mcp` | initialize, tools/list and every tool: `get_list`, `create_list`, `rename_list`, `add_item`, `complete_item`, `assign_item`, `update_item_title`, `update_item_description`; resource read; invalid/missing lists, unknown method and malformed JSON |
| `GET /api/v1/mcp/sse`, `GET /mcp/sse` | Real streaming session and tools/list JSON-RPC message roundtrip through the advertised endpoint |
| `POST /api/v1/mcp/messages`, `POST /mcp/messages` | Successful delivery through the advertised canonical endpoint, and missing-session rejection on both aliases |
| `/api/` (unknown API fallback) | Unknown API path returns 404 without serving SPA HTML; test-first routing regression |
| `/` (SPA/static/crawler handler) | Real deep-link HTML, assets/translations/worker/LLM documents, crawler response; backend unit tests supply traversal/bot-selection edge cases |

## Running and diagnosing

Prerequisites: Go 1.27.5, Bun 1.4.5, Linux Chrome and matching ChromeDriver, browser system libraries, fonts and a C compiler for backend race tests. `bash scripts/install-e2e-browser.sh "$PWD/.cache/e2e-browser"` installs checksummed Chrome/Driver 159.0.8154.59. Export `CHROME_BINARY` and `CHROMEDRIVER_BINARY` to those binaries (or put matching binaries on PATH). CI installs Linux prerequisites explicitly. Ports 5173, 19517 and 18089 must be free; harness refuses to reuse unknown services.

From `frontend/`: `bun install --frozen-lockfile`, `bun run test:e2e:run`. This builds production then runs only E2E files, including the offline production suite. Repeat the same command for flake detection. `bun run test:offline:run` filters that one production spec through the same harness. A bounded diagnostic example is `bun run test:e2e:run -- src/test/e2e/user-journeys.e2e.test.ts -t 'cancels list rename'`; filtered runs are not full verification and must not be submitted as a zero-skip CI result.

From root: `python3 scripts/check-e2e-policy.py`; after a complete run, `python3 scripts/check-e2e-policy.py --report frontend/e2e-artifacts/results.xml`. Quality checks: `.agent/skills/backend/scripts/check.sh` (build, race tests, vet, staticcheck, gosec), and from `frontend/`, `bun run lint`, `bun run tsc --noEmit`, `bun run test:run -- --coverage`, `bun pm scan`.

The harness owns services and starts with new temporary JSONL storage. Specs run sequentially with fresh browser profiles where needed; unique list IDs prevent fixture collisions. Two legacy completion/rename cases retain their documented sequential scenario dependency. Failure evidence in `frontend/e2e-artifacts/`: JUnit XML, server/driver logs, temporary JSONL stores, failure screenshots/DOM/browser console and end-of-session snapshots. CI retains both full runs for 14 days, fails on missing artifacts/zero executed tests/skips, and gates main deployment on E2E.

## Enforcement and limits

[Contributor rules](../CONTRIBUTING.md), [agent rules](../AGENTS.md), and [PR checklist](../.github/pull_request_template.md) require same-change E2E coverage and inventory review. `scripts/check-e2e-policy.py` rejects focused/skipped/conditional E2E declarations, uninventoried specs/routes, and production PRs without an inventory update. Completed reports must have tests and zero skips/failures. It cannot determine whether assertions fully exercise arbitrary new behavior; that remains mandatory reviewer judgment. Refactors can document why existing coverage suffices; new behavior requires scenarios and assertions.

Browser runs block external Google Fonts requests to keep the local integration reproducible; typography delivery is not verified. Known platform limits: Linux desktop Chrome and a mobile-sized Chrome viewport only. Native OS share sheets, actual Android/iOS gesture behavior, Safari/Firefox, performance budgets, accessibility audits and all 21 languages' translation semantics need separate device/manual or specialized validation. Network and quota faults use browser controls, and the delayed-acknowledgement case wraps browser fetch while forwarding to the real server. Unit tests cover detailed queue rebase/error variations and gesture rejection combinations; these do not imply exhaustive end-to-end coverage of every storage failure/status or interleaving. SSE endpoint establishment and JSON-RPC roundtrips are covered. No claim of mechanically provable feature completeness is made.

## Verification record

The corrected full local suite executed **66 tests in 13 files**, all passing with zero skips (135.66 seconds); the saved JUnit report passed `python3 scripts/check-e2e-policy.py --report frontend/e2e-artifacts/results.xml`. The suite has 24 more scenarios than the previous 42 tests including the separate offline suite (40 in the old default suite).

`bun run test:run -- --coverage` passed all 117 unit tests. Backend build/race tests/vet/staticcheck/gosec passed after the production fixes (11 packages; zero gosec issues). Frontend lint/type-check and all five policy tests passed (including root-level frontend source change enforcement). The existing `bun pm scan` prints an internal error despite returning zero, and independent `bun audit` reports 102 dependency advisories; security cleanliness is not claimed.

The first exploratory full run failed 6 of 66 tests. Diagnosis reproduced timestamp precision loss and API-to-SPA fallback bugs before minimal production fixes; existing absent-list HTTP 200 and omitted empty optional fields were verified against the established backend contract rather than changed. Driver input, network emulation, animation timing and SSE chunk boundaries were corrected without dropping assertions.

[PR #117](https://github.com/Martinay/TogetherList/pull/117) records the final repeat-run and GitHub Actions results, exact commands and remaining platform/security limits. Test completeness still requires reviewer judgment; the inventory is not a proof of universal coverage.

## Browser privacy and backend product metrics

The production build runs without a consent fixture or special analytics mode. These scenarios supersede the historical consent tests.

- `privacy.e2e.test.ts` “shows server metrics disclosure without tracking or consent even after prior opt-in” checks fresh storage, reload after seeding the former accepted value, absence of controls, SDK globals, external scripts and tracking resource entries, no-referrer navigation to `/privacy`, server disclosure and the Microsoft policy link.
- `privacy.e2e.test.ts` “keeps private list edits and offline privacy navigation free of tracking” joins a real shared list as Alex, saves an item, verifies server state, revisits the list and navigates to and reloads the policy offline.
- `language-support.e2e.test.ts` exercises the link and policy in all 21 locales. English is the authoring locale for `privacy.statement` and the removal of the final consent sentence in `privacy.localData`. Translation drafts need human review.
- Existing collaboration, deletion, MCP and offline replay scenarios exercise the unchanged business flows. `TestPersistedProductMetricsWithoutTraces` separately verifies REST and MCP against JSONL and decoded OTLP, including retries, conflicts, failed creation, polling and deletion. The test compares every point’s exact attributes for both protocols, including both completion directions and both edit fields. The pinned Collector stub checks both dimensions in REST metric properties and two consecutive create deltas. Existing browser scenarios suffice because these export changes leave routes, responses and JSONL behavior unchanged. See the [full inventory](backend-observability.md#product-actions).

The browser suite inspects loaded documents and resource timing. It cannot certify all network traffic, old cached releases, linguistic accuracy or live Azure ingestion.

### Fixed product dimensions follow-up on 2026-12-30

The OTLP regression first reproduced source-only points for both protocols. After the fix, regular and race runs each passed 151 tests/subtests across 12 packages. Race coverage reached 66.0%. Build, vet, staticcheck and gosec passed. Collector 0.167.0 preserved all four labels in the local ingestion stub with 10 requests, 10 correlated logs, 37 metric envelopes and create deltas of 2 and 1. Both isolated browser runs passed all 83 tests in 15 files with zero skips or failures (218.07 s and 201.21 s). Reports are under `~/.hermes/cache/scratch/product/dimensions/`.

### Earlier local verification on 2026-12-30

- Go 1.27.5, Bun 1.4.5, Chrome for Testing 159.0.8154.6 and ChromeDriver 159.0.8154.59. The local browser patch differs from the CI pin. The dependency tree came from a neighboring installation with an identical Bun lockfile.
- Initial regressions failed on the consent dialog, missing OTLP counters and missing Azure product envelopes. `TestIdempotentAppendConcurrentAndRestart` and `TestOnlySuccessfulTombstoneCounts` check concurrent retries and deletion. The API test also drops a create response after commit before retrying.
- From `backend/`, `go test -count=1 -json ./...` and `go test -p 2 -count=1 -race -json ./...` each passed 151 test/subtest records across 12 tested packages. Two packages have no package-local test files. Race coverage was 66.8% of statements. Vet, staticcheck 2026.2.2 and gosec 2.31.0 passed with zero findings.
- From the root, `bash scripts/check-observability.sh` verified Collector 0.167.0, five requests, five correlated logs, 16 metric envelopes and consecutive create values of 2 and 1. Both Python guardrail suites passed five tests each.
- From `frontend/`, `bun run check:localization` passed 21 locales and 206 variants. `bun run lint` and `bun run build` passed. Vite warned about the 520.08 kB minified main chunk (168.15 kB gzip). `bun run test:run -- --coverage` passed 128 tests in 15 files. Two full `bun run test:e2e:run` runs passed 83 tests in 15 files each (230.52 s and 223.36 s). Both JUnit reports passed `scripts/check-e2e-policy.py --report` with zero skipped or failed tests.
- This host retains `~/.hermes/cache/scratch/product/{e2e1.xml,e2e2.xml,e2e1.log,e2e2.log,go-final.json,race-final.json,collector-ci.log,unit-coverage}`. Run `bash ~/.hermes/cache/scratch/product/replay.sh` from the worktree root to repeat with the local tool paths and fresh reports. The normal browser artifact directory is `frontend/e2e-artifacts/` and is replaced on each run.

### MCP regression history

MCP privacy regression: `mcp.e2e.test.ts` “uses every MCP tool over HTTP with the same persisted state visible in the browser” asserts the exact eight tools, rejects `list_lists` on both POST aliases after creating persisted data, verifies empty `resources/list` and only the known-ID resource template, and retains known-ID reads and browser visibility. Both SSE cases expect eight tools. Existing collaboration/offline suites remain applicable; no REST or UI behavior changes.

Validation (2026-10-15): both backend regressions failed before removal, then passed. Targeted MCP/storage/server packages and full backend tests passed (126 test/subtest passes across 11 packages). Vet, staticcheck and gosec passed, with zero gosec findings. Frontend unit tests passed (131 tests, 14 files); lint and production build passed. Both full E2E attempts built successfully but failed global setup with zero tests executed because ChromeDriver cannot load libnspr4.so. Browser and SSE expectations remain unverified here. The backend check script stopped at race tests (cgo disabled); CGO_ENABLED=1 retry failed because gcc is absent. Dependency installation succeeded, but the npm security scanner reported an invalid audit-response schema, so dependency auditing remains unverified.

MCP protocol metadata/routing regression (2026-10-15): `mcp.e2e.test.ts`, “uses every MCP tool over HTTP with the same persisted state visible in the browser”, now checks GET exact `/mcp` and `/api/v1/mcp` with SSE Accept returns 405, `Allow: POST`, and no HTML; both POST aliases advertise the audited annotations for all eight tools. Existing real JSONL-backed tool lifecycle/browser visibility and both legacy SSE roundtrip scenarios remain intact. Existing identity, collaboration and offline tests remain applicable: event semantics and frontend flows are unchanged. Go `TestMCPExactEndpointsRejectGET` also covers HEAD/PUT and an installed SPA; `TestServer_DirectJSONRPC_ToolsList` asserts the actual serialized hints. Both failed before the minimal fix and pass afterwards. No tests were skipped or weakened.

Validation: backend 133 tests/subtests across 11 packages pass; vet/staticcheck pass; gosec zero findings. Frontend 131 unit tests across 14 files, lint and build pass. Both full E2E attempts build but execute zero scenarios: ChromeDriver lacks libnspr4.so. Race checks cannot build without gcc/cgo. These remain explicit verification gaps, including routed legacy SSE/browser assertions; see [task 0032](tasks/0032_mcp-protocol-metadata.md). No live endpoint or production data was accessed.

## Landing MCP / public discovery update (2026-10-15)

Production scope: React landing and translation fallback, generic app-shell metadata, generated crawler landing/LLM documents, favicon/social artwork, robots and sitemap; root crawler cache variation. No list data model, tool behavior, offline replay or participant identity behavior changes.

- `landing-page.e2e.test.ts` — “renders the MCP workflow, accurate transports and access warning”: visible meal-plan handoff, canonical SSE URL, direct POST incompatibility with Streamable HTTP, known-ID/no-enumeration warning, exact update tool names and documentation link.
- `landing-page.e2e.test.ts` — “serves matching human and crawler answers, schema, metadata and local assets without indexing list data”: real Go-served human DOM versus Googlebot/GPTBot/WhatsApp HTML; equal title, description, canonical, social image, FAQ and JSON-LD; FAQ schema equals visible answers; assets and LLM documentation served; all eight tool names; robots list/API exclusion and sitemap absence; leaving home removes landing metadata; crawler deep-link shell is noindex without landing schema.
- `landing-page.e2e.test.ts` — “renders Arabic MCP and FAQ without overflow in a narrow RTL viewport”: Arabic MCP and FAQ copy now resolves right-to-left and keeps the original width and raw-key checks.
- `mcp.e2e.test.ts` — “uses every MCP tool over HTTP with the same persisted state visible in the browser”: existing eight-tool roundtrip now also reopens an agent-created item in the human browser, rereads that change via MCP, and verifies reload persistence. Existing invalid/missing-list, no global enumeration, resources and both SSE alias/session roundtrip cases remain applicable.
- Existing `user-journeys`, `persistence`, `offline-recovery`, `offline.production`, `language-support` and `privacy` scenarios continue to cover collaboration, JSONL reconstruction, offline/identity behavior and locale selection. This change creates no new offline mutation or authentication path. Backend `TestBotRenderHandler_VariesRootResponseByUserAgent` reproduces the missing cache header before the minimal fix.

Remaining review: Native-language copy review remains open. Structured data does not guarantee rich results or answer-engine inclusion. Robots/noindex are discovery preferences, not authorization: holding a list link or ID grants access. Browser/assistive-technology coverage is bounded by the existing Chrome harness.

Verification results are recorded in `docs/tasks/0033_landing-agentic-seo.md` after final runs.

Final landing verification: **74/74 E2E passed twice**, zero skips/failures (165.78s and 162.70s); **131/131 frontend unit tests**, **134 backend test/subtest passes across 11 packages**. Lint, build, vet, staticcheck and gosec passed. Backend race tests are blocked by missing gcc; dependency audit is inconclusive due to the configured scanner parsing failure. The task handoff records the earlier failing attempts and environment setup.

Independent review follow-up (2026-10-18): the same landing parity scenario now checks an unknown crawler's initial root HTML is indexable before JavaScript; Go `TestBotRenderHandler_UnknownCrawlerIndexesOnlyHome` failed before the root-only shell fix and passes after it. The mobile RTL scenario also checks English subtitle and sync-feature paragraph direction. Deep-link noindex and existing privacy scenarios remain unchanged. Final independent counts and honest superseded-run/environment limitations are recorded in task 0033.

Final independent rerun: **74/74 E2E passed twice** (164.29s, 164.86s), 14 files, zero skips/failures; **131 frontend unit tests** and **135 backend tests/subtests** pass. Lint/build/vet/staticcheck/gosec and generated freshness checks pass. Race/audit environment limitations remain as documented in task 0033.

## Two-line collapsed descriptions (2026-10-18; review pending)

`item-description.e2e.test.ts` — “clamps overflowing collapsed descriptions to two lines with ellipsis on desktop and mobile, including completed items after reload” replaces the previous full collapsed preview expectation. It saves short one-line, exactly two-line, overflowing multiline and 640-character unbroken descriptions through the real frontend/Go/JSONL stack, verifies HTTP state, and reloads at 1280px and 360px for active and completed items. Geometry checks require at most two lines, no clipping for short content, overflow for long content, native Chromium two-line ellipsis rendering via computed clamp/display/orientation/overflow, exact underlying text and no horizontal overflow. Each case expands to verify the full textarea value, full height and correct editability.

“autosizes expanded descriptions on opening, viewport resize, edits and completion without clipping details” remains unchanged from PR130: 35 long lines, reload, desktop/mobile resizing, editing growth/shrinkage and completed disabled content, full containment beyond 700px. “allows adding, editing, and previewing item description” retains add/edit/clear/reload assertions.

Existing identity/sharing/collaboration, JSONL process restart, offline description replay and save-failure tests remain applicable: only collapsed presentation changes, with no new mutation, event, identity or failure path. Remaining gaps: native mobile/Safari/Firefox, extreme zoom and pixel-level ellipsis shape are not verified by the Chrome computed-layout assertions. No architecture change is needed. Exact verification results are recorded in [task 0034](tasks/0034_full-item-description.md).

Final verification: **131 frontend unit tests passed**; lint and production build passed. Isolated full `bun run test:e2e:run` passed **76/76 twice**, 14 files, zero skips/failures (**179.77s**, **179.07s**). Backend ordinary tests passed 11 packages and vet passed; policy reports passed both runs and all 5 policy self-tests passed. The task handoff records the superseded exploratory build-overlap failure and unresolved dependency-scanner response error.

## Backend observability (task 0035)

This is a nonbehavioral backend production change: no frontend route, action, identity, sharing, collaboration or offline feature changes. Existing full browser/Go/JSONL scenarios remain the frontend feature coverage and must run twice on stable final source; an extra browser test would not inspect OTLP protobuf or Azure conversion. New integration tests cover those boundaries directly.

- `backend/cmd/server/observability_test.go::TestOTLPActualServerExportsPrivateCorrelatedSignals`: real Go HTTP requests plus JSONL list create/read, item creation/description persistence, validation error, unknown route, health exclusion and actual MCP SSE first-event flushing; verifies exact log/span/request/error/duration counts, log/span IDs, resource/header/query/body/capability canaries across all three signals.
- `backend/internal/observability/telemetry_test.go`: `TestDisabledNeedsNoEndpoint`, `TestInvalidConfiguration`, `TestEnvironmentConfiguration`, `TestNoSamplingStillExportsMetrics`, `TestExporterOutageIsBoundedAndDoesNotBlockHTTP` (401/503), `TestShutdownWithStalledReceiver`, `TestPanicDoesNotExportExceptionOrPrivateValue`.
- `scripts/test-observability-pipeline.py`, invoked by `scripts/check-observability.sh` in backend CI: exact deployed Collector config, real Go server and JSONL store, local Application Insights protocol receiver; all three envelope types, error status, operation/span correlation, privacy canaries and SIGTERM flush/exit.
- Deployment/retention: Bicep compile/lint and review of secure module output/Container Apps secret reference; retention fields and table resources are absent so provider defaults apply. No tests assert a custom retention period.
- Workspace ingestion regression: `scripts/check-insights-ingestion.py` checks compiled ARM recursively, including nested module templates, requiring the workspace link and `LogAnalytics` ingestion mode. `scripts/test_insights_ingestion.py` covers root/deep nesting, the rejected `ApplicationInsights` mode alongside a valid component, missing mode/link and absent components. Infrastructure CI runs both after compilation. This provisioning-only correction leaves application/Collector telemetry, routes, JSONL, identity/sharing, collaboration and offline behavior unchanged; existing production E2E scenarios suffice for those behaviors. Browser tests cannot validate Azure provisioning; live Azure verification remains a gap.

Remaining gaps: no authorized live Azure deployment/ingestion/portal verification, no Docker daemon locally, no guaranteed telemetry delivery under queue overflow/SIGKILL/sidecar shutdown races. Local protocol tests do not prove Azure resource availability or service-side ingestion. These limits need reviewer acknowledgement.

Final task 0035 evidence: full `bun run test:e2e:run` passed twice on byte-identical final backend/deployment source, each with 76 tests in 14 files, zero skips/failures/errors (182.05s / 178.90s). Both JUnit reports passed the policy checker. Backend normal/race runs each passed 92 top-level tests plus 55 subtests in 12 packages. Frontend lint/types/build and 131 unit tests passed. Existing frontend audit/tooling issues and all live-verification limits are recorded in [the task handoff](tasks/0035_backend-observability.md).

## Explicit refresh completed grouping (2026-10-24; review pending)

Production scope: `frontend/src/features/view-list/ListPage.tsx`. Only the explicit pull callback clears session-toggled IDs after the existing guarded offline-aware synchronization succeeds and only for the same current list. Polling and edit reloads retain delayed grouping. Rendering uses refreshed state; no backend mutation or storage schema change.

- `pull-to-refresh.e2e.test.ts` — “regroups checked items only on a successful pull and persists the refreshed shared state”: real UI check, ordinary polling stability, cache loss plus failed GET pull retains grouping, successful retry creates Completed (1), URL/identity retained, HTTP completion state and browser reload persistence through Go/JSONL.
- Same file — “regroups a durable offline check on pull without losing the queued edit”: offline check remains active until pull, successful cached projection regroups, pending queue stays intact, HTTP state remains unchecked until reconnection and replay persists completion.
- Existing “refreshes real shared state with a touch gesture without navigating or losing identity” covers external participant changes. Existing collaboration and JSONL restart scenarios remain applicable; grouping changes only local presentation and adds no event, sharing or identity path.
- `ListPage.pull-to-refresh.test.tsx` adds success/fetch-failure/replay-failure cases, polling retention, retry, subsequent checks retaining delayed grouping refreshed unchecked state and a previous-list refresh settling after navigation.

Remaining gaps: native touch devices, Safari/Firefox and assistive technology remain unverified. Offline refresh intentionally uses the existing projected cache and does not imply network delivery. Full results and commands: [task 0036](tasks/0036_refresh-completed-items.md).


Final verification: test-first regressions failed before the fix; **136/136 frontend unit tests** pass. Full `bun run test:e2e:run` passed **78/78 twice**, 14 files, zero skips/failures (**193.58s**, **188.52s**); both JUnit reports pass policy checks. Frontend lint/types/build pass. Backend ordinary and race tests each pass 147 tests/subtests across 12 packages; vet/staticcheck/gosec (zero issues) and real Collector pipeline pass. Policy self-tests: 5/5. Existing audit scanner parsing failure and 86 dependency advisories remain; see task 0036 for exact commands, initial failed attempts and tooling.

## Public notices (2026-12-31)

- `privacy.e2e.test.ts` “opens the imprint from creation and reloads usage and controller details offline” navigates from `/list/new` to `/imprint`, checks referrer suppression, offline reload and matching contact on `/privacy`, rights and list access. “keeps private list edits and offline privacy navigation free of tracking” checks both links from a real JSONL-backed list. Notices do not change sharing, identity or persistence.
- `language-support.e2e.test.ts` “detects browser language: <language>” checks both footer labels, localized summaries and the policy language. German authored privacy.imprint, controller, usage, rules and storage. Full legal copy is maintained in policy.de.json and policy.en.json. Other locales use the English detail sections. Draft translations require human review.
- `privacy-controls.test.tsx` covers blank and populated build configuration and escaped plain text. Remaining gaps include real mailbox delivery, deployed Docker variables, cache upgrades and legal review of operational claims.

The offline imprint scenario in `privacy.e2e.test.ts` checks the exact address blocks and mail links against the production build inputs on both routes, including zero blocks and zero links on an unconfigured build. Unit tests cover unset, empty and whitespace-only email, postal-only and email-only configuration. The German-authored privacy.report text is now separate from privacy.rules so builds without email do not refer to a missing mailbox.
