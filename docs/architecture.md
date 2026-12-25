# Architecture and data rules

## Application pieces

- `frontend/`: Vanilla JavaScript single-page app served by Vite. Uses native `fetch` to call the FastAPI API and adds the signed bearer token.
- `backend/app/`: FastAPI routes, SQLAlchemy models and database connection. SQLite is the default local database; Docker Compose configures PostgreSQL.
- `backend/migrations/`: current schema bootstrap notes. SQLAlchemy creates tables on startup for this first runnable version.
- `data/attendance-import-template.csv`: sample header and row for attendance imports.

## Roles

`Admin` can manage app users and read audit events. `HR` and `Admin` can manage employees, departments and imports. `Manager`, `HR` and `Admin` can enter attendance, submit/review leave and add performance metrics. All signed-in roles can read dashboards and reports. The API enforces permissions.

## Attendance calculations

Dashboard percentage is `(Present + Late + Half day entries) / all recorded attendance entries × 100` for the selected period and department. Absent and Leave entries count in the denominator. Missing employee/date rows are not inferred as absences. Complete daily records and organization-specific holiday, shift, partial-day and approved-leave policies are needed before using a working-day attendance rate for formal reporting.

## Privacy and data handling

The demo uses seeded fictional data. User passwords are PBKDF2 hashed and API bearer tokens expire after eight hours. Employee profile records are deactivated instead of deleted. Attendance corrections, leave reviews, exports and key record changes create audit entries. Use a strong secret, restrict network/database access, define retention and backup policies, and confirm role access before loading real employee data.

## AI boundary

The insights endpoint summarizes arithmetic aggregates from stored attendance and leave records. Performance metrics remain values entered by authorized reviewers. There is no automated employee score, anomaly label or employment recommendation.
