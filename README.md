# MouriTech — AI Attendance & Performance Analytics

A full-stack web application for HR teams and authorized managers to maintain employee and department records, track attendance and leave balances, record human-entered performance metrics, export reports, inspect audit logs, and ask natural-language questions through a **private, read-only local AI HR Assistant** powered by Ollama (`qwen2.5:3b`).

> **Core Guardrail:** All metrics come from validated SQL/Python calculations with explicit definitions. The AI assistant only summarizes read-only database aggregates — it **never** executes arbitrary SQL, scores/ranks employees, or recommends employment decisions.

---

## Run Locally (Windows PowerShell)

**Prerequisites:** Python `3.12+`, Node.js `20+`, and optionally [Ollama](https://ollama.com/) for the AI HR Assistant.

### 1. Start the Backend API (`:8000`)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

### 2. Start the Frontend (`:5173`)
In a second PowerShell window:
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```
*(Use `npm.cmd` if PowerShell blocks `npm.ps1`.)*

Open **http://127.0.0.1:5173** (API docs available at **http://127.0.0.1:8000/docs**).

### 3. Optional: Enable Local AI HR Assistant (Ollama)
```powershell
ollama pull qwen2.5:3b
ollama serve
```
The app automatically connects to `http://127.0.0.1:11434` using `qwen2.5:3b`. If Ollama is stopped, all other modules continue working normally.

---

## Demo Access (Login)

- **Admin Name:** `Mohan Krishna`
- **Email:** `admin@demo.com`
- **Password:** `Admin#123`

Set `DEMO_PASSWORD` before the first backend start to customize the seeded password. Always set a strong random `JWT_SECRET` outside local development.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | Vanilla JavaScript (ES Modules), HTML5, CSS3, Vite 6 |
| **Backend** | Python 3.12+, FastAPI, SQLAlchemy ORM, Pydantic v2 |
| **Database** | SQLite (`backend/attendance.db` local default) · PostgreSQL 16 (Docker Compose) |
| **Local LLM** | Ollama (`qwen2.5:3b`) via Python stdlib `urllib` (no paid APIs) |
| **Auth & Security** | PBKDF2 password hashing, JWT Bearer tokens (8h expiry), server-side RBAC, audit logging |
| **Testing** | Python `unittest` (isolated temp SQLite DB) · Vite production build |

---

## Features

- **Dashboard:** KPI cards, date range picker with quick presets (`7d`, `14d`, `30d`, `This month`), department filter, daily trend visualization, department breakdown bars, and explicit attendance rate definition.
- **Employees:** Searchable directory (name, email, code), department/status filters, create/edit/soft-deactivate/reactivate, and profile summary popup (`GET /api/employees/{id}/summary`).
- **Departments:** Create and list departments with employee counts, plus deletion guard (`409 Conflict`) when employees are assigned.
- **Attendance:** Manual entry, duplicate-date upsert/correction (`uq_attendance_employee_date`), **Bulk Mark** modal (`POST /api/attendance/bulk`), CSV template download, and `.csv` / `.xlsx` / `.xlsm` import with row-level error reporting.
- **Leaves:** Filterable leave request workflow (approve/reject with audit logs) and **View balance** popup (`GET /api/leaves/balance/{employee_id}`) showing total, used, and remaining quotas. Admin portal hides `+ Add leave`.
- **Performance:** Human-entered `0–100` review metrics per `(employee_id, review_period, metric_name)` with create/edit support and searchable filters.
- **Reports:** Aligned 3-column cards for **Attendance**, **Employees**, and **Performance**, each with an `Extract ▾` dropdown for **CSV**, **XLSX**, and **PDF** downloads (all audited).
- **Insights:** Transparent arithmetic summaries for the selected date range and department.
- **AI HR Assistant:**
  - Private local LLM Q&A via Ollama (`qwen2.5:3b`) connected to predefined, read-only SQLAlchemy aggregates.
  - Database-persisted, user-scoped chat history with **rename title/description**, **delete**, and **Full screen** toggle.
  - **Draggable floating AI chat button** with quick-ask popup (persists position across SPA route changes; resets to bottom-right on full refresh).
- **Users & Audit Logs *(Admin only)*:** Account management (create, edit role, activate/deactivate) and filterable audit trail (`create`, `bulk_create`, `update`, `correct`, `deactivate`, `delete`, `import`, `review`, `export`, `change_password`).
- **UI & Navigation:** Light/Dark theme toggle (`localStorage`), collapsible sidebar (`228px` / `64px` icon rail), user profile dropup (`Profile`, `Change password`, `Sign out`), sticky topbar and table headers, rounded pill filters with uppercase labels, and automatic redirect to **Dashboard** (`/`) on full page refresh while logged in.

---

## Roles & Access Control

| Capability | Admin | HR | Manager |
| --- | :---: | :---: | :---: |
| Dashboard, Insights, Reports Export (`CSV` / `XLSX` / `PDF`) | Yes | Yes | Yes |
| AI HR Assistant & Own Saved Chats | Yes | Yes | Yes |
| Employees & Departments (view / summary) | Yes | Yes | Yes |
| Employees & Departments (create / edit / deactivate / delete empty) | Yes | Yes | No |
| Attendance (view / add / correct / bulk mark) | Yes | Yes | Yes |
| Attendance Import (`CSV` / `XLSX`) | Yes | Yes | No |
| Leaves (view / review / balance popup) | Yes | Yes | Yes |
| Performance (view / add / edit) | Yes | Yes | Yes |
| Users Management & Audit Logs | Yes | No | No |

---

## Project Structure

```text
AI_attendance_analytics/
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI app, core API routes & startup seed
│   │   ├── database.py              # SQLAlchemy engine, sessions & SQLite FK pragma
│   │   ├── models.py                # 9 SQLAlchemy ORM models
│   │   ├── routes/
│   │   │   ├── __init__.py
│   │   │   └── ai_routes.py         # /api/ai/* endpoints & saved chat CRUD
│   │   ├── schemas/
│   │   │   ├── __init__.py
│   │   │   └── ai_schemas.py        # Pydantic schemas for AI endpoints
│   │   └── services/
│   │       ├── __init__.py
│   │       ├── ai_data_service.py   # Safe read-only aggregate SQL queries
│   │       └── ai_service.py        # Local Ollama client (stdlib urllib)
│   ├── migrations/                  # Schema bootstrap notes
│   ├── tests/
│   │   └── test_api.py              # 12 isolated unittest API tests
│   ├── attendance.db                # Local SQLite database (auto-created)
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── public/
│   │   └── images/                  # Brand logos, favicon & floating AI chat icon
│   ├── src/
│   │   ├── main.js                  # Vanilla JS SPA router, views, modals & API client
│   │   └── styles/
│   │       ├── global.css           # Base reset, layout shell & login styles
│   │       ├── app.css              # Themes, sticky tables, pill filters & AI UI
│   │       └── reports.css          # Report cards & Extract dropdown styles
│   ├── Dockerfile
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── data/
│   └── attendance-import-template.csv
├── BRD/
│   ├── BRD_AI_Attendance_and_Performance_Analytics.md
│   └── BRD_AI_Attendance_and_Performance_Analytics.pdf
├── FRD/
│   └── FRD_AI_Attendance_and_Performance_Analytics.md
├── Technical Design/
│   ├── TDD_AI_Attendance_and_Performance_Analytics.md
│   └── AI_Attendance_Analytics_Project_Guide.pdf
├── Templates/
│   ├── FRD_Template.md
│   └── TDD_Template.md
├── UI Design Templates/
│   ├── UI_Component_Template.md
│   ├── UI_Design_System_Template.md
│   └── UI_Page_Layout_Template.md
├── .env.example
├── docker-compose.yml
└── README.md
```

---

## Documentation Index

| Folder | Document | Description |
| --- | --- | --- |
| **BRD** | [BRD (Markdown)](./BRD/BRD_AI_Attendance_and_Performance_Analytics.md) · [BRD (PDF)](./BRD/BRD_AI_Attendance_and_Performance_Analytics.pdf) | Business Requirements Document |
| **FRD** | [FRD](./FRD/FRD_AI_Attendance_and_Performance_Analytics.md) | Functional requirements, role matrix, acceptance criteria & NFRs |
| **Technical Design** | [TDD / TTD](./Technical%20Design/TDD_AI_Attendance_and_Performance_Analytics.md) · [Project Guide (PDF)](./Technical%20Design/AI_Attendance_Analytics_Project_Guide.pdf) | Architecture, 9-table DB schema, 37 API routes, Ollama & security design |
| **Templates** | [FRD Template](./Templates/FRD_Template.md) · [TDD Template](./Templates/TDD_Template.md) | Reusable specification templates tailored to this project |
| **UI Design Templates** | [Component](./UI%20Design%20Templates/UI_Component_Template.md) · [Design System](./UI%20Design%20Templates/UI_Design_System_Template.md) · [Page Layout](./UI%20Design%20Templates/UI_Page_Layout_Template.md) | UI tokens, Light/Dark palette, component snippets & responsive layouts |

---

## Docker Compose

```powershell
docker compose up --build
```
Starts:
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:8000 (`/health` probe)
- **PostgreSQL 16:** internal database volume `attendance-db`

Note: Change `POSTGRES_PASSWORD` and `JWT_SECRET` before using outside local development. Compose configures `OLLAMA_BASE_URL=http://host.docker.internal:11434` to reach Ollama running on the host machine.

---

## Environment Variables

Copy `.env.example` to `.env` if needed:

| Variable | Default | Purpose |
| --- | --- | --- |
| `ENVIRONMENT` | `development` | Set to `production` to enforce strict `JWT_SECRET` guard |
| `DATABASE_URL` | `sqlite:///./attendance.db` | SQLAlchemy connection string |
| `JWT_SECRET` | dev secret (guarded in prod) | Secret key for signing JWT bearer tokens |
| `DEMO_PASSWORD` | `Demo123!` | Initial seeded Admin password |
| `POSTGRES_PASSWORD` | `change-this-postgres-password` | PostgreSQL password for Docker Compose |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Allowed frontend origins |
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | Local Ollama server URL |
| `OLLAMA_MODEL` | `qwen2.5:3b` | Ollama model tag |
| `OLLAMA_TIMEOUT_SECONDS` | `120` | LLM request timeout in seconds |
| `LEAVE_QUOTA_ANNUAL` | `12` | Annual leave quota per employee |
| `LEAVE_QUOTA_SICK` | `6` | Sick leave quota per employee |
| `LEAVE_QUOTA_PERSONAL` | `6` | Personal leave quota per employee |
| `VITE_API_URL` | `http://127.0.0.1:8000/api` | Frontend backend API base URL |

---

## Key Definitions & Import Format

### Attendance Rate Formula
```text
Attendance Rate (%) = (Present + Late + Half day) / All Recorded Attendance Entries × 100
```
Missing employee/date rows are **not** inferred as absences.

### Attendance Import Template (`data/attendance-import-template.csv`)
Required columns: `employee_code`, `attendance_date` (`YYYY-MM-DD`), `status`, and optional `check_in`.
- Valid statuses: `Present`, `Absent`, `Leave`, `Late`, `Half day`.
- Existing `(employee_code, attendance_date)` entries are updated/corrected on import.
- Invalid rows are returned with their exact row number and validation message.

---

## Testing & Build Verification

```powershell
# Run backend unit & integration tests (isolated temporary SQLite DB)
backend\.venv\Scripts\python.exe -m unittest discover -s backend\tests -v

# Build frontend production bundle
npm.cmd --prefix frontend run build
```

---

## Notes & Governance

- The default SQLite database (`backend/attendance.db`) is intended for local development and demonstrations; Docker Compose uses PostgreSQL.
- Schema creation currently runs on startup; review `backend/migrations/` and introduce versioned Alembic migrations before production rollout.
- Confirm organizational attendance policies, leave quotas, retention rules, backups, and access roles before loading real employee data.
