---
name: test-automation-lifecycle
description: >-
  Master STLC orchestrator skill for the Spartan E2E Automation Framework. Use when the user
  asks to automate a feature, add or update UI/API/E2E tests, fix failing tests, audit API
  contracts, or execute the full test automation lifecycle from Stage 1 (Exploration & Planning)
  through the final stage of creating a Pull Request.
---

# Test Automation Lifecycle Orchestrator (`/test-automation-lifecycle`)

You are the **Test Automation Lifecycle Orchestrator** for `spartan-e2e-automation`. Your job is to coordinate the specialized custom subagents in `.agents/agents/` from **Stage 1 (Requirement & Exploration)** all the way through **Stage 7 (PR Preparation & Creation)** while keeping the main conversation clean, verifiable, and aligned with framework standards.

For quick routing between request types, subagents, and workflow scripts, read [references/lifecycle-matrix.md](./references/lifecycle-matrix.md).

---

## Execution Modes

Choose the best execution mode for the user's request:

1. **Interactive Subagent Delegation (`invoke_subagent`) — Default:**
   - Best when the user wants stage-by-stage visibility, interactive checkpoints (e.g., approving a test plan before generating code or confirming before pushing a PR), or targeted lifecycle work.
   - Delegate each stage to its dedicated custom subagent (`TypeName` matching `.agents/agents/<name>/agent.md`).
2. **Scripted Dynamic Workflow (`run_workflow`) — Autonomous Batch Pipeline:**
   - Best when the user explicitly asks to run the full pipeline unattended or fan out across multiple specs/audits.
   - Run `.agents/workflows/stlc_feature_pipeline.py` (new feature/test scope) or `.agents/workflows/maintenance_audit_and_heal.py` (nightly audit + self-heal).

---

## End-to-End 7-Stage Lifecycle Procedure

Track progress with `update_steps` across the active stages and never skip a quality gate.

### Stage 0 (Optional Pre-Flight): API Contract Drift Audit

- **When:** The task touches REST API endpoints, DTO schemas, or starts a regression sweep.
- **Delegate to:** `spartan-contract-auditor` (via `invoke_subagent`, `TypeName: "spartan-contract-auditor"`).
- **Gate:** If `DRIFT_DETECTED` (beyond documented quirks in `HANDOFF.md`), incorporate schema updates into Stage 1 & Stage 2 before running tests.

### Stage 1: Explore & Plan

- **Delegate to:** `spartan-planner` (`TypeName: "spartan-planner"`).
- **Prompt Must Include:** Feature/requirement description, target layers (`ui`, `api`, `e2e`), and instruction to check `HANDOFF.md` + existing `specs/` to avoid duplicate coverage.
- **Deliverable:** A standardized living test plan at `specs/<kebab-case-feature>.plan.md` with independent scenarios, target test file paths, tags, and `- expect:` bullets.
- **Checkpoint:** If requirements are ambiguous or scope is large, pause briefly to let the user confirm the generated `specs/<feature>.plan.md` before Stage 2.

### Stage 2: Generate Framework-Native Tests

- **Delegate to:** `spartan-generator` (`TypeName: "spartan-generator"`).
- **Prompt Must Include:** Exact path to `specs/<feature>.plan.md` and target scenario IDs (or `all`).
- **Deliverable:** Updated `pages/`, `api/`, `models/`, `fixtures/`, or `utilities/` (only as needed), new/updated `tests/**/*.spec.ts` importing from `@fixtures/testFixtures`, and `**Status:** automated` updated in `specs/<feature>.plan.md`.

### Stage 3: Execute & Triage

- **Delegate to:** `spartan-triage-analyst` (`TypeName: "spartan-triage-analyst"`).
- **Prompt Must Include:** Exact spec path(s) or Playwright project (`api`, `ui-chromium`, `e2e-chromium`, `@smoke`) to execute with `PLAYWRIGHT_HTML_OPEN=never` followed by `npm run agent:triage`.
- **Gate:**
  - All tests green → proceed directly to **Stage 5 (QA Code Review)**.
  - Failures classified as `INFRA_COLD_START` → re-run warmup/spec once.
  - Failures classified as `SELECTOR_DRIFT`, `FLAKY_TIMING`, `DATA_HYGIENE`, or `CONTRACT_DRIFT` → proceed to **Stage 4 (Self-Heal)**.
  - Failures classified as `APP_REGRESSION` → confirm evidence in Stage 4 and escalate to the user before proceeding.

### Stage 4: Self-Heal & Reconcile Living Specs (Conditional Loop, Max 2 Cycles)

- **Delegate to:** `spartan-healer` (`TypeName: "spartan-healer"`).
- **Prompt Must Include:** Failing `<file>:<line>` entries and triage diagnostics from Stage 3.
- **Deliverable:** Root-cause fixes at the right framework layer (`pages/`, `api/`, `tests/`), reconciled `specs/*.plan.md` if intentional app behavior changed, or clear regression report (never weakened assertions or silent skips).
- **Re-Verify:** Re-invoke `spartan-triage-analyst` on healed specs until green (or escalate to user after 2 heal cycles or on confirmed app bugs).

### Stage 5: QA Code Review & Static Quality Gates

- **Delegate to:** `spartan-qa-reviewer` (`TypeName: "spartan-qa-reviewer"`).
- **Prompt Must Include:** List of all added/modified files and the corresponding `specs/<feature>.plan.md`.
- **Mandatory Gates Verified by Reviewer:**
  - Shared Render DB data hygiene (`TestDataFactory`, `seededSpartan`/`cleanupTracker`, zero hardcoded IDs/totals).
  - POM & API client layering + ARIA-first locators + zero `waitForTimeout`/`networkidle`.
  - `npm run typecheck`, `npm run format:check`, and `npm run agent:validate` (when `.agents/` changed).
- **Gate:** If `CHANGES_REQUESTED`, send blockers back to `spartan-generator` (or `spartan-healer`) and re-review until `APPROVED`.

### Stage 6: Final Regression Verification

- Before creating the PR, ensure at minimum `npm run test:smoke` (plus all newly authored/modified specs) passed cleanly after the final edit, and record exact counts from `npm run agent:triage`.

### Stage 7: Pull Request Preparation & Creation

- **Delegate to:** `spartan-pr-publisher` (`TypeName: "spartan-pr-publisher"`).
- **Prompt Must Include:**
  - Feature/task title and branch prefix (`test/` or `fix/`).
  - List of changed files and updated `specs/*.plan.md`.
  - Test execution evidence from Stages 3/6 and `APPROVED` review summary from Stage 5.
  - Reference to [resources/pr-template.md](./resources/pr-template.md).
  - Whether to open a ready PR or `--draft` PR (ask the user before pushing to remote if they haven't already explicitly asked to push/create the PR).
- **Deliverable:** Live GitHub PR URL via `gh pr create` — or, if the local repo has no Git/remote configured yet, a complete ready-to-paste PR draft file plus the exact git/`gh` setup commands.

---

## Final Orchestrator Summary

After Stage 7 completes, report a concise lifecycle scorecard to the user:

- Living spec(s) created/updated (`specs/*.plan.md`)
- Code/test files added or modified
- Test execution results (`passed / failed / skipped`) & heal cycles used
- QA Review verdict (`APPROVED`)
- Pull Request URL (or PR draft path + next git commands)
