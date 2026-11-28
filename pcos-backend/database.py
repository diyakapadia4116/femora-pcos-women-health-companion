import os
import threading
from typing import Optional, Tuple
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker, declarative_base

# Load .env for local development (harmless on Render where real env vars exist)
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

# =========================================================================
# DATABASE CONFIGURATION
# =========================================================================
# On Render set DATABASE_URL to your Supabase connection string, e.g. the
# Session Pooler URL from Supabase > Connect > Session pooler:
#   postgresql://postgres.<ref>:<PASSWORD>@aws-0-<region>.pooler.supabase.com:5432/postgres
# (Render's free tier has no IPv6, so use the pooler host, not db.<ref>.supabase.co)
#
# Locally, with no DATABASE_URL, the app falls back to SQLite.
# =========================================================================

# Query parameters often appended by Supabase/Prisma snippets that psycopg3 rejects
_UNSUPPORTED_PSYCOPG_PARAMS = {"pgbouncer", "supa", "connection_limit", "pool_timeout"}


def _normalize_database_url(url: str) -> str:
    url = (url or "").strip().strip('"').strip("'")
    if not url:
        return "sqlite:///./pcos_local.db"

    lower = url.lower()
    if lower.startswith("postgres://"):
        url = "postgresql+psycopg://" + url[len("postgres://"):]
    elif lower.startswith("postgresql://"):
        url = "postgresql+psycopg://" + url[len("postgresql://"):]
    elif lower.startswith("postgresql+psycopg2://"):
        url = "postgresql+psycopg://" + url[len("postgresql+psycopg2://"):]
    elif lower.startswith("postgresql+psycopg://"):
        url = "postgresql+psycopg://" + url[len("postgresql+psycopg://"):]

    if url.startswith("postgresql+psycopg://"):
        try:
            parts = urlsplit(url)
            if parts.password and parts.password.startswith("[") and parts.password.endswith("]"):
                print("[!] DATABASE_URL warning: password appears wrapped in '[' and ']' brackets. Remove the brackets if copied from Supabase template.")
            if parts.hostname and parts.hostname.startswith("db.") and parts.hostname.endswith(".supabase.co"):
                print("[!] DATABASE_URL warning: direct host db.<ref>.supabase.co is IPv6-only on Supabase free tier and will fail on Render free tier. Use the Session Pooler host (aws-0-<region>.pooler.supabase.com).")
            if parts.query:
                raw_params = parse_qsl(parts.query, keep_blank_values=True)
                filtered = [(k, v) for k, v in raw_params if k.lower() not in _UNSUPPORTED_PSYCOPG_PARAMS]
                if len(filtered) != len(raw_params):
                    removed = [k for k, _ in raw_params if k.lower() in _UNSUPPORTED_PSYCOPG_PARAMS]
                    print(f"[!] DATABASE_URL notice: stripped unsupported psycopg query params {removed}.")
                url = urlunsplit((parts.scheme, parts.netloc, parts.path, urlencode(filtered), parts.fragment))
        except ValueError as exc:
            print(f"[!] DATABASE_URL parsing warning: {exc}. If your password contains @, :, /, or #, URL-encode those characters.")

    return url


DATABASE_URL = _normalize_database_url(os.getenv("DATABASE_URL", ""))
IS_SQLITE = DATABASE_URL.startswith("sqlite")
IS_POSTGRES = DATABASE_URL.startswith("postgresql")

connect_args = {}
if IS_SQLITE:
    connect_args = {"check_same_thread": False, "timeout": 15}
elif IS_POSTGRES:
    # Supabase requires SSL; the pooler (pgbouncer) does not support server-side prepared statements.
    connect_args = {"prepare_threshold": None, "connect_timeout": 10}
    if "sslmode=" not in DATABASE_URL:
        connect_args["sslmode"] = "require"

engine_kwargs = dict(connect_args=connect_args, pool_pre_ping=True, pool_recycle=300)
if IS_POSTGRES:
    # Keep the pool small: Supabase poolers / free tier have tight connection limits.
    engine_kwargs.update(pool_size=3, max_overflow=2)

engine = create_engine(DATABASE_URL, **engine_kwargs)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

_schema_lock = threading.Lock()
_schema_initialized = False


def check_database_connection() -> Tuple[bool, Optional[str]]:
    """Verify live database connectivity with a lightweight SELECT 1 query."""
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True, None
    except Exception as exc:
        return False, str(exc)


def _sync_missing_columns() -> None:
    """Safely add any new model columns missing from pre-existing database tables."""
    inspector = inspect(engine)
    existing_tables = set(inspector.get_table_names())
    preparer = engine.dialect.identifier_preparer

    with engine.begin() as conn:
        for table in Base.metadata.sorted_tables:
            if table.name not in existing_tables:
                continue
            existing_cols = {col["name"] for col in inspector.get_columns(table.name)}
            for col in table.columns:
                if col.name in existing_cols:
                    continue
                col_type_sql = col.type.compile(dialect=engine.dialect)
                table_sql = preparer.quote(table.name)
                col_sql = preparer.quote(col.name)
                # Add as nullable so existing rows never break ALTER TABLE
                conn.execute(text(f"ALTER TABLE {table_sql} ADD COLUMN {col_sql} {col_type_sql}"))
                print(f"[OK] Added missing column {table.name}.{col.name} ({col_type_sql})")


def ensure_database_schema(force: bool = False) -> bool:
    """Create missing tables and sync missing columns idempotently."""
    global _schema_initialized
    if _schema_initialized and not force:
        return True
    with _schema_lock:
        if _schema_initialized and not force:
            return True
        Base.metadata.create_all(bind=engine)
        _sync_missing_columns()
        _schema_initialized = True
        return True


def get_db():
    ensure_database_schema()
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
