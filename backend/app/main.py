import csv
import hashlib
import hmac
import io
import os
import secrets
from contextlib import asynccontextmanager
from datetime import date, datetime, timedelta, timezone
from typing import Annotated

from fastapi import Depends, FastAPI, File, Header, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, StreamingResponse
from jose import JWTError, jwt
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from .database import Base, SessionLocal, engine, get_db
from .models import Attendance, AuditLog, Department, Employee, Leave, PerformanceRecord, User

DEV_SECRET = "dev-only-change-this-secret-before-deployment"
SECRET = os.getenv("JWT_SECRET", DEV_SECRET)
ENVIRONMENT = os.getenv("ENVIRONMENT", os.getenv("ENV", "development")).strip().lower()
ALGORITHM = "HS256"
VALID_STATUSES = {
    "present": "Present",
    "absent": "Absent",
    "leave": "Leave",
    "late": "Late",
    "half day": "Half day",
}
PRESENT_STATUSES = ("Present", "Late", "Half day")
ALL_STATUSES = ("Present", "Late", "Half day", "Absent", "Leave")
TEMPLATE_CSV = "employee_code,attendance_date,status,check_in\nEMP-001,2026-12-22,Present,09:00\n"

if ENVIRONMENT == "production" and (not SECRET or SECRET == DEV_SECRET):
    raise RuntimeError("JWT_SECRET must be set to a strong unique value when ENVIRONMENT=production")


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 240_000).hex()
    return f"{salt}${digest}"


def check_password(password: str, stored: str) -> bool:
    try:
        salt, expected = stored.split("$", 1)
        actual = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 240_000).hex()
        return hmac.compare_digest(actual, expected)
    except ValueError:
        return False


def seed():
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        if not db.scalar(select(User).where(User.username == "admin@demo.com")):
            db.add(User(
                username="admin@demo.com",
                password_hash=hash_password(os.getenv("DEMO_PASSWORD", "Demo123!")),
                name="Mohan Krishna",
                role="Admin",
            ))
        if db.scalar(select(func.count(Employee.id))) == 0:
            departments = [
                Department(name="Engineering", description="Product engineering"),
                Department(name="Design", description="Product and brand design"),
                Department(name="People", description="People operations"),
                Department(name="Product", description="Product management"),
            ]
            db.add_all(departments)
            db.flush()
            examples = [
                ("Aarav Kapoor", "aarav@demo.com", "Software Engineer", departments[0]),
                ("Maya Nair", "maya@demo.com", "Product Designer", departments[1]),
                ("Rohan Das", "rohan@demo.com", "Data Analyst", departments[0]),
                ("Ananya Kapoor", "ananya@demo.com", "People Partner", departments[2]),
                ("Ishita Rao", "ishita@demo.com", "Product Manager", departments[3]),
            ]
            employees_list = []
            for i, (name, email, role, department) in enumerate(examples, 1):
                emp = Employee(
                    employee_code=f"EMP-{i:03d}",
                    name=name,
                    email=email,
                    role=role,
                    department=department,
                    hire_date=date(2023, min(i + 1, 12), 1),
                )
                employees_list.append(emp)
                db.add(emp)
            db.flush()
            today = date.today()
            statuses_cycle = ["Present", "Present", "Present", "Late", "Present", "Half day", "Present", "Absent", "Present", "Leave"]
            for day_offset in range(13, -1, -1):
                day = today - timedelta(days=day_offset)
                if day.weekday() >= 5 and day != today:
                    continue
                for idx, employee in enumerate(employees_list):
                    st = statuses_cycle[(day_offset + idx * 3) % len(statuses_cycle)]
                    check_in = None if st in ("Absent", "Leave") else ("09:45" if st == "Late" else "09:00")
                    db.add(Attendance(
                        employee_id=employee.id,
                        attendance_date=day,
                        status=st,
                        check_in=check_in,
                        recorded_by="seed",
                    ))
            db.add_all([
                Leave(
                    employee_id=employees_list[1].id,
                    start_date=today + timedelta(days=2),
                    end_date=today + timedelta(days=3),
                    leave_type="Annual",
                    reason="Family event",
                    status="Pending",
                ),
                Leave(
                    employee_id=employees_list[2].id,
                    start_date=today - timedelta(days=5),
                    end_date=today - timedelta(days=5),
                    leave_type="Sick",
                    reason="Medical appointment",
                    status="Approved",
                ),
            ])
            period = today.strftime("%Y-%m")
            for employee in employees_list:
                db.add(PerformanceRecord(
                    employee_id=employee.id,
                    review_period=period,
                    metric_name="Goals completed (%)",
                    metric_value=min(100, 75 + employee.id * 4),
                    reviewer="Ananya Kapoor",
                    notes="Quarterly goal completion",
                ))
        db.commit()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    seed()
    yield


app = FastAPI(title="AI Attendance & Performance Analytics", version="1.1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class LoginIn(BaseModel):
    email: str
    password: str


class ChangePasswordIn(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8)


class DepartmentIn(BaseModel):
    name: str
    description: str = ""


class EmployeeIn(BaseModel):
    employee_code: str = ""
    name: str
    email: str
    role: str = "Employee"
    department_id: int | None = None
    hire_date: date | None = None
    is_active: bool = True


class AttendanceIn(BaseModel):
    employee_id: int
    attendance_date: date
    status: str
    check_in: str | None = None
    remarks: str = ""


class BulkAttendanceIn(BaseModel):
    attendance_date: date
    status: str = "Present"
    department_id: int | None = None
    check_in: str | None = "09:00"
    remarks: str = ""


class LeaveIn(BaseModel):
    employee_id: int
    start_date: date
    end_date: date
    leave_type: str = "Annual"
    reason: str = ""
    status: str = "Pending"


class PerformanceIn(BaseModel):
    employee_id: int
    review_period: str
    metric_name: str
    metric_value: float = Field(ge=0, le=100)
    reviewer: str = ""
    notes: str = ""


class UserIn(BaseModel):
    username: str
    name: str
    password: str = Field(min_length=8)
    role: str = "HR"


class UserUpdate(BaseModel):
    name: str | None = None
    role: str | None = None
    is_active: bool | None = None
    password: str | None = Field(default=None, min_length=8)


def user_dict(user: User):
    return {"id": user.id, "email": user.username, "name": user.name, "role": user.role}


def auth_user(db: Annotated[Session, Depends(get_db)], authorization: Annotated[str | None, Header()] = None):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Sign in required")
    try:
        payload = jwt.decode(authorization[7:], SECRET, algorithms=[ALGORITHM])
        user = db.get(User, int(payload["sub"]))
    except (JWTError, KeyError, ValueError):
        raise HTTPException(401, "Session expired; sign in again")
    if not user or not user.is_active:
        raise HTTPException(401, "Account is inactive")
    return user


def require_roles(*roles):
    def check(user: Annotated[User, Depends(auth_user)]):
        if user.role not in roles:
            raise HTTPException(403, "Your account does not have permission for this action")
        return user
    return check


def audit(db: Session, user: User, action: str, entity: str, entity_id, details: str = ""):
    db.add(AuditLog(actor=user.username, action=action, entity=entity, entity_id=str(entity_id), details=details))


def employee_json(e: Employee):
    return {
        "id": e.id,
        "employee_code": e.employee_code,
        "name": e.name,
        "email": e.email,
        "role": e.role,
        "department_id": e.department_id,
        "department": e.department.name if e.department else "Unassigned",
        "hire_date": e.hire_date,
        "is_active": e.is_active,
    }


def attendance_row_json(a: Attendance, e: Employee | None):
    return {
        "id": a.id,
        "employee_id": a.employee_id,
        "employee": e.name if e else "Unknown",
        "employee_code": e.employee_code if e else "",
        "department": e.department.name if e and e.department else "Unassigned",
        "attendance_date": a.attendance_date,
        "status": a.status,
        "check_in": a.check_in,
        "remarks": a.remarks,
    }


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/api/auth/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.username == body.email.strip().lower()))
    if not user or not user.is_active or not check_password(body.password, user.password_hash):
        raise HTTPException(401, "Email or password is incorrect")
    token = jwt.encode(
        {"sub": str(user.id), "exp": datetime.now(timezone.utc) + timedelta(hours=8)},
        SECRET,
        algorithm=ALGORITHM,
    )
    return {"access_token": token, "token_type": "bearer", "user": user_dict(user)}


@app.get("/api/auth/me")
def me(user: User = Depends(auth_user)):
    return user_dict(user)


@app.post("/api/auth/change-password")
def change_password(body: ChangePasswordIn, db: Session = Depends(get_db), user: User = Depends(auth_user)):
    if not check_password(body.current_password, user.password_hash):
        raise HTTPException(400, "Current password is incorrect")
    if body.current_password == body.new_password:
        raise HTTPException(422, "New password must be different from your current password")
    user.password_hash = hash_password(body.new_password)
    audit(db, user, "change_password", "user", user.id)
    db.commit()
    return {"ok": True}


@app.get("/api/departments")
def departments(db: Session = Depends(get_db), user: User = Depends(auth_user)):
    stmt = (
        select(Department, func.count(Employee.id).label("employee_count"))
        .outerjoin(Employee, Employee.department_id == Department.id)
        .group_by(Department.id)
        .order_by(Department.name)
    )
    return [
        {"id": d.id, "name": d.name, "description": d.description, "employee_count": count}
        for d, count in db.execute(stmt).all()
    ]


@app.post("/api/departments")
def create_department(body: DepartmentIn, db: Session = Depends(get_db), user: User = Depends(require_roles("Admin", "HR"))):
    name = body.name.strip()
    if not name:
        raise HTTPException(422, "Department name is required")
    if db.scalar(select(Department).where(func.lower(Department.name) == name.lower())):
        raise HTTPException(409, "Department already exists")
    item = Department(name=name, description=body.description.strip())
    db.add(item)
    db.flush()
    audit(db, user, "create", "department", item.id, name)
    db.commit()
    return {"id": item.id, "name": item.name, "description": item.description, "employee_count": 0}


@app.delete("/api/departments/{item_id}")
def delete_department(item_id: int, db: Session = Depends(get_db), user: User = Depends(require_roles("Admin", "HR"))):
    item = db.get(Department, item_id)
    if not item:
        raise HTTPException(404, "Department not found")
    if db.scalar(select(func.count(Employee.id)).where(Employee.department_id == item_id)):
        raise HTTPException(409, "Move employees to another department before deleting this department")
    name = item.name
    db.delete(item)
    audit(db, user, "delete", "department", item_id, name)
    db.commit()
    return {"ok": True}


@app.get("/api/employees")
def employees(
    search: str = "",
    department_id: int | None = None,
    active: bool | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(auth_user),
):
    stmt = select(Employee).options(joinedload(Employee.department))
    if search:
        stmt = stmt.where(
            (Employee.name.ilike(f"%{search}%"))
            | (Employee.email.ilike(f"%{search}%"))
            | (Employee.employee_code.ilike(f"%{search}%"))
        )
    if department_id:
        stmt = stmt.where(Employee.department_id == department_id)
    if active is not None:
        stmt = stmt.where(Employee.is_active == active)
    return [employee_json(e) for e in db.scalars(stmt.order_by(Employee.name)).all()]


@app.post("/api/employees")
def create_employee(body: EmployeeIn, db: Session = Depends(get_db), user: User = Depends(require_roles("Admin", "HR"))):
    data = body.model_dump()
    data["email"] = data["email"].strip().lower()
    data["name"] = data["name"].strip()
    data["employee_code"] = data["employee_code"].strip() or f"EMP-{int(datetime.now(timezone.utc).timestamp())}"
    if data["department_id"] is not None and not db.get(Department, data["department_id"]):
        raise HTTPException(404, "Department not found")
    if db.scalar(select(Employee).where((func.lower(Employee.email) == data["email"]) | (Employee.employee_code == data["employee_code"]))):
        raise HTTPException(409, "Email or employee code already exists")
    item = Employee(**data)
    db.add(item)
    try:
        db.flush()
        audit(db, user, "create", "employee", item.id, item.employee_code)
        db.commit()
        db.refresh(item)
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Email or employee code already exists")
    item = db.scalar(select(Employee).options(joinedload(Employee.department)).where(Employee.id == item.id))
    return employee_json(item)


@app.put("/api/employees/{item_id}")
def update_employee(item_id: int, body: EmployeeIn, db: Session = Depends(get_db), user: User = Depends(require_roles("Admin", "HR"))):
    item = db.get(Employee, item_id)
    if not item:
        raise HTTPException(404, "Employee not found")
    data = body.model_dump()
    data["email"] = data["email"].strip().lower()
    data["name"] = data["name"].strip()
    code = data["employee_code"].strip()
    if data["department_id"] is not None and not db.get(Department, data["department_id"]):
        raise HTTPException(404, "Department not found")
    dup_filter = func.lower(Employee.email) == data["email"]
    if code:
        dup_filter = dup_filter | (Employee.employee_code == code)
    if db.scalar(select(Employee).where(Employee.id != item_id, dup_filter)):
        raise HTTPException(409, "Email or employee code already exists")
    for key, value in data.items():
        if key == "employee_code":
            if not code:
                continue
            value = code
        setattr(item, key, value)
    try:
        audit(db, user, "update", "employee", item.id, item.employee_code)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Email or employee code already exists")
    item = db.scalar(select(Employee).options(joinedload(Employee.department)).where(Employee.id == item_id))
    return employee_json(item)


@app.delete("/api/employees/{item_id}")
def deactivate_employee(item_id: int, db: Session = Depends(get_db), user: User = Depends(require_roles("Admin", "HR"))):
    item = db.get(Employee, item_id)
    if not item:
        raise HTTPException(404, "Employee not found")
    item.is_active = False
    audit(db, user, "deactivate", "employee", item.id, item.employee_code)
    db.commit()
    return {"ok": True}


@app.get("/api/employees/{item_id}/summary")
def employee_summary(item_id: int, db: Session = Depends(get_db), user: User = Depends(auth_user)):
    emp = db.scalar(select(Employee).options(joinedload(Employee.department)).where(Employee.id == item_id))
    if not emp:
        raise HTTPException(404, "Employee not found")
    att_rows = db.scalars(
        select(Attendance)
        .where(Attendance.employee_id == item_id)
        .order_by(Attendance.attendance_date.desc(), Attendance.id.desc())
    ).all()
    breakdown = {s: 0 for s in ALL_STATUSES}
    for a in att_rows:
        if a.status in breakdown:
            breakdown[a.status] += 1
    present_count = sum(a.status in PRESENT_STATUSES for a in att_rows)
    att_rate = round(present_count / max(1, len(att_rows)) * 100, 1) if att_rows else 0.0
    leave_rows = db.scalars(
        select(Leave)
        .where(Leave.employee_id == item_id)
        .order_by(Leave.start_date.desc(), Leave.id.desc())
    ).all()
    perf_rows = db.scalars(
        select(PerformanceRecord)
        .where(PerformanceRecord.employee_id == item_id)
        .order_by(PerformanceRecord.review_period.desc(), PerformanceRecord.id.desc())
    ).all()
    return {
        "employee": employee_json(emp),
        "attendance_rate": att_rate,
        "attendance_total": len(att_rows),
        "status_breakdown": breakdown,
        "recent_attendance": [attendance_row_json(a, emp) for a in att_rows[:12]],
        "leaves": [
            {
                "id": l.id,
                "start_date": l.start_date,
                "end_date": l.end_date,
                "leave_type": l.leave_type,
                "reason": l.reason,
                "status": l.status,
            }
            for l in leave_rows
        ],
        "performance": [
            {
                "id": p.id,
                "review_period": p.review_period,
                "metric_name": p.metric_name,
                "metric_value": p.metric_value,
                "reviewer": p.reviewer,
                "notes": p.notes,
            }
            for p in perf_rows
        ],
    }


@app.get("/api/attendance/template")
def attendance_template(user: User = Depends(auth_user)):
    return Response(
        content=TEMPLATE_CSV,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="attendance-import-template.csv"'},
    )


@app.get("/api/attendance")
def attendance(
    start_date: date | None = None,
    end_date: date | None = None,
    department_id: int | None = None,
    employee_id: int | None = None,
    include_inactive: bool = False,
    db: Session = Depends(get_db),
    user: User = Depends(auth_user),
):
    stmt = (
        select(Attendance, Employee)
        .join(Employee, Attendance.employee_id == Employee.id)
        .options(joinedload(Employee.department))
    )
    if not include_inactive:
        stmt = stmt.where(Employee.is_active == True)
    if start_date:
        stmt = stmt.where(Attendance.attendance_date >= start_date)
    if end_date:
        stmt = stmt.where(Attendance.attendance_date <= end_date)
    if department_id:
        stmt = stmt.where(Employee.department_id == department_id)
    if employee_id:
        stmt = stmt.where(Attendance.employee_id == employee_id)
    rows = db.execute(stmt.order_by(Attendance.attendance_date.desc(), Attendance.id.desc())).all()
    return [attendance_row_json(a, e) for a, e in rows]


@app.post("/api/attendance")
def record_attendance(body: AttendanceIn, db: Session = Depends(get_db), user: User = Depends(require_roles("Admin", "HR", "Manager"))):
    normalized_status = VALID_STATUSES.get(body.status.strip().lower())
    if not normalized_status:
        raise HTTPException(422, "Unsupported attendance status")
    emp = db.scalar(select(Employee).options(joinedload(Employee.department)).where(Employee.id == body.employee_id))
    if not emp:
        raise HTTPException(404, "Employee not found")
    check_in = body.check_in.strip() or None if body.check_in else None
    item = db.scalar(select(Attendance).where(Attendance.employee_id == body.employee_id, Attendance.attendance_date == body.attendance_date))
    if item:
        item.status = normalized_status
        item.check_in = check_in
        item.remarks = body.remarks
        action = "correct"
    else:
        item = Attendance(
            employee_id=body.employee_id,
            attendance_date=body.attendance_date,
            status=normalized_status,
            check_in=check_in,
            remarks=body.remarks,
            recorded_by=user.username,
        )
        db.add(item)
        action = "create"
    db.flush()
    audit(db, user, action, "attendance", item.id, f"{emp.employee_code} {body.attendance_date} -> {normalized_status}")
    db.commit()
    db.refresh(item)
    return attendance_row_json(item, emp)


@app.post("/api/attendance/bulk")
def bulk_attendance(body: BulkAttendanceIn, db: Session = Depends(get_db), user: User = Depends(require_roles("Admin", "HR", "Manager"))):
    normalized_status = VALID_STATUSES.get(body.status.strip().lower())
    if not normalized_status:
        raise HTTPException(422, "Unsupported attendance status")
    if body.department_id is not None and not db.get(Department, body.department_id):
        raise HTTPException(404, "Department not found")
    emp_stmt = select(Employee).where(Employee.is_active == True)
    if body.department_id:
        emp_stmt = emp_stmt.where(Employee.department_id == body.department_id)
    targets = db.scalars(emp_stmt).all()
    existing_ids = set(
        db.scalars(
            select(Attendance.employee_id).where(Attendance.attendance_date == body.attendance_date)
        ).all()
    )
    check_in = None if normalized_status in ("Absent", "Leave") else (body.check_in.strip() or None if body.check_in else None)
    created = 0
    skipped = 0
    for emp in targets:
        if emp.id in existing_ids:
            skipped += 1
            continue
        db.add(Attendance(
            employee_id=emp.id,
            attendance_date=body.attendance_date,
            status=normalized_status,
            check_in=check_in,
            remarks=body.remarks.strip(),
            recorded_by=user.username,
        ))
        created += 1
    audit(db, user, "bulk_create", "attendance", body.attendance_date.isoformat(), f"status={normalized_status}; created={created}; skipped={skipped}")
    db.commit()
    return {"created": created, "skipped": skipped, "status": normalized_status, "attendance_date": body.attendance_date}


@app.post("/api/attendance/import")
async def import_attendance(file: UploadFile = File(...), db: Session = Depends(get_db), user: User = Depends(require_roles("Admin", "HR"))):
    content = await file.read()
    filename = (file.filename or "").lower()
    try:
        if filename.endswith(".csv"):
            rows = list(csv.DictReader(io.StringIO(content.decode("utf-8-sig"))))
        elif filename.endswith((".xlsx", ".xlsm")):
            from openpyxl import load_workbook
            sheet = load_workbook(io.BytesIO(content), read_only=True, data_only=True).active
            values = list(sheet.iter_rows(values_only=True))
            if not values or not values[0]:
                raise HTTPException(400, "Uploaded spreadsheet is empty")
            headers = [str(h).strip().lower().replace(" ", "_") if h is not None else "" for h in values[0]]
            rows = [dict(zip(headers, row)) for row in values[1:] if any(v is not None for v in row)]
        else:
            raise HTTPException(400, "Upload a .xlsx, .xlsm, or .csv file")
        count = 0
        errors = []
        for index, row in enumerate(rows, 2):
            try:
                raw_code = row.get("employee_code") if row.get("employee_code") is not None else row.get("employee")
                code = str(raw_code).strip() if raw_code is not None else ""
                if not code:
                    raise ValueError("Missing employee_code")
                emp = db.scalar(select(Employee).where((Employee.employee_code == code) | (func.lower(Employee.email) == code.lower())))
                if not emp:
                    raise ValueError(f"Unknown employee code/email: {code}")
                raw_date = row.get("attendance_date") if row.get("attendance_date") is not None else row.get("date")
                if raw_date is None or str(raw_date).strip() == "":
                    raise ValueError("Missing attendance_date")
                day = raw_date.date() if isinstance(raw_date, datetime) else raw_date if isinstance(raw_date, date) else date.fromisoformat(str(raw_date)[:10])
                raw_status = str(row.get("status") or "").strip().lower()
                status = VALID_STATUSES.get(raw_status)
                if not status:
                    raise ValueError("Status must be Present, Absent, Leave, Late or Half day")
                raw_check_in = row.get("check_in")
                check_in = str(raw_check_in).strip() if raw_check_in is not None else ""
                check_in = check_in or None
                found = db.scalar(select(Attendance).where(Attendance.employee_id == emp.id, Attendance.attendance_date == day))
                if found:
                    found.status = status
                    found.check_in = check_in
                else:
                    db.add(Attendance(employee_id=emp.id, attendance_date=day, status=status, check_in=check_in, recorded_by=user.username))
                count += 1
            except Exception as exc:
                errors.append({"row": index, "error": str(exc)})
        audit(db, user, "import", "attendance", count, f"Imported {count} rows; {len(errors)} error(s)")
        db.commit()
        return {"imported": count, "errors": errors}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(400, f"Could not read upload: {exc}")


LEAVE_QUOTAS = {
    "Annual": int(os.getenv("LEAVE_QUOTA_ANNUAL", "12")),
    "Sick": int(os.getenv("LEAVE_QUOTA_SICK", "6")),
    "Personal": int(os.getenv("LEAVE_QUOTA_PERSONAL", "6")),
}
TOTAL_PAID_LEAVE_QUOTA = sum(LEAVE_QUOTAS.values())


@app.get("/api/leaves/balance/{employee_id}")
def leave_balance(
    employee_id: int,
    year: int | None = Query(None, ge=2000, le=2100),
    db: Session = Depends(get_db),
    user: User = Depends(auth_user),
):
    emp = db.scalar(select(Employee).options(joinedload(Employee.department)).where(Employee.id == employee_id))
    if not emp:
        raise HTTPException(404, "Employee not found")
    target_year = year or date.today().year
    year_start = date(target_year, 1, 1)
    year_end = date(target_year, 12, 31)
    all_leaves = db.scalars(
        select(Leave)
        .where(Leave.employee_id == employee_id)
        .order_by(Leave.start_date.desc(), Leave.id.desc())
    ).all()

    used_by_type = {k: 0 for k in LEAVE_QUOTAS}
    used_by_type["Unpaid"] = 0
    pending_by_type = {k: 0 for k in LEAVE_QUOTAS}
    pending_by_type["Unpaid"] = 0
    used_total = 0
    pending_total = 0
    rejected_count = 0

    for l in all_leaves:
        if l.status == "Rejected":
            if l.start_date.year == target_year or l.end_date.year == target_year:
                rejected_count += 1
            continue
        overlap_start = max(l.start_date, year_start)
        overlap_end = min(l.end_date, year_end)
        if overlap_end < overlap_start:
            continue
        days = (overlap_end - overlap_start).days + 1
        bucket = l.leave_type if l.leave_type in used_by_type else "Personal"
        if l.status == "Approved":
            used_by_type[bucket] += days
            if bucket in LEAVE_QUOTAS:
                used_total += days
        elif l.status == "Pending":
            pending_by_type[bucket] += days
            if bucket in LEAVE_QUOTAS:
                pending_total += days

    remaining_total = max(0, TOTAL_PAID_LEAVE_QUOTA - used_total)
    by_type = [
        {
            "leave_type": lt,
            "total": quota,
            "used": used_by_type[lt],
            "pending": pending_by_type[lt],
            "remaining": max(0, quota - used_by_type[lt]),
        }
        for lt, quota in LEAVE_QUOTAS.items()
    ]
    by_type.append({
        "leave_type": "Unpaid",
        "total": None,
        "used": used_by_type["Unpaid"],
        "pending": pending_by_type["Unpaid"],
        "remaining": None,
    })

    return {
        "employee": employee_json(emp),
        "year": target_year,
        "total_leaves": TOTAL_PAID_LEAVE_QUOTA,
        "used_leaves": used_total,
        "pending_leaves": pending_total,
        "remaining_leaves": remaining_total,
        "rejected_requests": rejected_count,
        "by_type": by_type,
        "history": [
            {
                "id": l.id,
                "start_date": l.start_date,
                "end_date": l.end_date,
                "days": (l.end_date - l.start_date).days + 1,
                "leave_type": l.leave_type,
                "reason": l.reason,
                "status": l.status,
            }
            for l in all_leaves
        ],
    }


@app.get("/api/leaves")
def leaves(
    status: str | None = None,
    employee_id: int | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(auth_user),
):
    stmt = select(Leave, Employee).outerjoin(Employee, Leave.employee_id == Employee.id).order_by(Leave.start_date.desc(), Leave.id.desc())
    if status:
        stmt = stmt.where(Leave.status == status)
    if employee_id:
        stmt = stmt.where(Leave.employee_id == employee_id)
    return [
        {
            "id": l.id,
            "employee_id": l.employee_id,
            "employee": emp.name if emp else "Unknown",
            "start_date": l.start_date,
            "end_date": l.end_date,
            "leave_type": l.leave_type,
            "reason": l.reason,
            "status": l.status,
        }
        for l, emp in db.execute(stmt).all()
    ]


@app.post("/api/leaves")
def create_leave(body: LeaveIn, db: Session = Depends(get_db), user: User = Depends(require_roles("Admin", "HR", "Manager"))):
    if body.end_date < body.start_date:
        raise HTTPException(422, "End date must be on or after start date")
    if body.status not in {"Pending", "Approved", "Rejected"}:
        raise HTTPException(422, "Invalid leave status")
    emp = db.get(Employee, body.employee_id)
    if not emp:
        raise HTTPException(404, "Employee not found")
    item = Leave(**body.model_dump())
    db.add(item)
    db.flush()
    audit(db, user, "create", "leave", item.id, f"{emp.employee_code} {body.leave_type}")
    db.commit()
    return {"id": item.id, **body.model_dump()}


@app.patch("/api/leaves/{item_id}")
def review_leave(item_id: int, status: str, db: Session = Depends(get_db), user: User = Depends(require_roles("Admin", "HR", "Manager"))):
    if status not in {"Approved", "Rejected", "Pending"}:
        raise HTTPException(422, "Invalid leave status")
    item = db.get(Leave, item_id)
    if not item:
        raise HTTPException(404, "Leave not found")
    item.status = status
    audit(db, user, "review", "leave", item_id, status)
    db.commit()
    return {"id": item.id, "status": item.status}


@app.get("/api/performance")
def performance(
    employee_id: int | None = None,
    period: str | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(auth_user),
):
    stmt = (
        select(PerformanceRecord, Employee)
        .outerjoin(Employee, PerformanceRecord.employee_id == Employee.id)
        .order_by(PerformanceRecord.review_period.desc(), PerformanceRecord.id.desc())
    )
    if employee_id:
        stmt = stmt.where(PerformanceRecord.employee_id == employee_id)
    if period:
        stmt = stmt.where(PerformanceRecord.review_period == period)
    return [
        {
            "id": p.id,
            "employee_id": p.employee_id,
            "employee": emp.name if emp else "Unknown",
            "review_period": p.review_period,
            "metric_name": p.metric_name,
            "metric_value": p.metric_value,
            "reviewer": p.reviewer,
            "notes": p.notes,
        }
        for p, emp in db.execute(stmt).all()
    ]


@app.post("/api/performance")
def add_performance(body: PerformanceIn, db: Session = Depends(get_db), user: User = Depends(require_roles("Admin", "HR", "Manager"))):
    if not db.get(Employee, body.employee_id):
        raise HTTPException(404, "Employee not found")
    data = body.model_dump()
    data["review_period"] = data["review_period"].strip()
    data["metric_name"] = data["metric_name"].strip()
    data["reviewer"] = data["reviewer"].strip() or user.name
    if db.scalar(select(PerformanceRecord).where(
        PerformanceRecord.employee_id == data["employee_id"],
        PerformanceRecord.review_period == data["review_period"],
        PerformanceRecord.metric_name == data["metric_name"],
    )):
        raise HTTPException(409, "A record for this employee, period, and metric already exists")
    item = PerformanceRecord(**data)
    db.add(item)
    try:
        db.flush()
        audit(db, user, "create", "performance", item.id, f"{data['review_period']} {data['metric_name']}")
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "A record for this employee, period, and metric already exists")
    return {"id": item.id, **data}


@app.put("/api/performance/{item_id}")
def update_performance(item_id: int, body: PerformanceIn, db: Session = Depends(get_db), user: User = Depends(require_roles("Admin", "HR", "Manager"))):
    item = db.get(PerformanceRecord, item_id)
    if not item:
        raise HTTPException(404, "Performance record not found")
    if not db.get(Employee, body.employee_id):
        raise HTTPException(404, "Employee not found")
    data = body.model_dump()
    data["review_period"] = data["review_period"].strip()
    data["metric_name"] = data["metric_name"].strip()
    data["reviewer"] = data["reviewer"].strip() or item.reviewer or user.name
    if db.scalar(select(PerformanceRecord).where(
        PerformanceRecord.id != item_id,
        PerformanceRecord.employee_id == data["employee_id"],
        PerformanceRecord.review_period == data["review_period"],
        PerformanceRecord.metric_name == data["metric_name"],
    )):
        raise HTTPException(409, "A record for this employee, period, and metric already exists")
    for key, value in data.items():
        setattr(item, key, value)
    try:
        audit(db, user, "update", "performance", item.id, f"{data['review_period']} {data['metric_name']}")
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "A record for this employee, period, and metric already exists")
    return {"id": item.id, **data}


@app.get("/api/dashboard")
def dashboard(
    start_date: date | None = None,
    end_date: date | None = None,
    department_id: int | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(auth_user),
):
    today = date.today()
    start = start_date or today.replace(day=1)
    end = end_date or today
    emp_stmt = select(Employee).options(joinedload(Employee.department)).where(Employee.is_active == True)
    if department_id:
        emp_stmt = emp_stmt.where(Employee.department_id == department_id)
    active = db.scalars(emp_stmt).all()
    emp_map = {e.id: e for e in active}
    ids = list(emp_map.keys())
    att = db.scalars(
        select(Attendance).where(
            Attendance.employee_id.in_(ids or [-1]),
            Attendance.attendance_date >= start,
            Attendance.attendance_date <= end,
        )
    ).all()
    present = sum(a.status in PRESENT_STATUSES for a in att)
    denominator = max(1, len(att))
    pending = db.scalar(select(func.count(Leave.id)).where(Leave.status == "Pending")) or 0

    status_breakdown = {s: 0 for s in ALL_STATUSES}
    by_day: dict[date, list[int]] = {}
    for a in att:
        if a.status in status_breakdown:
            status_breakdown[a.status] += 1
        bucket = by_day.setdefault(a.attendance_date, [0, 0])
        bucket[1] += 1
        if a.status in PRESENT_STATUSES:
            bucket[0] += 1
    daily_trend = [
        {"date": d.isoformat(), "present": vals[0], "total": vals[1], "rate": round(vals[0] / max(1, vals[1]) * 100, 1)}
        for d, vals in sorted(by_day.items())
    ]

    dept_stmt = select(Department).order_by(Department.name)
    if department_id:
        dept_stmt = dept_stmt.where(Department.id == department_id)
    dept_rows = []
    for d in db.scalars(dept_stmt).all():
        members = [e for e in active if e.department_id == d.id]
        member_ids = {e.id for e in members}
        records = [a for a in att if a.employee_id in member_ids]
        dept_present = sum(a.status in PRESENT_STATUSES for a in records)
        dept_rows.append({
            "department": d.name,
            "employees": len(members),
            "present": dept_present,
            "records": len(records),
            "attendance_rate": round(dept_present / max(1, len(records)) * 100, 1),
        })

    recent = sorted(att, key=lambda x: (x.attendance_date, x.id), reverse=True)[:8]
    return {
        "total_employees": len(active),
        "present_today": sum(a.status in PRESENT_STATUSES and a.attendance_date == today for a in att),
        "attendance_rate": round(present / denominator * 100, 1),
        "pending_leaves": pending,
        "records": len(att),
        "by_department": dept_rows,
        "status_breakdown": status_breakdown,
        "daily_trend": daily_trend,
        "recent_attendance": [attendance_row_json(a, emp_map.get(a.employee_id)) for a in recent],
        "range": {"start": start, "end": end},
        "rate_definition": "Present, late and half-day entries divided by all recorded attendance entries in the selected period.",
    }


@app.get("/api/insights")
def insights(
    start_date: date | None = None,
    end_date: date | None = None,
    department_id: int | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(auth_user),
):
    data = dashboard(start_date=start_date, end_date=end_date, department_id=department_id, db=db, user=user)
    start = data["range"]["start"]
    end = data["range"]["end"]
    span_days = max(1, (end - start).days + 1)
    prev_end = start - timedelta(days=1)
    prev_start = prev_end - timedelta(days=span_days - 1)
    prev_data = dashboard(start_date=prev_start, end_date=prev_end, department_id=department_id, db=db, user=user)

    rate = data["attendance_rate"]
    breakdown = data["status_breakdown"]
    notes = [
        f"From {start} to {end}, the recorded attendance rate is {rate:.1f}% across {data['records']} entry(ies).",
        f"Status breakdown: {breakdown['Present']} Present, {breakdown['Late']} Late, {breakdown['Half day']} Half day, {breakdown['Absent']} Absent, {breakdown['Leave']} Leave.",
    ]
    if prev_data["records"] > 0:
        delta = round(rate - prev_data["attendance_rate"], 1)
        direction = "up" if delta > 0 else "down" if delta < 0 else "unchanged compared with"
        if delta == 0:
            notes.append(f"The attendance rate is unchanged compared with the prior period ({prev_start} to {prev_end}, {prev_data['records']} entries).")
        else:
            notes.append(f"Compared with the prior period ({prev_start} to {prev_end}), the attendance rate is {direction} by {abs(delta):.1f} percentage points ({prev_data['attendance_rate']:.1f}%).")
    dept_with_data = [d for d in data["by_department"] if d.get("records", 0) > 0]
    if len(dept_with_data) >= 2:
        top = max(dept_with_data, key=lambda x: x["attendance_rate"])
        low = min(dept_with_data, key=lambda x: x["attendance_rate"])
        if top["department"] != low["department"]:
            notes.append(f"By department, {top['department']} has the highest recorded rate ({top['attendance_rate']:.1f}%) and {low['department']} has the lowest ({low['attendance_rate']:.1f}%).")
    notes.append(f"{data['pending_leaves']} leave request(s) are currently awaiting review.")
    notes.append("These summaries describe validated aggregate records only and do not evaluate individual employees.")
    return {
        "summary": notes,
        "attendance_rate": rate,
        "records": data["records"],
        "status_breakdown": breakdown,
        "range": data["range"],
        "source": "Calculated from recorded attendance and leave data",
    }


@app.get("/api/reports/export")
def export_report(
    format: str = Query("xlsx", pattern="^(xlsx|pdf|csv)$"),
    report_type: str = Query("attendance", pattern="^(attendance|employees|performance)$"),
    start_date: date | None = None,
    end_date: date | None = None,
    department_id: int | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(auth_user),
):
    if report_type == "attendance":
        records = attendance(
            start_date=start_date,
            end_date=end_date,
            department_id=department_id,
            include_inactive=True,
            db=db,
            user=user,
        )
        headers = ["employee_code", "employee", "department", "attendance_date", "status", "check_in", "remarks"]
    elif report_type == "employees":
        stmt = select(Employee).options(joinedload(Employee.department)).order_by(Employee.name)
        if department_id:
            stmt = stmt.where(Employee.department_id == department_id)
        records = [employee_json(e) for e in db.scalars(stmt).all()]
        headers = ["employee_code", "name", "email", "department", "role", "hire_date", "is_active"]
    else:
        records = performance(db=db, user=user)
        headers = ["employee", "employee_id", "review_period", "metric_name", "metric_value", "reviewer", "notes"]
    label = f"{report_type.title()} report"
    output = io.BytesIO()
    if format == "csv":
        text = io.StringIO()
        writer = csv.DictWriter(text, fieldnames=headers)
        writer.writeheader()
        writer.writerows({k: r.get(k) for k in headers} for r in records)
        payload = text.getvalue().encode()
        media = "text/csv"
        name = f"{report_type}-report.csv"
    elif format == "xlsx":
        from openpyxl import Workbook
        wb = Workbook()
        ws = wb.active
        ws.title = report_type.title()
        ws.append(headers)
        for r in records:
            ws.append([str(r.get(k) if r.get(k) is not None else "") for k in headers])
        for col in ws.columns:
            ws.column_dimensions[col[0].column_letter].width = min(34, max(14, max(len(str(c.value or "")) for c in col) + 2))
        wb.save(output)
        payload = output.getvalue()
        media = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        name = f"{report_type}-report.xlsx"
    else:
        from reportlab.lib import colors
        from reportlab.lib.pagesizes import landscape, letter
        from reportlab.lib.styles import getSampleStyleSheet
        from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
        doc = SimpleDocTemplate(output, pagesize=landscape(letter))
        table_data = [headers] + [[str(r.get(k) if r.get(k) is not None else "") for k in headers] for r in records]
        tbl = Table(table_data, repeatRows=1)
        tbl.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#143b3b")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#dce5df")),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f2f6f3")]),
        ]))
        doc.build([Paragraph(label, getSampleStyleSheet()["Title"]), Spacer(1, 12), tbl])
        payload = output.getvalue()
        media = "application/pdf"
        name = f"{report_type}-report.pdf"
    audit(db, user, "export", f"{report_type}_report", name, f"format={format}; records={len(records)}")
    db.commit()
    return StreamingResponse(
        io.BytesIO(payload),
        media_type=media,
        headers={"Content-Disposition": f'attachment; filename="{name}"'},
    )


@app.get("/api/users")
def users(db: Session = Depends(get_db), user: User = Depends(require_roles("Admin"))):
    return [
        {"id": u.id, "username": u.username, "name": u.name, "role": u.role, "is_active": u.is_active}
        for u in db.scalars(select(User).order_by(User.name)).all()
    ]


@app.post("/api/users")
def create_user(body: UserIn, db: Session = Depends(get_db), user: User = Depends(require_roles("Admin"))):
    if body.role not in {"Admin", "HR", "Manager"}:
        raise HTTPException(422, "Role must be Admin, HR or Manager")
    username = body.username.strip().lower()
    if db.scalar(select(User).where(User.username == username)):
        raise HTTPException(409, "User already exists")
    item = User(username=username, name=body.name.strip(), role=body.role, password_hash=hash_password(body.password))
    db.add(item)
    db.flush()
    audit(db, user, "create", "user", item.id, username)
    db.commit()
    return user_dict(item)


@app.patch("/api/users/{item_id}")
def update_user(item_id: int, body: UserUpdate, db: Session = Depends(get_db), user: User = Depends(require_roles("Admin"))):
    item = db.get(User, item_id)
    if not item:
        raise HTTPException(404, "User not found")
    values = body.model_dump(exclude_unset=True)
    if values.get("role") and values["role"] not in {"Admin", "HR", "Manager"}:
        raise HTTPException(422, "Role must be Admin, HR or Manager")
    if item.id == user.id and values.get("is_active") is False:
        raise HTTPException(400, "You cannot deactivate your own account")
    new_password = values.pop("password", None)
    if new_password:
        item.password_hash = hash_password(new_password)
    for key, value in values.items():
        if value is not None:
            setattr(item, key, value.strip() if key == "name" and isinstance(value, str) else value)
    details = "password reset" if new_password else ""
    audit(db, user, "update", "user", item.id, details)
    db.commit()
    return {**user_dict(item), "is_active": item.is_active}


@app.get("/api/audit")
def audit_logs(
    action: str | None = None,
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Admin")),
):
    stmt = select(AuditLog).order_by(AuditLog.created_at.desc(), AuditLog.id.desc())
    if action:
        stmt = stmt.where(AuditLog.action == action)
    return [
        {
            "id": l.id,
            "actor": l.actor,
            "action": l.action,
            "entity": l.entity,
            "entity_id": l.entity_id,
            "details": l.details,
            "created_at": l.created_at,
        }
        for l in db.scalars(stmt.limit(limit)).all()
    ]


from .routes.ai_routes import create_ai_router  # noqa: E402

app.include_router(create_ai_router(auth_user))
