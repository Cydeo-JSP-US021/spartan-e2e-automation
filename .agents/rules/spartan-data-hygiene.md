---
trigger: always_on
description: Enforces strict test-data isolation and guaranteed teardown against the shared public Spartan Render database.
---

# Spartan Shared Database Hygiene Rules

The Spartan application (`https://spartan-app-new-nonsecure.onrender.com`) runs against a **public, shared database** with 1,449+ records. Every agent and test must follow these rules without exception:

1. **Never Touch Pre-Existing Records:**
   - Never hardcode existing Spartan IDs (e.g., `1`, `1194`) for `PUT`, `PATCH`, `DELETE`, UI Edit, or UI Delete operations.
   - Never click `#delete_spartan_{id}` on any row you did not create during the current test. Note that the UI Delete button is an immediate HTTP `GET` link with **no confirmation dialog**.
2. **Never Assert Hardcoded Global Counts:**
   - Do not assert exact database totals (such as `totalElement === 1449`). Always filter to your uniquely named synthetic record(s) or assert membership/deltas.
3. **Mandatory Synthetic Data Generation:**
   - Always generate names, genders, and phones with `TestDataFactory` (`@utilities/testDataFactory`), which prefixes names with `envConfig.testDataPrefix` (default `AUTOTEST`) and a random alphanumeric token.
4. **Mandatory Automatic Cleanup:**
   - For tests needing a pre-existing Spartan, use the `seededSpartan` fixture from `@fixtures/testFixtures` (auto-creates and auto-deletes in `finally`).
   - For API-created records, call `cleanupTracker.track(created.id)` immediately after `201 Created`.
   - For UI-created records, call `cleanupTracker.trackByName(payload.name)` **before** submitting the Add form (so teardown still cleans up if the test fails before reading the ID), and call `cleanupTracker.track(createdId)` once the ID is discovered.
   - Only call `cleanupTracker.untrack(id)` after a test intentionally deletes the record and verifies deletion.
5. **Render Cold-Start Resilience:**
   - Rely on the `warmup` Playwright project (`tests/global.setup.ts` polling `GET /api/v2/hello`) rather than adding arbitrary sleeps inside tests.
