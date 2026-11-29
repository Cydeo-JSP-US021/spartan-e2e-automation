---
trigger: glob
description: Typed API client rules, schema validation standards, and live Spartan REST API vs. OpenAPI discrepancies.
globs: 'api/**/*.ts, models/**/*.ts, tests/api/**/*.ts, utilities/apiValidators.ts'
---

# Spartan REST API & Contract Standards

1. **Typed Client & Validators:**
   - All `/api/v2/*` calls must go through `SpartanApiClient` (`@api/SpartanApiClient`) injected via the `spartanApi` fixture from `@fixtures/testFixtures`.
   - Reuse `ApiValidators` (`assertValidSpartan`, `assertResponseWrapper`, `assertExceptionWrapper`, `assertValidationError`) for schema and error checks.
   - Keep interfaces centralized in `models/spartan.types.ts`.
2. **Phone & Gender Contracts:**
   - `phone` is always a **string** matching `/^\d{10,13}$/` and preserves leading zeros (never coerce to `number`).
   - API responses return Title-Case `gender` (`'Male' | 'Female'`). Search `gender` query parameter is case-insensitive.
3. **Verified Live API Behavior (Precedence Over OpenAPI Spec):**
   - `ResponseWrapper.data` on `GET /api/v2/spartans` and `GET /api/v2/spartans/search` is a **direct JSON array** (`Spartan[]`), NOT `{ spartanList: [...] }`.
   - `ExceptionWrapper.httpStatus` returns the enum name only (e.g., `'NOT_FOUND'`, `'BAD_REQUEST'`), NOT `'404 NOT_FOUND'`.
   - `DELETE /api/v2/spartans/{id}` returns **`200 OK`** (`{"message":"Successfully deleted the Spartan."}`), NOT `204 No Content`. Repeat delete returns `404` or `409`.
   - `GET /api/v2/spartans/search` results are **unsorted** by ID; invalid `nameContains` returns `errorField: "name"` (not `"nameContains"`).
   - On `POST /api/v2/spartans`, omitting `gender` returns `400 BAD_REQUEST`, whereas an unrecognized enum string (e.g., `"Unknown"`) triggers Jackson deserialization failure and returns `500 INTERNAL_SERVER_ERROR`.
   - Legacy `/api/spartans` returns `404`; active prefix is `/api/v2`.
