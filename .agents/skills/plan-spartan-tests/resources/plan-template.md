# <Feature Name> Test Plan

## Application Overview

<Concise summary of the feature under test, target UI routes (`/web/v2/...`) and/or API endpoints (`/api/v2/...`), and any relevant Spartan quirks from `HANDOFF.md`.>

## Test Scenarios

### 1. <Scenario Group Name>

**Seed:** `tests/seed.spec.ts`
**Layer:** `UI` | `API` | `Hybrid E2E`

#### 1.1. <kebab-case-scenario-name>

- **File:** `tests/<ui|api|e2e>/<target-file>.spec.ts`
- **Tags:** `@ui` `@smoke`
- **Data Strategy:** `seededSpartan` | `TestDataFactory + cleanupTracker`
- **Status:** `planned`

**Steps:**

1. <Concrete user or API action>
   - expect: <Observable outcome 1>
   - expect: <Observable outcome 2>
2. <Next action>
   - expect: <Observable outcome>
