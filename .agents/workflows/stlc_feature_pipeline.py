"""
Dynamic Workflow: Full Spartan STLC Feature Pipeline (Stage 0 -> Stage 7 PR Delivery).

Run via Antigravity CLI:
  /run-workflow Run .agents/workflows/stlc_feature_pipeline.py with args {"feature": "edit-validation", "scope": "ui", "requirements": "Verify Edit Spartan server-side validation and leading-zero phone updates", "create_pr": false}
"""

feature = args.get("feature", "spartan-feature")
scope = args.get("scope", "all")
requirements = args.get("requirements", f"Automate end-to-end tests for {feature}")
run_contract_audit = args.get("audit_contract", scope in ("api", "e2e", "all"))
create_pr = args.get("create_pr", True)
draft_pr = args.get("draft_pr", True)

if run_contract_audit:
    phase("Stage 0: API Contract Audit")
    contract_result = await agent(
        (
            "Run `npm run agent:contract-check` and check live /v3/api-docs against "
            "models/spartan.types.ts, api/SpartanApiClient.ts, and HANDOFF.md. "
            "Return status and concise summary."
        ),
        schema={
            "type": "object",
            "properties": {
                "status": {"type": "string", "enum": ["IN_SYNC", "DRIFT_DETECTED", "UNREACHABLE"]},
                "summary": {"type": "string"},
            },
            "required": ["status", "summary"],
        },
        role="Contract Auditor",
        type_name="spartan-contract-auditor",
        workspace="inherit",
        model="flash",
    )
    log(f"Contract Audit: {contract_result['status']} — {contract_result['summary']}")
else:
    contract_result = {"status": "SKIPPED", "summary": "API contract audit skipped for UI-only scope."}

phase("Stage 1: Explore & Plan")
plan_result = await agent(
    (
        f"Feature: {feature}\n"
        f"Scope: {scope}\n"
        f"Requirements: {requirements}\n"
        f"Contract Context: {contract_result['summary']}\n\n"
        "Follow /plan-spartan-tests: inspect HANDOFF.md and existing specs/ + tests/ to avoid "
        f"duplication, explore the live app if needed, and write `specs/{feature}.plan.md`."
    ),
    schema={
        "type": "object",
        "properties": {
            "spec_path": {"type": "string"},
            "scenario_count": {"type": "integer"},
            "target_test_files": {"type": "array", "items": {"type": "string"}},
            "summary": {"type": "string"},
        },
        "required": ["spec_path", "scenario_count", "target_test_files", "summary"],
    },
    role=f"Plan {feature}",
    type_name="spartan-planner",
    workspace="inherit",
    model="pro",
)
log(f"Planned {plan_result['scenario_count']} scenario(s) in {plan_result['spec_path']}")

phase("Stage 2: Generate Framework-Native Tests")
gen_result = await agent(
    (
        f"Implement all planned scenarios in `{plan_result['spec_path']}` following "
        "/generate-spartan-tests. Extend pages/, api/, models/, or utilities/ as needed, "
        "import from @fixtures/testFixtures, enforce TestDataFactory + cleanupTracker/seededSpartan, "
        "update scenario statuses to `automated`, and run `npm run typecheck` + `npm run format`."
    ),
    schema={
        "type": "object",
        "properties": {
            "modified_files": {"type": "array", "items": {"type": "string"}},
            "test_files": {"type": "array", "items": {"type": "string"}},
            "summary": {"type": "string"},
        },
        "required": ["modified_files", "test_files", "summary"],
    },
    role=f"Generate {feature}",
    type_name="spartan-generator",
    workspace="inherit",
)
log(f"Generated/updated files: {', '.join(gen_result['modified_files'])}")

target_specs = " ".join(gen_result["test_files"] or plan_result["target_test_files"])

phase("Stage 3: Execute & Triage")
triage_schema = {
    "type": "object",
    "properties": {
        "status": {"type": "string", "enum": ["PASSED", "FAILED"]},
        "passed": {"type": "integer"},
        "failed": {"type": "integer"},
        "skipped": {"type": "integer"},
        "app_regressions": {"type": "array", "items": {"type": "string"}},
        "healable_failures": {"type": "array", "items": {"type": "string"}},
        "summary": {"type": "string"},
    },
    "required": ["status", "passed", "failed", "skipped", "app_regressions", "healable_failures", "summary"],
}

triage_result = await agent(
    (
        f"Run `PLAYWRIGHT_HTML_OPEN=never npx playwright test {target_specs}` and then "
        "`npm run agent:triage`. Classify any failures accurately and return structured results."
    ),
    schema=triage_schema,
    role="Execute & Triage",
    type_name="spartan-triage-analyst",
    workspace="inherit",
    model="flash",
)
log(
    f"Initial Run: {triage_result['status']} "
    f"({triage_result['passed']} passed, {triage_result['failed']} failed, {triage_result['skipped']} skipped)"
)

heal_cycles = 0
while triage_result["status"] == "FAILED" and triage_result["healable_failures"] and heal_cycles < 2:
    heal_cycles += 1
    phase(f"Stage 4: Self-Heal Cycle {heal_cycles}")
    heal_reports = await pipeline(
        triage_result["healable_failures"],
        lambda failure: agent(
            (
                f"Diagnose and heal this failing test following /heal-spartan-tests:\n{failure}\n\n"
                f"Reconcile `{plan_result['spec_path']}` if intentional app behavior changed. "
                "Do NOT mask real application regressions."
            ),
            schema={
                "type": "object",
                "properties": {
                    "outcome": {"type": "string", "enum": ["HEALED", "APP_REGRESSION", "UNRESOLVED"]},
                    "details": {"type": "string"},
                },
                "required": ["outcome", "details"],
            },
            role=f"Heal ({heal_cycles})",
            type_name="spartan-healer",
            workspace="inherit",
            model="pro",
        ),
    )
    for hr in heal_reports:
        log(f"Heal result: {hr['outcome']} — {hr['details']}")

    triage_result = await agent(
        (
            f"Re-run `PLAYWRIGHT_HTML_OPEN=never npx playwright test {target_specs}` and "
            "`npm run agent:triage` to verify the healed tests."
        ),
        schema=triage_schema,
        role=f"Re-Triage ({heal_cycles})",
        type_name="spartan-triage-analyst",
        workspace="inherit",
        model="flash",
    )
    log(
        f"Post-Heal Run {heal_cycles}: {triage_result['status']} "
        f"({triage_result['passed']} passed, {triage_result['failed']} failed)"
    )

phase("Stage 5: QA Code Review")
review_result = await agent(
    (
        f"Review all files changed for `{feature}`: {', '.join(gen_result['modified_files'])} "
        f"and living spec `{plan_result['spec_path']}`. Run `npm run typecheck` and `npm run format:check`. "
        "Verify shared-DB hygiene, POM layering, ARIA locators, and spec sync."
    ),
    schema={
        "type": "object",
        "properties": {
            "verdict": {"type": "string", "enum": ["APPROVED", "CHANGES_REQUESTED"]},
            "blockers": {"type": "array", "items": {"type": "string"}},
            "summary": {"type": "string"},
        },
        "required": ["verdict", "blockers", "summary"],
    },
    role="QA Reviewer",
    type_name="spartan-qa-reviewer",
    workspace="inherit",
    model="pro",
)
log(f"QA Review: {review_result['verdict']} — {review_result['summary']}")

pr_result = {"status": "SKIPPED", "url_or_draft": "", "summary": "PR creation not requested or blocked by gates."}
if create_pr and review_result["verdict"] == "APPROVED" and triage_result["status"] == "PASSED":
    phase("Stage 7: PR Preparation & Creation")
    pr_result = await agent(
        (
            f"Prepare and publish a {'draft ' if draft_pr else ''}PR for feature `{feature}`.\n"
            f"Living spec: {plan_result['spec_path']}\n"
            f"Changed files: {', '.join(gen_result['modified_files'])}\n"
            f"Test results: {triage_result['passed']} passed, {triage_result['failed']} failed, "
            f"{triage_result['skipped']} skipped (heal cycles: {heal_cycles}).\n"
            f"QA Review: {review_result['verdict']}.\n"
            "Use `.agents/skills/test-automation-lifecycle/resources/pr-template.md`. "
            "If git/origin/gh is not configured, save a ready-to-use PR draft under docs/pr-drafts/."
        ),
        schema={
            "type": "object",
            "properties": {
                "status": {"type": "string", "enum": ["PR_CREATED", "DRAFT_SAVED", "BLOCKED"]},
                "url_or_draft": {"type": "string"},
                "summary": {"type": "string"},
            },
            "required": ["status", "url_or_draft", "summary"],
        },
        role="PR Publisher",
        type_name="spartan-pr-publisher",
        workspace="inherit",
    )
    log(f"PR Stage: {pr_result['status']} — {pr_result['url_or_draft']}")

print(
    {
        "feature": feature,
        "spec": plan_result["spec_path"],
        "triage": triage_result,
        "heal_cycles": heal_cycles,
        "review": review_result,
        "pr": pr_result,
    }
)
