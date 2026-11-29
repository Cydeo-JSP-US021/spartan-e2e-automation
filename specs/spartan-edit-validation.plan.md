# Edit Spartan Validation & Error Handling Test Plan

## Application Overview

Covers negative and boundary behavior on the Edit Spartan Web UI flow (`/web/v2/spartans/edit/{id}` and `POST /web/v2/spartans/update/{id}`), verifying server-side Thymeleaf validation error rendering (`div.invalid-feedback li`), preservation of persisted data on rejected updates, and HTTP `404` XML `<ExceptionWrapper>` responses for unknown Spartan IDs.

## Test Scenarios

### 1. Edit Spartan Validation & 404 Handling

**Seed:** `tests/seed.spec.ts`
**Layer:** `UI`

#### 1.1. edit-spartan-server-side-validation-preserves-record

- **File:** `tests/ui/spartan-edit-validation.ui.spec.ts`
- **Tags:** `@ui` `@negative`
- **Data Strategy:** `seededSpartan`
- **Status:** `automated`

**Steps:**

1. Open `/web/v2/spartans/edit/{seededSpartan.id}`
   - expect: Edit Spartan heading and pre-populated fields are visible
2. Clear the Name input, enter an invalid 5-digit Phone number (`12345`), and click `Update`
   - expect: Server-side validation messages render inside `div.invalid-feedback` for missing name and invalid 10–13 digit phone
   - expect: `GET /api/v2/spartans/{seededSpartan.id}` confirms the original Spartan record was NOT modified

#### 1.2. edit-spartan-unknown-id-returns-404-xml

- **File:** `tests/ui/spartan-edit-validation.ui.spec.ts`
- **Tags:** `@ui` `@negative`
- **Data Strategy:** `TestDataFactory.buildNonExistentId()` (read-only)
- **Status:** `automated`

**Steps:**

1. Navigate directly to `/web/v2/spartans/edit/{nonExistentId}`
   - expect: HTTP status `404` with XML `content-type`
   - expect: Response body contains `Spartan with the given ID number could not be found.` and `NOT_FOUND`
