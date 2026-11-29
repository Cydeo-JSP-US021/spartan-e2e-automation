---
name: plan-spartan-tests
description: >-
  Explores the live Spartan Web UI (using tests/seed.spec.ts and playwright-cli) and REST API
  (/v3/api-docs) to author a structured living test plan under specs/<feature>.plan.md. Use
  during Stage 1 of the test automation lifecycle or when the user asks to design test scenarios.
---

# Plan Spartan Tests (`/plan-spartan-tests`)

Create an accurate, deduplicated, living Markdown test plan under `specs/<feature>.plan.md`.

## Steps

1. **Review Existing Knowledge & Coverage:**
   - Read `HANDOFF.md` for known routes, selectors, validation messages, and UI/API quirks.
   - Scan `specs/*.plan.md` and existing `tests/{api,ui,e2e}/*.spec.ts` to avoid duplicating scenarios.
2. **Explore Live UI (When Planning UI or Hybrid E2E Scenarios):**
   - Start the seed test in debug mode in the background:
     ```bash
     PLAYWRIGHT_HTML_OPEN=never npx playwright test --project=seed --debug=cli
     ```
   - Read the session name (`tw-XXXX`) from output and attach:
     ```bash
     playwright-cli attach tw-XXXX
     playwright-cli resume
     playwright-cli snapshot
     ```
   - Navigate flows interactively (`click`, `fill`, `select`, `snapshot`, `eval "location.href"`), inspecting labels, roles, validation feedback, and edge states.
   - **Data Hygiene:** Never edit or delete pre-existing shared Spartan rows during exploration.
   - Close the CLI session (`playwright-cli close`) and stop the background debug test when done.
3. **Inspect Live API (When Planning API or Hybrid E2E Scenarios):**
   - Run `npm run agent:contract-check` or read-only `GET` probes against `/v3/api-docs` and `/api/v2/spartans`.
4. **Write `specs/<kebab-case-feature>.plan.md`:**
   - Use [resources/plan-template.md](./resources/plan-template.md) and follow `.agents/rules/living-specs.md`.
   - Ensure every scenario:
     - Is completely independent (starts from fresh seed state or `seededSpartan`).
     - Specifies exact `**File:**`, `**Tags:**`, and `**Status:** planned`.
     - Uses user-level steps and explicit `- expect:` outcomes for every assertion.
     - Covers happy paths, validation/negative cases, and Spartan edge cases (leading-zero phones, gender casing, hidden DOM rows, cleanup).
5. **Validate:**
   - Confirm the spec file parses cleanly, has zero duplicate scenarios, and maps cleanly to `pages/`, `api/`, and `tests/`.
