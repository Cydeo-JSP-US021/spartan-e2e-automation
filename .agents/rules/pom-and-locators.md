---
trigger: glob
description: Page Object Model architecture, Playwright ARIA-first locator rules, and verified Spartan UI DOM quirks.
globs: 'pages/**/*.ts, tests/ui/**/*.ts, tests/e2e/**/*.ts'
---

# POM & Locator Standards (Spartan Web UI)

1. **Strict Page Object Encapsulation:**
   - All element locators and UI interaction methods belong in `pages/` extending `BasePage`.
   - Test specs under `tests/ui/` and `tests/e2e/` must interact through injected page-object fixtures (`homePage`, `spartanListPage`, `addSpartanPage`, `viewSpartanPage`, `editSpartanPage`) from `@fixtures/testFixtures`.
   - Avoid raw `page.locator(...)` calls in specs unless testing a raw HTTP/navigation error page (such as 404 XML responses).
2. **User-Facing Locators First:**
   - Prioritize `getByRole`, `getByLabel`, `getByPlaceholder`, and `getByText`.
   - Use targeted ID selectors only where the DOM lacks accessible names (e.g., `#view_spartan_{id}`, `#edit_spartan_{id}`, `#delete_spartan_{id}`, `#total`, `#total_up_count`, `#caption`).
3. **Zero Anti-Patterns:**
   - Never use `page.waitForTimeout(...)` or `waitUntil: 'networkidle'`. Use Playwright auto-retrying web-first assertions (`expect(locator).toBeVisible()`, `toHaveCount()`, `toHaveValue()`, `toHaveURL()`).
4. **Verified Spartan UI Quirks (from `HANDOFF.md`):**
   - **List Name Input ARIA Override:** `#name` on `/web/v2/spartans` has `aria-label="name contains"`, which overrides `<label for="name">Name:</label>`. Always use `getByRole('textbox', { name: 'name contains' })`.
   - **Client-Side Search & Hidden Rows:** Filtering on `/web/v2/spartans` runs purely in JS (`0` network calls), requires clicking `#search`, and hides non-matching rows with `display: none`. Always assert against `spartanListPage.visibleRows`, never `allRows`.
   - **Gender Casing & Selectors:** Table cells, View, Add, and Edit use `MALE`/`FEMALE` (`UiHelpers.toUiGender(...)`), whereas List Search `<select id="gender">` uses `Male`/`Female`. Add & Edit use `#genderSelect`; List & View use `#gender`.
   - **Add Form Default Gender:** The disabled `Select` option lacks `selected`, so the browser defaults `#genderSelect` to `MALE`.
   - **View Page Readonly Inputs:** Name, Gender, and Phone on `/web/v2/spartans/{id}` are `<input readonly class="form-control-plaintext">`. Assert with `toHaveValue()`, NOT `toHaveText()`.
   - **Server-Side Form Validation:** Invalid form submits return **HTTP 200** and render errors inside `div.invalid-feedback ul li` (inputs do not get an `is-invalid` class).
   - **UI 404 Responses:** Non-existent Spartan URLs return HTTP `404` with raw `application/xhtml+xml` `<ExceptionWrapper>` (no HTML navbar/footer).
   - **Known Benign Console Noise:** Ignore `net::ERR_BLOCKED_BY_ORB` on the external `spartan.gif` favicon and browser autocomplete diagnostics.
