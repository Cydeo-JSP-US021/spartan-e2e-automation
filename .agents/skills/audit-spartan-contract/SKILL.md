---
name: audit-spartan-contract
description: >-
  Fetches the live Spartan OpenAPI specification (/v3/api-docs) and diffs endpoints, HTTP
  methods, and DTO schemas against api/SpartanApiClient.ts, models/spartan.types.ts, and
  known HANDOFF.md quirks. Use for Stage 0 pre-flight checks or continuous API drift audits.
---

# Audit Spartan API Contract (`/audit-spartan-contract`)

Detect live API endpoint or schema changes safely using read-only `GET` requests.

## Steps

1. **Run the Deterministic OpenAPI Diff Script:**
   ```bash
   npm run agent:contract-check
   # or for machine-readable JSON output:
   node .agents/skills/audit-spartan-contract/scripts/check-openapi-contract.mjs --json
   ```
2. **Interpret Results Against Known Quirks (`HANDOFF.md` Section 5.1):**
   - Expected known quirks (do NOT flag as regressions):
     - OpenAPI models list/search responses as `SpartanDTOList` (`{ spartanList: [...] }`), whereas the live API returns a direct array `SpartanDTO[]`.
     - OpenAPI documents `httpStatus` as `"404 NOT_FOUND"`, whereas the live API returns `"NOT_FOUND"`.
   - Flag any **new** endpoints, removed endpoints, renamed DTO fields, changed phone regex/constraints, or newly added `securitySchemes` (authentication requirements).
3. **Recommend Follow-Up Actions:**
   - `IN_SYNC` → Safe to proceed with test planning/execution.
   - `DRIFT_DETECTED` → List exact files needing updates (`models/spartan.types.ts`, `api/SpartanApiClient.ts`, `utilities/apiValidators.ts`, `HANDOFF.md`, and `specs/*.plan.md`) and route to `spartan-planner` / `spartan-generator`.
