# AI Attendance & Performance Analytics

A web application for HR and authorized managers to maintain employee records, record attendance and leave, review agreed performance metrics, and export reports. Calculations use stored records and are displayed with their definitions. AI is limited to plain language summaries of validated aggregates; it does not score people or recommend employment decisions.

## Run locally (Windows PowerShell)

Install Node.js 20+ and Python 3.12+. From the project root:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

In another PowerShell window:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The local backend stores data in `backend/attendance.db` by default. The first start creates tables and demonstration records.

## Demo access

- Email: `admin@demo.com`
- Password: `Admin#123`

Set `DEMO_PASSWORD` before the first backend start to use a different local demo password. Set `JWT_SECRET` to a long random value outside local development.

## Docker Compose

`docker compose up --build` starts the frontend, FastAPI API, and PostgreSQL. The compose configuration uses a local development database password; change it and set a strong `JWT_SECRET` before using it beyond a local demo.

## Features

- Employee directory with search, create, edit, and soft deactivation.
- Department records and employee counts.
- Manual attendance entry, duplicate-date correction, and Excel/CSV import.
- Leave submission and approval or rejection workflow.
- Performance records using named, human-entered 0–100 metrics.
- Dashboard with department summaries and a stated rate definition: present, late, and half-day entries divided by recorded entries in range.
- CSV, Excel, and PDF employee, attendance, and performance exports; admin-only user management and audit API.
- Signed expiring bearer tokens, role checks in the API, password hashing, and audit events for key changes and exports.

## Import template

Attendance files need columns `employee_code`, `attendance_date` (`YYYY-MM-DD`), `status`, and optional `check_in`. Valid statuses are Present, Absent, Leave, Late, and Half day. Existing employee/date rows are corrected by import. Invalid rows are returned with their row number and error.

## Notes

The default SQLite setup is for a local demonstration. Compose uses PostgreSQL. Schema creation currently runs on application startup; the migrations directory documents the bootstrap state, and a versioned Alembic migration workflow should be added before production deployment. Review attendance policy, retention rules, and access roles with the organization before using real employee data.
