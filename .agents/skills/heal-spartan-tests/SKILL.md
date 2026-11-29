---
name: heal-spartan-tests
description: >-
  Diagnoses and self-heals failing Playwright UI, API, and Hybrid E2E tests one at a time using
  JUnit diagnostics, traces, and playwright-cli --debug=cli, reconciling specs/*.plan.md while
  escalating genuine application regressions. Use during Stage 4 of the STLC or when fixing tests.
---

# Heal Spartan Tests (`/heal-spartan-tests`)

Systematically diagnose failing tests, repair test/POM/API drift cleanly, and keep living specs accurate.

## Steps

1. **Identify Failures Deterministically:**
   - Run `npm run agent:triage` (if `test-results/junit-results.xml` is fresh) or execute the failing spec with `PLAYWRIGHT_HTML_OPEN=never npx playwright test <spec>`.
   - List each failing `<file>:<line>` entry and process **one failure at a time** (never batch-fix blindly).
2. **Diagnose Root Cause:**
   - **For UI / E2E Failures:** Start the single failing test in CLI debug mode and attach:
     ```bash
     PLAYWRIGHT_HTML_OPEN=never npx playwright test <file>:<line> --debug=cli
     playwright-cli attach tw-XXXX
     ```
     Step to the failure point and inspect:
     ```bash
     playwright-cli snapshot
     playwright-cli console
     playwright-cli requests
     ```
     Rehearse the corrected interaction with `playwright-cli`, then close the CLI session and stop the background process.
   - **For API Failures:** Compare live response status/body against `HANDOFF.md` and run `npm run agent:contract-check`.
3. **Decide: Test Defect vs. Real Application Regression:**
   - **Test / Framework Defect** (selector drift, renamed ARIA label, missing web-first wait, POM bug, shared-DB data assumption):
     - Fix at the proper layer (`pages/`, `api/`, or `tests/`).
     - Never add `waitForTimeout()`, `networkidle`, or weaken assertions to hide failures.
   - **Real Application Regression** (unexpected 5xx error, broken persistence, wrong business rule):
     - **STOP** and report concrete evidence (scenario ID, expected spec line, observed DOM snapshot or API payload) to the user/orchestrator.
     - Only mark `test.fixme(true, '<confirmed bug details>')` after user confirmation. Never silently `test.skip`.
4. **Reconcile Living Spec (`specs/*.plan.md`):**
   - Check the `// spec:` header (or matching entry in `specs/`).
   - Technical locator/timing fix → leave the living spec untouched.
   - Intentional app behavior change → update the scenario steps/`- expect:` lines in `specs/*.plan.md`.
   - Confirmed app bug → update scenario `**Status:** fixme`.
5. **Re-Verify:**
   ```bash
   npm run typecheck
   PLAYWRIGHT_HTML_OPEN=never npx playwright test <file>
   ```
   Confirm the healed test passes cleanly before moving to the next failure.
