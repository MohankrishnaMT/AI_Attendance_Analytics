# Functional Requirements Document (FRD)
## MouriTech — AI Attendance & Performance Analytics

| Attribute | Details |
| --- | --- |
| **Project Name** | MouriTech — AI Attendance & Performance Analytics |
| **Document ID** | `MT-AIAA-FRD-001` |
| **Version** | `1.1` |
| **Status** | Active / Verified against codebase |
| **Platform** | Web Application (FastAPI + SQLAlchemy + Vanilla JS / Vite) |
| **Local AI Runtime** | Ollama (`qwen2.5:3b`) |
| **Database** | SQLite (`backend/attendance.db` local) · PostgreSQL (Docker Compose) |

---

## 1. Document Purpose & Audience
This Functional Requirements Document translates the business goals in the BRD (`BRD/BRD_AI_Attendance_and_Performance_Analytics.md`) into concrete, testable functional requirements implemented in the **MouriTech — AI Attendance & Performance Analytics** application.

**Intended Audience:** HR stakeholders, Product Owners, Developers, QA Engineers, and System Administrators.

---

## 2. Current Environment Snapshot (Live Local Database)
| Entity | Table | Current Records | Notes |
| --- | --- | :---: | --- |
| Departments | `departments` | 4 | Unique names |
| Employees | `employees` | 56 | Active seeded workforce |
| Attendance Logs | `attendance` | 616 | `Present`, `Absent`, `Late`, `Half day`, `Leave` |
| Leave Requests | `leaves` | 25 | `Pending`, `Approved`, `Rejected` |
| Performance Records | `performance_records` | 55 | Human-entered `0–100` metrics |
| Users | `users` | 1 | Seeded Admin: `Mohan Krishna` (`admin@demo.com`) |
| Audit Logs | `audit_logs` | 21 | Create, update, import, review, export events |
| AI Chat Sessions | `ai_chat_sessions` | 3 | User-scoped saved conversations |
| AI Chat Messages | `ai_chat_messages` | 14 | Turns with optional `sources` & `follow_ups` |

---

## 3. Roles & Permission Matrix
| Module / Action | Admin | HR | Manager | Backend Guard |
| --- | :---: | :---: | :---: | --- |
| Health check (`GET /health`) | Public | Public | Public | None |
| Login (`POST /api/auth/login`) | Public | Public | Public | Credential check |
| Profile / Change Password | Yes | Yes | Yes | Any authenticated user |
| Dashboard & Insights | Yes | Yes | Yes | Any authenticated user |
| Reports Export (`CSV` / `XLSX` / `PDF`) | Yes | Yes | Yes | Any authenticated user |
| AI HR Assistant & Own Saved Chats | Yes | Yes | Yes | User-scoped sessions |
| Employees (Read / Summary) | Yes | Yes | Yes | Any authenticated user |
| Employees (Create / Edit / Deactivate) | Yes | Yes | No | `Admin`, `HR` |
| Departments (Read) | Yes | Yes | Yes | Any authenticated user |
| Departments (Create / Delete empty) | Yes | Yes | No | `Admin`, `HR` |
| Attendance (Read / Create / Correct / Bulk) | Yes | Yes | Yes | `Admin`, `HR`, `Manager` |
| Attendance Import (`CSV` / `XLSX`) | Yes | Yes | No | `Admin`, `HR` |
| Leaves (Read / Submit / Review / Balance) | Yes | Yes | Yes | `Admin`, `HR`, `Manager` |
| Performance (Read / Create / Update) | Yes | Yes | Yes | `Admin`, `HR`, `Manager` |
| Users Management | Yes | No | No | `Admin` only |
| Audit Logs | Yes | No | No | `Admin` only |

---

## 4. Detailed Functional Requirements

### 4.1 Authentication & Session Management (`FR-AUTH`)
| ID | Requirement | Endpoint / UI | Acceptance Criteria |
| --- | --- | --- | --- |
| `FR-AUTH-01` | Users authenticate using email (`username`) and password. | `POST /api/auth/login` | Valid credentials return `access_token` (JWT, 8h expiry) and `user` object; invalid return `401`. |
| `FR-AUTH-02` | Passwords are stored using PBKDF2 hashing (never plaintext). | `backend/app/main.py` | Only `password_hash` is persisted in `users`. |
| `FR-AUTH-03` | App validates stored token on startup via `/auth/me`. | `GET /api/auth/me` | Expired/invalid token clears `localStorage` and navigates to `/login`. |
| `FR-AUTH-04` | Authenticated users can change their own password. | `POST /api/auth/change-password` | Validates current password, updates hash, records `change_password` audit entry. |
| `FR-AUTH-05` | Full page refresh while logged in redirects to Dashboard (`/`). | `init()` in `frontend/src/main.js` | Refreshing `/attendance` (or any page) resets URL to `/` and loads Dashboard; sidebar clicks navigate normally. |
| `FR-AUTH-06` | Sidebar footer provides a user dropup menu. | Sidebar user card | Opens upward menu with **Profile**, **Change password**, and **Sign out**. |

### 4.2 Dashboard (`FR-DASH`)
| ID | Requirement | Endpoint / UI | Acceptance Criteria |
| --- | --- | --- | --- |
| `FR-DASH-01` | Display KPI cards: Active Employees, Attendance Rate, Present/Late/Half day counts, Pending Leaves. | `GET /api/dashboard` | All values match filtered SQL aggregates. |
| `FR-DASH-02` | Filter by Date Range, quick presets (`7d`, `14d`, `30d`, `This month`), Department, and Reset. | Dashboard pill toolbar | Updating any filter immediately refreshes KPIs, trend chart, and department breakdown. |
| `FR-DASH-03` | Explicit attendance rate definition shown on UI. | Dashboard & Insights | `Rate = (Present + Late + Half day) / All Recorded Attendance Entries × 100`. |
| `FR-DASH-04` | Missing rows are never inferred as absences. | SQL query logic | Only persisted `attendance` rows enter numerator/denominator. |
| `FR-DASH-05` | Daily Trend visualization and Department Breakdown progress bars. | Dashboard overview grid | Hovering/viewing shows exact per-day and per-department figures. |

### 4.3 Employees (`FR-EMP`)
| ID | Requirement | Endpoint / UI | Acceptance Criteria |
| --- | --- | --- | --- |
| `FR-EMP-01` | List employees with search (name, email, employee code), Department filter, and Active/Inactive filter. | `GET /api/employees` | Debounced search (200ms) updates table immediately. |
| `FR-EMP-02` | Admin/HR can create and edit employee records. | `POST /api/employees`, `PUT /api/employees/{id}` | Duplicate `employee_code` or `email` returns `409 Conflict`. |
| `FR-EMP-03` | Soft deactivation preserves attendance, leave, and performance history. | `DELETE /api/employees/{id}` | Sets `is_active = false`; employee can be reactivated via Edit. |
| `FR-EMP-04` | Employee summary popup shows attendance rate and recent attendance entries. | `GET /api/employees/{id}/summary` | Clicking a row/view button opens modal with real DB summary. |

### 4.4 Departments (`FR-DEPT`)
| ID | Requirement | Endpoint / UI | Acceptance Criteria |
| --- | --- | --- | --- |
| `FR-DEPT-01` | List departments with description and employee count. | `GET /api/departments` | Accurate count computed via SQL join/aggregate. |
| `FR-DEPT-02` | Admin/HR can create departments (unique name). | `POST /api/departments` | Duplicate name returns `409 Conflict`. |
| `FR-DEPT-03` | Guard deletion of non-empty departments. | `DELETE /api/departments/{id}` | Returns `409 Conflict` if employees are assigned. |

### 4.5 Attendance (`FR-ATT`)
| ID | Requirement | Endpoint / UI | Acceptance Criteria |
| --- | --- | --- | --- |
| `FR-ATT-01` | Enforce valid statuses: `Present`, `Absent`, `Late`, `Half day`, `Leave`. | `POST /api/attendance` | Invalid status returns `400 Bad Request`. |
| `FR-ATT-02` | Upsert/correct duplicate `(employee_id, attendance_date)` entries. | `POST /api/attendance` | Unique constraint `uq_attendance_employee_date` prevents duplicates and updates existing row (`correct` audit log). |
| `FR-ATT-03` | Bulk mark attendance for active employees missing an entry on a date. | `POST /api/attendance/bulk` | Existing rows for that date are preserved untouched; optional department filter supported. |
| `FR-ATT-04` | Download CSV import template. | `GET /api/attendance/template` | Columns: `employee_code,attendance_date,status,check_in`. |
| `FR-ATT-05` | Bulk import `.csv`, `.xlsx`, `.xlsm` with row-level validation. | `POST /api/attendance/import` | Valid rows save; invalid rows are returned with exact row numbers and error reasons. |
| `FR-ATT-06` | Filter by searchable Employee combobox, Date Range, and Department. | Attendance pill toolbar | Instant reload with Reset button. |

### 4.6 Leaves (`FR-LEAVE`)
| ID | Requirement | Endpoint / UI | Acceptance Criteria |
| --- | --- | --- | --- |
| `FR-LEAVE-01` | List leave requests filtered by searchable Employee combobox and Status (`Pending`, `Approved`, `Rejected`). | `GET /api/leaves` | Displays start/end date, leave type, reason, and status pill. |
| `FR-LEAVE-02` | Create and review leave requests via API. | `POST /api/leaves`, `PATCH /api/leaves/{id}` | Approving/rejecting logs a `review` audit event. |
| `FR-LEAVE-03` | Employee Leave Balance popup showing total, used, and remaining quotas. | `GET /api/leaves/balance/{employee_id}` | Appears when an employee is selected; uses env quotas (`Annual=12`, `Sick=6`, `Personal=6`). |
| `FR-LEAVE-04` | Admin portal hides the `+ Add leave` button. | Leaves page UI | Admins review requests instead of applying from the admin portal. |

### 4.7 Performance (`FR-PERF`)
| ID | Requirement | Endpoint / UI | Acceptance Criteria |
| --- | --- | --- | --- |
| `FR-PERF-01` | Record human-entered `0–100` numeric metrics per `(employee_id, review_period, metric_name)`. | `POST /api/performance` | Enforces `uq_performance_metric` unique constraint; no automated scoring or ranking. |
| `FR-PERF-02` | Update existing performance records. | `PUT /api/performance/{id}` | Updates `metric_value`, `reviewer`, and `notes`; logs audit event. |
| `FR-PERF-03` | Filter by searchable Employee combobox and Review Period (`YYYY-MM`). | Performance pill toolbar | Debounced period input updates table. |

### 4.8 Reports & Exports (`FR-REP`)
| ID | Requirement | Endpoint / UI | Acceptance Criteria |
| --- | --- | --- | --- |
| `FR-REP-01` | Provide three report cards: **Attendance**, **Employees**, **Performance**. | Reports page | Consistent aligned 3-column `.report-grid`. |
| `FR-REP-02` | `Extract ▾` dropdown per card with **CSV**, **XLSX**, and **PDF** download options. | `GET /api/reports/export` | Passes `type`, `format`, `start`, `end`, `department_id`; logs `export` audit event. |

### 4.9 Insights (`FR-INS`)
| ID | Requirement | Endpoint / UI | Acceptance Criteria |
| --- | --- | --- | --- |
| `FR-INS-01` | Plain-language summary of validated arithmetic aggregates for selected period/department. | `GET /api/insights` | Zero automated anomaly labeling, ranking, or employment recommendations. |

### 4.10 AI HR Assistant (`FR-AI`)
| ID | Requirement | Endpoint / UI | Acceptance Criteria |
| --- | --- | --- | --- |
| `FR-AI-01` | Check local Ollama status and configured model (`qwen2.5:3b`). | `GET /api/ai/status` | Shows online/offline state clearly in header without crashing. |
| `FR-AI-02` | Answer HR & company questions using predefined read-only SQLAlchemy aggregates. | `POST /api/ai/chat` | Python/SQL computes numbers; LLM explains them. No arbitrary SQL or PII leaks. |
| `FR-AI-03` | Persist every chat session and message in the database, scoped to `current_user.id`. | `GET /api/ai/chats`, `GET /api/ai/chats/{id}` | Users can only view, rename, or delete their own sessions. |
| `FR-AI-04` | Rename chat title & description, or permanently delete saved chat. | `PATCH /api/ai/chats/{id}`, `DELETE /api/ai/chats/{id}` | Deleting removes session + cascaded messages from DB. |
| `FR-AI-05` | Full-screen toggle inside AI HR Assistant page. | `#ai-expand-btn` | Expands chat workspace across the viewport. |
| `FR-AI-06` | Draggable floating AI button with quick-ask popup. | Bottom-right `.ai-fab` | Persists dragged position across SPA navigation; resets to standard bottom-right on full refresh. Sending a message opens AI HR Assistant. |
| `FR-AI-07` | Admin-only data boundary. | `ai_data_service.py` | Audit log counts are only included in AI context when `user.role == 'Admin'`. |

### 4.11 Users & Audit Logs (`FR-ADMIN`)
| ID | Requirement | Endpoint / UI | Acceptance Criteria |
| --- | --- | --- | --- |
| `FR-ADMIN-01` | Admin-only user creation and role/active updates. | `GET/POST /api/users`, `PATCH /api/users/{id}` | Non-Admin receives `403 Forbidden`; username disabled during edit. |
| `FR-ADMIN-02` | Admin-only audit log viewing with action filter. | `GET /api/audit` | Supports filtering by `create`, `bulk_create`, `update`, `correct`, `deactivate`, `delete`, `import`, `review`, `export`, `change_password`. |

---

## 5. Non-Functional Requirements
- **Performance:** Table pagination (`PAGE_SIZE = 15`), sticky table headers (`max-height: calc(100vh - 295px)`), N+1-free SQLAlchemy queries, Ollama `keep_alive: "10m"`.
- **Security:** PBKDF2 hashing, expiring JWTs (8h), production `JWT_SECRET` guard, SQLite `PRAGMA foreign_keys=ON`, read-only AI context.
- **Usability:** Light & Dark theme support (`localStorage`), collapsible 64px sidebar rail, rounded pill filters with uppercase labels, responsive breakpoints (`1050px`, `680px`).
- **Reliability:** Verified by 12 automated `unittest` tests using an isolated temporary SQLite database.

---

## 6. Out of Scope / Guardrails
- Automated employee scoring, ranking, or firing/promotion recommendations.
- External paid LLM APIs (OpenAI/Anthropic/etc.) — local Ollama only.
- Arbitrary SQL generation/execution by the LLM.
