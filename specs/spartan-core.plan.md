# Spartan Core E2E & API Test Plan

## Application Overview

Baseline living specification cataloging the existing automated coverage for the Spartan Web Data UI (`/web/v2/*`) and REST API (`/api/v2/*`) against `https://spartan-app-new-nonsecure.onrender.com`. All scenarios are independent, use synthetic `TestDataFactory` payloads, and clean up via `seededSpartan` or `cleanupTracker`.

## Test Scenarios

### 1. API Health, CRUD, Search & Validation

**Layer:** `API`

#### 1.1. health-endpoint-and-legacy-404

- **File:** `tests/api/hello.api.spec.ts`
- **Tags:** `@api` `@smoke`
- **Data Strategy:** Read-only
- **Status:** `automated`

**Steps:**

1. Send `GET /api/v2/hello`
   - expect: HTTP 200 `text/plain` with body `Hello World!`
2. Send `GET /api/spartans` (legacy route)
   - expect: HTTP 404 Not Found

#### 1.2. spartan-api-crud-and-leading-zero-phone

- **File:** `tests/api/spartan-crud.api.spec.ts`
- **Tags:** `@api` `@smoke` `@negative`
- **Data Strategy:** `seededSpartan`, `TestDataFactory + cleanupTracker`
- **Status:** `automated`

**Steps:**

1. `GET /api/v2/spartans`
   - expect: HTTP 200 direct sorted `Spartan[]` array containing `seededSpartan`
2. `POST /api/v2/spartans` with valid 10-digit and 13-digit leading-zero string phones
   - expect: HTTP 201 `ResponseWrapper` preserving exact string phone
3. `GET`, `PUT`, `PATCH`, `DELETE` on `/api/v2/spartans/{id}` plus unknown-ID 404 and repeat-delete 404/409 checks
   - expect: Accurate `ResponseWrapper` / `ExceptionWrapper` contracts and `DELETE` returning HTTP 200

#### 1.3. spartan-api-search-and-validation

- **File:** `tests/api/spartan-search.api.spec.ts`, `tests/api/spartan-validation.api.spec.ts`
- **Tags:** `@api` `@negative`
- **Data Strategy:** `seededSpartan`, `TestDataFactory + cleanupTracker`
- **Status:** `automated`

**Steps:**

1. Search by `nameContains`, case-insensitive `gender`, combined criteria, and non-matching name
   - expect: HTTP 200 with accurate matches and `totalElement: 0` for zero matches
2. Submit invalid search parameters and boundary payloads (empty/blank name, missing/invalid gender, 9/14-digit/non-numeric phones)
   - expect: HTTP 400 `ExceptionWrapper` validation details (or HTTP 500 for unrecognized Jackson gender enum on POST)

---

### 2. Web Data UI — Home, Search & CRUD

**Seed:** `tests/seed.spec.ts`
**Layer:** `UI`

#### 2.1. home-page-navigation-and-layout

- **File:** `tests/ui/home.ui.spec.ts`
- **Tags:** `@ui` `@smoke`
- **Data Strategy:** Read-only
- **Status:** `automated`

**Steps:**

1. Open `/` and `/web/v2/home`
   - expect: `Spartan Home` title, navbar brand, footer, and working links to Web Data, Add Spartan, and API Doc

#### 2.2. web-data-list-client-side-search-and-reset

- **File:** `tests/ui/spartan-list-search.ui.spec.ts`
- **Tags:** `@ui` `@smoke`
- **Data Strategy:** `seededSpartan`
- **Status:** `automated`

**Steps:**

1. Filter `#myTable` by name substring, gender dropdown, combined filters, zero-match query, and clear/total reset
   - expect: Pure client-side filtering updating `visibleRows` and `#total_up_count` with zero network requests

#### 2.3. ui-crud-validation-and-404-xml

- **File:** `tests/ui/spartan-crud.ui.spec.ts`
- **Tags:** `@ui` `@smoke` `@negative`
- **Data Strategy:** `seededSpartan`, `TestDataFactory + cleanupTracker`
- **Status:** `automated`

**Steps:**

1. Create Spartan via Add page (verifying default `MALE` dropdown), inspect View readonly inputs, update & cancel via Edit page, and delete immediately via List row link
   - expect: End-to-end UI persistence and immediate removal on delete
2. Submit empty Add form and visit non-existent Spartan URL
   - expect: HTTP 200 server-side `div.invalid-feedback` messages on Add; HTTP 404 XML `<ExceptionWrapper>` on unknown ID

---

### 3. Hybrid UI ↔ API End-to-End Flows

**Seed:** `tests/seed.spec.ts`
**Layer:** `Hybrid E2E`

#### 3.1. bidirectional-ui-api-lifecycle

- **File:** `tests/e2e/spartan-hybrid.e2e.spec.ts`
- **Tags:** `@e2e` `@smoke`
- **Data Strategy:** `TestDataFactory + cleanupTracker`
- **Status:** `automated`

**Steps:**

1. Create via API (leading-zero phone) → Search/View/Edit in UI → verify via API → Delete in UI → verify 404 via API
   - expect: Complete cross-layer consistency including gender casing conversion
2. Create via UI → verify & `PATCH` via API → verify in UI View → Delete via API → verify absence in UI List
   - expect: Cross-layer updates and deletion reflected accurately across UI and API
