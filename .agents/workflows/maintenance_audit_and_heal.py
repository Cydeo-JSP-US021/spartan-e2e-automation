"""
Dynamic Workflow: Parallel Contract Audit + Regression Execution -> Sequential Self-Heal -> QA Review.

Run via Antigravity CLI:
  /run-workflow Run .agents/workflows/maintenance_audit_and_heal.py with args {"suite": "smoke"}
"""

suite = args.get("suite", "smoke")
suite_cmd_map = {
    "smoke": "npm run test:smoke",
    "api": "npm run test:api",
    "ui": "npm run test:ui",
    "e2e": "npm run test:e2e",
    "all": "npm test",
}
test_cmd = suite_cmd_map.get(suite, "npm run test:smoke")

phase("Phase 1: Parallel Contract Audit & Test Execution")
audit_and_run = await parallel(
    ["contract", "tests"],
    lambda track: (
        agent(
            "Run `npm run agent:contract-check` and audit live /v3/api-docs against SpartanApiClient.ts and spartan.types.ts.",
            schema={
                "type": "object",
                "properties": {
                    "track": {"type": "string"},
                    "status": {"type": "string"},
                    "summary": {"type": "string"},
                },
                "required": ["track", "status", "summary"],
            },
            role="OpenAPI Contract Audit",
            type_name="spartan-contract-auditor",
            workspace="inherit",
            model="flash",
        )
        if track == "contract"
        else agent(
            f"Run `PLAYWRIGHT_HTML_OPEN=never {test_cmd}` followed by `npm run agent:triage` and return structured failure triage.",
            schema={
                "type": "object",
                "properties": {
                    "track": {"type": "string"},
                    "status": {"type": "string", "enum": ["PASSED", "FAILED"]},
                    "passed": {"type": "integer"},
                    "failed": {"type": "integer"},
                    "healable_failures": {"type": "array", "items": {"type": "string"}},
                    "app_regressions": {"type": "array", "items": {"type": "string"}},
                    "summary": {"type": "string"},
                },
                "required": ["track", "status", "passed", "failed", "healable_failures", "app_regressions", "summary"],
            },
            role=f"Run & Triage ({suite})",
            type_name="spartan-triage-analyst",
            workspace="inherit",
            model="flash",
        )
    ),
)

contract_report = audit_and_run[0]
triage_report = audit_and_run[1]
log(f"Contract Audit: {contract_report['status']} — {contract_report['summary']}")
log(f"Test Suite ({suite}): {triage_report['status']} ({triage_report['passed']} passed, {triage_report['failed']} failed)")

heal_results = []
if triage_report["status"] == "FAILED" and triage_report["healable_failures"]:
    phase("Phase 2: Sequential Self-Heal")
    heal_results = await pipeline(
        triage_report["healable_failures"],
        lambda failure: agent(
            (
                f"Heal this failure following /heal-spartan-tests:\n{failure}\n"
                f"Contract audit context: {contract_report['summary']}"
            ),
            schema={
                "type": "object",
                "properties": {
                    "outcome": {"type": "string", "enum": ["HEALED", "APP_REGRESSION", "UNRESOLVED"]},
                    "files_changed": {"type": "array", "items": {"type": "string"}},
                    "details": {"type": "string"},
                },
                "required": ["outcome", "files_changed", "details"],
            },
            role="Self-Heal Failure",
            type_name="spartan-healer",
            workspace="inherit",
            model="pro",
        ),
    )
    for item in heal_results:
        log(f"Healer: {item['outcome']} — {item['details']}")

    phase("Phase 3: Post-Heal QA Review")
    changed = sorted({f for h in heal_results for f in h["files_changed"]})
    review = await agent(
        f"Review healed files ({', '.join(changed) or 'none'}), run `npm run typecheck` and `npm run format:check`, and give a verdict.",
        schema={
            "type": "object",
            "properties": {
                "verdict": {"type": "string", "enum": ["APPROVED", "CHANGES_REQUESTED"]},
                "summary": {"type": "string"},
            },
            "required": ["verdict", "summary"],
        },
        role="QA Review Sign-Off",
        type_name="spartan-qa-reviewer",
        workspace="inherit",
        model="pro",
    )
    log(f"Post-Heal Review: {review['verdict']} — {review['summary']}")
else:
    review = {"verdict": "SKIPPED", "summary": "No heal changes required."}

print(
    {
        "suite": suite,
        "contract": contract_report,
        "triage": triage_report,
        "heal_results": heal_results,
        "review": review,
    }
)
