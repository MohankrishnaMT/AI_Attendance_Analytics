# Business Requirements Document

## AI Attendance and Performance Analytics

| Document field | Value |
| --- | --- |
| Document title | Business Requirements Document (BRD) |
| Project name | AI Attendance and Performance Analytics |
| Suggested file name | `BRD_AI_Attendance_and_Performance_Analytics.md` |
| Version | 1.0 |
| Status | Draft for stakeholder review |
| Prepared | 23 December 2026 |

## 1. Purpose

This document defines the business needs and functional requirements for a web application that helps authorized HR staff and managers maintain employee records, record attendance and leave, review human-entered performance metrics, and produce operational summaries and reports. It describes the currently implemented project as documented and presented in the application.

## 2. Business background and problem

Employee, attendance, leave, and review information needs to be accessible in a consistent place for routine workforce administration. Fragmented records can make it harder to maintain a current employee directory, correct daily attendance, track leave decisions, and prepare reports. The application provides a role-controlled interface over these records and calculates summaries from information that has been entered.

## 3. Business objectives

1. Maintain a searchable directory of active and inactive employees and departments.
2. Capture and correct dated attendance records, including bulk imports.
3. Record leave requests and their review decisions.
4. Store agreed performance metrics entered by authorized reviewers.
5. Give signed-in users dashboard summaries and exportable operational reports.
6. Limit access to administrative actions by role and record key changes and exports in an audit log.
7. Present calculated insights as summaries of recorded data, without automated employee scoring or employment recommendations.

## 4. Stakeholders and users

| Stakeholder / role | Business responsibility | Application access |
| --- | --- | --- |
| Administrator | Manage user accounts and access; oversee audit activity | Admin-only user and audit functions; also employee, department, attendance, leave, and performance actions; dashboard and reports |
| HR | Maintain workforce records and support HR processes | Employee and department management, attendance entry/import, leave submission/review, performance entry, dashboard, reports, insights |
| Manager | Maintain team operational records and review requests | Attendance entry, leave submission/review, performance entry, dashboard, reports, insights |
| Authorized signed-in user | Review permitted operational information | Dashboard and reports; read access to application data subject to API role rules |
| Business owner / leadership | Use aggregate information for operational oversight | Receives reports from authorized users; no separate executive role is defined in the current application |

The application roles are Admin, HR, and Manager. Permissions are enforced by the backend API. The current role model does not define department-scoped manager access.

## 5. Scope

### 5.1 In scope

- Signed-in access using email/username and password.
- Employee directory: list, search, create, edit, and deactivate employee records.
- Department records and employee counts.
- Attendance entry and date/department-filtered attendance views.
- CSV or Excel attendance import with row-level validation feedback; matching employee/date records are corrected by import.
- Leave request entry and approval/rejection review workflow.
- Human-entered named performance metrics on a 0–100 scale, associated with employee and review period.
- Dashboard summaries filtered by date range and department.
- Insights composed from calculated attendance and pending leave aggregates.
- Employee, attendance, and performance report exports in CSV, Excel, or PDF format.
- Admin-only user management and audit event review.
- Local demonstration deployment using SQLite and container deployment configuration using PostgreSQL.

### 5.2 Out of scope

- Payroll, time-clock hardware, biometric capture, scheduling, shift management, and automated time tracking.
- Automated employee ratings, ranking, anomaly labels, predictive analytics, or recommendations affecting employment decisions.
- Definition or enforcement of organization-specific holiday, workday, shift, partial-day, or leave entitlement policies.
- Employee self-service account or portal; the current user interface does not define an employee role.
- Integration with external HRIS, identity providers, payroll, or calendar systems.
- Production retention, backup, disaster recovery, and regulatory compliance processes; these require organization decisions and deployment work.

## 6. Project structure

The repository is organized into the following main areas:

```text
AI_attendance_analytics/
├── backend/
│   ├── app/                    # FastAPI application, database setup, and data models
│   ├── migrations/             # Database migration/bootstrap notes
│   ├── tests/                  # Backend test guidance and test-related files
│   ├── attendance.db           # Local SQLite demonstration database
│   ├── requirements.txt        # Python dependencies
│   └── Dockerfile              # Backend container build instructions
├── data/
│   └── attendance-import-template.csv  # Example attendance import format
├── docs/
│   ├── architecture.md         # Architecture, roles, data rules, and AI boundary
│   └── BRD_AI_Attendance_and_Performance_Analytics.md
├── frontend/
│   ├── public/                 # Static public assets
│   ├── src/                    # Browser application code and styles
│   ├── index.html              # Frontend entry HTML
│   ├── package.json            # Frontend scripts and dependencies
│   └── Dockerfile              # Frontend container build instructions
├── .env.example                # Example environment configuration
├── docker-compose.yml          # Local multi-service deployment configuration
└── README.md                   # Setup, run, demo access, and usage notes
```

The frontend is a browser-based single-page application. It calls the FastAPI backend, which applies authorization, validates requests, and reads or writes records through SQLAlchemy. SQLite is the default local database; the Docker Compose configuration uses PostgreSQL. The local database file and generated build/dependency folders are environment artifacts rather than source modules.

## 7. Technology stack

| Layer | Technology | Project use |
| --- | --- | --- |
| Frontend language | JavaScript (ES modules) | Browser application behavior and API calls |
| Frontend build and development server | Vite 6 | Local development server and production asset build |
| Frontend presentation | HTML and CSS | Page structure, forms, tables, and responsive styling |
| Backend language | Python 3.12+ | API and application logic |
| Backend web framework | FastAPI | REST API routes, request validation, and API documentation |
| ASGI server | Uvicorn | Runs the FastAPI application |
| ORM and data access | SQLAlchemy 2 | Database models and queries |
| Local database | SQLite | Default local/demo persistence |
| Container database | PostgreSQL 16 | Database used by the Docker Compose setup |
| Authentication | Signed bearer tokens and PBKDF2 password hashing | API authentication and password storage |
| File/report libraries | python-multipart, openpyxl, ReportLab | File upload, spreadsheet handling, and PDF report generation |
| Container orchestration | Docker Compose | Runs frontend, backend, and PostgreSQL together |

The current frontend uses browser JavaScript with Vite; it does not include React as a dependency.

## 8. Business process overview

1. An administrator, HR user, or manager signs in with an active account.
2. HR or an administrator maintains employee and department information. Employee records can be deactivated to preserve associated history.
3. Authorized users enter daily attendance or HR/Admin imports a file. A record is associated with an employee and date; a subsequent entry for that employee/date updates the existing record.
4. A manager, HR user, or administrator submits a leave request and reviews it as approved or rejected.
5. A manager, HR user, or administrator enters a named performance metric and value for a review period.
6. Signed-in users consult the dashboard, insights, and reports. Authorized users export supported report types and formats.
7. The system records audit events for key changes, leave reviews, imports, and exports. Administrators can review recent audit records.

## 9. Functional requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-01 | The system shall authenticate users with an account name/email and password and issue an expiring signed access token. | Must |
| FR-02 | The system shall enforce Admin, HR, and Manager permissions on protected API operations. | Must |
| FR-03 | HR and Admin shall be able to create, update, search/list, and deactivate employee records. Deactivation shall preserve the record. | Must |
| FR-04 | HR and Admin shall be able to maintain department records and view department employee counts. | Must |
| FR-05 | Admin, HR, and Manager shall be able to record attendance with employee, date, status, optional check-in, and notes. Supported statuses are Present, Absent, Leave, Late, and Half day. | Must |
| FR-06 | Attendance shall allow a single record per employee and date; a subsequent entry for that pair shall correct/update the record. | Must |
| FR-07 | Admin and HR shall be able to import attendance files containing employee code, attendance date, status, and optional check-in. The system shall report invalid rows and their errors. | Must |
| FR-08 | Admin, HR, and Manager shall be able to create leave requests and review requests as approved or rejected. | Must |
| FR-09 | Admin, HR, and Manager shall be able to add a named performance metric for an employee and review period, with a value from 0 to 100 and optional context. | Must |
| FR-10 | The dashboard shall show active employee totals, attendance records, present-today count, pending leave requests, and attendance summaries for a selected date range and optional department. | Must |
| FR-11 | The attendance rate shall be calculated as `(Present + Late + Half day entries) / all recorded attendance entries × 100` for the selected period. Absent and Leave records are in the denominator; missing records are not inferred as absences. | Must |
| FR-12 | The insights view shall present summaries derived from stored attendance and leave aggregates and explain their data basis. It shall not score people or recommend employment decisions. | Must |
| FR-13 | Signed-in users shall be able to export employee, attendance, or performance reports as CSV, XLSX, or PDF. | Must |
| FR-14 | Admin shall be able to create and activate/deactivate user accounts and view recent audit events. | Must |
| FR-15 | The system shall record audit events for key record changes, attendance imports, leave reviews, and report exports, including actor and action details where available. | Must |

## 10. Business rules and data requirements

- Each employee has an employee code, name, email, job title/role, department association, and active status.
- Employee records are deactivated rather than physically removed through the user-facing workflow.
- Attendance status must be one of the supported values listed in FR-05. Imported dates must use `YYYY-MM-DD`.
- Attendance imports identify an employee by employee code (or email as supported by the import endpoint) and update an existing employee/date record.
- Leave requests include employee, start date, end date, leave type, reason, and status. Leave types presented in the interface are Annual, Sick, Personal, and Unpaid. Requests begin Pending and may be reviewed as approved or rejected.
- Performance values are entered by a human reviewer and range from 0 through 100. A metric name and review period are recorded with each value.
- Dashboard rates describe recorded attendance entries, not a policy-adjusted attendance rate or attendance against scheduled working days.
- The demonstration environment contains seeded fictional data. Real employee data requires organization-approved access, security, retention, and backup arrangements.

## 11. Non-functional requirements

| ID | Requirement |
| --- | --- |
| NFR-01 Security | Passwords shall be stored as hashes; API access shall use signed, expiring bearer tokens; protected operations shall apply role checks. |
| NFR-02 Auditability | Key changes and report exports shall create audit events available to administrators. |
| NFR-03 Data integrity | API validation shall reject unsupported attendance statuses, invalid performance values, missing referenced employees, and duplicate employee identifiers where applicable. |
| NFR-04 Usability | The application shall provide browser-based views for dashboard, employees, departments, attendance, leaves, performance, reports, insights, and admin user management. |
| NFR-05 Portability | The project shall support local development with SQLite and a Docker Compose configuration with PostgreSQL. |
| NFR-06 Privacy | Access to workforce information shall be limited to authenticated users and role-protected operations. Organizational retention and access policies must be configured before production use. |
| NFR-07 Transparency | Calculated dashboard/insight outputs shall be based on stored records and use a stated attendance rate definition. |

No throughput, availability, recovery-time, recovery-point, or accessibility conformance targets are currently specified. Stakeholders should set these before production acceptance.

## 12. Assumptions and dependencies

- Users have a supported modern browser and network access to the web frontend and API.
- HR maintains accurate employee and department information and authorized users enter attendance, leave, and performance data.
- The business owner approves the meaning of attendance statuses and the displayed rate before using it for formal reporting.
- Organization-specific attendance, leave, retention, and access policies are defined separately.
- The local demo database is suitable for evaluation only. Production use depends on hardened secrets, database/network controls, backups, retention decisions, and an approved migration process.
- Attendance imports follow the supplied template structure; malformed rows require user correction.

## 13. Acceptance criteria

The release is acceptable for its stated demonstration scope when:

1. A valid user can sign in and an invalid or inactive account cannot access protected operations.
2. Each role can perform the actions assigned in the access model, and Admin-only functions reject other roles.
3. HR/Admin can maintain employee and department data, including employee deactivation.
4. Authorized users can enter attendance and a second record for the same employee/date updates the existing entry.
5. HR/Admin can import valid attendance rows and receive row-numbered errors for invalid rows.
6. Authorized users can submit and review leave and enter named performance metrics with values restricted to 0–100.
7. Dashboard figures respond to date and department filters and the attendance rate follows the definition in FR-11.
8. Insights describe aggregate records without individual scoring or employment recommendations.
9. Supported report types can be exported in CSV, XLSX, and PDF formats.
10. Admin can manage users and review audit events for supported audited operations.

## 14. Risks and controls

| Risk | Business impact | Control / response |
| --- | --- | --- |
| Incomplete attendance records | Rate may not represent scheduled working days | Display the recorded-entry definition; define completeness and policy rules before formal reporting. |
| Unapproved access or weak deployment secrets | Exposure of sensitive workforce information | Enforce roles, use a strong deployment secret, restrict network/database access, and review user access. |
| Unclear retention or backup ownership | Data loss or retention beyond policy | Define and approve retention, backup, and recovery procedures before production use. |
| Performance metrics interpreted as a system-generated rating | Misuse in employment decisions | Keep metrics human-entered and named; do not add automated scoring or recommendations. |
| Incorrect or inconsistent imported data | Inaccurate attendance summaries | Validate import rows and provide row-level error feedback for correction. |

## 15. Open decisions for business stakeholders

- Which roles should be restricted to specific departments or employee populations?
- What attendance calendar, holidays, shifts, half-day treatment, and leave-to-attendance rules should govern formal metrics?
- What data retention, correction, and audit retention periods are required?
- What authentication, password reset, session revocation, and identity-provider requirements apply in production?
- What performance metric definitions, review periods, and access restrictions should be standardized?
- What service availability, accessibility, backup, and recovery targets are required?

## 16. Approval

| Role | Name | Decision | Date |
| --- | --- | --- | --- |
| Business owner |  |  |  |
| HR representative |  |  |  |
| IT / security representative |  |  |  |

