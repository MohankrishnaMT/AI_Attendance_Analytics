# Database schema bootstrap

The current FastAPI startup calls `Base.metadata.create_all()` from the SQLAlchemy models in `app/models.py`. This creates the initial schema on an empty SQLite or PostgreSQL database. The development seed records are added only when the employee table is empty.

Use Alembic versioned migrations before evolving a deployed database. Do not rely on `create_all()` to update existing tables: it creates missing tables but does not safely alter existing columns or constraints.
