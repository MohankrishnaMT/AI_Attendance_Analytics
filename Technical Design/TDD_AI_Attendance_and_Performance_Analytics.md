# Technical Design Document (TDD / TTD)
## MouriTech — AI Attendance & Performance Analytics

| Attribute | Details |
| --- | --- |
| **Document ID** | `MT-AIAA-TDD-001` |
| **Version** | `1.1` |
| **Status** | Active / Verified against codebase |
| **Backend Stack** | Python 3.12 · FastAPI · SQLAlchemy · SQLite (local) / PostgreSQL (Docker) |
| **Frontend Stack** | Vanilla JavaScript (ES Modules) · CSS · Vite 6 |
| **Local LLM** | Ollama (`qwen2.5:3b`) via Python stdlib `urllib` |
| **Testing** | Python `unittest` (`backend/tests/test_api.py`, 12 tests) · `vite build` |

---

## 1. High-Level Architecture

```text
┌──────────────────────────────────────────────────────────┐
│  Browser — Vanilla JS SPA (Vite :5173)                   │
│  • Client router (route, navigate, popstate)             │
│  • Native fetch() + Authorization: Bearer <JWT>          │
│  • Light/Dark theme + Collapsible Sidebar + Draggable AI │
└──────────────────────────┬───────────────────────────────┘
                           │ HTTP / JSON / Blob
                           ▼
┌──────────────────────────────────────────────────────────┐
│  FastAPI Backend (:8000)                                 │
│  ├── backend/app/main.py            (Core REST API + RBAC)│
│  ├── backend/app/routes/ai_routes.py (AI Router /api/ai) │
│  ├── backend/app/services/                               │
│  │   ├── ai_data_service.py         (Read-only aggregates)│
│  │   └── ai_service.py              (Ollama HTTP client) │
│  └── backend/app/models.py          (9 SQLAlchemy models)│
└─────────────┬───────────────────────────────┬────────────┘
              │                               │
              ▼                               ▼
┌───────────────────────────┐   ┌──────────────────────────┐
│ SQLite (attendance.db)    │   │ Local Ollama (:11434)    │
│ or PostgreSQL (Compose)   │   │ Model: qwen2.5:3b        │
│ PRAGMA foreign_keys = ON  │   │ keep_alive: 10m          │
└───────────────────────────┘   └──────────────────────────┘
```

---

## 2. Repository Structure

```text
AI_attendance_analytics/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, core API routes, lifespan seed
│   │   ├── database.py          # SQLAlchemy engine, SessionLocal, FK pragma
│   │   ├── models.py            # 9 ORM models
│   │   ├── routes/
│   │   │   ├── __init__.py
│   │   │   └── ai_routes.py     # /api/ai/* endpoints & chat session CRUD
│   │   ├── schemas/
│   │   │   ├── __init__.py
│   │   │   └── ai_schemas.py    # Pydantic v2 models for AI endpoints
│   │   └── services/
│   │       ├── __init__.py
│   │       ├── ai_data_service.py  # Safe predefined aggregate SQL queries
│   │       └── ai_service.py       # Ollama client & follow-up builder
│   ├── migrations/              # Schema bootstrap notes
│   ├── tests/
│   │   └── test_api.py          # 12 isolated unittest integration tests
│   ├── attendance.db            # Local SQLite database
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── public/images/           # mouritech-icon, wordmark, logo, ai-chat-icon, favicon
│   ├── src/
│   │   ├── main.js              # SPA router, state, views, modals & API client
│   │   └── styles/
│   │       ├── global.css       # Base reset, typography, shell, login layout
│   │       ├── app.css          # Theme modes, sticky tables, pill filters, AI UI
│   │       └── reports.css      # Report cards & Extract dropdown styles
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── data/
│   └── attendance-import-template.csv
├── BRD/                         # Business Requirements Document (MD + PDF)
├── FRD/                         # Functional Requirements Document
├── Technical Design/            # This TDD/TTD + Project Guide PDF
├── Templates/                   # Reusable FRD & TDD templates
├── UI Design Templates/         # Design system, component & layout templates
├── .env.example
├── docker-compose.yml
└── README.md
```

---

## 3. Exact Database Schema (`backend/app/models.py`)

Foreign keys are enforced on SQLite via a connect listener executing `PRAGMA foreign_keys=ON`. All timestamps use timezone-aware UTC (`datetime.now(timezone.utc)`).

### 3.1 `departments` (4 rows)
| Column | Type | Constraints |
| --- | --- | --- |
| `id` | `Integer` | `PK` |
| `name` | `String(100)` | `UNIQUE`, `INDEX` |
| `description` | `String(300)` | default `""` |

### 3.2 `employees` (56 rows)
| Column | Type | Constraints |
| --- | --- | --- |
| `id` | `Integer` | `PK` |
| `employee_code` | `String(30)` | `UNIQUE`, `INDEX` |
| `name` | `String(120)` | `INDEX` |
| `email` | `String(200)` | `UNIQUE`, `INDEX` |
| `role` | `String(100)` | default `"Employee"` |
| `department_id` | `Integer` | `FK -> departments.id (ON DELETE SET NULL)`, nullable |
| `hire_date` | `Date` | nullable |
| `is_active` | `Boolean` | default `True` |

### 3.3 `attendance` (616 rows)
- **Unique Constraint:** `uq_attendance_employee_date(employee_id, attendance_date)`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | `Integer` | `PK` |
| `employee_id` | `Integer` | `FK -> employees.id (ON DELETE CASCADE)`, `INDEX` |
| `attendance_date` | `Date` | `INDEX` |
| `status` | `String(20)` | `Present`, `Absent`, `Late`, `Half day`, `Leave` |
| `check_in` | `String(10)` | nullable |
| `remarks` | `String(300)` | default `""` |
| `recorded_by` | `String(200)` | default `"system"` |

### 3.4 `leaves` (25 rows)
| Column | Type | Constraints |
| --- | --- | --- |
| `id` | `Integer` | `PK` |
| `employee_id` | `Integer` | `FK -> employees.id (ON DELETE CASCADE)`, `INDEX` |
| `start_date` | `Date` | required |
| `end_date` | `Date` | required |
| `leave_type` | `String(50)` | default `"Annual"` (`Annual`, `Sick`, `Personal`, `Unpaid`) |
| `reason` | `String(500)` | default `""` |
| `status` | `String(20)` | default `"Pending"` (`Pending`, `Approved`, `Rejected`) |

### 3.5 `performance_records` (55 rows)
- **Unique Constraint:** `uq_performance_metric(employee_id, review_period, metric_name)`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | `Integer` | `PK` |
| `employee_id` | `Integer` | `FK -> employees.id (ON DELETE CASCADE)`, `INDEX` |
| `review_period` | `String(20)` | `INDEX` (e.g. `2026-12`) |
| `metric_name` | `String(100)` | required |
| `metric_value` | `Float` | `0–100` human-entered |
| `reviewer` | `String(200)` | default `""` |
| `notes` | `Text` | default `""` |

### 3.6 `users` (1 row)
| Column | Type | Constraints |
| --- | --- | --- |
| `id` | `Integer` | `PK` |
| `username` | `String(200)` | `UNIQUE`, `INDEX` (email login identifier) |
| `password_hash` | `String(300)` | PBKDF2 hash |
| `name` | `String(120)` | e.g. `Mohan Krishna` |
| `role` | `String(20)` | `Admin`, `HR`, `Manager` (default `"HR"`) |
| `is_active` | `Boolean` | default `True` |

### 3.7 `audit_logs` (21 rows)
| Column | Type | Constraints |
| --- | --- | --- |
| `id` | `Integer` | `PK` |
| `actor` | `String(200)` | User who performed the action |
| `action` | `String(100)` | `create`, `bulk_create`, `update`, `correct`, `deactivate`, `delete`, `import`, `review`, `export`, `change_password` |
| `entity` | `String(100)` | Target entity name |
| `entity_id` | `String(50)` | Target ID |
| `details` | `Text` | default `""` |
| `created_at` | `DateTime` | UTC default |

### 3.8 `ai_chat_sessions` (3 rows) & `ai_chat_messages` (14 rows)
- `ai_chat_sessions`: `id (PK)`, `user_id (FK -> users.id CASCADE, INDEX)`, `title (String 120)`, `description (String 300)`, `created_at`, `updated_at`.
- `ai_chat_messages`: `id (PK)`, `session_id (FK -> ai_chat_sessions.id CASCADE, INDEX)`, `role (String 20)`, `content (Text)`, `model (String 80, nullable)`, `sources (Text JSON)`, `follow_ups (Text JSON)`, `created_at`.

---

## 4. Complete API Endpoint Catalog (37 Routes)

### Core (`backend/app/main.py`)
| Method | Path | Role Access | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | API health probe |
| `POST` | `/api/auth/login` | Public | Issue JWT token (8h) + user object |
| `GET` | `/api/auth/me` | Authenticated | Return current user |
| `POST` | `/api/auth/change-password` | Authenticated | Change own password (audited) |
| `GET` | `/api/departments` | Authenticated | List departments with employee counts |
| `POST` | `/api/departments` | `Admin`, `HR` | Create department |
| `DELETE` | `/api/departments/{item_id}` | `Admin`, `HR` | Delete empty department (`409` if assigned) |
| `GET` | `/api/employees` | Authenticated | List/filter employees (`search`, `department_id`, `active`) |
| `POST` | `/api/employees` | `Admin`, `HR` | Create employee |
| `PUT` | `/api/employees/{item_id}` | `Admin`, `HR` | Update or reactivate employee |
| `DELETE` | `/api/employees/{item_id}` | `Admin`, `HR` | Soft-deactivate employee |
| `GET` | `/api/employees/{item_id}/summary` | Authenticated | Attendance summary & recent logs |
| `GET` | `/api/attendance/template` | Authenticated | Download CSV import template |
| `GET` | `/api/attendance` | Authenticated | Filter logs (`employee_id`, `department_id`, `start`, `end`) |
| `POST` | `/api/attendance` | `Admin`, `HR`, `Manager` | Create or correct `(employee_id, attendance_date)` |
| `POST` | `/api/attendance/bulk` | `Admin`, `HR`, `Manager` | Bulk mark active employees missing an entry |
| `POST` | `/api/attendance/import` | `Admin`, `HR` | Bulk import `.csv` / `.xlsx` / `.xlsm` |
| `GET` | `/api/leaves/balance/{employee_id}` | Authenticated | Leave quota, used & remaining balance |
| `GET` | `/api/leaves` | Authenticated | List/filter leave requests |
| `POST` | `/api/leaves` | `Admin`, `HR`, `Manager` | Submit leave request |
| `PATCH` | `/api/leaves/{item_id}` | `Admin`, `HR`, `Manager` | Approve / reject leave request |
| `GET` | `/api/performance` | Authenticated | List/filter performance records |
| `POST` | `/api/performance` | `Admin`, `HR`, `Manager` | Create performance metric |
| `PUT` | `/api/performance/{item_id}` | `Admin`, `HR`, `Manager` | Update performance metric |
| `GET` | `/api/dashboard` | Authenticated | KPIs, daily trend, department breakdown |
| `GET` | `/api/insights` | Authenticated | Transparent arithmetic summary |
| `GET` | `/api/reports/export` | Authenticated | Export `csv` / `xlsx` / `pdf` (audited) |
| `GET` | `/api/users` | `Admin` | List application users |
| `POST` | `/api/users` | `Admin` | Create user account |
| `PATCH` | `/api/users/{item_id}` | `Admin` | Update user role / active status |
| `GET` | `/api/audit` | `Admin` | List/filter audit events |

### AI HR Assistant (`backend/app/routes/ai_routes.py`, prefix `/api/ai`)
| Method | Path | Role Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/ai/status` | Authenticated | Ollama reachability & model check |
| `GET` | `/api/ai/chats` | Authenticated | List current user's saved chats |
| `GET` | `/api/ai/chats/{chat_id}` | Owner only | Load messages for owned chat |
| `PATCH` | `/api/ai/chats/{chat_id}` | Owner only | Rename title / update description |
| `DELETE` | `/api/ai/chats/{chat_id}` | Owner only | Delete owned chat + cascaded messages |
| `POST` | `/api/ai/chat` | Authenticated | Run read-only DB context + Ollama reply + persist |

---

## 5. Environment Variables
| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | `sqlite:///./attendance.db` | SQLAlchemy connection string |
| `JWT_SECRET` | dev secret (guarded in prod) | Signing secret for JWT bearer tokens |
| `DEMO_PASSWORD` | `Demo123!` | Initial seeded admin password |
| `LEAVE_QUOTA_ANNUAL` | `12` | Annual leave quota per employee |
| `LEAVE_QUOTA_SICK` | `6` | Sick leave quota per employee |
| `LEAVE_QUOTA_PERSONAL` | `6` | Personal leave quota per employee |
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | Local Ollama server base URL |
| `OLLAMA_MODEL` | `qwen2.5:3b` | Ollama model tag |
| `OLLAMA_TIMEOUT_SECONDS` | `120` | Request timeout (separate `TimeoutError` handling) |
| `VITE_API_URL` | `http://127.0.0.1:8000/api` | Frontend API base URL |

---

## 6. Local LLM Architecture (`services/ai_service.py` & `ai_data_service.py`)
1. User sends a question to `POST /api/ai/chat`.
2. `ai_data_service.build_hr_context(db, user)` executes predefined, read-only SQLAlchemy aggregate queries (employee counts, today's attendance, monthly trend, department breakdown, pending leaves, aggregate performance stats, and Admin-only audit count).
3. `ai_service.generate_chat_reply(...)` calls Ollama `/api/chat` using Python stdlib `urllib` with compact JSON, `keep_alive: "10m"`, and `num_predict: 320`.
4. Exact numbers come exclusively from SQL/Python; Ollama formats a concise natural-language explanation and follow-up suggestions.
5. Both user and assistant turns are persisted in `ai_chat_sessions` / `ai_chat_messages`.

---

## 7. Frontend Architecture (`frontend/src/main.js`)
- **SPA Routing:** `route()` maps path slugs (`/`, `/employees`, `/departments`, `/attendance`, `/leaves`, `/performance`, `/reports`, `/insights`, `/assistant`, `/users`, `/audit`, `/login`).
- **Refresh Behavior:** `init()` validates `/api/auth/me` and, if logged in on any path other than `/`, calls `history.replaceState({}, '', '/')` so full refreshes land on **Dashboard** while sidebar clicks navigate normally.
- **State & Persistence (`localStorage`):** `attendance_token`, `attendance_user`, theme mode (`light` / `dark`), sidebar collapsed state.
- **Floating AI Launcher:** Draggable button persisted across SPA route changes and reset to bottom-right on full refresh.

---

## 8. Verification & Test Suite (`backend/tests/test_api.py`)
- Uses an isolated temporary SQLite database (never touches live `backend/attendance.db`).
- **Run backend tests:** `backend\.venv\Scripts\python.exe -m unittest discover -s backend\tests -v` *(12 tests — OK)*
- **Build frontend:** `npm.cmd --prefix frontend run build` *(Vite v6 production bundle)*
- **Docker Compose:** `docker compose up --build`
