"""Database access for EchoVoice.

Local development keeps using a single SQLite file, exactly as before. When a
PostgreSQL URL is present in ``ECHOVOICE_DATABASE_URL`` (or the ``DATABASE_URL``
that Render/Neon/Supabase provide), the backend uses that server instead, which
is what a deployed instance needs because its local disk is ephemeral.

The rest of the backend is written against the small sqlite3 API (``?``
placeholders, ``with conn:`` as a transaction scope, ``conn.execute(...)``), so
``PostgresConnection`` adapts psycopg3 to that surface instead of rewriting
every query. Only genuinely dialect-specific pieces live here: timestamp SQL,
case-insensitive uniqueness, and column migration.
"""

from __future__ import annotations

import os
import sqlite3
from typing import Any, Iterable

_DEFAULT_SQLITE_PATH = os.path.join(
    os.path.dirname(os.path.abspath(__file__)), "echovoice.db"
)

DATABASE_URL = (
    os.environ.get("ECHOVOICE_DATABASE_URL")
    or os.environ.get("DATABASE_URL")
    or ""
).strip()
IS_POSTGRES = DATABASE_URL.startswith(("postgres://", "postgresql://"))
SQLITE_PATH = os.environ.get("ECHOVOICE_DB_PATH", _DEFAULT_SQLITE_PATH)

# Timestamp expressions used in DDL defaults and INSERT statements. Both
# produce a sortable UTC text value, matching the ISO strings the Python code
# writes for auth_session.expires_at.
if IS_POSTGRES:
    SQL_NOW = """to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS')"""
    SQL_DATE = """to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD')"""
else:
    SQL_NOW = "datetime('now')"
    SQL_DATE = "date('now')"


def connect():
    """Open a database connection for one request."""
    if IS_POSTGRES:
        return _connect_postgres()
    conn = sqlite3.connect(SQLITE_PATH)
    conn.row_factory = sqlite3.Row
    # Per-connection setting: the child/session tables use foreign keys and the
    # account tables cascade deletes, so this has to be on for every connection.
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def _connect_postgres():
    try:
        import psycopg
        from psycopg.rows import dict_row
    except ImportError as exc:  # pragma: no cover - depends on environment
        raise RuntimeError(
            "PostgreSQL support requires the psycopg package. "
            "Install it with: pip install 'psycopg[binary]'"
        ) from exc

    return PostgresConnection(psycopg.connect(DATABASE_URL, row_factory=dict_row))


def _translate(sql: str) -> str:
    """Convert sqlite3 qmark placeholders to psycopg's pyformat style.

    None of the backend SQL contains a literal question mark, so a straight
    replacement is safe and keeps every query readable.
    """
    return sql.replace("?", "%s")


class PostgresConnection:
    """A small sqlite3-compatible facade over a psycopg3 connection."""

    dialect = "postgresql"

    def __init__(self, conn: Any):
        self._conn = conn
        self._tx_depth = 0

    def execute(self, sql: str, params: Iterable[Any] = ()):
        cur = self._conn.cursor()
        cur.execute(_translate(sql), tuple(params))
        return cur

    # sqlite3's ``with conn:`` commits or rolls back without closing the
    # connection, and request handlers keep using it afterwards. psycopg's
    # context manager closes the connection, so transactions are managed here.
    def __enter__(self):
        self._tx_depth += 1
        return self

    def __exit__(self, exc_type, exc, tb):
        self._tx_depth -= 1
        if self._tx_depth == 0:
            if exc_type is None:
                self._conn.commit()
            else:
                self._conn.rollback()
        return False

    def close(self):
        try:
            self._conn.close()
        except Exception:
            pass


def is_unique_violation(exc: BaseException) -> bool:
    """True for a duplicate username/email raised by either driver."""
    if isinstance(exc, sqlite3.IntegrityError):
        return "unique" in str(exc).lower()
    return "uniqueviolation" in exc.__class__.__name__.lower()


def ensure_column(conn: Any, table: str, column: str, definition: str) -> bool:
    """Add a column to an older database, returning True if it was missing."""
    if IS_POSTGRES:
        row = conn.execute(
            "SELECT 1 FROM information_schema.columns "
            "WHERE table_name = ? AND column_name = ?",
            (table, column),
        ).fetchone()
        if row is not None:
            return False
        conn.execute(f"ALTER TABLE {table} ADD COLUMN {definition}")
        return True

    columns = {r["name"] for r in conn.execute(f"PRAGMA table_info({table})").fetchall()}
    if column in columns:
        return False
    conn.execute(f"ALTER TABLE {table} ADD COLUMN {definition}")
    return True
