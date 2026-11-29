import json
from sqlmodel import Session, create_engine, select

from app import crud
from app.core.config import settings
from app.core.security import DEFAULT_ROLE_PERMISSIONS, UserRole
from app.models import User, UserCreate

connect_args = {"check_same_thread": False} if str(settings.DATABASE_URL).startswith("sqlite") else {}
try:
    engine = create_engine(str(settings.DATABASE_URL), pool_pre_ping=True, connect_args=connect_args)
except Exception as e:
    import logging
    logging.warning(f"Database engine init error: {e}. Falling back to local SQLite.")
    engine = create_engine("sqlite:///./mokarrar.db", pool_pre_ping=True, connect_args={"check_same_thread": False})


def init_db(session: Session) -> None:
    from sqlmodel import SQLModel, text
    import app.modules.procurement.models  # noqa: F401
    import app.modules.webhooks.models  # noqa: F401
    import app.modules.tasks.models  # noqa: F401
    import app.modules.sales.models  # noqa: F401

    SQLModel.metadata.create_all(engine)

    # Cross-DB (SQLite + PostgreSQL) safe column auto-migration
    from sqlalchemy import inspect as sa_inspect
    inspector = sa_inspect(engine)

    user_cols = {c["name"] for c in inspector.get_columns("user")} if inspector.has_table("user") else set()
    user_migrations = [
        ("role", "ALTER TABLE \"user\" ADD COLUMN role VARCHAR(50) DEFAULT 'staff'"),
        ("permissions", "ALTER TABLE \"user\" ADD COLUMN permissions VARCHAR(2000) DEFAULT '[]'"),
        ("location", "ALTER TABLE \"user\" ADD COLUMN location VARCHAR(100) DEFAULT 'central_office'"),
        ("phone_number", "ALTER TABLE \"user\" ADD COLUMN phone_number VARCHAR(50)"),
        ("bale_chat_id", "ALTER TABLE \"user\" ADD COLUMN bale_chat_id VARCHAR(50)"),
        ("avatar_id", "ALTER TABLE \"user\" ADD COLUMN avatar_id VARCHAR(50)"),
    ]
    for col_name, stmt in user_migrations:
        if col_name not in user_cols:
            try:
                session.exec(text(stmt))
                session.commit()
            except Exception:
                session.rollback()

    task_cols = {c["name"] for c in inspector.get_columns("task_records")} if inspector.has_table("task_records") else set()
    task_migrations = [
        ("location", "ALTER TABLE task_records ADD COLUMN location VARCHAR(100) DEFAULT 'central_office'"),
        ("follower_name", "ALTER TABLE task_records ADD COLUMN follower_name VARCHAR(255) DEFAULT ''"),
        ("follower_id", "ALTER TABLE task_records ADD COLUMN follower_id VARCHAR(100) DEFAULT ''"),
        ("is_deleted", "ALTER TABLE task_records ADD COLUMN is_deleted BOOLEAN DEFAULT FALSE"),
        ("deleted_at", "ALTER TABLE task_records ADD COLUMN deleted_at VARCHAR(100) DEFAULT ''"),
        ("requested_due_date", "ALTER TABLE task_records ADD COLUMN requested_due_date VARCHAR(50)"),
        ("extension_reason", "ALTER TABLE task_records ADD COLUMN extension_reason VARCHAR(1000)"),
        ("extension_status", "ALTER TABLE task_records ADD COLUMN extension_status VARCHAR(50)"),
        ("extension_requested_by", "ALTER TABLE task_records ADD COLUMN extension_requested_by VARCHAR(255)"),
        ("extension_requested_at", "ALTER TABLE task_records ADD COLUMN extension_requested_at VARCHAR(100)"),
    ]
    for col_name, stmt in task_migrations:
        if col_name not in task_cols:
            try:
                session.exec(text(stmt))
                session.commit()
            except Exception:
                session.rollback()

    # Pre-seed initial Super Admin ONLY if not exists.
    # No automated demo users or mock accounts are ever re-created (production mode).
    super_admin = session.exec(
        select(User).where(User.email == settings.FIRST_SUPERUSER)
    ).first()
    if not super_admin:
        admin_in = UserCreate(
            email=settings.FIRST_SUPERUSER,
            password=settings.FIRST_SUPERUSER_PASSWORD,
            is_superuser=True,
            role=UserRole.ADMIN.value,
            full_name="مدیر ارشد سامانه (برنامه‌نویس)",
            permissions=json.dumps(DEFAULT_ROLE_PERMISSIONS.get(UserRole.ADMIN.value, [])),
        )
        crud.create_user(session=session, user_create=admin_in)
