"""Read-only, predefined database context builder for the AI HR Assistant.

All statistics are calculated deterministically in Python/SQL using the existing
SQLAlchemy models. No unrestricted SQL is ever executed from LLM output.
No sensitive PII (password hashes, user emails, individual employee rankings) is included.
"""

from datetime import date
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..models import Attendance, AuditLog, Department, Employee, Leave, PerformanceRecord, User

PRESENT_STATUSES = ("Present", "Late", "Half day")
ALL_STATUSES = ("Present", "Late", "Half day", "Absent", "Leave")


def _status_counts(rows: list[Attendance]) -> dict[str, int]:
    counts = {s: 0 for s in ALL_STATUSES}
    for r in rows:
        if r.status in counts:
            counts[r.status] += 1
    return counts


def _rate(present: int, total: int) -> float:
    return round((present / max(1, total)) * 100, 1) if total > 0 else 0.0


def build_hr_context(db: Session, user: User) -> tuple[dict, list[str]]:
    """Build a read-only aggregate context dictionary scoped to the caller's role."""
    today = date.today()
    month_start = today.replace(day=1)
    sources: list[str] = []

    # 1. Employees summary (counts only — no personal emails or sensitive fields)
    total_active = db.scalar(select(func.count(Employee.id)).where(Employee.is_active == True)) or 0
    total_inactive = db.scalar(select(func.count(Employee.id)).where(Employee.is_active == False)) or 0
    active_emps = db.scalars(select(Employee).where(Employee.is_active == True)).all()
    active_ids = [e.id for e in active_emps]
    sources.append("employees")

    # 2. Departments & current-month attendance by department
    departments = db.scalars(select(Department).order_by(Department.name)).all()
    month_att = db.scalars(
        select(Attendance).where(
            Attendance.employee_id.in_(active_ids or [-1]),
            Attendance.attendance_date >= month_start,
            Attendance.attendance_date <= today,
        )
    ).all()
    today_att = [a for a in month_att if a.attendance_date == today]
    sources.append("departments")
    sources.append("attendance")

    today_counts = _status_counts(today_att)
    today_present = sum(today_counts[s] for s in PRESENT_STATUSES)
    today_total = len(today_att)

    month_counts = _status_counts(month_att)
    month_present = sum(month_counts[s] for s in PRESENT_STATUSES)
    month_total = len(month_att)

    # Daily trend for current month
    by_day: dict[date, list[int]] = {}
    for a in month_att:
        bucket = by_day.setdefault(a.attendance_date, [0, 0])
        bucket[1] += 1
        if a.status in PRESENT_STATUSES:
            bucket[0] += 1
    daily_trend = [
        {"date": d.isoformat(), "attending": vals[0], "total": vals[1], "rate_pct": _rate(vals[0], vals[1])}
        for d, vals in sorted(by_day.items())
    ]

    dept_stats = []
    for d in departments:
        member_ids = {e.id for e in active_emps if e.department_id == d.id}
        d_rows = [a for a in month_att if a.employee_id in member_ids]
        d_present = sum(a.status in PRESENT_STATUSES for a in d_rows)
        dept_stats.append({
            "department": d.name,
            "active_employees": len(member_ids),
            "month_entries": len(d_rows),
            "month_attending": d_present,
            "month_attendance_rate_pct": _rate(d_present, len(d_rows)),
        })

    dept_with_data = [d for d in dept_stats if d["month_entries"] > 0]
    highest_dept = max(dept_with_data, key=lambda x: x["month_attendance_rate_pct"]) if dept_with_data else None
    lowest_dept = min(dept_with_data, key=lambda x: x["month_attendance_rate_pct"]) if dept_with_data else None

    # 3. Leaves summary
    leave_status_rows = db.execute(select(Leave.status, func.count(Leave.id)).group_by(Leave.status)).all()
    leave_counts = {"Pending": 0, "Approved": 0, "Rejected": 0}
    for st, cnt in leave_status_rows:
        leave_counts[st] = cnt
    pending_distinct_emps = db.scalar(
        select(func.count(func.distinct(Leave.employee_id))).where(Leave.status == "Pending")
    ) or 0
    leave_type_rows = db.execute(
        select(Leave.leave_type, func.count(Leave.id))
        .where(Leave.status == "Pending")
        .group_by(Leave.leave_type)
    ).all()
    pending_by_type = {lt: cnt for lt, cnt in leave_type_rows}
    sources.append("leaves")

    # 4. Performance metrics summary (STRICTLY aggregate — never individual scores/rankings)
    perf_rows = db.execute(
        select(
            PerformanceRecord.review_period,
            PerformanceRecord.metric_name,
            func.count(PerformanceRecord.id),
            func.avg(PerformanceRecord.metric_value),
            func.min(PerformanceRecord.metric_value),
            func.max(PerformanceRecord.metric_value),
        )
        .group_by(PerformanceRecord.review_period, PerformanceRecord.metric_name)
        .order_by(PerformanceRecord.review_period.desc())
        .limit(10)
    ).all()
    performance_summary = [
        {
            "review_period": period,
            "metric_name": metric,
            "record_count": count,
            "average_value": round(float(avg_val), 1) if avg_val is not None else None,
            "min_value": round(float(min_val), 1) if min_val is not None else None,
            "max_value": round(float(max_val), 1) if max_val is not None else None,
        }
        for period, metric, count, avg_val, min_val, max_val in perf_rows
    ]
    sources.append("performance_records")

    context = {
        "as_of_date": today.isoformat(),
        "current_month_range": {"start": month_start.isoformat(), "end": today.isoformat()},
        "requester_role": user.role,
        "employees": {
            "active": total_active,
            "inactive": total_inactive,
        },
        "today_attendance": {
            "date": today.isoformat(),
            "total_recorded": today_total,
            "attending_count": today_present,
            "attendance_rate_pct": _rate(today_present, today_total),
            "breakdown": today_counts,
        },
        "month_attendance": {
            "total_recorded": month_total,
            "attending_count": month_present,
            "overall_attendance_rate_pct": _rate(month_present, month_total),
            "breakdown": month_counts,
            "daily_trend": daily_trend,
        },
        "departments": dept_stats,
        "highest_attendance_department": highest_dept,
        "lowest_attendance_department": lowest_dept,
        "leaves": {
            "status_counts": leave_counts,
            "pending_distinct_employees": pending_distinct_emps,
            "pending_by_type": pending_by_type,
        },
        "performance_aggregate": {
            "note": "Performance metrics are human-entered (0-100 scale). Aggregate statistics only; no individual rankings or automated evaluations.",
            "groups": performance_summary,
        },
        "definitions": {
            "attendance_rate_formula": "(Present + Late + Half day) / Total recorded entries * 100. Absent and Leave count in the denominator. Missing days are not inferred as absences.",
            "Present": "Employee attended the full workday on time.",
            "Late": "Employee attended but checked in after the standard start time. Counted as attending in the rate formula.",
            "Half day": "Employee worked part of the workday (morning or afternoon). Counted as attending in the rate formula.",
            "Absent": "Employee did not attend and no Leave status was recorded. Not counted as attending, stays in the denominator.",
            "Leave": "Employee was on time off. Not counted as attending, stays in the denominator.",
            "dashboard_kpis": {
                "Active employees": "Current count of employees with is_active = True.",
                "Present today": "Count of active employees with Present, Late, or Half day recorded on today's date.",
                "Attendance entries": "Total recorded attendance rows in the selected date range and department.",
                "Leave requests": "Total leave requests currently in Pending status awaiting review.",
            },
        },
    }

    # Admin-only read-only audit count (RBAC enforced before query)
    if user.role == "Admin":
        context["admin_audit_total_events"] = db.scalar(select(func.count(AuditLog.id))) or 0
        sources.append("audit_logs")

    return context, sources
