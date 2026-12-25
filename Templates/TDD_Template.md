# Technical Design Document (TDD / TTD) Template
## MouriTech — AI Attendance & Performance Analytics

> **How to use this template:** Copy this file into `Technical Design/` when designing a new module, endpoint, database change, AI capability, or UI architecture update. Replace every bracketed placeholder (`[...]`) and keep diagrams/contracts synced with the implementation.

---

## Document Control

| Attribute | Value |
| --- | --- |
| **Document ID** | `MT-AIAA-TDD-[###]` |
| **Feature / Module Name** | `[Feature Name]` |
| **Related FRD** | `FRD/FRD_[Feature].md` |
| **Author** | `[Name]` |
| **Reviewers** | `[Tech Lead / Backend / Frontend / QA]` |
| **Date** | `[YYYY-MM-DD]` |
| **Version** | `1.0` |
| **Status** | `[Draft / In Review / Approved / Implemented]` |
| **Target Layers** | `[Backend / Frontend / Database / AI Service / Docker]` |

---

## 1. Technical Overview & Context
- **Goal:** `[Concise technical objective.]`
- **Current System Baseline:**
  - Backend: Python `3.12`, FastAPI, SQLAlchemy ORM, Pydantic v2.
  - Database: SQLite (`backend/attendance.db` with `PRAGMA foreign_keys=ON`) locally; PostgreSQL via Docker Compose.
  - Frontend: Vanilla JavaScript (ES Modules) + modular CSS (`global.css`, `app.css`, `reports.css`) served by Vite `6`.
  - AI Runtime: Local Ollama (`OLLAMA_BASE_URL=http://127.0.0.1:11434`, `OLLAMA_MODEL=qwen2.5:3b`) via Python stdlib `urllib`.
  - Testing: Python stdlib `unittest` (`backend/tests/test_api.py`, isolated temporary SQLite DB).

---

## 2. Design Principles & Non-Goals
- Keep existing modules working with zero regressions.
- Reuse existing JWT authentication (`auth_user`), RBAC checks, and `AuditLog` recording.
- Avoid unnecessary external runtime dependencies (prefer Python stdlib and existing packages).
- Enforce read-only AI context — **never** allow LLM-generated SQL or automated employee scoring/ranking.
- Keep frontend in Vanilla JS — do **not** introduce React/Axios unless explicitly approved.
- **Explicit Non-Goals:** `[List anything intentionally deferred or excluded]`

---

## 3. Proposed Architecture & Data Flow

```text
┌─────────────────────────────────────────────────────────────┐
│  Frontend — Vanilla JS SPA (frontend/src/main.js)           │
│  • Route slug: /[slug]                                      │
│  • Native fetch() + Authorization: Bearer <JWT>             │
│  • Escaped HTML rendering via esc()                         │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTP / JSON / Blob
                           ▼
┌─────────────────────────────────────────────────────────────┐
│  FastAPI Backend (:8000)                                    │
│  ├── Router: backend/app/routes/[feature]_routes.py         │
│  ├── Schemas: backend/app/schemas/[feature]_schemas.py      │
│  ├── Service: backend/app/services/[feature]_service.py     │
│  └── Auth/RBAC Guard + AuditLog writer                      │
└─────────────┬───────────────────────────────┬───────────────┘
              │                               │
              ▼                               ▼
┌───────────────────────────┐   ┌─────────────────────────────┐
│ SQLAlchemy ORM (models.py)│   │ Optional Local Ollama       │
│ SQLite / PostgreSQL       │   │ (:11434, keep_alive: 10m)   │
└───────────────────────────┘   └─────────────────────────────┘
```

### Alternatives Considered
| Option | Pros | Cons | Decision |
| --- | --- | --- | --- |
| **Option A:** `[Chosen approach]` | `[e.g., Minimal change, reuses existing pattern]` | `[Tradeoff]` | **Selected** |
| **Option B:** `[Alternative]` | `[Benefit]` | `[Extra dependency / risk]` | Rejected |

---

## 4. Files to Add or Modify
| Action | File Path | Responsibility |
| :---: | --- | --- |
| **New** | `backend/app/routes/[feature]_routes.py` | FastAPI `APIRouter` endpoints |
| **New** | `backend/app/schemas/[feature]_schemas.py` | Pydantic request/response models |
| **New** | `backend/app/services/[feature]_service.py` | Business logic / DB aggregate helpers |
| **Modify** | `backend/app/models.py` | Add/update ORM table(s) if needed |
| **Modify** | `backend/app/main.py` | Mount router via `app.include_router(...)` |
| **Modify** | `frontend/src/main.js` | Add route, view renderer, modal & event bindings |
| **Modify** | `frontend/src/styles/app.css` | Styles for Light & Dark modes + responsive layout |
| **Modify** | `backend/tests/test_api.py` | Add unit/integration tests |

---

## 5. Database Design (`backend/app/models.py`)

### 5.1 Schema Changes
| Table | Action | Column | SQLAlchemy Type | Nullable | Default / Constraint / Index |
| --- | --- | --- | --- | :---: | --- |
| `[table_name]` | `[New/Alter]` | `id` | `Integer` | No | `primary_key=True` |
| `[table_name]` | `[New/Alter]` | `employee_id` | `Integer` | No | `ForeignKey("employees.id", ondelete="CASCADE")`, `index=True` |
| `[table_name]` | `[New/Alter]` | `[field]` | `String(100)` | No | `default=""` |
| `[table_name]` | `[New/Alter]` | `created_at` | `DateTime` | No | `default=lambda: datetime.now(timezone.utc)` |

### 5.2 Constraints & ORM Pattern Example
```python
class ExampleEntity(Base):
    __tablename__ = "example_entities"
    __table_args__ = (
        UniqueConstraint("employee_id", "effective_date", name="uq_example_employee_date"),
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    employee_id: Mapped[int] = mapped_column(ForeignKey("employees.id", ondelete="CASCADE"), index=True)
    effective_date: Mapped[date] = mapped_column(Date, index=True)
    notes: Mapped[str] = mapped_column(String(300), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))
```

### 5.3 Migration & Compatibility Notes
- **SQLite (`backend/attendance.db`):** Never overwrite live data during testing; verify FK enforcement (`PRAGMA foreign_keys=ON`).
- **PostgreSQL (Docker Compose):** Confirm column types (`String`, `Date`, `DateTime`, `Boolean`, `Float`, `Text`) and FK cascade behavior match PostgreSQL rules.
- **Schema rollout:** Document any bootstrap or Alembic migration notes in `backend/migrations/README.md`.

---

## 6. FastAPI Router, Auth & API Contracts

### 6.1 Router Pattern (Follows `backend/app/routes/ai_routes.py`)
```python
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db

def create_feature_router(auth_user):
    router = APIRouter(prefix="/api/[feature]", tags=["[Feature]"])

    @router.get("")
    def list_items(user=Depends(auth_user), db: Session = Depends(get_db)):
        # Enforce role check if restricted:
        # if user.role not in {"Admin", "HR"}: raise HTTPException(403, "Forbidden")
        ...

    return router
```

### 6.2 Endpoint Contract Table
| Method | Path | Allowed Roles | Query Params / Body | Success | Errors |
| --- | --- | --- | --- | :---: | --- |
| `GET` | `/api/[feature]` | `Admin, HR, Manager` | `?employee_id=&start=&end=` | `200` | `401` |
| `POST` | `/api/[feature]` | `[Roles]` | JSON payload | `201` | `400, 401, 403, 404, 409` |
| `PUT/PATCH` | `/api/[feature]/{id}` | `[Roles]` | JSON payload | `200` | `400, 401, 403, 404, 409` |
| `DELETE` | `/api/[feature]/{id}` | `[Roles]` | Path ID | `200 / 204` | `401, 403, 404, 409` |

### 6.3 Sample Request & Response Payloads
```json
// POST /api/[feature] Request
{
  "employee_id": 12,
  "effective_date": "2026-12-25",
  "notes": "Sample payload"
}

// 201 Created Response
{
  "id": 42,
  "employee_id": 12,
  "effective_date": "2026-12-25",
  "notes": "Sample payload",
  "created_at": "2026-12-25T14:50:00+00:00"
}
```

### 6.4 Error Handling Standard
| HTTP Status | Trigger | Response Shape |
| :---: | --- | --- |
| `400` | Invalid enum, date range, or numeric bounds | `{"detail": "Clear validation reason"}` |
| `401` | Missing, malformed, or expired JWT | `{"detail": "Invalid or expired token"}` |
| `403` | Role lacks permission or user doesn't own session | `{"detail": "Forbidden"}` |
| `404` | Target ID or foreign key record not found | `{"detail": "Record not found"}` |
| `409` | Duplicate unique constraint or FK delete guard | `{"detail": "Record already exists"}` |
| `503` | Local Ollama unavailable (AI routes only) | `{"detail": "Ollama service unavailable"}` |

---

## 7. Audit Logging Integration
Record every mutation and export in `audit_logs`:
- `actor`: `user.username` (or `"system"` for seed scripts)
- `action`: `create` | `bulk_create` | `update` | `correct` | `deactivate` | `delete` | `import` | `review` | `export` | `change_password`
- `entity`: e.g., `"employee"`, `"attendance"`, `"leave"`, `"performance"`, `"department"`, `"user"`
- `entity_id`: `str(record.id)`
- `details`: Concise human-readable summary (no passwords or secrets!)
- `created_at`: `datetime.now(timezone.utc)`

---

## 8. AI / Local Ollama Integration (If Applicable)
- **Context builder:** Add safe, predefined aggregate query in `backend/app/services/ai_data_service.py`.
- **Prompt/payload discipline:** Send compact JSON aggregates only; never send raw passwords, tokens, or unneeded PII.
- **Role gating:** Restrict admin-only stats (e.g., audit counts) to `user.role == "Admin"`.
- **Timeout & performance:** Respect `OLLAMA_TIMEOUT_SECONDS=120`, `keep_alive: "10m"`, `num_predict: 320`, and handle `TimeoutError` separately from connection failures.
- **Boundary:** Exact numbers computed in Python/SQL; Ollama only narrates explanations and follow-ups.

---

## 9. Frontend Design (`frontend/src/main.js` & `frontend/src/styles/`)
- **Route registration:** Add page name to `links` (and `ADMIN_ONLY` if Admin-only, `ROUTE_SLUGS` if slug differs from lowercase name).
- **API calls:** Use existing `api(path, options)` helper (attaches `Authorization: Bearer <token>`, handles `401` logout/redirect automatically).
- **Filter bar:** Follow rounded pill style (`.dash-toolbar.page-toolbar` with `.filter-field` + uppercase `.filter-label` + `#clear-filters`).
- **Table & pagination:** Use `.table-panel > .table-wrap > table` with sticky `<thead>`, `th[data-sort]`, and `PAGE_SIZE = 15`.
- **XSS prevention:** Escape every dynamic string via `esc(...)`.
- **Refresh behavior:** Confirm `init()` redirect-to-Dashboard (`/`) behavior on full refresh stays intact.
- **Themes & breakpoints:** Verify **Light** / **Dark** (`:root[data-theme="dark"]`) and `≤ 1050px` / `≤ 680px`.

---

## 10. Configuration & Environment Variables
| Variable | Default | Required in Prod? | Purpose |
| --- | --- | :---: | --- |
| `DATABASE_URL` | `sqlite:///./attendance.db` | Yes | SQLAlchemy DB URI |
| `JWT_SECRET` | dev fallback (guarded) | **Yes** | JWT signing secret |
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | If AI used | Local Ollama URL |
| `OLLAMA_MODEL` | `qwen2.5:3b` | If AI used | Model tag |
| `OLLAMA_TIMEOUT_SECONDS` | `120` | No | Ollama timeout |
| `[NEW_ENV_VAR]` | `[default]` | `[Yes/No]` | `[Purpose]` |

---

## 11. Security Review Checklist
- [ ] Every protected route uses `Depends(auth_user)` and checks `user.role` explicitly.
- [ ] Ownership checks applied on user-scoped resources (like `ai_chat_sessions`).
- [ ] No SQL string interpolation (`f"SELECT ... {user_input}"`) anywhere.
- [ ] No secrets, tokens, or password hashes returned in API responses or audit logs.
- [ ] File uploads validate extension, headers, and row-level errors (no arbitrary file execution).
- [ ] Frontend escapes all rendered dynamic strings with `esc()`.

---

## 12. Performance & Scalability Considerations
- **N+1 prevention:** Use `joinedload(...)` or SQL `GROUP BY` aggregates when listing relational rows.
- **Indexes:** Index foreign keys (`employee_id`, `department_id`, `user_id`) and date/period filters (`attendance_date`, `review_period`).
- **Frontend rendering:** Keep client-side search debounced (`200ms`) and table paginated (`PAGE_SIZE = 15`).

---

## 13. Testing & Verification Plan

### 13.1 Unit & Integration Tests (`backend/tests/test_api.py`)
```python
def test_feature_happy_path_and_rbac(self):
    # Test runs against an isolated temporary SQLite DB — never attendance.db
    ...
```
- **Backend test command:**
  ```powershell
  backend\.venv\Scripts\python.exe -m unittest discover -s backend\tests -v
  ```
- **Frontend build command:**
  ```powershell
  npm.cmd --prefix frontend run build
  ```
- **OpenAPI route inspection note (FastAPI 0.168+):** Check paths via `set(main.app.openapi()["paths"].keys())` rather than iterating `_IncludedRouter` objects directly.

### 13.2 Manual Live Verification Steps
1. Start backend (`uvicorn app.main:app --reload --port 8000`) and frontend (`npm.cmd --prefix frontend run dev`).
2. Log in as `Admin` (`admin@demo.com`) and verify `[Feature]` CRUD, filters, modal validation, and export.
3. Verify restricted roles (`HR` / `Manager`) see only allowed actions and receive `403` on unauthorized API calls.
4. Toggle **Light / Dark** mode and check collapsed sidebar (`64px`) + mobile width (`≤ 680px`).
5. Confirm `Audit` page records the expected action entries.
6. Refresh browser on `/[slug]` and confirm redirect to `/` (**Dashboard**).

---

## 14. Deployment, Rollback & Monitoring Notes
- **Local run:** Keep `backend/attendance.db` backed up before schema changes.
- **Docker Compose:** `docker compose up --build` (frontend `:5173`, backend `:8000`, PostgreSQL).
- **Rollback plan:** Revert changed files via Git and restore DB backup if any destructive schema change occurred.
- **Health probe:** `GET /health` returns HTTP `200`; `GET /api/ai/status` reports Ollama reachability.

---

## 15. Approval Sign-Off
| Role | Name | Decision | Date |
| --- | --- | --- | --- |
| Technical Lead | `[Name]` | `[Pending / Approved]` | `[YYYY-MM-DD]` |
| Backend Reviewer | `[Name]` | `[Pending / Approved]` | `[YYYY-MM-DD]` |
| Frontend Reviewer | `[Name]` | `[Pending / Approved]` | `[YYYY-MM-DD]` |
