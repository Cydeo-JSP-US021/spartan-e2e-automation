# Spartan E2E Automation — Agent Constitution (`AGENTS.md`)

This repository is an **Agentic End-to-End Test Automation Framework** for the Spartan Web & REST API application (`https://spartan-app-new-nonsecure.onrender.com`), built with **Playwright**, **TypeScript**, **Page Object Model (POM)**, **Faker**, and **Antigravity CLI (`agy`)** customizations.

Single source of truth for application behavior, DOM selectors, API contracts, and discovered quirks: [HANDOFF.md](./HANDOFF.md).

---

## 1. Repository Architecture

- `pages/` — Page Object Model (`BasePage`, `HomePage`, `SpartanListPage`, `AddSpartanPage`, `ViewSpartanPage`, `EditSpartanPage`). Path alias: `@pages/*`.
- `api/` — Typed Playwright `APIRequestContext` client (`SpartanApiClient`). Path alias: `@api/*`.
- `fixtures/` — Custom `test.extend()` fixtures (`testFixtures.ts`) injecting POMs, `spartanApi`, `seededSpartan`, and `cleanupTracker`. Path alias: `@fixtures/*`.
- `models/` — Shared TypeScript interfaces (`spartan.types.ts`). Path alias: `@models/*`.
- `utilities/` — `envConfig`, `TestDataFactory`, `ApiValidators`, `UiHelpers`. Path alias: `@utilities/*`.
- `tests/` — `global.setup.ts` (Render cold-start warm-up), `seed.spec.ts` (`playwright-cli` entry point), `tests/api/`, `tests/ui/`, `tests/e2e/`.
- `specs/` — Living Markdown test plans (`specs/*.plan.md`) kept in sync with automated tests.
- `.agents/` — Antigravity CLI rules, custom subagents, skills, dynamic workflows, hooks, and validation scripts.

---

## 2. Core Commands

| Command                                   | Purpose                                                                    |
| ----------------------------------------- | -------------------------------------------------------------------------- |
| `npm test`                                | Full suite (`warmup` → `seed`, `api`, `ui-chromium`, `e2e-chromium`)       |
| `npm run test:api`                        | Pure REST API specs (`tests/api`)                                          |
| `npm run test:ui`                         | Pure Web UI POM specs (`tests/ui`)                                         |
| `npm run test:e2e`                        | Hybrid UI ↔ API E2E specs (`tests/e2e`)                                    |
| `npm run test:smoke`                      | `@smoke`-tagged critical-path checks across all layers                     |
| `npm run test:seed`                       | Minimal seed spec (`tests/seed.spec.ts`) for `playwright-cli` attach       |
| `npm run typecheck`                       | Strict TypeScript compilation check (`tsc --noEmit`)                       |
| `npm run format` / `npm run format:check` | Prettier auto-format / check                                               |
| `npm run agent:validate`                  | Validate `.agents/` rules, subagents, skills, hooks, and workflows         |
| `npm run agent:triage`                    | Parse `test-results/junit-results.xml` into structured failure triage      |
| `npm run agent:contract-check`            | Diff live `/v3/api-docs` against `SpartanApiClient` and `spartan.types.ts` |

---

## 3. Non-Negotiable Engineering Invariants

1. **Shared Public Database Hygiene:** The hosted Render DB has 1,449+ live records shared across users. Never mutate, edit, or delete pre-existing records; never assert hardcoded total counts; always generate unique data with `TestDataFactory` and clean up with `seededSpartan` or `cleanupTracker` (`track(id)` + `trackByName(name)`).
2. **Framework-Native Layering:** Always import `test` and `expect` from `@fixtures/testFixtures` (never directly from `@playwright/test` in specs). Keep UI locators inside `pages/` and HTTP calls inside `api/SpartanApiClient.ts`.
3. **ARIA-First Locators & Deterministic Waits:** Prefer `getByRole`, `getByLabel`, and `getByText`; avoid brittle CSS/XPath unless no accessible name exists (e.g., `#view_spartan_{id}`). Never use `waitForTimeout()` or `networkidle`.
4. **Honest Failure Handling:** Never weaken assertions or silently skip tests to hide application bugs. Distinguish test defects (fix & reconcile spec) from app regressions (report clearly; use `test.fixme()` only after confirmation).
5. **Quality Gates Before Completion:** Every code change must pass `npm run typecheck`, `npm run format:check`, and targeted Playwright execution before review or PR creation.

---

## 4. Agentic Test Automation Lifecycle (STLC)

Invoke `/test-automation-lifecycle` to orchestrate the full end-to-end workflow from requirement to Pull Request, or invoke individual stages directly:

| Stage                   | Custom Subagent (`/agents`) | Skill (`/skills`)            | Output                                          |
| ----------------------- | --------------------------- | ---------------------------- | ----------------------------------------------- |
| **Orchestrator**        | Primary agent               | `/test-automation-lifecycle` | End-to-end Stage 1 → Stage 7 delivery           |
| **0. Contract Audit**   | `spartan-contract-auditor`  | `/audit-spartan-contract`    | OpenAPI vs. code drift report                   |
| **1. Explore & Plan**   | `spartan-planner`           | `/plan-spartan-tests`        | Living spec in `specs/<feature>.plan.md`        |
| **2. Generate**         | `spartan-generator`         | `/generate-spartan-tests`    | POM/API updates + `tests/**/*.spec.ts`          |
| **3. Execute & Triage** | `spartan-triage-analyst`    | `/triage-test-run`           | JUnit summary & classified failure list         |
| **4. Self-Heal**        | `spartan-healer`            | `/heal-spartan-tests`        | Fixed tests/POMs + reconciled `specs/*.plan.md` |
| **5. QA Code Review**   | `spartan-qa-reviewer`       | _(invoked by orchestrator)_  | Architecture, hygiene & gate sign-off           |
| **6. PR Delivery**      | `spartan-pr-publisher`      | _(invoked by orchestrator)_  | Branch, commit, and GitHub PR via `gh`          |

Reusable `/run-workflow` Python pipelines live in `.agents/workflows/`:

- `.agents/workflows/stlc_feature_pipeline.py` — Full feature lifecycle (Plan → Generate → Execute/Triage → Heal → Review → PR Prep).
- `.agents/workflows/maintenance_audit_and_heal.py` — Parallel contract audit + regression execution → sequential self-heal → QA review.
