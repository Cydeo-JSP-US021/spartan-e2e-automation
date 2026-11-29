# PR Draft: feat(agentic): add Antigravity CLI STLC framework & Edit Spartan validation coverage

> **Note (`spartan-pr-publisher` offline fallback):** No `.git` repository or GitHub remote (`origin`) is currently initialized in this workspace. Once you connect a GitHub repository, push a feature branch and open the PR using the commands at the bottom of this file.

## Summary

- **Goal:** Transform the Spartan Playwright + TypeScript framework into an Antigravity CLI Agentic Test Automation Framework with a master `/test-automation-lifecycle` orchestrator skill, 7 custom STLC subagents, 6 workspace skills, 4 scoped rules, 2 `/run-workflow` Python pipelines, `SessionStart`/`Stop` lifecycle hooks, living specs, and `playwright-cli` seed integration — validated via an end-to-end dry run adding Edit Spartan server-side validation and 404 XML coverage.
- **Lifecycle Scope:** `Agentic STLC Infrastructure + UI Negative Coverage`
- **Living Test Plan(s):**
  - `specs/spartan-core.plan.md`
  - `specs/spartan-edit-validation.plan.md`

## Changes Made

- **Antigravity CLI Customization Layer:**
  - `AGENTS.md` — Always-on framework constitution
  - `.agents/rules/` — `spartan-data-hygiene.md`, `pom-and-locators.md`, `api-contract.md`, `living-specs.md`
  - `.agents/agents/` — `spartan-planner`, `spartan-generator`, `spartan-triage-analyst`, `spartan-healer`, `spartan-qa-reviewer`, `spartan-contract-auditor`, `spartan-pr-publisher`
  - `.agents/skills/` — `test-automation-lifecycle` (master Stage 1 → Stage 7 orchestrator), `plan-spartan-tests`, `generate-spartan-tests`, `triage-test-run` (+ `parse-junit.mjs`), `heal-spartan-tests`, `audit-spartan-contract` (+ `check-openapi-contract.mjs`)
  - `.agents/workflows/` — `stlc_feature_pipeline.py`, `maintenance_audit_and_heal.py`
  - `.agents/hooks.json` + `.agents/hooks/session-start.mjs` + `.agents/hooks/stop-quality-gate.mjs`
  - `.agents/scripts/validate-agentic-setup.mjs`
- **Framework & Test Specifications:**
  - `tests/seed.spec.ts` & `playwright.config.ts` (`seed` project)
  - `specs/TEMPLATE.plan.md`, `specs/spartan-core.plan.md`, `specs/spartan-edit-validation.plan.md`
  - `tests/ui/spartan-edit-validation.ui.spec.ts`
  - `package.json` (`test:seed`, `agent:validate`, `agent:triage`, `agent:contract-check`) & `README.md`

## Verification & Test Evidence

| Check                        | Command                                                           | Result                          |
| ---------------------------- | ----------------------------------------------------------------- | ------------------------------- |
| Agentic Config Validation    | `npm run agent:validate`                                          | PASS (25/25 checks)             |
| TypeScript Check             | `npm run typecheck`                                               | PASS                            |
| Prettier Formatting          | `npm run format:check`                                            | PASS                            |
| Live OpenAPI Contract Audit  | `npm run agent:contract-check`                                    | PASS (`IN_SYNC`, 8/8 endpoints) |
| Seed Test (`playwright-cli`) | `npm run test:seed`                                               | PASS (2 passed, 0 failed)       |
| New Edit Validation Spec     | `npx playwright test tests/ui/spartan-edit-validation.ui.spec.ts` | PASS (3 passed, 0 failed)       |
| Smoke Regression             | `npm run test:smoke`                                              | PASS (16 passed, 0 failed)      |

- **Heal Cycles Used:** `0`
- **QA Review Verdict (`spartan-qa-reviewer`):** `APPROVED`

## Data Hygiene & Quality Checklist

- [x] Uses `TestDataFactory` with unique synthetic names (no hardcoded pre-existing Spartan IDs or global counts)
- [x] All created records cleaned up via `seededSpartan` or `cleanupTracker`
- [x] Follows POM & `SpartanApiClient` layering with `@fixtures/testFixtures`
- [x] Zero `waitForTimeout()`, `networkidle`, or `test.only()` calls
- [x] Living test plans (`specs/*.plan.md`) updated to match implemented tests

## Commands to Publish Once Git/GitHub Remote Is Configured

```bash
git init && git branch -M main
git remote add origin <your-github-repo-url>
git checkout -b feat/agentic-stlc-framework
git add AGENTS.md .agents specs tests/seed.spec.ts tests/ui/spartan-edit-validation.ui.spec.ts playwright.config.ts package.json README.md docs/pr-drafts/agentic-stlc-and-edit-validation.md
git commit -m "feat(agentic): add Antigravity CLI STLC framework and edit validation tests"
git push -u origin feat/agentic-stlc-framework
gh pr create --title "feat(agentic): add Antigravity CLI STLC framework & Edit Spartan validation" --body-file docs/pr-drafts/agentic-stlc-and-edit-validation.md
```
