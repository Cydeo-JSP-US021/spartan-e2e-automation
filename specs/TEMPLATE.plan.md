# <Feature Name> Test Plan

## Application Overview

Describe the target Spartan feature, routes (`/web/v2/...`) and/or API endpoints (`/api/v2/...`), and relevant quirks from `HANDOFF.md`.

## Test Scenarios

### 1. <Group Name>

**Seed:** `tests/seed.spec.ts`
**Layer:** `UI` | `API` | `Hybrid E2E`

#### 1.1. <kebab-case-scenario-name>

- **File:** `tests/<ui|api|e2e>/<target-spec>.spec.ts`
- **Tags:** `@ui` `@smoke`
- **Data Strategy:** `seededSpartan` | `TestDataFactory + cleanupTracker`
- **Status:** `planned`

**Steps:**

1. Perform user or API action
   - expect: Observable assertion 1
   - expect: Observable assertion 2
2. Perform next action
   - expect: Observable assertion 3
