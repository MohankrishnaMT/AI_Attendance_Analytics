# Functional Requirements Document (FRD) Template
## MouriTech — AI Attendance & Performance Analytics

> **How to use this template:** Copy this file into `FRD/` when proposing or documenting any new module, workflow, or enhancement in **MouriTech — AI Attendance & Performance Analytics**. Replace every bracketed placeholder (`[...]`) with feature-specific details, and remove guidance notes once finalized.

---

## Document Control

| Attribute | Value |
| --- | --- |
| **Document ID** | `MT-AIAA-FRD-[###]` |
| **Feature / Module Name** | `[Feature Name]` |
| **Related BRD Reference** | `BRD/BRD_AI_Attendance_and_Performance_Analytics.md` — `[Section #]` |
| **Related TDD Reference** | `Technical Design/TDD_[Feature].md` |
| **Product / HR Owner** | `[Name, Role]` |
| **Author** | `[Name, Role]` |
| **Reviewers** | `[Admin / HR Lead / Tech Lead / QA Lead]` |
| **Created Date** | `[YYYY-MM-DD]` |
| **Target Release / Version** | `[v1.2 / YYYY-MM-DD]` |
| **Status** | `[Draft / In Review / Approved / Implemented]` |

### Revision History
| Version | Date | Author | Summary of Changes |
| --- | --- | --- | --- |
| `0.1` | `[YYYY-MM-DD]` | `[Author]` | Initial draft created from template |
| `1.0` | `[YYYY-MM-DD]` | `[Author]` | Finalized after HR and Engineering review |

---

## 1. Executive Summary & Business Objective
- **Problem Statement:** `[What manual pain point, gap, or visibility issue does this solve?]`
- **Proposed Solution:** `[2–3 sentence summary of the user-facing capability.]`
- **Expected Outcome / Success Metric:** `[e.g., Reduce manual attendance reconciliation time by 40%, zero duplicate leave records, 100% export auditability.]`
- **Target Users:** `[Admin / HR / Manager]`

---

## 2. Scope Definition

### 2.1 In Scope
- `[Capability 1 — e.g., New filter pill on Attendance page]`
- `[Capability 2 — e.g., New FastAPI endpoint returning validated aggregates]`
- `[Capability 3 — e.g., CSV/XLSX/PDF export column addition]`
- `[Capability 4 — e.g., Audit log tracking for every state-changing action]`

### 2.2 Out of Scope & Mandatory Project Guardrails
All enhancements **must** respect these non-negotiable rules of the MouriTech platform:
- **No automated employee scoring, ranking, or anomaly labeling.**
- **No automated hiring, promotion, warning, or termination recommendations.**
- **No paid external LLM APIs** — AI features must run locally via Ollama (`qwen2.5:3b` or env-configured model).
- **No unrestricted SQL execution** by the AI assistant — only predefined, read-only SQLAlchemy aggregate queries.
- **No breaking changes** to existing modules: `Dashboard`, `Employees`, `Departments`, `Attendance`, `Leaves`, `Performance`, `Reports`, `Insights`, `AI HR Assistant`, `Users`, `Audit`.
- **Preserve core stack:** Vanilla JS (ES Modules) + CSS + Vite frontend, FastAPI + SQLAlchemy backend.
- `[Feature-specific exclusion 1]`
- `[Feature-specific exclusion 2]`

---

## 3. Stakeholders & Role-Based Access Matrix

> Reference existing roles: `Admin` (seeded: `Mohan Krishna`), `HR`, and `Manager`. Server-side FastAPI checks are mandatory; UI hiding alone is never sufficient.

| Module / Action | Admin | HR | Manager | Unauthenticated | Audit Logged? |
| --- | :---: | :---: | :---: | :---: | :---: |
| View `[Feature]` list / summary | `[Yes/No]` | `[Yes/No]` | `[Yes/No]` | No (`401`) | No |
| View `[Feature]` detail popup | `[Yes/No]` | `[Yes/No]` | `[Yes/No]` | No (`401`) | No |
| Create `[Entity]` | `[Yes/No]` | `[Yes/No]` | `[Yes/No]` | No (`401`) | Yes (`create`) |
| Edit / Correct `[Entity]` | `[Yes/No]` | `[Yes/No]` | `[Yes/No]` | No (`401`) | Yes (`update` / `correct`) |
| Bulk action (if applicable) | `[Yes/No]` | `[Yes/No]` | `[Yes/No]` | No (`401`) | Yes (`bulk_create`) |
| Import (`CSV` / `XLSX`) | `[Yes/No]` | `[Yes/No]` | `[Yes/No]` | No (`401`) | Yes (`import`) |
| Approve / Reject workflow | `[Yes/No]` | `[Yes/No]` | `[Yes/No]` | No (`401`) | Yes (`review`) |
| Soft-deactivate / Delete | `[Yes/No]` | `[Yes/No]` | `[Yes/No]` | No (`401`) | Yes (`deactivate` / `delete`) |
| Export (`CSV` / `XLSX` / `PDF`) | `[Yes/No]` | `[Yes/No]` | `[Yes/No]` | No (`401`) | Yes (`export`) |
| Expose summary to AI HR Assistant | `[Yes/No]` | `[Yes/No]` | `[Yes/No]` | No (`401`) | No |

---

## 4. Assumptions, Dependencies & Constraints
- **Assumptions:**
  - Users already have valid JWT accounts created by an `Admin`.
  - Existing employee records use soft deactivation (`is_active = false`) so history is preserved.
  - Leave quotas default to `LEAVE_QUOTA_ANNUAL=12`, `LEAVE_QUOTA_SICK=6`, `LEAVE_QUOTA_PERSONAL=6` unless overridden by env vars.
  - `[Add feature-specific assumption]`
- **Dependencies:**
  - Backend: FastAPI (`backend/app/main.py` or `backend/app/routes/`), SQLAlchemy (`backend/app/models.py`).
  - Frontend: Vanilla JS SPA (`frontend/src/main.js`), stylesheets (`frontend/src/styles/`).
  - Local DB: SQLite (`backend/attendance.db`) with `PRAGMA foreign_keys=ON`; Production/Docker: PostgreSQL.
  - Local AI (if applicable): Ollama reachable at `OLLAMA_BASE_URL` (default `http://127.0.0.1:11434`).
- **Constraints:**
  - Attendance rate formula remains strictly: `((Present + Late + Half day) / Total Recorded Attendance Entries) × 100`.
  - Missing attendance dates are never inferred as absences.
  - Full page refresh while logged in redirects to `/` (**Dashboard**).

---

## 5. Detailed Functional Requirements

| Req ID | Module | Requirement Description | Priority | Role(s) | Acceptance Criteria (Given / When / Then) |
| --- | --- | --- | :---: | --- | --- |
| `FR-001` | `[Module]` | `[Clear requirement statement]` | High | `[Admin, HR]` | **Given** `[precondition]`, **When** `[action]`, **Then** `[observable outcome]`. |
| `FR-002` | `[Module]` | `[Clear requirement statement]` | High | `[All]` | **Given** `[precondition]`, **When** `[action]`, **Then** `[observable outcome]`. |
| `FR-003` | `[Module]` | `[Filter / search requirement]` | Medium | `[All]` | **Given** `[dataset exists]`, **When** user selects filter pill or types in search, **Then** table updates within 200ms debounce and Reset restores defaults. |
| `FR-004` | `[Module]` | `[Export / report requirement]` | Medium | `[All]` | **Given** active filters, **When** user chooses `CSV` / `XLSX` / `PDF` in `Extract ▾`, **Then** filtered file downloads and an `export` audit log entry is recorded. |
| `FR-005` | `[Module]` | `[Error / duplicate guard]` | High | `[All]` | **Given** duplicate key or invalid input, **When** request is submitted, **Then** API returns `400`/`409` and UI shows `.error-banner` without losing form input. |
| `FR-006` | `AI` | `[Optional AI context exposure]` | Low | `[Admin/HR/Mgr]` | **Given** user asks AI HR Assistant, **When** context is built, **Then** only predefined read-only aggregates are returned (no raw PII). |

### Example Filled Row (Reference from Existing Attendance Module)
| `FR-EX1` | `Attendance` | Duplicate `(employee_id, attendance_date)` entries must update the existing record rather than creating duplicates. | High | `Admin, HR, Manager` | **Given** employee `E001` already has an entry on `2026-12-25`, **When** user posts status `Late` for `E001` on `2026-12-25`, **Then** the existing row updates to `Late`, count stays unchanged, and an audit log with action `correct` is created. |

---

## 6. User Journeys & Detailed Flows

### 6.1 Primary Flow — `[Create / View / Update Flow Name]`
1. **Entry point:** Authenticated user clicks `[Sidebar Nav Item]` (navigates via SPA `navigate('/[slug]')`).
2. **Initial load:** Frontend fetches `[GET /api/...]` with `Authorization: Bearer <token>` and renders the pill filter bar + sticky table (`15` rows/page).
3. **User action:** User clicks `[Primary Button — e.g., + Add ...]` or selects a row.
4. **Input & client validation:** Modal dialog (`.modal-backdrop > .modal-card`) opens; required inputs are validated before submission.
5. **API submission:** Frontend sends `[POST / PUT / PATCH /api/...]` via native `fetch()`.
6. **Backend processing:** FastAPI validates JWT + role, enforces business/uniqueness rules, writes to DB, and records an `AuditLog` row.
7. **Confirmation:** Modal closes, table refreshes via `reloadResourceRows()`, and toast displays confirmation.

### 6.2 Alternate Flows
- **Empty State:** When no records match filters, show centered `.empty` message with option to click **Reset**.
- **Duplicate Conflict (`409`):** Display inline error inside the modal (`.error-banner`) and keep user-entered values.
- **Forbidden (`403`):** Hide write buttons in UI and return `403 Forbidden` if called directly via API.
- **Expired Session (`401`):** Clear `localStorage` (`attendance_token`, `attendance_user`) and redirect to `/login`.
- **Full Browser Refresh:** When logged in, reloading the page resets URL to `/` and renders **Dashboard**.

---

## 7. Data Dictionary & Validation Rules

| Field Name | UI Label | Input Type | Required? | Format / Allowed Values | Max Length / Range | Backend Error on Invalid |
| --- | --- | --- | :---: | --- | --- | --- |
| `[employee_id]` | Employee | Searchable combobox | Yes | Existing active employee ID | Integer FK | `404 Not Found` |
| `[date_field]` | Date | Date input | Yes | `YYYY-MM-DD` | Valid calendar date | `400 Bad Request` |
| `[status]` | Status | Select pill | Yes | `[Enum values]` | e.g. `20 chars` | `400 Bad Request` |
| `[numeric_val]` | Value | Number input | `[Yes/No]` | Float / Integer | e.g. `0 – 100` | `400 Bad Request` |
| `[notes]` | Notes / Remarks | Text | No | Plain text (escaped via `esc()`) | e.g. `300 chars` | `400 Bad Request` |

---

## 8. UI / UX Requirements
- **Brand consistency:** Use MouriTech color palette (`#176f65` primary teal, `#112a2b` deep teal sidebar), `Manrope` headings, `DM Sans` body text.
- **Themes:** Must look clean in both **Light Mode** (`#f7f8f6` canvas) and **Dark Mode** (`:root[data-theme="dark"]`).
- **Filter controls:** Rounded pill containers (`.dash-toolbar.page-toolbar`, `.filter-field`, `.filter-label` uppercase) with **Reset** button.
- **Tables:** Sticky `<thead>` inside `.table-wrap`, sortable headers (`data-sort`), pagination (`PAGE_SIZE = 15`).
- **Accessibility:** Semantic `aria-label`, `role="dialog"`, keyboard `Escape` to close modals, `type="button"` on non-submit buttons, no blinking caret on non-editable clicks.
- **Responsiveness:** Verified at Desktop (`> 1050px`), Tablet (`≤ 1050px`), and Mobile (`≤ 680px`).
- **XSS safety:** Every dynamic DB/user string must pass through `esc()` before rendering.
- **UI Reference:** Cross-check `UI Design Templates/UI_Design_System_Template.md`, `UI_Component_Template.md`, and `UI_Page_Layout_Template.md`.

---

## 9. Reporting, Audit Trail & AI Integration Checklist
- **Reports Export (`GET /api/reports/export`):**
  - Should this feature add a new report card or columns to `Attendance`, `Employees`, or `Performance`? `[Yes / No]`
  - Required formats: `CSV`, `XLSX`, `PDF` via `Extract ▾` dropdown.
- **Audit Events (`audit_logs` table):**
  - Fields populated: `actor`, `action`, `entity`, `entity_id`, `details`, `created_at` (UTC).
  - List exact action strings added: `[e.g., create, update, bulk_create, export]`
- **AI HR Assistant (`backend/app/services/ai_data_service.py`):**
  - Should aggregate stats be visible to AI? `[Yes (read-only aggregate) / Admin-only / No]`
  - Suggested user prompt(s) to test with `qwen2.5:3b`: `"[Example question]"`

---

## 10. Non-Functional Requirements (NFRs)
| Category | Requirement | Target / Standard |
| --- | --- | --- |
| **Performance** | API response time (non-AI) | `< 300ms` on local dataset (`56` employees, `616+` attendance logs) |
| **Performance** | AI response time (local Ollama CPU) | Within `OLLAMA_TIMEOUT_SECONDS=120` with `keep_alive: "10m"` |
| **Security** | Authentication & Password Storage | JWT Bearer (8h expiry) + PBKDF2 hashing |
| **Security** | Database Integrity | SQLite `PRAGMA foreign_keys=ON` & PostgreSQL FK constraints |
| **Reliability** | Automated Test Coverage | `unittest` cases in `backend/tests/test_api.py` (isolated temp SQLite DB) |
| **Compatibility** | Build & Browser Support | Chrome / Edge latest; `vite build` passes with zero errors |
| **Maintainability** | Code Style | Modular FastAPI routers/schemas/services; clean Vanilla JS |

---

## 11. Acceptance & QA Test Scenarios

| Test ID | Scenario | Type | Expected Result | Status |
| --- | --- | --- | --- | :---: |
| `QA-01` | Happy path create/view/update as `Admin` | Functional | Saved in DB, shown in UI, audited | `[ ]` |
| `QA-02` | Access denied for unauthorized role (e.g., `Manager`) | Security | `403 Forbidden`, write UI hidden | `[ ]` |
| `QA-03` | Unauthenticated API request | Security | `401 Unauthorized` | `[ ]` |
| `QA-04` | Duplicate unique constraint submission | Validation | `409 Conflict` with friendly message | `[ ]` |
| `QA-05` | Invalid/empty input submission | Validation | `400 Bad Request` / inline validation | `[ ]` |
| `QA-06` | Filter + Search + Reset behavior | UI/UX | Accurate filtered rows; Reset restores full view | `[ ]` |
| `QA-07` | Export `CSV` / `XLSX` / `PDF` | Reporting | File downloads cleanly, `export` audit logged | `[ ]` |
| `QA-08` | Light mode, Dark mode & Mobile (`≤ 680px`) | UI/UX | Readable contrast, no overflow/broken layout | `[ ]` |
| `QA-09` | Refresh page while logged in | Navigation | Redirects cleanly to Dashboard (`/`) | `[ ]` |
| `QA-10` | Regression check on existing modules | Regression | All existing tests pass (`12+ OK`) | `[ ]` |

---

## 12. Requirements Traceability Matrix
| Req ID | BRD Ref | API Endpoint | UI View / Component | QA Test ID | TDD Section |
| --- | --- | --- | --- | --- | --- |
| `FR-001` | `[BRD-#]` | `[METHOD /api/...]` | `[Page / Modal]` | `QA-01` | `[TDD-Sec]` |
| `FR-002` | `[BRD-#]` | `[METHOD /api/...]` | `[Page / Table]` | `QA-02` | `[TDD-Sec]` |
| `FR-003` | `[BRD-#]` | `[GET /api/...]` | `[Filter Toolbar]` | `QA-06` | `[TDD-Sec]` |

---

## 13. Open Questions & Decisions Log
| # | Question | Owner | Decision / Resolution | Date |
| --- | --- | --- | --- | --- |
| 1 | `[Open question]` | `[Name]` | `[Pending / Resolved]` | `[YYYY-MM-DD]` |

---

## 14. Sign-Off
| Role | Name | Signature / Approval | Date |
| --- | --- | --- | --- |
| Product / HR Lead | `[Name]` | `[Pending / Approved]` | `[YYYY-MM-DD]` |
| Engineering Lead | `[Name]` | `[Pending / Approved]` | `[YYYY-MM-DD]` |
| QA Reviewer | `[Name]` | `[Pending / Approved]` | `[YYYY-MM-DD]` |
