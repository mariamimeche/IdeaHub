import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone

import bcrypt

from config import DB_FILE


def now() -> str:
    return datetime.now(timezone.utc).isoformat()


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


@contextmanager
def db():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def rows(cur) -> list[dict]:
    return [dict(r) for r in cur.fetchall()]


def one(cur) -> dict | None:
    r = cur.fetchone()
    return dict(r) if r else None


SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'member',
    full_name TEXT NOT NULL DEFAULT '',
    bio TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS ideas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    is_featured INTEGER NOT NULL DEFAULT 0,
    rejection_reason TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    published_at TEXT,
    updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS votes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    idea_id INTEGER NOT NULL,
    UNIQUE(user_id, idea_id)
);
CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    idea_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    username TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL
);
"""


def init_db():
    """Create tables, and add demo data only the first time."""
    with db() as conn:
        conn.executescript(SCHEMA)
        if conn.execute("SELECT COUNT(*) FROM users").fetchone()[0] > 0:
            return
        demo_users = [
            ("admin", "admin@gmail.com", "admin123", "admin", "Owner"),
            ("maria", "maria@gmail.com", "123456", "member", "Maria"),
            ("sara", "sara@gmail.com", "123456", "member", "Sara"),
        ]
        for username, email, pwd, role, full in demo_users:
            conn.execute(
                "INSERT INTO users (username, email, password_hash, role, full_name) "
                "VALUES (?, ?, ?, ?, ?)",
                (username, email, hash_password(pwd), role, full),
            )

        t = now()
        conn.execute(
            "INSERT INTO ideas (user_id, title, description, category, status, "
            "created_at, published_at, updated_at) VALUES (2, ?, ?, 'Event', 'approved', ?, ?, ?)",
            ("Monthly Hackathon", "A 24h hackathon every month for all club members.", t, t, t),
        )
        conn.execute(
            "INSERT INTO ideas (user_id, title, description, category, status, "
            "created_at, updated_at) VALUES (3, ?, ?, 'Event', 'pending', ?, ?)",
            ("Linux Workshop", "An introductory Linux workshop for beginners.", t, t),
        )
        conn.execute(
            "INSERT INTO ideas (user_id, title, description, category, status, "
            "rejection_reason, created_at, updated_at) VALUES (2, ?, ?, 'Project', 'rejected', ?, ?, ?)",
            ("Tech Podcast", "A podcast about technology news.",
             "Too similar to an existing club activity.", t, t),
        )
        conn.execute("INSERT INTO votes (user_id, idea_id) VALUES (2, 1), (3, 1)")
        conn.execute(
            "INSERT INTO comments (user_id, idea_id, content, created_at) VALUES "
            "(3, 1, 'Great idea!', ?), (2, 1, 'Thank you!', ?)",
            (t, t),
        )