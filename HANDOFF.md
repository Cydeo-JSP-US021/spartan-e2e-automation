# Spartan Application — E2E Automation Handoff Guide

> **Purpose:** This handoff document captures everything learned from a complete, read-only exploratory analysis of the Spartan application (Web Data UI + Swagger / OpenAPI 3.0.1 API). Future sessions can rely on this file as the single source of truth to design and implement the end-to-end test automation framework without needing to re-explore the app from scratch.

---

## 1. Current Status & Next Session Objectives

### Completed

- Explored all UI routes (`Home`, `Web Data List`, `View Spartan`, `Edit Spartan`, `Add Spartan`, and `404` error pages) live in Chrome.
- Verified client-side search/filter/clear behavior, DOM structure, exact selectors, form actions, and server-side validation error rendering.
- Inspected Swagger UI (`/swagger-ui/index.html`) and the full raw OpenAPI 3.0.1 JSON spec (`/v3/api-docs`).
- Executed live read-only `GET` API requests to verify actual payloads, headers, status codes, and discrepancies against the OpenAPI spec.
- **Data Hygiene:** No existing Spartan records were modified or deleted, and no new records were persisted.

### Next Steps (For the Next Session)

1. Confirm framework preferences with the user (language/stack, UI + API + hybrid test scope, BDD vs. code-first, reporting, CI).
2. Design and scaffold the E2E automation framework in this repository (`/Users/cydeo/Desktop/VS Code Projects/spartan-e2e-automation`).
3. Verify the few mutation behaviors that were intentionally left unexecuted during read-only observation (see [Section 6.3](#63-items-to-verify-during-first-isolated-crud-run)).

---

## 2. Environment & Application Overview

| Property                      | Value                                                                                                                                                   |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Base URL**                  | `https://spartan-app-new-nonsecure.onrender.com`                                                                                                        |
| **Home Page**                 | `/` and `/web/v2/home` (identical `200 OK`)                                                                                                             |
| **Web Data UI**               | `/web/v2/spartans`                                                                                                                                      |
| **Swagger UI**                | `/swagger-ui/index.html`                                                                                                                                |
| **Raw OpenAPI Spec**          | `/v3/api-docs` (`OpenAPI 3.0.1`, Swagger config at `/v3/api-docs/swagger-config`)                                                                       |
| **Active API Prefix**         | `/api/v2/*` _(legacy `/api/spartans` returns `404`)_                                                                                                    |
| **Health / Warm-Up Endpoint** | `GET /api/v2/hello` → `200 OK`, `text/plain`: `Hello World!`                                                                                            |
| **Authentication / Session**  | **None** (`nonsecure` deployment — no login, no cookies/`Set-Cookie`, no CSRF tokens, no `localStorage`/`sessionStorage`, no OpenAPI `securitySchemes`) |
| **Backend Stack**             | Spring Boot, Thymeleaf server-rendered views (`/web/v2/*`), Spring REST controllers (`/api/v2/*`), Springdoc OpenAPI 3, Jackson JSON + XML              |
| **Frontend Stack**            | Bootstrap `4.1.3`, Font Awesome `5.4.1`, jQuery `3.5.1` (List page only), DataTables `1.10.15` CSS only _(DataTables JS is never loaded)_               |
| **Shared Database**           | Shared across UI and API (~1,449 records observed during analysis; count fluctuates as others use the public instance)                                  |

### Application Navigation Map

```mermaid
flowchart LR
    home["Home (/ or /web/v2/home)"]
    list["Web Data List (/web/v2/spartans)"]
    add["Add Spartan (/web/v2/spartans/add)"]
    view["View Spartan (/web/v2/spartans/{id})"]
    edit["Edit Spartan (/web/v2/spartans/edit/{id})"]
    update["POST /web/v2/spartans/update/{id}"]
    del["GET /web/v2/spartans/delete/{id}"]
    swagger["API Doc (/swagger-ui/index.html)"]
    spec["OpenAPI Spec (/v3/api-docs)"]

    home -->|Web Data| list
    home -->|Add Spartan| add
    home -->|API Doc - new tab| swagger
    swagger --- spec

    list -->|"Add Spartan (#add_spartan_btn)"| add
    list -->|"View (#view_spartan_{id})"| view
    list -->|"Edit (#edit_spartan_{id})"| edit
    list -->|"Delete (#delete_spartan_{id}) - immediate GET"| del
    list -->|"Back to Home (#back_to_home_btn)"| home

    view -->|Back to the List| list
    view -->|Back to Home| home

    edit -->|"Update (POST)"| update
    edit -->|Cancel / Back to the List| list
    edit -->|Back to Home| home

    add -->|"Save (POST /web/v2/spartans/add)"| add
    add -->|Cancel / Back to the List| list
    add -->|Back to Home| home
```

---

## 3. Web Data UI — Pages, Flows & Exact Selector Catalog

### 3.1 Shared Layout & Browser Noise

- **Top Navbar:** `<nav class="navbar navbar-dark bg-primary fixed-top">` on every valid HTML page; brand `<a href="/web/v2/home">` displays a page-specific title + `<i class="fa fa-unlock">`.
- **Footer:** Consistent on all HTML pages:
  - `A Spartan will never give up!`
  - `© CYDEO – All Rights Reserved.`
- **Non-Blocking Console Warnings (Ignore in Console-Error Assertions):**
  - `net::ERR_BLOCKED_BY_ORB` / CORB on external favicon `https://icons-for-discord.s3.amazonaws.com/spartan.gif` (occurs on Home, List, View, Add; Edit uses a different Tenor GIF favicon).
  - Browser autofill diagnostic: `An element doesn't have an autocomplete attribute` on `#name` and `#phone`.

---

### 3.2 Home Page (`/` and `/web/v2/home`)

- **Title:** `Spartan Home`
- **Navbar Brand:** `Spartan Home Page` (`/web/v2/home`)
- **Main Heading:** `<h1 class="display-4">` (`Home`)
- **Navigation Links (inside `.card`):**
  - `a[href="/web/v2/spartans"]` → **Web Data**
  - `a[href="/web/v2/spartans/add"]` → **Add Spartan**
  - `a[href="/swagger-ui/index.html"]` (`target="_blank"`) → **` API Doc`** _(leading space in text)_
- **Selector Quirk:** Link text is nested inside Font Awesome `<i>` elements (e.g., `<i class="fas fa-users">Web Data</i>`), which can prepend icon glyphs in accessibility names. Prefer `href`-based locators or trimmed text matching.

---

### 3.3 Web Data List Page (`/web/v2/spartans`)

- **Title:** `All Spartan`
- **Navbar Brand:** `Spartan List` (`/web/v2/home`)

#### Top Action Controls

| Control             | Selector            | Element & Behavior                                                                                         |
| ------------------- | ------------------- | ---------------------------------------------------------------------------------------------------------- |
| Add Spartan         | `#add_spartan_btn`  | `<a href="/web/v2/spartans/add" class="btn btn-primary btn-lg">`                                           |
| Back to Home        | `#back_to_home_btn` | `<a href="/web/v2/home" class="btn btn-default btn-lg">`                                                   |
| Total Badge / Reset | `#total`            | `<a type="button" onclick="reset()">Total: <N></a>` — static total from page load; clicking resets filters |
| Filtered Count      | `#total_up_count`   | `<span>` inside `Filtered Result Number: <span id="total_up_count">`                                       |

#### Search / Filter Controls (100% Client-Side JS — NO `<form>`)

| Control         | Selector  | Exact HTML / Options                                                                                                   |
| --------------- | --------- | ---------------------------------------------------------------------------------------------------------------------- |
| Name input      | `#name`   | `<input id="name" type="text" placeholder="Name Contains..." aria-label="name contains">` _(no `name` attr)_           |
| Gender dropdown | `#gender` | `<select id="gender">` _(no `name` attr)_ — options: `""` (`Select Gender`, `disabled selected`), `"Male"`, `"Female"` |
| Search button   | `#search` | `<button id="search" type="button" onclick="filterTableButton()">Search</button>`                                      |
| Clear button    | `#clear`  | `<button id="clear" type="reset" onclick="reset()">Clear</button>`                                                     |

**Exact Filtering Behavior (`filterTableButton()` & `reset()`):**

- Runs purely in browser JS (`0` network requests, URL stays `/web/v2/spartans`).
- Executes automatically on `window.onload`, replacing `<caption id="caption">` (`List of All Spartans`) with `Total returned : <count>` and setting `#total_up_count`.
- Typing or selecting gender does **not** auto-filter — you **must** click `#search`.
- Matching logic per row in `#myTable tbody`:
  - Name (`cells[1]`): case-insensitive **substring** match (`indexOf(name) > -1`).
  - Gender (`cells[3]`): case-insensitive **prefix** match (`indexOf(gender) === 0`, preventing `"MALE"` from matching `"FEMALE"`).
- **Hidden Rows Remain in DOM:** Non-matching rows receive `style="display: none"` (matching rows get `style="display: \"\""`). **Always filter assertions to visible rows** (e.g., `#myTable tbody tr:visible` or Playwright visibility filters).
- **Zero Matches:** `0` visible rows, only `<thead>` remains visible, `Filtered Result Number: 0`, bottom caption `Total returned : 0`. **No "No results found" message exists.**
- **Clear (`#clear` or `#total`):** Resets `#name` and `#gender` to `""` and calls `filterTableButton()`, restoring all rows without a page reload.

#### Spartans Table (`#myTable`)

- **Element:** `<table id="myTable" class="table table-striped table-responsive-md table-hover border">`
- **Pagination / Sorting:** **None.** Every Spartan in the DB (~1,449+) renders in `<tbody>` at once, sorted ascending by `ID`.
- **Columns (`thead.thead-dark`):** `ID` | `Name` | `Phone` | `Gender` | `View` | `Edit` | `Delete`
- **Cell Formats:**
  - `Phone`: 10–13 digit string; leading zeros preserved (e.g., `0377416742`).
  - `Gender`: Wrapped in `<span>MALE</span>` or `<span>FEMALE</span>` (**UPPERCASE**).
- **Per-Row Action Controls (for Spartan `{id}`):**
  - View: `#view_spartan_{id}` → `<a href="/web/v2/spartans/{id}" class="btn btn-primary">`
  - Edit: `#edit_spartan_{id}` → `<a href="/web/v2/spartans/edit/{id}" class="btn btn-warning">`
  - Delete: `#delete_spartan_{id}` → `<a href="/web/v2/spartans/delete/{id}" class="btn btn-primary btn-danger">`

> **CRITICAL — Destructive Delete Link:** `#delete_spartan_{id}` is a plain `<a href="/web/v2/spartans/delete/{id}">` link that fires an immediate HTTP `GET` request with **no confirmation dialog, no `onclick` handler, and no JS guard**.

---

### 3.4 View Spartan Page (`/web/v2/spartans/{id}`)

- **Title:** Dynamic — `{name}` (e.g., `Leonidas`)
- **Navbar Brand:** `Spartan Details Page` (`/web/v2/home`)
- **Heading:** `<h3>Spartan Details</h3>`
- **Fields (Readonly `<input>` elements inside `<form>`, NOT `<span>`/`<p>`):**
  - `#name` (`label[for="name"]`: `Name:`) → `<input type="text" readonly class="form-control-plaintext" id="name" value="...">`
  - `#gender` (`label[for="gender"]`: `Gender:`) → `<input type="text" readonly class="form-control-plaintext" id="gender" value="MALE|FEMALE">`
  - `#phone` (`label[for="phone"]`: `Phone Number:`) → `<input type="text" readonly class="form-control-plaintext" id="phone" value="...">`
  - _Note: Spartan `ID` is NOT displayed on this page, and there are NO Edit or Delete buttons here._
  - _Automation Note: Assert with input-value assertions (`toHaveValue()` / `getAttribute("value")`), NOT `toHaveText()`._
- **Navigation Links:** `a[href="/web/v2/spartans"]` (`Back to the List`), `a[href="/web/v2/home"]` (`Back to Home`).

---

### 3.5 Edit Spartan Page (`/web/v2/spartans/edit/{id}`)

- **Title:** Dynamic — `Edit - {name}`
- **Navbar Brand:** `Edit Spartan Page` (`/web/v2/home`)
- **Heading:** `<h3>Edit Spartan</h3>`
- **Form:** `<form action="/web/v2/spartans/update/{id}" method="post">`
  - **Hidden Inputs:** None (ID is in the URL path; no `_method`, no CSRF token).
  - **Client/HTML5 Validation:** None (`required`, `minlength`, `maxlength`, `pattern` absent — server-side validation only).
  - **Fields:**
    - `#name` (`name="name"`, label `Name:`, `placeholder="Mike"`)
    - `#genderSelect` (`name="gender"`, label `Gender:`) — `<option value="" disabled>Select</option>`, `<option value="MALE">MALE</option>`, `<option value="FEMALE">FEMALE</option>` (current gender is `selected="selected"`)
    - `#phone` (`name="phone"`, label `Phone Number:`, `placeholder="1234567890"`)
  - **Actions:**
    - Submit: `button[type="submit"].btn-primary` (`Update`, no `id`/`name`)
    - Cancel: `a.btn-danger[role="button"][href="/web/v2/spartans"]` (`Cancel`)
    - Bottom links: `Back to the List`, `Back to Home`

---

### 3.6 Add Spartan Page (`/web/v2/spartans/add`)

- **Title:** `Add New Spartan`
- **Navbar Brand:** `Add Spartan Page` (`/web/v2/home`)
- **Heading:** `<h3>Add Spartan</h3>`
- **Form:** `<form action="/web/v2/spartans/add" method="post">`
  - **Hidden Input:** `<input type="hidden" id="id" name="id" value="">`
  - **Client/HTML5 Validation:** None (no client-side JS or HTML5 validation attributes).
  - **Fields:**
    - `#name` (`name="name"`, label `Name:`, `placeholder="Mike"`)
    - `#genderSelect` (`name="gender"`, label `Gender:`) — `<option value="" disabled>Select</option>` _(NOT marked `selected`, so the browser automatically defaults the dropdown to **`MALE`**!)_, `<option value="MALE">MALE</option>`, `<option value="FEMALE">FEMALE</option>`
    - `#phone` (`name="phone"`, label `Phone` _(no colon and no "Number")_, `placeholder="1234567890"`)
  - **Actions:**
    - Submit: `button[type="submit"].btn-success` (`Save`, no `id`/`name`)
    - Cancel: `a.btn-danger[role="button"][href="/web/v2/spartans"]` (`Cancel`)
    - Bottom links: `Back to the List`, `Back to Home`

#### Verified Server-Side Form Validation (Live Empty Submit)

- Submitting empty fields posts `name=&gender=MALE&phone=&id=` (`application/x-www-form-urlencoded`) to `/web/v2/spartans/add`.
- Server responds **`HTTP 200 OK`** (not `400`), re-rendering `/web/v2/spartans/add`.
- Validation messages render below each invalid field inside `<div class="invalid-feedback" style="display: block"><ul><li>...</li></ul></div>` _(inputs do NOT receive an `is-invalid` class)_:
  - Under `#name`: `The name is required.`
  - Under `#genderSelect`: none (because `MALE` is auto-selected by default)
  - Under `#phone`:
    - `The phone number is required.`
    - `The phone number should be 10 to 13 characters long, and can only include digits.`

---

### 3.7 UI 404 / Error Page Behavior

Navigating to `/web/v2/spartans/999999`, `/web/v2/spartans/edit/999999`, or an unmapped route (`/web/v2/nonexistent-page`) returns:

- **Status:** `HTTP 404`
- **Content-Type:** `application/xhtml+xml` (NOT HTML — Spring's `@RestControllerAdvice` negotiates XML from Chrome's `Accept` header).
- **Rendered Body:** Raw XML document with no HTML `<title>`, navbar, or footer:
  ```xml
  <ExceptionWrapper>
    <message>Spartan with the given ID number could not be found.</message>
    <httpStatus>NOT_FOUND</httpStatus>
    <localDateTime>2026-11-29T18:11:38.279626535</localDateTime>
  </ExceptionWrapper>
  ```
  _(Unmapped static/web routes return `<message>No static resource web/v2/...</message>` with `<httpStatus>NOT_FOUND</httpStatus>`.)_

---

## 4. REST API Contract (Swagger UI & OpenAPI 3.0.1)

### 4.1 Complete Endpoint Inventory (2 Tags, 8 Endpoints)

| Tag           | Method   | Path                      | `operationId`                         | Inputs                                                         | Documented Responses                                                                                                                                                                                         |
| ------------- | -------- | ------------------------- | ------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Spartan API` | `GET`    | `/api/v2/spartans`        | `getAllSpartans`                      | None                                                           | `200`: `ResponseWrapper` (`"Successfully retrieved all the Spartans."`, `totalElement`, `data: SpartanDTO[]`); `500`: `ExceptionWrapper`                                                                     |
| `Spartan API` | `POST`   | `/api/v2/spartans`        | `createSpartan`                       | JSON body: `SpartanDTO`                                        | `201`: `ResponseWrapper` (`"Successfully created the Spartan."`, `totalElement: 1`, `data: SpartanDTO`); `400`: validation `ExceptionWrapper`; `409`: `"Spartan with this ID number already exists."`; `500` |
| `Spartan API` | `GET`    | `/api/v2/spartans/{id}`   | `getSpartanById`                      | Path `id` (`int64`)                                            | `200`: `ResponseWrapper` (`"Successfully retrieved the Spartan."`, `totalElement: 1`, `data: SpartanDTO`); `404`: `ExceptionWrapper`; `500`                                                                  |
| `Spartan API` | `PUT`    | `/api/v2/spartans/{id}`   | `updateSpartan`                       | Path `id` (`int64`), JSON body: `SpartanDTO`                   | `200`: `ResponseWrapper` (`"Successfully updated the Spartan."`, `totalElement: 1`, `data: SpartanDTO`); `400`, `404`, `500`                                                                                 |
| `Spartan API` | `PATCH`  | `/api/v2/spartans/{id}`   | `updateSpartanPartially`              | Path `id` (`int64`), JSON body: `SpartanPartialUpdateDTO`      | `200`: `ResponseWrapper` (`"Successfully updated the Spartan."`, `totalElement: 1`, `data: SpartanDTO`); `400`, `404`, `500`                                                                                 |
| `Spartan API` | `DELETE` | `/api/v2/spartans/{id}`   | `deleteSpartanById`                   | Path `id` (`int64`)                                            | **`200`** _(not `204`!)_: `ResponseWrapper` (`{"message":"Successfully deleted the Spartan."}`); `404`; `409`: `"Spartan with this ID number can not be deleted/already deleted."`; `500`                    |
| `Spartan API` | `GET`    | `/api/v2/spartans/search` | `getAllSpartansBasedOnSearchCriteria` | Query `nameContains` (`string`, opt), `gender` (`string`, opt) | `200`: `ResponseWrapper` (`"Successfully queried all the Spartans."`, `totalElement`, `data: SpartanDTO[]`); `400`; `500`                                                                                    |
| `Hello API`   | `GET`    | `/api/v2/hello`           | `home`                                | None                                                           | `200` (`text/plain;charset=UTF-8`): `"Hello World!"`; `500`: `ExceptionWrapper`                                                                                                                              |

### 4.2 Data Schemas & Validation Rules

| Schema                    | Field                                                                            | Type              | Required     | Constraints & Error Message                                                                                 |
| ------------------------- | -------------------------------------------------------------------------------- | ----------------- | ------------ | ----------------------------------------------------------------------------------------------------------- |
| `SpartanDTO`              | `id`                                                                             | `integer (int64)` | Read-only    | Auto-generated; omit on `POST`                                                                              |
| `SpartanDTO`              | `name`                                                                           | `string`          | Yes          | Required / non-blank → `"The name is required."`                                                            |
| `SpartanDTO`              | `gender`                                                                         | `string`          | Yes          | `"Male"` or `"Female"` → `"The gender is required, and can only have 'Male' or 'Female' values."`           |
| `SpartanDTO`              | `phone`                                                                          | **`string`**      | Yes          | Regex `^\d{10,13}$` → `"The phone number should be 10 to 13 characters long, and can only include digits."` |
| `SpartanPartialUpdateDTO` | `name`, `gender`, `phone`                                                        | Same types        | All optional | Same constraints apply whenever a field is provided                                                         |
| `ResponseWrapper`         | `message`, `totalElement?`, `data?`                                              | Wrapper           | —            | Null properties are omitted from JSON                                                                       |
| `ExceptionWrapper`        | `message`, `httpStatus`, `localDateTime`, `errorCount?`, `validationExceptions?` | Wrapper           | —            | `validationExceptions[]` items: `{ errorField, rejectedValue?, reason }`                                    |

### 4.3 Verified Live `GET` Responses

1. **`GET /api/v2/spartans`** → `200 OK`, `Content-Type: application/json`:
   ```json
   {
     "message": "Successfully retrieved all the Spartans.",
     "totalElement": 1449,
     "data": [
       { "id": 1191, "name": "Ram891 Updated", "gender": "Male", "phone": "9496077154" },
       { "id": 1194, "name": "Leonidas", "gender": "Male", "phone": "1234567890" }
     ]
   }
   ```
2. **`GET /api/v2/spartans/1194`** → `200 OK`, `Content-Type: application/json`:
   ```json
   {
     "message": "Successfully retrieved the Spartan.",
     "totalElement": 1,
     "data": { "id": 1194, "name": "Leonidas", "gender": "Male", "phone": "1234567890" }
   }
   ```
3. **`GET /api/v2/spartans/999999`** → `404 Not Found`, `Content-Type: application/json`:
   ```json
   {
     "message": "Spartan with the given ID number could not be found.",
     "httpStatus": "NOT_FOUND",
     "localDateTime": "2026-11-29T18:13:54.809754767"
   }
   ```
4. **`GET /api/v2/spartans/search?nameContains=Leon&gender=Female`** → `200 OK`, `Content-Type: application/json`:
   - Returns `totalElement: 3` and matching array in `data` (exact count matches UI client-side filter).
   - `gender` query parameter is **case-insensitive** (`gender=MALE` succeeded with `13` results).
   - **Unsorted:** Search results are **not** ordered by `id` ascending (unlike `GET /api/v2/spartans` and the UI table).
   - Zero matches return `200 OK`: `{"message": "Successfully queried all the Spartans.", "totalElement": 0, "data": []}`.
5. **`GET /api/v2/spartans/search?nameContains=%20%20%20&gender=Invalid`** → `400 Bad Request`, `Content-Type: application/json`:
   ```json
   {
     "message": "Invalid Input(s)",
     "httpStatus": "BAD_REQUEST",
     "localDateTime": "2026-11-29T18:16:38.682439946",
     "errorCount": 2,
     "validationExceptions": [
       {
         "errorField": "name",
         "reason": "The 'name contains' can not include only spaces, if provided."
       },
       {
         "errorField": "gender",
         "reason": "The gender can only have 'Male' or 'Female' values, if provided."
       }
     ]
   }
   ```
6. **`GET /api/v2/hello`** → `200 OK`, `Content-Type: text/plain;charset=UTF-8`, body: `Hello World!`

---

## 5. Critical Discrepancies & Automation Gotchas

### 5.1 OpenAPI Spec vs. Actual Live API

1. **`ResponseWrapper.data` Shape:** OpenAPI models list/search responses using `SpartanDTOList` (`{ "spartanList": [...] }`), but the **live API returns a direct JSON array `[...]`** inside `data`. Model `data` as `SpartanDTO[]`, not `SpartanDTOList`.
2. **`ExceptionWrapper.httpStatus` Format:** OpenAPI enum lists `"404 NOT_FOUND"`, `"400 BAD_REQUEST"`, etc., but the **live API returns only the enum name** (`"NOT_FOUND"`, `"BAD_REQUEST"`).
3. **Search Validation `errorField`:** Passing invalid `nameContains` returns `errorField: "name"` (not `"nameContains"`).
4. **Invalid Gender Enum on `POST /api/v2/spartans`:** Omitting `gender` triggers Bean Validation (`400 BAD_REQUEST`), whereas passing an unrecognized string (e.g., `"Unknown"`) fails Jackson enum deserialization before validation and returns **`500 INTERNAL_SERVER_ERROR`** (`"Action failed: An error occurred!"`).
5. **List Page Name Input ARIA Override:** On `/web/v2/spartans`, `#name` defines `aria-label="name contains"`, which overrides `<label for="name">Name:</label>` in the accessibility tree — use `getByRole('textbox', { name: 'name contains' })` rather than `getByLabel('Name:')`.

### 5.2 UI vs. API Contract Differences

| Area                    | Web UI (`/web/v2/*`)                                                                                            | REST API (`/api/v2/*`)                                                            |
| ----------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| **Gender casing**       | Table, View, Add, Edit use **`MALE` / `FEMALE`**; List search `<select id="gender">` uses **`Male` / `Female`** | Responses return **`Male` / `Female`**; search `gender` param is case-insensitive |
| **Gender selector ID**  | `#gender` on List & View; **`#genderSelect`** on Add & Edit                                                     | JSON property: `gender`                                                           |
| **Phone data type**     | String (`10–13` digits, leading zeros kept)                                                                     | **String** (`^\d{10,13}$`), NOT integer                                           |
| **Phone label**         | `Phone` on Add; `Phone Number:` on View & Edit                                                                  | JSON property: `phone`                                                            |
| **Add Gender default**  | Browser auto-selects **`MALE`** (`Select` option is disabled without `selected`)                                | Required — omitting returns `400`                                                 |
| **Search behavior**     | Pure client-side DOM `display: none`; preserves ID sort; no validation error on spaces                          | Server-side query; unsorted by ID; `400` on blank spaces or invalid gender        |
| **Delete behavior**     | Immediate HTTP `GET` link, zero confirmation modal                                                              | `DELETE /api/v2/spartans/{id}` returning **`200 OK`** (not `204`)                 |
| **Validation response** | `HTTP 200` with `div.invalid-feedback ul li` (no `is-invalid` input class)                                      | `HTTP 400` with `ExceptionWrapper.validationExceptions`                           |
| **Not Found (`404`)**   | Raw `application/xhtml+xml` `<ExceptionWrapper>`                                                                | JSON `ExceptionWrapper`                                                           |

---

## 6. Framework Engineering Recommendations & Open Items

### 6.1 Test Data Isolation & Reliability Strategy

- **Never mutate or depend on pre-existing records** (`1449+` shared rows on a public Render instance).
- **Never assert hardcoded total counts** — always assert deltas or membership of uniquely tagged synthetic test records (e.g., `AutoTest_<runId>_<suffix>`).
- **API-Driven Fixtures & Guaranteed Cleanup:** Create test Spartans via `POST /api/v2/spartans` (or track IDs created via UI) and unconditionally delete them in `afterEach`/`finally` teardown via `DELETE /api/v2/spartans/{id}`.
- **Render Cold-Start Resilience:** Include a global setup / pre-flight warm-up hitting `GET /api/v2/hello` with retry/timeout handling so free-tier spin-ups don't cause false first-test timeouts.

### 6.2 Recommended E2E Test Matrix

- **UI Functional & E2E:** Home navigation, Web Data table rendering, client-side Search (name, gender, combined, empty result, clear/reset), Add Spartan (happy path + server-side validation messages), View Spartan (readonly input values), Edit Spartan (happy path + Cancel + validation), Delete Spartan (immediate deletion + disappearance from list), and 404 XML handling.
- **API Functional & Contract:** `GET /hello`, `GET /spartans`, `POST /spartans` (201 + 400 boundary tests: empty/blank name, invalid gender, 9-digit/14-digit/non-numeric phone, leading-zero phone), `GET /spartans/{id}` (200 + 404), `PUT /spartans/{id}` (200 + 400 + 404), `PATCH /spartans/{id}` (single-field updates + 400 + 404), `DELETE /spartans/{id}` (200 + repeat delete 404/409), `GET /spartans/search` (name, gender case-insensitivity, combined, empty, 400 invalid params), and JSON schema validation.
- **Hybrid UI ↔ API E2E:**
  - Create via API → verify visible/searchable in UI → View & Edit in UI → verify updated values via API → Delete via UI → verify `404` via API.
  - Create via UI → extract ID → verify via `GET /api/v2/spartans/{id}` → `PATCH` via API → verify updated values in UI → Delete via API → verify removed from UI.

### 6.3 Items to Verify During First Isolated CRUD Run

Because observation was strictly read-only, confirm these on the first synthetic self-cleaning smoke test:

1. Exact HTTP redirect target (`302` location) after valid UI `POST /web/v2/spartans/add`, `POST /web/v2/spartans/update/{id}`, and `GET /web/v2/spartans/delete/{id}`.
2. Exact live JSON responses for `POST` (`201`), `PUT` (`200`), `PATCH` (`200`), and `DELETE` (`200`), plus whether `POST`/`PUT`/`PATCH` accept case-insensitive `gender` or strictly require `"Male"`/`"Female"`, and what happens on duplicate `DELETE` (`404` vs `409`).

### 6.4 User Decisions Needed Before Scaffolding

- Preferred language & test stack (e.g., Playwright + TypeScript, Java + Selenium/Playwright + RestAssured + JUnit/Cucumber, Python + Playwright + Pytest).
- Reporting & structure preferences (Allure / HTML report, POM + API client layering, BDD vs. code-first, parallel execution, GitHub Actions CI).
