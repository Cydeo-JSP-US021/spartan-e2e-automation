---
name: generate-spartan-tests
description: >-
  Turns scenarios from specs/*.plan.md into strict framework-native Playwright TypeScript tests
  using @pages, @api, @fixtures, @models, and TestDataFactory. Use during Stage 2 of the test
  automation lifecycle or when implementing planned UI, API, or Hybrid E2E tests.
---

# Generate Spartan Tests (`/generate-spartan-tests`)

Translate planned scenarios in `specs/<feature>.plan.md` into maintainable, self-cleaning Playwright TypeScript specs.

## Steps

1. **Read Inputs & Framework Layers:**
   - Read the target `specs/<feature>.plan.md` and identify the requested scenario(s), group, or `all`.
   - Inspect relevant Page Objects in `pages/`, `api/SpartanApiClient.ts`, `fixtures/testFixtures.ts`, `models/spartan.types.ts`, and `utilities/`.
2. **Verify Uncertain UI Selectors Live (If Needed):**
   - If a scenario interacts with an unmapped UI element, launch the seed in debug mode and inspect with `playwright-cli`:
     ```bash
     PLAYWRIGHT_HTML_OPEN=never npx playwright test --project=seed --debug=cli
     playwright-cli attach tw-XXXX
     playwright-cli resume
     playwright-cli snapshot
     playwright-cli --raw generate-locator <ref>
     ```
   - Close `playwright-cli` and stop the background process once verified.
3. **Extend Framework Layers First:**
   - Add missing locators/methods to the appropriate class in `pages/` (ARIA-first locators, extending `BasePage`).
   - Add missing API methods/types/validators to `api/SpartanApiClient.ts`, `models/spartan.types.ts`, or `utilities/apiValidators.ts`.
4. **Author or Update the Spec File:**
   - Import `{ test, expect }` from `@fixtures/testFixtures`.
   - Add `// spec: specs/<feature>.plan.md` at the top of new spec files.
   - Mirror each numbered step from the living spec with brief step comments and map every `- expect:` bullet to an explicit Playwright assertion.
   - Use `TestDataFactory` + `seededSpartan` / `cleanupTracker` (`track(id)` and `trackByName(name)` before UI submit).
   - Never use `waitForTimeout()` or `networkidle`.
5. **Sync Living Spec & Verify:**
   - Update each implemented scenario in `specs/<feature>.plan.md` to `**Status:** automated` (and reconcile steps if live exploration surfaced intentional app differences).
   - Run static checks and targeted execution:
     ```bash
     npm run typecheck
     npm run format
     PLAYWRIGHT_HTML_OPEN=never npx playwright test <path-to-spec>
     ```
   - If any new test fails, hand off directly to `/heal-spartan-tests` (`spartan-healer`).
