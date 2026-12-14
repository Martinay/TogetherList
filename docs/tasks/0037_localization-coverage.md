# Task 0037 — Complete localization coverage

**Scope** — Frontend UI and catalogs, localization validation in Frontend CI, tests, and contributor and coverage documentation. The language requirement remains in its existing status pending review.

## Reproduction before the fix

- From `frontend/`, `bun scripts/check-localization.ts` exited 1 with 1,276 findings. The inventory included 1,252 missing catalog entries, exact English copies, hardcoded language controls and a completion audit label supplied by an inline English default. The baseline catalogs had no whitespace-only entries. The initial checker was English-led and serves as historical audit evidence only. Report `.cache/localization/localization-red.log`.
- From `frontend/`, `bun run test:run -- src/test/localization-policy.test.ts --reporter=junit --outputFile=../.local-checks/policy-red.xml` failed both original regressions. Independently injecting a German-only or Japanese-only key into a temporary copy of the catalogs produced zero of the 20 expected missing-locale diagnostics. The preserved report is `.cache/localization/policy-red.xml`.
- From `frontend/`, `bun run test:e2e:run -- src/test/e2e/language-support.e2e.test.ts -t 'localizes compact shopping'` reproduced the user-facing issue against the built app, Go server and temporary JSONL storage. The close button did not have the Spanish accessible name after the language switch. The targeted report is `.cache/localization/browser-red-final.xml`. The two earlier attempts were blocked by missing local fonts; this reproduction used worktree-local Chrome libraries and fonts.

## Changes

All interactive catalogs contain translated compact, landing, language control and item audit messages. Browser document metadata uses the selected language. Existing translated catalog entries were preserved except for reviewed English copies and fixed messages. The CI key universe comes from every supported locale and application source usage, with language-specific plural categories and source-level checks for uncatalogued keys and direct hardcoded UI copy.

The [localization workflow](../localization.md) starts draft generation from the authoring locale and preserves existing reviewed translations. The [coverage inventory](../e2e-coverage.md) describes the exact browser scenarios and remaining gaps.

## Findings during verification

The exploratory full run identified assertions that assumed English MCP fallback in Arabic and new assertions that read landing sections before their entrance animation finished. The revised tests check the translated direction and copy without relaxing the viewport or no-key checks. A targeted follow-up passed the translated landing, language and offline rejection scenarios, then reproduced a seventh queued edit in the existing offline replay test. The browser queue showed two title writes from one Enter press. The fix uses blur as the single submission path and adds an exact one-title-write assertion while retaining the original six-edit count and replay checks. Reports: `.cache/localization/e2e-exploratory.xml` and `.cache/localization/e2e-targeted-final.xml`.

The next full run passed 83 of 84 tests. The new Spanish offline reload reached the translated roster, but its final WebdriverIO selector used an unsupported descendant/text combination. The corrected assertion selects the roster by CSS and checks that Carmen is present. The original run is preserved as `.cache/localization/e2e-1.xml`.

## Local quality checks

Run the frontend commands from `frontend/` with Bun 1.4.2. The browser runs use Chrome and ChromeDriver 157.0.8103.38, Go 1.27.1, and libraries and fonts extracted inside the worktree.

| Command | Result |
| --- | --- |
| `bun run check:localization` | 21 locales, 199 catalog keys, zero violations. Comparison with the starting commit confirmed all existing catalog keys were retained. |
| `bun run lint` and `bun run tsc --noEmit` | Both passed. |
| `bun run test:run -- --coverage` | 140 passed across 15 files. Statements 81.40%, branches 75.11%, functions 77.60%, lines 84.57%. |
| `bun pm scan` | Exit 0, but the scanner reported malformed advisory data. No reliable scan result was produced. |
| `go test -json ./...` and `go vet ./...` from `backend/` | 147 passing test/subtest records across 12 packages. Vet passed. |
| `staticcheck ./...` and `gosec -fmt=text ./...` from `backend/` | Both passed, with zero gosec findings. |
| `.agent/skills/backend/scripts/check.sh` from the root | Dependency check and build passed. The script stopped at the race test because CGO is unavailable in this environment. |
| `uv run --no-project python scripts/test_e2e_policy.py` from the root | All five policy self-tests passed. |
| `bun run build` and `bun scripts/generate-landing.ts --check` | Both passed. The English crawler and agent artifacts matched the generated output. |

## Full E2E verification

From `frontend/`, ran `bun run test:e2e:run` twice on the final code. Each run started fresh Go and ChromeDriver processes with isolated JSONL storage.

| Run | Result | JUnit report relative to the worktree root |
| --- | --- | --- |
| First | 84 passed in 15 files, zero skips or failures, 206.20 seconds | `.cache/localization/e2e-final-1.xml` |
| Repeat | 84 passed in 15 files, zero skips or failures, 207.32 seconds | `.cache/localization/e2e-final-2.xml` |

Both reports passed `uv run --no-project python scripts/check-e2e-policy.py --report .cache/localization/e2e-final-1.xml` and the same command with `e2e-final-2.xml`, respectively, from the worktree root. Separate console logs use the same basenames with `.log` extensions.
