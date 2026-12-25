"""Automated backend checks using Python stdlib unittest against an isolated temporary SQLite DB."""

import asyncio
import io
import os
import sys
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path

from fastapi import HTTPException, UploadFile
from openpyxl import Workbook
from sqlalchemy import select

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

_fd, _temp_db = tempfile.mkstemp(suffix=".db")
os.close(_fd)
os.environ["DATABASE_URL"] = f"sqlite:///{_temp_db.replace(os.sep, '/')}"

from app import database, main, models  # noqa: E402


async def _read_streaming_response(resp) -> bytes:
    chunks = []
    async for chunk in resp.body_iterator:
        chunks.append(chunk if isinstance(chunk, bytes) else chunk.encode("utf-8"))
    return b"".join(chunks)


class AttendanceApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        main.seed()
        with database.SessionLocal() as db:
            cls.admin_id = db.scalar(select(models.User.id).where(models.User.username == "admin@demo.com"))

    @classmethod
    def tearDownClass(cls):
        database.engine.dispose()
        if os.path.exists(_temp_db):
            os.remove(_temp_db)

    def _admin(self, db):
        return db.get(models.User, self.admin_id)

    def test_sqlite_foreign_keys_enabled(self):
        with database.engine.connect() as conn:
            self.assertEqual(conn.exec_driver_sql("PRAGMA foreign_keys").scalar(), 1)

    def test_login_and_change_password(self):
        with database.SessionLocal() as db:
            res = main.login(main.LoginIn(email="ADMIN@demo.com", password="Demo123!"), db=db)
            self.assertIn("access_token", res)
            admin = self._admin(db)
            # Reject wrong current password
            with self.assertRaises(HTTPException) as ctx:
                main.change_password(
                    main.ChangePasswordIn(current_password="WrongPassword1", new_password="NewPassword1!"),
                    db=db,
                    user=admin,
                )
            self.assertEqual(ctx.exception.status_code, 400)
            # Change and restore
            main.change_password(
                main.ChangePasswordIn(current_password="Demo123!", new_password="NewPassword1!"),
                db=db,
                user=admin,
            )
            self.assertIn("access_token", main.login(main.LoginIn(email="admin@demo.com", password="NewPassword1!"), db=db))
            main.change_password(
                main.ChangePasswordIn(current_password="NewPassword1!", new_password="Demo123!"),
                db=db,
                user=admin,
            )

    def test_employee_department_validations_and_reactivate(self):
        with database.SessionLocal() as db:
            admin = self._admin(db)
            # Invalid department returns 404
            with self.assertRaises(HTTPException) as ctx:
                main.create_employee(
                    main.EmployeeIn(name="Bad Dept", email="baddept@demo.com", department_id=99999),
                    db=db,
                    user=admin,
                )
            self.assertEqual(ctx.exception.status_code, 404)

            emp = main.create_employee(
                main.EmployeeIn(name="  Temp Tester ", email=" TEMP.TEST@Demo.COM "),
                db=db,
                user=admin,
            )
            self.assertEqual(emp["email"], "temp.test@demo.com")
            self.assertEqual(emp["name"], "Temp Tester")
            self.assertTrue(emp["employee_code"].startswith("EMP-"))

            # Duplicate email on update returns 409
            with self.assertRaises(HTTPException) as ctx:
                main.update_employee(emp["id"], main.EmployeeIn(name="Dup", email="aarav@demo.com"), db=db, user=admin)
            self.assertEqual(ctx.exception.status_code, 409)

            # Deactivate & reactivate
            main.deactivate_employee(emp["id"], db=db, user=admin)
            deactivated = [e for e in main.employees(active=False, db=db, user=admin) if e["id"] == emp["id"]]
            self.assertEqual(len(deactivated), 1)
            reactivated = main.update_employee(
                emp["id"],
                main.EmployeeIn(name=emp["name"], email=emp["email"], employee_code=emp["employee_code"], is_active=True),
                db=db,
                user=admin,
            )
            self.assertTrue(reactivated["is_active"])

            # Clean up test employee to avoid affecting dashboard counts in other tests
            db.delete(db.get(models.Employee, emp["id"]))
            db.commit()

    def test_department_delete_guard(self):
        with database.SessionLocal() as db:
            admin = self._admin(db)
            eng_id = db.scalar(select(models.Department.id).where(models.Department.name == "Engineering"))
            with self.assertRaises(HTTPException) as ctx:
                main.delete_department(eng_id, db=db, user=admin)
            self.assertEqual(ctx.exception.status_code, 409)

            dept = main.create_department(main.DepartmentIn(name="Temp Dept", description="Temporary"), db=db, user=admin)
            self.assertTrue(main.delete_department(dept["id"], db=db, user=admin)["ok"])

    def test_attendance_import_half_day_and_empty_xlsx(self):
        with database.SessionLocal() as db:
            admin = self._admin(db)
            emp = main.create_employee(
                main.EmployeeIn(employee_code="EMP-IMP", name="Import User", email="import@demo.com"),
                db=db,
                user=admin,
            )
            day_csv = date.today() - timedelta(days=30)
            csv_payload = (
                "employee_code,attendance_date,status,check_in\n"
                f"EMP-IMP,{day_csv.isoformat()},HALF DAY,\n"
                f"EMP-IMP,{(day_csv - timedelta(days=1)).isoformat()},half day,09:15\n"
                f"UNKNOWN,{day_csv.isoformat()},Present,09:00\n"
            ).encode("utf-8")
            result = asyncio.run(main.import_attendance(UploadFile(filename="imp.csv", file=io.BytesIO(csv_payload)), db=db, user=admin))
            self.assertEqual(result["imported"], 2)
            self.assertEqual(len(result["errors"]), 1)
            self.assertEqual(result["errors"][0]["row"], 4)

            row1 = db.scalar(select(models.Attendance).where(models.Attendance.employee_id == emp["id"], models.Attendance.attendance_date == day_csv))
            self.assertEqual(row1.status, "Half day")
            self.assertIsNone(row1.check_in)

            # Empty xlsx returns 400
            wb_empty = Workbook()
            buf_empty = io.BytesIO()
            wb_empty.save(buf_empty)
            buf_empty.seek(0)
            with self.assertRaises(HTTPException) as ctx:
                asyncio.run(main.import_attendance(UploadFile(filename="empty.xlsx", file=buf_empty), db=db, user=admin))
            self.assertEqual(ctx.exception.status_code, 400)

            # Valid xlsx with None check_in
            wb = Workbook()
            ws = wb.active
            ws.append(["employee_code", "attendance_date", "status", "check_in"])
            ws.append(["EMP-IMP", "2026-10-01", "Half day", None])
            buf = io.BytesIO()
            wb.save(buf)
            buf.seek(0)
            res_xl = asyncio.run(main.import_attendance(UploadFile(filename="ok.xlsx", file=buf), db=db, user=admin))
            self.assertEqual(res_xl["imported"], 1)
            self.assertEqual(res_xl["errors"], [])
            row_xl = db.scalar(select(models.Attendance).where(models.Attendance.employee_id == emp["id"], models.Attendance.attendance_date == date(2026, 10, 1)))
            self.assertEqual(row_xl.status, "Half day")
            self.assertIsNone(row_xl.check_in)

            # Deactivated employee excluded from /attendance but included in CSV export
            main.deactivate_employee(emp["id"], db=db, user=admin)
            active_rows = main.attendance(start_date=date(2026, 10, 1), end_date=date(2026, 10, 1), db=db, user=admin)
            self.assertFalse(any(r["employee_id"] == emp["id"] for r in active_rows))
            resp = main.export_report(format="csv", report_type="attendance", start_date=date(2026, 10, 1), end_date=date(2026, 10, 1), db=db, user=admin)
            csv_out = asyncio.run(_read_streaming_response(resp)).decode("utf-8")
            self.assertIn("EMP-IMP", csv_out)

            # Template download
            tpl = main.attendance_template(user=admin)
            self.assertIn("employee_code,attendance_date,status,check_in", tpl.body.decode("utf-8"))

            db.delete(db.get(models.Employee, emp["id"]))
            db.commit()

    def test_performance_create_duplicate_and_update(self):
        with database.SessionLocal() as db:
            admin = self._admin(db)
            emp_id = db.scalar(select(models.Employee.id).limit(1))
            rec = main.add_performance(
                main.PerformanceIn(employee_id=emp_id, review_period="2026-09", metric_name="Quality", metric_value=82.5, notes="Good"),
                db=db,
                user=admin,
            )
            with self.assertRaises(HTTPException) as ctx:
                main.add_performance(
                    main.PerformanceIn(employee_id=emp_id, review_period="2026-09", metric_name="Quality", metric_value=90),
                    db=db,
                    user=admin,
                )
            self.assertEqual(ctx.exception.status_code, 409)

            updated = main.update_performance(
                rec["id"],
                main.PerformanceIn(employee_id=emp_id, review_period="2026-09", metric_name="Quality", metric_value=91, notes="Updated"),
                db=db,
                user=admin,
            )
            self.assertEqual(updated["metric_value"], 91)
            self.assertEqual(updated["notes"], "Updated")

            db.delete(db.get(models.PerformanceRecord, rec["id"]))
            db.commit()

    def test_dashboard_trend_breakdown_and_insights(self):
        with database.SessionLocal() as db:
            admin = self._admin(db)
            today = date.today()
            start = today - timedelta(days=13)
            dash = main.dashboard(start_date=start, end_date=today, db=db, user=admin)
            self.assertGreater(dash["records"], 0)
            self.assertGreater(len(dash["daily_trend"]), 0)
            self.assertEqual(sum(dash["status_breakdown"].values()), dash["records"])

            eng_id = db.scalar(select(models.Department.id).where(models.Department.name == "Engineering"))
            dash_eng = main.dashboard(start_date=start, end_date=today, department_id=eng_id, db=db, user=admin)
            self.assertEqual(len(dash_eng["by_department"]), 1)
            self.assertEqual(dash_eng["by_department"][0]["department"], "Engineering")

            ins = main.insights(start_date=start, end_date=today, db=db, user=admin)
            self.assertIn("summary", ins)
            self.assertIn("status_breakdown", ins)
            self.assertGreaterEqual(len(ins["summary"]), 3)

    def test_audit_filter_and_user_update(self):
        with database.SessionLocal() as db:
            admin = self._admin(db)
            logs = main.audit_logs(action="create", limit=20, db=db, user=admin)
            self.assertTrue(all(l["action"] == "create" for l in logs))

            new_user = main.create_user(
                main.UserIn(username="hr.temp@demo.com", name="Temp HR", password="TempPassword1!", role="HR"),
                db=db,
                user=admin,
            )
            patched = main.update_user(
                new_user["id"],
                main.UserUpdate(name="Temp Manager", role="Manager", password="ResetPassword1!"),
                db=db,
                user=admin,
            )
            self.assertEqual(patched["name"], "Temp Manager")
            self.assertEqual(patched["role"], "Manager")
            self.assertIn("access_token", main.login(main.LoginIn(email="hr.temp@demo.com", password="ResetPassword1!"), db=db))

            db.delete(db.get(models.User, new_user["id"]))
            db.commit()

    def test_employee_summary_and_bulk_attendance(self):
        with database.SessionLocal() as db:
            admin = self._admin(db)
            emp_id = db.scalar(select(models.Employee.id).limit(1))
            summary = main.employee_summary(emp_id, db=db, user=admin)
            self.assertEqual(summary["employee"]["id"], emp_id)
            self.assertEqual(sum(summary["status_breakdown"].values()), summary["attendance_total"])
            self.assertIn("recent_attendance", summary)
            self.assertIn("leaves", summary)
            self.assertIn("performance", summary)

            target_day = date.today() + timedelta(days=45)
            # First bulk call creates rows for all active employees
            res1 = main.bulk_attendance(
                main.BulkAttendanceIn(attendance_date=target_day, status="Present", check_in="09:05"),
                db=db,
                user=admin,
            )
            self.assertGreater(res1["created"], 0)
            self.assertEqual(res1["skipped"], 0)
            # Second bulk call skips all already-recorded employees
            res2 = main.bulk_attendance(
                main.BulkAttendanceIn(attendance_date=target_day, status="Absent"),
                db=db,
                user=admin,
            )
            self.assertEqual(res2["created"], 0)
            self.assertEqual(res2["skipped"], res1["created"])

            # Filter attendance & leaves by employee_id
            emp_att = main.attendance(employee_id=emp_id, db=db, user=admin)
            self.assertTrue(all(r["employee_id"] == emp_id for r in emp_att))
            emp_leaves = main.leaves(employee_id=emp_id, db=db, user=admin)
            self.assertTrue(all(r["employee_id"] == emp_id for r in emp_leaves))

            # Clean up synthetic future rows
            for row in db.scalars(select(models.Attendance).where(models.Attendance.attendance_date == target_day)).all():
                db.delete(row)
            db.commit()

    def test_ai_data_context_rbac_and_service(self):
        from unittest.mock import patch
        from app.services import ai_data_service, ai_service
        from app.schemas.ai_schemas import AIChatRequest

        with database.SessionLocal() as db:
            admin = self._admin(db)
            admin_ctx, admin_sources = ai_data_service.build_hr_context(db, admin)
            self.assertIn("employees", admin_ctx)
            self.assertIn("today_attendance", admin_ctx)
            self.assertIn("month_attendance", admin_ctx)
            self.assertIn("performance_aggregate", admin_ctx)
            self.assertIn("admin_audit_total_events", admin_ctx)
            self.assertIn("audit_logs", admin_sources)
            # Ensure no password hashes or email addresses leak into AI context
            ctx_text = str(admin_ctx)
            self.assertNotIn("password_hash", ctx_text)
            self.assertNotIn("@demo.com", ctx_text)

            # Non-admin role must NOT receive audit_logs info
            hr_user = models.User(id=999, username="hr@test.local", password_hash="x", name="HR", role="HR", is_active=True)
            hr_ctx, hr_sources = ai_data_service.build_hr_context(db, hr_user)
            self.assertNotIn("admin_audit_total_events", hr_ctx)
            self.assertNotIn("audit_logs", hr_sources)

            # Verify AI routes are registered on FastAPI app OpenAPI schema
            route_paths = set(main.app.openapi()["paths"].keys())
            self.assertIn("/api/ai/status", route_paths)
            self.assertIn("/api/ai/chat", route_paths)
            self.assertIn("/api/ai/chats", route_paths)
            self.assertIn("/api/ai/chats/{chat_id}", route_paths)

            # Verify system prompt includes guardrails & follow-ups work
            prompt = ai_service.build_system_prompt(admin_ctx)
            self.assertIn("READ-ONLY", prompt)
            self.assertIn("Never score", prompt)
            self.assertEqual(len(ai_service.build_follow_ups("How many leave requests are pending?")), 3)

            # Verify graceful offline status handling when Ollama is unreachable
            with patch("urllib.request.urlopen", side_effect=OSError("connection refused")):
                st = ai_service.get_ai_status()
                self.assertFalse(st["available"])
                self.assertFalse(st["model_installed"])

            # Verify request schema validation
            req = AIChatRequest(message="How many employees are currently active?", history=[])
            self.assertEqual(req.message, "How many employees are currently active?")

    def test_ai_chat_db_persistence_rename_and_delete(self):
        import json
        from fastapi import HTTPException
        from app.models import AIChatMessage, AIChatSession
        from app.schemas.ai_schemas import AIChatUpdate

        with database.SessionLocal() as db:
            admin = self._admin(db)
            other_user = main.create_user(
                main.UserIn(username="other.ai@demo.com", name="Other AI User", password="OtherPassword1!", role="HR"),
                db=db,
                user=admin,
            )
            other_obj = db.get(models.User, other_user["id"])

            # Create a saved session & messages directly (same schema used by POST /api/ai/chat)
            s = AIChatSession(user_id=admin.id, title="Initial title", description="")
            db.add(s)
            db.flush()
            db.add(AIChatMessage(session_id=s.id, role="user", content="How many active employees?"))
            db.add(AIChatMessage(
                session_id=s.id,
                role="assistant",
                content="There are 5 active employees.",
                model="qwen2.5:3b",
                sources=json.dumps(["employees"]),
                follow_ups=json.dumps(["Give me today's attendance summary."]),
            ))
            db.commit()

            # Verify rename & description update persisted
            s_check = db.get(AIChatSession, s.id)
            self.assertEqual(len(s_check.messages), 2)
            s_check.title = "Headcount Check"
            s_check.description = "Monthly active employee count"
            db.commit()
            db.refresh(s_check)
            self.assertEqual(s_check.title, "Headcount Check")
            self.assertEqual(s_check.description, "Monthly active employee count")

            # Verify ownership isolation helper rejects another user with 404
            from app.routes.ai_routes import _get_owned_session
            with self.assertRaises(HTTPException) as ctx:
                _get_owned_session(db, s.id, other_obj)
            self.assertEqual(ctx.exception.status_code, 404)

            # Verify explicit delete removes session and cascades messages
            db.delete(s_check)
            db.commit()
            self.assertIsNone(db.get(AIChatSession, s.id))
            remaining = db.scalars(select(AIChatMessage).where(AIChatMessage.session_id == s.id)).all()
            self.assertEqual(remaining, [])

            db.delete(other_obj)
            db.commit()

    def test_leave_balance_calculation(self):
        with database.SessionLocal() as db:
            admin = self._admin(db)
            emp = main.create_employee(
                main.EmployeeIn(employee_code="EMP-LB", name="Balance Tester", email="balance@demo.com"),
                db=db,
                user=admin,
            )
            year = date.today().year
            l1 = main.create_leave(
                main.LeaveIn(
                    employee_id=emp["id"],
                    start_date=date(year, 3, 2),
                    end_date=date(year, 3, 4),
                    leave_type="Annual",
                    reason="Trip",
                    status="Approved",
                ),
                db=db,
                user=admin,
            )
            l2 = main.create_leave(
                main.LeaveIn(
                    employee_id=emp["id"],
                    start_date=date(year, 4, 10),
                    end_date=date(year, 4, 11),
                    leave_type="Sick",
                    reason="Rest",
                    status="Pending",
                ),
                db=db,
                user=admin,
            )
            bal = main.leave_balance(emp["id"], year=year, db=db, user=admin)
            self.assertEqual(bal["total_leaves"], 24)
            self.assertEqual(bal["used_leaves"], 3)
            self.assertEqual(bal["pending_leaves"], 2)
            self.assertEqual(bal["remaining_leaves"], 21)
            self.assertEqual(len(bal["history"]), 2)

            db.delete(db.get(models.Leave, l1["id"]))
            db.delete(db.get(models.Leave, l2["id"]))
            db.delete(db.get(models.Employee, emp["id"]))
            db.commit()


if __name__ == "__main__":
    unittest.main()
