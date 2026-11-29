---
trigger: glob
description: Formatting and synchronization standards for living Markdown test plans in specs/*.plan.md.
globs: 'specs/**/*.md'
---

# Living Test Plan Specification Standards (`specs/*.plan.md`)

Every test plan under `specs/` acts as the living contract between `spartan-planner`, `spartan-generator`, `spartan-healer`, and `spartan-qa-reviewer`:

1. **Naming:** Save feature specs as `specs/<kebab-case-feature>.plan.md`.
2. **Required Sections:**
   - `# <Feature> Test Plan`
   - `## Application Overview` (concise purpose, routes/endpoints, and relevant quirks)
   - `## Test Scenarios` grouped under `### N. <Group Name>` with `**Seed:** tests/seed.spec.ts` (for UI/E2E) or `**Layer:** API` (for API-only)
3. **Scenario Structure:**
   - Heading: `#### N.M. <kebab-case-scenario-name>`
   - Metadata lines:
     - `**File:** \`tests/<layer>/<file>.spec.ts\``
     - `**Tags:** \`@ui\`, \`@api\`, \`@e2e\`, \`@smoke\`, \`@negative\``
     - `**Status:** \`planned\` | \`automated\` | \`fixme\``
   - `**Steps:**` numbered user-level or contract-level steps, with explicit `- expect:` bullets for every observable assertion.
4. **Independence:** Every scenario must be self-contained, rely on synthetic `TestDataFactory` data + automatic cleanup, and never depend on state left by an earlier scenario.
5. **Reconciliation:** Whenever `spartan-generator` or `spartan-healer` discovers intentional behavior changes in the live app, update the matching scenario in `specs/*.plan.md` so plans never drift from automated specs.
