---
name: triage-test-run
description: >-
  Executes Playwright test suites and parses test-results/junit-results.xml into a structured
  failure triage report with automated root-cause classification. Use during Stage 3 of the
  STLC or whenever analyzing test run results and failures.
---

# Triage Spartan Test Run (`/triage-test-run`)

Execute Playwright suites and classify results deterministically without flooding context with raw logs.

## Steps

1. **Run Requested Suite (If Fresh Results Are Needed):**
   Always suppress interactive HTML report popups:
   ```bash
   PLAYWRIGHT_HTML_OPEN=never npm test
   # or targeted subsets:
   PLAYWRIGHT_HTML_OPEN=never npm run test:smoke
   PLAYWRIGHT_HTML_OPEN=never npm run test:api
   PLAYWRIGHT_HTML_OPEN=never npm run test:ui
   PLAYWRIGHT_HTML_OPEN=never npm run test:e2e
   PLAYWRIGHT_HTML_OPEN=never npx playwright test <path/to/spec.ts>
   ```
2. **Parse JUnit Output Deterministically:**
   Run the bundled JUnit parser script:
   ```bash
   npm run agent:triage
   # or with custom XML path / JSON output:
   node .agents/skills/triage-test-run/scripts/parse-junit.mjs --json
   ```
3. **Review Classifications & Route Next Action:**
   - `INFRA_COLD_START` → Re-run warmup (`tests/global.setup.ts`) and retry once.
   - `SELECTOR_DRIFT` / `FLAKY_TIMING` / `DATA_HYGIENE` → Hand off failing `<file>:<line>` entries to `spartan-healer` (`/heal-spartan-tests`).
   - `CONTRACT_DRIFT` → Run `/audit-spartan-contract` (`spartan-contract-auditor`) to verify OpenAPI changes before healing.
   - `APP_REGRESSION` → Escalate to orchestrator/user with exact failing test, status code/body, and trace artifact path in `test-results/`.
4. **Report Concise Triage Scorecard:**
   Summarize total, passed, failed, skipped, duration, and per-failure category + recommended next stage.
