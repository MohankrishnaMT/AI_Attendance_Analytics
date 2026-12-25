# Backend checks

The API exposes `/health` and OpenAPI documentation at `/docs`.

Run the automated backend tests (uses an isolated temporary SQLite database, so `backend/attendance.db` is never modified):

```powershell
cd backend
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```
