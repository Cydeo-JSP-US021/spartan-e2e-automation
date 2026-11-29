# First-Time User Guide (`usage.md`)

Welcome to the **Spartan Agentic E2E Test Automation Framework**!

This guide walks you step-by-step from initial setup to running your first end-to-end automated test lifecycle using **Playwright**, **TypeScript**, and **Antigravity CLI (`agy`)**.

> **Visual Learner?** Open the interactive workflow diagram in your browser at any time:
>
> ```bash
> open .agents/skills/test-automation-lifecycle/architecture.html
> ```

---

## 1. What This Framework Does

This repository combines two tightly integrated layers:

1. **Production Playwright + TypeScript Test Framework:**
   - Tests the Spartan Web UI (`/web/v2/*`) and REST API (`/api/v2/*`) at `https://spartan-app-new-nonsecure.onrender.com`.
   - Built with Page Object Model (`pages/`), typed API client (`api/SpartanApiClient.ts`), auto-cleaning fixtures (`fixtures/testFixtures.ts`), Faker test data (`utilities/testDataFactory.ts`), and living test plans (`specs/*.plan.md`).
2. **Antigravity CLI (`agy`) Agentic STLC Layer (`.agents/` + `AGENTS.md`):**
   - Automates the full Software Testing Lifecycle (STLC) from **Stage 0/1 (Contract Audit & Exploration)** through **Stage 7 (GitHub Pull Request creation)** using **7 specialized custom subagents**, **6 workspace skills**, **4 scoped rules**, **2 dynamic workflows**, and **2 lifecycle hooks**.

---

## 2. Prerequisites

Before starting, make sure you have the following installed:

| Tool                            | Required?                           | Purpose                                                              | How to Check                                               |
| ------------------------------- | ----------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------- |
| **Node.js `v20+`** & **npm**    | Required                            | Runs Playwright, TypeScript, and helper scripts                      | `node -v && npm -v`                                        |
| **Antigravity CLI (`agy`)**     | Required for agentic mode           | Runs `/test-automation-lifecycle`, custom subagents, skills & hooks  | `agy --version`                                            |
| **Python `3.8+`**               | Optional (built-in fallback exists) | Runs `/run-workflow` Python orchestration pipelines                  | `python3 --version`                                        |
| **`playwright-cli`**            | Recommended                         | Live browser exploration, locator generation & `--debug=cli` healing | `playwright-cli --version` (or `npx playwright --version`) |
| **Git** & **GitHub CLI (`gh`)** | Optional (for live Stage 7 PRs)     | Creates branches, pushes commits, and opens GitHub PRs               | `git --version && gh auth status`                          |

---

## 3. One-Time Project Setup

Run these steps once from the project root (`spartan-e2e-automation/`):

### Step 1 — Install Dependencies & Playwright Browser

```bash
npm install
npx playwright install chromium
```

_(Optional: run `npx playwright install` if you plan to execute cross-browser Firefox and WebKit tests.)_

### Step 2 — Configure Environment Variables (`.env`)

Copy the template file to `.env`:

```bash
cp .env.example .env
```

Default `.env` values work out of the box against the public non-secure Spartan Render deployment:

| Variable                                      | Default                                          | Description                                                                      |
| --------------------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------- |
| `BASE_URL`                                    | `https://spartan-app-new-nonsecure.onrender.com` | Target Spartan server URL                                                        |
| `API_BASE_PATH`                               | `/api/v2`                                        | Active REST API prefix (legacy `/api/spartans` returns 404)                      |
| `WEB_BASE_PATH`                               | `/web/v2`                                        | Active Web Data UI prefix                                                        |
| `TEST_ENV`                                    | `nonsecure`                                      | Environment label                                                                |
| `API_USERNAME` / `API_PASSWORD` / `API_TOKEN` | _(empty)_                                        | Populate only when targeting secured Spartan environments (`.env` is gitignored) |
| `HEADLESS`                                    | `true`                                           | Set `false` to watch Chromium run visibly                                        |
| `WORKERS`                                     | `2`                                              | Parallel Playwright workers (keep low on shared Render free tier)                |
| `DEFAULT_TIMEOUT_MS`                          | `45000`                                          | Per-test timeout (ms)                                                            |
| `WARMUP_TIMEOUT_MS`                           | `90000`                                          | Render free-tier cold-start warm-up timeout (`GET /api/v2/hello`)                |
| `TEST_DATA_PREFIX`                            | `PW_AUTO`                                        | Prefix added to every synthetic Spartan name for traceability                    |

### Step 3 — Run the First-Time Health & Sanity Checks

Verify that the agentic configuration, TypeScript compilation, live API contract, seed test, and smoke suite are all healthy:

```bash
# 1. Validate all .agents/ rules, subagents, skills, hooks & workflows (25 checks)
npm run agent:validate

# 2. Verify strict TypeScript types & Prettier formatting
npm run typecheck
npm run format:check

# 3. Check live OpenAPI spec (/v3/api-docs) against SpartanApiClient & types
npm run agent:contract-check

# 4. Run the minimal seed test (warms up Render + verifies Home page)
npm run test:seed

# 5. Run critical-path @smoke tests across API, UI, and Hybrid E2E
npm run test:smoke
```

> **Note on Render Cold Starts:** The hosted Render instance sleeps after inactivity. The `warmup` Playwright project (`tests/global.setup.ts`) automatically polls `GET /api/v2/hello` for up to `90s` before tests run, so your first run of the day may pause briefly while the server wakes up.

---

## 4. Starting Antigravity CLI & Verifying Discovery

Open your terminal in the project root directory and launch Antigravity CLI:

```bash
cd /path/to/spartan-e2e-automation
agy
```

Once inside the `agy` prompt, verify that Antigravity discovered every workspace customization:

1. **Reload & inspect skills:**

   ```text
   /skills reload
   /skills
   ```

   Confirm these 6 workspace skills appear:
   - `test-automation-lifecycle` _(Master STLC Orchestrator)_
   - `plan-spartan-tests`
   - `generate-spartan-tests`
   - `triage-test-run`
   - `heal-spartan-tests`
   - `audit-spartan-contract`

2. **Inspect custom subagents:**

   ```text
   /agents
   ```

   Confirm all 7 custom subagents appear under **Available Agents**:
   - `spartan-contract-auditor`
   - `spartan-planner`
   - `spartan-generator`
   - `spartan-triage-analyst`
   - `spartan-healer`
   - `spartan-qa-reviewer`
   - `spartan-pr-publisher`

3. **Inspect lifecycle hooks:**
   ```text
   /hooks
   ```
   Confirm both hooks are active:
   - `spartan-stlc-session` (`SessionStart` — injects STLC orientation & shared-DB safety banner)
   - `spartan-typecheck-gate` (`Stop` — runs `tsc --noEmit` on turn completion to catch broken TypeScript)

### Essential Antigravity CLI Shortcuts While Subagents Run

| Shortcut / Command     | What It Does                                                                                            |
| ---------------------- | ------------------------------------------------------------------------------------------------------- |
| `/agents`              | View live subagents (`running`, `done`, `error`), inspect their thoughts/logs, or press `K` to stop one |
| `/tasks` (or `Ctrl+T`) | Monitor background Playwright runs and `/run-workflow` phase trees                                      |
| `Alt+J`                | Jump straight into the next subagent waiting for your permission approval                               |
| `Ctrl+K`               | Approve a pending subagent request inline without leaving your main conversation                        |
| `Esc`                  | Exit a panel or subagent detail view back to your main prompt                                           |

---

## 5. Day-1 Walkthrough: Using `/test-automation-lifecycle`

The **`/test-automation-lifecycle`** skill is your single entry point for automating tasks end-to-end from **Stage 1 (Exploration & Planning)** all the way through **Stage 7 (Pull Request creation)**.

### Example A — Automate a Brand-New Feature End-to-End

Type this directly into `agy`:

```text
/test-automation-lifecycle Automate UI and API tests verifying that Edit Spartan accepts 13-digit leading-zero phone numbers and preserves them on View and GET /api/v2/spartans/{id}, verify all tests pass, and prepare a draft PR.
```

**What happens step-by-step:**

1. **Stage 0 (Optional Pre-Flight):** `spartan-contract-auditor` runs `npm run agent:contract-check` when API contracts are involved to ensure `/v3/api-docs` is in sync.
2. **Stage 1 (Explore & Plan):** `spartan-planner` reads `HANDOFF.md` and existing `specs/*.plan.md` to avoid duplicates, optionally inspects the live app via `tests/seed.spec.ts` + `playwright-cli`, and writes a living test plan to `specs/<feature>.plan.md`.
3. **Stage 2 (Generate):** `spartan-generator` extends `pages/`, `api/`, or `utilities/` if needed, generates strict framework-native Playwright TypeScript tests importing from `@fixtures/testFixtures`, updates `specs/<feature>.plan.md` to `**Status:** automated`, and runs `npm run typecheck` + `npm run format`.
4. **Stage 3 (Execute & Triage):** `spartan-triage-analyst` executes the new spec(s) and runs `npm run agent:triage` on `test-results/junit-results.xml`.
5. **Stage 4 (Self-Heal, only if failures occur):** `spartan-healer` debugs failures one at a time via `--debug=cli` + `playwright-cli`, fixes test/POM drift (up to 2 heal cycles), and reconciles `specs/*.plan.md`. If a genuine **application bug** is found, it stops and escalates to you with evidence instead of masking the bug.
6. **Stage 5 (QA Code Review):** `spartan-qa-reviewer` audits shared-DB hygiene, POM separation, ARIA locators, anti-patterns, `npm run typecheck`, and `npm run format:check`. Any blockers route back to Stage 2 until `APPROVED`.
7. **Stage 6 (Final Smoke Gate):** Runs `npm run test:smoke` + `npm run agent:triage` to confirm zero regressions across the suite.
8. **Stage 7 (PR Delivery):** `spartan-pr-publisher` creates a feature branch, commits cleanly, pushes, and opens a GitHub PR via `gh pr create` with living spec links and test evidence — or saves a ready-to-paste PR draft in `docs/pr-drafts/` if Git/remote isn't configured yet.

### Example B — Diagnose & Self-Heal Failing Tests (to PR)

```text
/test-automation-lifecycle Run the UI suite, triage and self-heal any test failures, review the fixes, and open a draft PR.
```

### Example C — Review & Publish Changes You Made Manually

```text
/test-automation-lifecycle Start at Stage 5: review my changes in tests/ui/spartan-crud.ui.spec.ts, run smoke tests, and create a PR.
```

---

## 6. Using Individual Stage Skills & Subagents

You don't always need the full 7-stage lifecycle. Call any individual skill directly whenever you want a single stage:

| Goal                                          | Command to Type in `agy`                                                                                |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **Only design a test plan**                   | `/plan-spartan-tests Design scenarios for Home page navbar navigation and Swagger API Doc new-tab link` |
| **Only generate tests from an existing plan** | `/generate-spartan-tests Implement scenario 1.1 from specs/spartan-edit-validation.plan.md`             |
| **Only execute & triage results**             | `/triage-test-run Run npm run test:api and summarize any failures`                                      |
| **Only debug & fix a failing spec**           | `/heal-spartan-tests Diagnose and fix tests/ui/spartan-list-search.ui.spec.ts`                          |
| **Only check live API schema drift**          | `/audit-spartan-contract Check if live /v3/api-docs drifted from SpartanApiClient.ts`                   |

You can also switch directly into any custom agent (`spartan-planner`, `spartan-generator`, `spartan-healer`) as your main persona from the `/agents` panel!

---

## 7. Running Scripted Multi-Agent Workflows (`/run-workflow`)

For repeatable, autonomous multi-agent pipelines with structured JSON handoffs and parallel phases, use the two pre-built Python workflow scripts under `.agents/workflows/`:

### 1. Full Feature Pipeline (`stlc_feature_pipeline.py`)

Runs Stage 0 → Stage 1 → Stage 2 → Stage 3 → up to 2 Stage 4 Heal cycles → Stage 5 QA Review → Stage 7 PR Prep automatically:

```text
/run-workflow Run .agents/workflows/stlc_feature_pipeline.py with args {"feature": "home-navbar", "scope": "ui", "requirements": "Verify navbar brand navigation from all pages returns to /web/v2/home", "create_pr": true, "draft_pr": true}
```

**Supported `args`:**

- `feature` _(string)_: Kebab-case feature slug used for `specs/<feature>.plan.md` and branch naming.
- `scope` _(string)_: `"ui"`, `"api"`, `"e2e"`, or `"all"`.
- `requirements` _(string)_: Plain-language goal or acceptance criteria.
- `audit_contract` _(boolean, optional)_: Defaults to `true` for `api`/`e2e`/`all`, `false` for `ui`.
- `create_pr` _(boolean, optional)_: Defaults to `true`. Set `false` to stop after QA Review.
- `draft_pr` _(boolean, optional)_: Defaults to `true`.

### 2. Maintenance Audit & Self-Heal Pipeline (`maintenance_audit_and_heal.py`)

Runs `spartan-contract-auditor` and `spartan-triage-analyst` **in parallel**, then sequentially self-heals any failing tests with `spartan-healer`, followed by `spartan-qa-reviewer`:

```text
/run-workflow Run .agents/workflows/maintenance_audit_and_heal.py with args {"suite": "smoke"}
```

**Supported `suite` values:** `"smoke"`, `"api"`, `"ui"`, `"e2e"`, `"all"`.

---

## 8. Running Commands Manually (CLI Reference)

You can always run any Playwright or agentic helper command directly in your regular terminal:

### Playwright Test Commands

| Command                      | Description                                                            |
| ---------------------------- | ---------------------------------------------------------------------- |
| `npm test`                   | Run warmup + full suite (`seed`, `api`, `ui-chromium`, `e2e-chromium`) |
| `npm run test:smoke`         | Run `@smoke`-tagged critical-path checks across all layers (~20–25s)   |
| `npm run test:api`           | Run pure REST API tests (`tests/api/`)                                 |
| `npm run test:ui`            | Run pure Web UI POM tests (`tests/ui/`)                                |
| `npm run test:e2e`           | Run hybrid UI ↔ API end-to-end tests (`tests/e2e/`)                    |
| `npm run test:seed`          | Run `tests/seed.spec.ts` only                                          |
| `npm run test:headed`        | Run browser tests with visible Chromium window                         |
| `npm run test:ui-mode`       | Open Playwright Interactive UI Mode                                    |
| `npm run test:debug`         | Open Playwright Inspector debugger                                     |
| `npm run test:cross-browser` | Run Chromium, Firefox, and WebKit UI projects                          |
| `npm run test:report`        | Open the generated HTML report (`playwright-report/index.html`)        |

### Quality & Agentic Helper Commands

| Command                        | Description                                                                                                      |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck`            | Strict TypeScript check (`tsc --noEmit`)                                                                         |
| `npm run format`               | Auto-format all `.ts`, `.json`, `.md`, `.yml` files with Prettier                                                |
| `npm run format:check`         | Verify Prettier formatting without modifying files                                                               |
| `npm run agent:validate`       | Validate `AGENTS.md`, rules, 7 subagents, 6 skills, hooks, and workflows                                         |
| `npm run agent:triage`         | Parse `test-results/junit-results.xml` into classified failure summary (add `-- --json` for JSON)                |
| `npm run agent:contract-check` | Fetch live `/v3/api-docs` and diff against `SpartanApiClient.ts` & `spartan.types.ts` (add `-- --json` for JSON) |

### Interactive Live Debugging with `playwright-cli`

To explore the live UI or debug a single failing test interactively (the same loop `spartan-planner` and `spartan-healer` use):

```bash
# Terminal 1: Start seed test (or a specific failing test line) in CLI debug mode
PLAYWRIGHT_HTML_OPEN=never npx playwright test --project=seed --debug=cli
# Note the session name printed, e.g. tw-1234

# Terminal 2: Attach and inspect live ARIA tree & locators
playwright-cli attach tw-1234
playwright-cli resume
playwright-cli snapshot
playwright-cli --raw generate-locator e5
playwright-cli close
```

---

## 9. Golden Rules for Working in This Repository

Whether you write tests manually or via agents, these invariants are enforced by `AGENTS.md`, `.agents/rules/`, and `spartan-qa-reviewer`:

1. **Protect the Shared Public Render Database:**
   - Never edit or delete pre-existing Spartans or hardcode existing IDs (`1`, `1194`, etc.).
   - Never assert hardcoded global totals (`totalElement === 1449`).
   - Always generate synthetic records with `TestDataFactory` and clean up using `seededSpartan` or `cleanupTracker`:
     - API create → `cleanupTracker.track(created.id)`
     - UI create → `cleanupTracker.trackByName(payload.name)` **before** submit, plus `cleanupTracker.track(createdId)` once the ID is found.
2. **Respect Framework Layering:**
   - Always import `{ test, expect }` from `@fixtures/testFixtures` (never directly from `@playwright/test` in spec files).
   - Put UI locators/actions in `pages/` and HTTP requests in `api/SpartanApiClient.ts`.
   - Use TypeScript path aliases (`@pages/*`, `@api/*`, `@fixtures/*`, `@models/*`, `@utilities/*`).
3. **Avoid Flaky Anti-Patterns:**
   - Prefer `getByRole`, `getByLabel`, and `getByText` over brittle CSS/XPath.
   - Never use `waitForTimeout()` or `waitUntil: 'networkidle'`.
   - Remember Spartan UI/API quirks documented in [HANDOFF.md](./HANDOFF.md) (e.g., `visibleRows` on List page, `toHaveValue()` on View readonly inputs, `MALE`/`FEMALE` in UI vs `Male`/`Female` in API, string `phone` preserving leading zeros, `DELETE` returning `200 OK`).
4. **Keep Living Specs Synced:**
   - Every new test file should link its spec (`// spec: specs/<feature>.plan.md`) and update the scenario's `**Status:**` to `automated`.

---

## 10. Enabling Live Stage 7 GitHub Pull Requests

If you haven't connected this folder to GitHub yet, `spartan-pr-publisher` automatically falls back to saving a complete PR draft under `docs/pr-drafts/<slug>.md`.

To enable automatic live PR creation in Stage 7:

```bash
# 1. Initialize git & connect your GitHub repository
git init && git branch -M main
git remote add origin https://github.com/<your-org-or-user>/spartan-e2e-automation.git

# 2. Authenticate GitHub CLI
gh auth login
gh auth status

# 3. Make your initial commit on main
git add .
git commit -m "chore: initial Spartan agentic E2E framework"
git push -u origin main
```

Once connected, Stage 7 of `/test-automation-lifecycle` will automatically cut a topic branch (`test/...` or `fix/...`), commit with Conventional Commits, push, and run `gh pr create` with your test results and living spec links attached.

---

## 11. Troubleshooting & FAQ

### Skills or custom subagents aren't showing up in `agy`

- Make sure you launched `agy` from inside the repository root (`spartan-e2e-automation/`).
- Run `/skills reload` inside `agy`, or start a fresh session.
- Run `npm run agent:validate` from your shell to verify all frontmatter and JSON configs pass (25/25 checks).

### First Playwright test times out with `Spartan service did not become ready`

- Render's free tier can take 30–60 seconds to cold-start after sleeping.
- Re-run the command once, or raise `WARMUP_TIMEOUT_MS=120000` in `.env`.

### The `Stop` hook tells the agent to fix TypeScript errors before stopping

- That's `.agents/hooks/stop-quality-gate.mjs` working as designed! Whenever a turn finishes normally, it runs `tsc --noEmit` and automatically prompts the agent once to repair any type error before handing control back to you.

### Browser console shows `net::ERR_BLOCKED_BY_ORB` on `spartan.gif`

- This is a known benign warning from the Spartan app's external favicon URL (documented in `HANDOFF.md` Section 3.1) and does not indicate a test failure.

### A test fails because of a real bug in the Spartan app — will `spartan-healer` hide it?

- **No.** `spartan-healer` distinguishes test/locator drift from real application regressions. When the live app returns an unexpected `500` or breaks business behavior, the healer stops, reports exact snapshot/API evidence to you, and only marks `test.fixme(...)` after you explicitly confirm it is a tracked application bug.

---

## 12. Key Reference Files in This Repo

- [HANDOFF.md](./HANDOFF.md) — Complete Spartan UI selector catalog, OpenAPI contract, and known quirks
- [AGENTS.md](./AGENTS.md) — Always-on project constitution for Antigravity agents
- [README.md](./README.md) — Technical overview and directory structure
- [.agents/skills/test-automation-lifecycle/architecture.html](./.agents/skills/test-automation-lifecycle/architecture.html) — Interactive visual architecture & flowcharts
- [.agents/skills/test-automation-lifecycle/SKILL.md](./.agents/skills/test-automation-lifecycle/SKILL.md) — Master STLC orchestrator procedure
- [specs/spartan-core.plan.md](./specs/spartan-core.plan.md) — Baseline living test plan
