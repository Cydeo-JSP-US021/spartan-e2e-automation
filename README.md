# Spartan E2E Test Automation Framework

Production-grade **UI + API + Hybrid End-to-End** test automation framework for the [Spartan Application](https://spartan-app-new-nonsecure.onrender.com/) built with **Playwright**, **TypeScript**, **Page Object Model (POM)**, **Faker**, and **`.env`-based configuration**.

---

## Architecture & Directory Structure

```text
spartan-e2e-automation/
├── pages/                          # Page Object Model (locators & user actions)
│   ├── BasePage.ts                 # Shared navbar, footer & navigation helpers
│   ├── HomePage.ts                 # / & /web/v2/home
│   ├── SpartanListPage.ts          # /web/v2/spartans (table, client-side search, CRUD links)
│   ├── AddSpartanPage.ts           # /web/v2/spartans/add
│   ├── ViewSpartanPage.ts          # /web/v2/spartans/{id} (readonly inputs)
│   ├── EditSpartanPage.ts          # /web/v2/spartans/edit/{id}
│   └── index.ts
├── api/                            # API Object Model (typed Playwright APIRequestContext client)
│   ├── SpartanApiClient.ts         # All /api/v2 endpoints + seeding/cleanup helpers
│   └── index.ts
├── fixtures/                       # Playwright custom test.extend() fixtures
│   ├── testFixtures.ts             # Injects Page Objects, spartanApi, seededSpartan, cleanupTracker
│   └── index.ts
├── models/                         # Shared TypeScript interfaces & types
│   └── spartan.types.ts
├── utilities/                      # Framework utilities
│   ├── envConfig.ts                # Typed .env config & auth header builder
│   ├── testDataFactory.ts          # @faker-js/faker data & boundary payload generator
│   ├── apiValidators.ts            # Reusable API schema & ExceptionWrapper assertions
│   ├── uiHelpers.ts                # Gender casing & URL ID helpers
│   └── index.ts
├── tests/                          # Test specifications (TDD structure)
│   ├── global.setup.ts             # Render service cold-start warm-up via GET /api/v2/hello
│   ├── api/                        # Pure API specs (CRUD, Search, Validation, Health)
│   ├── ui/                         # Pure UI specs (Home, List Search, CRUD, Validation, 404)
│   └── e2e/                        # Hybrid UI <-> API end-to-end specs
├── .github/workflows/
│   └── playwright.yml              # GitHub Actions CI pipeline
├── .env.example                    # Environment & secret template
├── playwright.config.ts            # Multi-project Playwright configuration
├── tsconfig.json                   # Strict TypeScript config with path aliases
└── HANDOFF.md                      # Detailed application analysis & discovered quirks
```

---

## Key Engineering Standards

- **Playwright User-Facing Locators First:** Page objects prioritize `getByRole`, `getByLabel`, and `getByText` (e.g., `getByRole('textbox', { name: 'name contains' })`, `getByRole('combobox', { name: 'Gender:' })`, `getByRole('button', { name: 'Save', exact: true })`). Targeted ID selectors are used only where the application DOM lacks accessible names (such as icon-only row action links `#view_spartan_{id}`, `#edit_spartan_{id}`, `#delete_spartan_{id}`).
- **Strict Test-Data Isolation & Auto-Cleanup:** Because the hosted Render database is shared, every test generates uniquely prefixed synthetic records via `@faker-js/faker` (`TestDataFactory`) and uses the `seededSpartan` and `cleanupTracker` fixtures (`track(id)` + `trackByName(name)`) to guarantee teardown even on test failures.
- **Render Cold-Start Protection:** `tests/global.setup.ts` runs as a `warmup` dependency project polling `GET /api/v2/hello` before tests start.
- **Secrets via `.env`:** `.env` is gitignored; `.env.example` documents all variables including optional `API_USERNAME`, `API_PASSWORD`, and `API_TOKEN` for secured environments.

---

## Setup & Installation

```bash
# 1. Install dependencies
npm install

# 2. Install Playwright Chromium browser (if not already cached)
npx playwright install chromium

# 3. Configure environment variables
cp .env.example .env
```

---

## Running Tests

| Command                        | Description                                                       |
| ------------------------------ | ----------------------------------------------------------------- |
| `npm test`                     | Run warmup + full API, UI (Chromium), and Hybrid E2E suites       |
| `npm run test:api`             | Run API specs only (`tests/api`)                                  |
| `npm run test:ui`              | Run UI POM specs only (`tests/ui`)                                |
| `npm run test:e2e`             | Run hybrid UI ↔ API E2E specs only (`tests/e2e`)                  |
| `npm run test:smoke`           | Run `@smoke`-tagged critical-path tests across all layers         |
| `npm run test:seed`            | Run minimal seed spec (`tests/seed.spec.ts`) for `playwright-cli` |
| `npm run test:headed`          | Run browser tests in headed mode                                  |
| `npm run test:ui-mode`         | Open Playwright Interactive UI Mode                               |
| `npm run test:cross-browser`   | Run full suite including Firefox and WebKit UI projects           |
| `npm run test:report`          | Open the generated Playwright HTML report                         |
| `npm run typecheck`            | Run strict TypeScript type-checking (`tsc --noEmit`)              |
| `npm run format:check`         | Check code formatting with Prettier                               |
| `npm run agent:validate`       | Validate `.agents/` rules, subagents, skills, hooks & workflows   |
| `npm run agent:triage`         | Parse `test-results/junit-results.xml` into failure triage        |
| `npm run agent:contract-check` | Diff live `/v3/api-docs` against `SpartanApiClient` & types       |

---

## Agentic Test Automation Lifecycle (Antigravity CLI)

This repository includes a native **Antigravity CLI (`agy`)** customization layer (`AGENTS.md` + `.agents/` + `specs/` + `tests/seed.spec.ts`) that automates the full Software Testing Lifecycle (STLC) from exploration through Pull Request creation.

### Master Orchestrator Skill

Run `/test-automation-lifecycle` in Antigravity CLI to orchestrate all specialized subagents from **Stage 1 (Explore & Plan)** through **Stage 7 (PR Creation)**:

```text
/test-automation-lifecycle Automate UI validation and leading-zero phone updates on Edit Spartan, verify green, and prepare a PR.
```

### Custom Subagents (`/agents`)

| Subagent                   | Stage   | Responsibility                                                                                     |
| -------------------------- | ------- | -------------------------------------------------------------------------------------------------- |
| `spartan-contract-auditor` | Stage 0 | Audits live `/v3/api-docs` vs. `SpartanApiClient.ts` & `models/spartan.types.ts`                   |
| `spartan-planner`          | Stage 1 | Explores live UI (`playwright-cli` + `tests/seed.spec.ts`) & API; writes `specs/<feature>.plan.md` |
| `spartan-generator`        | Stage 2 | Generates framework-native POM/API/E2E TypeScript tests from living specs                          |
| `spartan-triage-analyst`   | Stage 3 | Runs Playwright suites, parses JUnit XML, and classifies failures                                  |
| `spartan-healer`           | Stage 4 | Debugs failures via `playwright-cli --debug=cli`, fixes test drift, reconciles specs               |
| `spartan-qa-reviewer`      | Stage 5 | Audits POM compliance, shared-DB data hygiene, typecheck, and formatting                           |
| `spartan-pr-publisher`     | Stage 7 | Creates branch, conventional commit, and GitHub PR via `gh` (or offline PR draft)                  |

### Workspace Skills (`/skills`)

| Slash Command                | Purpose                                                                   |
| ---------------------------- | ------------------------------------------------------------------------- |
| `/test-automation-lifecycle` | Master orchestrator driving Stage 1 → Stage 7 PR delivery                 |
| `/plan-spartan-tests`        | Live UI/API exploration and `specs/<feature>.plan.md` authoring           |
| `/generate-spartan-tests`    | Framework-native POM/API/E2E test generation                              |
| `/triage-test-run`           | Suite execution and deterministic JUnit failure classification            |
| `/heal-spartan-tests`        | Single-failure self-healing with `playwright-cli` and spec reconciliation |
| `/audit-spartan-contract`    | Read-only live OpenAPI contract drift detection                           |

### Dynamic Workflows (`/run-workflow`)

- **Feature Pipeline (Stage 0 → Stage 7):**
  ```text
  /run-workflow Run .agents/workflows/stlc_feature_pipeline.py with args {"feature": "my-feature", "scope": "ui", "requirements": "...", "create_pr": true, "draft_pr": true}
  ```
- **Maintenance Audit & Self-Heal Pipeline:**
  ```text
  /run-workflow Run .agents/workflows/maintenance_audit_and_heal.py with args {"suite": "smoke"}
  ```

### Lifecycle Hooks & Guardrails (`.agents/hooks.json`)

- **`SessionStart` (`session-start.mjs`):** Injects STLC skills/subagents orientation and shared Render DB guardrails once per session.
- **`Stop` (`stop-quality-gate.mjs`):** Runs `tsc --noEmit` on normal turn completion and automatically requests self-correction if TypeScript errors are introduced.
