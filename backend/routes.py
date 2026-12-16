from fastapi import APIRouter, Depends, HTTPException

from auth import (
    check_password,
    create_token,
    get_admin,
    get_current_user,
    get_optional_user,
    public_user,
)
from config import CATEGORIES
from database import db, hash_password, now, one, rows
from schemas import (
    IdeaIn,
    LoginIn,
    PinIn,
    ProfileIn,
    RejectIn,
    SignupIn,
    TextIn,
)

router = APIRouter()


# ---------- helpers ----------
def username_of(conn, user_id: int) -> str:
    r = conn.execute("SELECT username FROM users WHERE id = ?", (user_id,)).fetchone()
    return r["username"] if r else "unknown"


def enrich(conn, idea: dict, viewer: dict | None) -> dict:
    idea = dict(idea)
    idea["is_featured"] = bool(idea["is_featured"])
    idea["author"] = username_of(conn, idea["user_id"])
    idea["votes"] = conn.execute(
        "SELECT COUNT(*) FROM votes WHERE idea_id = ?", (idea["id"],)
    ).fetchone()[0]
    idea["comments"] = conn.execute(
        "SELECT COUNT(*) FROM comments WHERE idea_id = ?", (idea["id"],)
    ).fetchone()[0]
    idea["hasVoted"] = bool(viewer) and conn.execute(
        "SELECT 1 FROM votes WHERE idea_id = ? AND user_id = ?", (idea["id"], viewer["id"])
    ).fetchone() is not None
    return idea


def get_idea_or_404(conn, idea_id: int) -> dict:
    idea = one(conn.execute("SELECT * FROM ideas WHERE id = ?", (idea_id,)))
    if idea is None:
        raise HTTPException(404, "Idea not found.")
    return idea


def validate_idea(body) -> tuple[str, str, str]:
    title = body.title.strip()
    description = body.description.strip()
    if not title or not description or not body.category:
        raise HTTPException(400, "Title, description and category are required.")
    if body.category not in CATEGORIES:
        raise HTTPException(400, "Invalid category.")
    return title, description, body.category


# ---------- accounts ----------
@router.get("/health")
def health():
    return {"status": "ok"}


@router.post("/signup")
def signup(body: SignupIn):
    username = body.username.strip()
    email = body.email.strip().lower()
    if not username or not email or not body.password or not body.confirm:
        raise HTTPException(400, "All fields are required.")
    if len(body.password) < 6:
        raise HTTPException(400, "Password must contain at least 6 characters.")
    if body.password != body.confirm:
        raise HTTPException(400, "Passwords do not match.")
    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(400, "Invalid email address.")
    with db() as conn:
        if conn.execute("SELECT 1 FROM users WHERE username = ?", (username,)).fetchone():
            raise HTTPException(400, "Username already taken.")
        if conn.execute("SELECT 1 FROM users WHERE email = ?", (email,)).fetchone():
            raise HTTPException(400, "Email already used.")
        cur = conn.execute(
            "INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)",
            (username, email, hash_password(body.password)),
        )
        user = one(conn.execute("SELECT * FROM users WHERE id = ?", (cur.lastrowid,)))
    return {"token": create_token(user["id"]), "user": public_user(user)}


@router.post("/login")
def login(body: LoginIn):
    email = body.email.strip().lower()
    with db() as conn:
        user = one(conn.execute("SELECT * FROM users WHERE email = ?", (email,)))
    if user is None or not check_password(body.password, user["password_hash"]):
        raise HTTPException(400, "Incorrect email or password.")
    return {"token": create_token(user["id"]), "user": public_user(user)}


@router.get("/me")
def me(user: dict = Depends(get_current_user)):
    return public_user(user)


@router.put("/me")
def update_profile(body: ProfileIn, user: dict = Depends(get_current_user)):
    username = body.username.strip()
    if not username:
        raise HTTPException(400, "Username is required.")
    with db() as conn:
        if conn.execute(
            "SELECT 1 FROM users WHERE username = ? AND id != ?", (username, user["id"])
        ).fetchone():
            raise HTTPException(400, "Username already taken.")
        conn.execute(
            "UPDATE users SET full_name = ?, username = ?, bio = ? WHERE id = ?",
            (body.full_name.strip(), username, body.bio, user["id"]),
        )
        updated = one(conn.execute("SELECT * FROM users WHERE id = ?", (user["id"],)))
    return public_user(updated)


# ---------- public ideas ----------
@router.get("/ideas")
def list_ideas(
    search: str = "",
    category: str = "",
    sort: str = "popular",
    viewer: dict | None = Depends(get_optional_user),
):
    q = search.strip().lower()
    with db() as conn:
        all_ideas = rows(conn.execute("SELECT * FROM ideas WHERE status = 'approved'"))
        result = [
            enrich(conn, i, viewer)
            for i in all_ideas
            if (not category or i["category"] == category)
            and (not q or q in i["title"].lower() or q in i["description"].lower())
        ]
    if sort == "recent":
        result.sort(key=lambda i: i["published_at"] or "", reverse=True)
    else:
        result.sort(key=lambda i: i["votes"], reverse=True)
    result.sort(key=lambda i: not i["is_featured"])
    return result


@router.get("/ideas/{idea_id}")
def get_idea(idea_id: int, viewer: dict | None = Depends(get_optional_user)):
    with db() as conn:
        idea = get_idea_or_404(conn, idea_id)
        if idea["status"] != "approved":
            allowed = viewer and (viewer["role"] == "admin" or viewer["id"] == idea["user_id"])
            if not allowed:
                raise HTTPException(404, "Idea not found.")
        return enrich(conn, idea, viewer)


# ---------- member ideas ----------
@router.post("/ideas")
def propose_idea(body: IdeaIn, user: dict = Depends(get_current_user)):
    title, description, category = validate_idea(body)
    t = now()
    with db() as conn:
        cur = conn.execute(
            "INSERT INTO ideas (user_id, title, description, category, status, created_at, updated_at) "
            "VALUES (?, ?, ?, ?, 'pending', ?, ?)",
            (user["id"], title, description, category, t, t),
        )
        idea = get_idea_or_404(conn, cur.lastrowid)
        return enrich(conn, idea, user)


@router.get("/my-ideas")
def my_ideas(user: dict = Depends(get_current_user)):
    with db() as conn:
        mine = rows(conn.execute(
            "SELECT * FROM ideas WHERE user_id = ? ORDER BY id DESC", (user["id"],)
        ))
        return [enrich(conn, i, user) for i in mine]


@router.put("/ideas/{idea_id}")
def update_idea(idea_id: int, body: IdeaIn, user: dict = Depends(get_current_user)):
    title, description, category = validate_idea(body)
    with db() as conn:
        idea = get_idea_or_404(conn, idea_id)
        if idea["user_id"] != user["id"]:
            raise HTTPException(403, "Access denied.")
        if idea["status"] == "archived":
            raise HTTPException(400, "Archived ideas cannot be edited.")
        conn.execute(
            "UPDATE ideas SET title = ?, description = ?, category = ?, updated_at = ? WHERE id = ?",
            (title, description, category, now(), idea_id),
        )
        if idea["status"] in ("approved", "rejected"):
            conn.execute(
                "UPDATE ideas SET status = 'pending', published_at = NULL, "
                "is_featured = 0, rejection_reason = '' WHERE id = ?",
                (idea_id,),
            )
        return enrich(conn, get_idea_or_404(conn, idea_id), user)


@router.delete("/ideas/{idea_id}")
def withdraw_idea(idea_id: int, user: dict = Depends(get_current_user)):
    with db() as conn:
        idea = get_idea_or_404(conn, idea_id)
        if idea["user_id"] != user["id"] and user["role"] != "admin":
            raise HTTPException(403, "Access denied.")
        conn.execute("DELETE FROM votes WHERE idea_id = ?", (idea_id,))
        conn.execute("DELETE FROM comments WHERE idea_id = ?", (idea_id,))
        conn.execute("DELETE FROM ideas WHERE id = ?", (idea_id,))
    return {"ok": True}


# ---------- votes ----------
@router.post("/ideas/{idea_id}/vote")
def toggle_vote(idea_id: int, user: dict = Depends(get_current_user)):
    with db() as conn:
        idea = get_idea_or_404(conn, idea_id)
        if idea["status"] != "approved":
            raise HTTPException(400, "This idea cannot receive votes.")
        existing = conn.execute(
            "SELECT id FROM votes WHERE idea_id = ? AND user_id = ?", (idea_id, user["id"])
        ).fetchone()
        if existing:
            conn.execute("DELETE FROM votes WHERE id = ?", (existing["id"],))
        else:
            conn.execute(
                "INSERT INTO votes (user_id, idea_id) VALUES (?, ?)", (user["id"], idea_id)
            )
        return enrich(conn, idea, user)


# ---------- comments ----------
@router.get("/ideas/{idea_id}/comments")
def list_comments(idea_id: int):
    with db() as conn:
        cs = rows(conn.execute("SELECT * FROM comments WHERE idea_id = ? ORDER BY id", (idea_id,)))
        return [{**c, "author": username_of(conn, c["user_id"])} for c in cs]


@router.post("/ideas/{idea_id}/comments")
def add_comment(idea_id: int, body: TextIn, user: dict = Depends(get_current_user)):
    content = body.content.strip()
    if not content:
        raise HTTPException(400, "Comment cannot be empty.")
    with db() as conn:
        idea = get_idea_or_404(conn, idea_id)
        if idea["status"] != "approved":
            raise HTTPException(400, "This idea cannot receive comments.")
        cur = conn.execute(
            "INSERT INTO comments (user_id, idea_id, content, created_at) VALUES (?, ?, ?, ?)",
            (user["id"], idea_id, content, now()),
        )
        c = one(conn.execute("SELECT * FROM comments WHERE id = ?", (cur.lastrowid,)))
    return {**c, "author": user["username"]}


@router.delete("/comments/{comment_id}")
def delete_comment(comment_id: int, user: dict = Depends(get_current_user)):
    with db() as conn:
        c = one(conn.execute("SELECT * FROM comments WHERE id = ?", (comment_id,)))
        if c is None:
            raise HTTPException(404, "Comment not found.")
        if c["user_id"] != user["id"] and user["role"] != "admin":
            raise HTTPException(403, "Access denied.")
        conn.execute("DELETE FROM comments WHERE id = ?", (comment_id,))
    return {"ok": True}


# ---------- admin ----------
@router.get("/admin/ideas")
def admin_ideas(status: str = "", admin: dict = Depends(get_admin)):
    with db() as conn:
        all_ideas = rows(conn.execute("SELECT * FROM ideas ORDER BY id DESC"))
        return [enrich(conn, i, None) for i in all_ideas if not status or i["status"] == status]


@router.get("/admin/comments")
def admin_comments(admin: dict = Depends(get_admin)):
    with db() as conn:
        cs = rows(conn.execute("SELECT * FROM comments ORDER BY id DESC"))
        out = []
        for c in cs:
            idea = one(conn.execute("SELECT title FROM ideas WHERE id = ?", (c["idea_id"],)))
            out.append({**c, "author": username_of(conn, c["user_id"]),
                        "idea": idea["title"] if idea else None})
        return out


@router.post("/admin/ideas/{idea_id}/approve")
def approve_idea(idea_id: int, admin: dict = Depends(get_admin)):
    with db() as conn:
        get_idea_or_404(conn, idea_id)
        conn.execute(
            "UPDATE ideas SET status = 'approved', published_at = ?, rejection_reason = '' WHERE id = ?",
            (now(), idea_id),
        )
        return enrich(conn, get_idea_or_404(conn, idea_id), None)


@router.post("/admin/ideas/{idea_id}/reject")
def reject_idea(idea_id: int, body: RejectIn, admin: dict = Depends(get_admin)):
    reason = body.reason.strip()
    if not reason:
        raise HTTPException(400, "A rejection reason is required.")
    with db() as conn:
        get_idea_or_404(conn, idea_id)
        conn.execute(
            "UPDATE ideas SET status = 'rejected', rejection_reason = ?, "
            "is_featured = 0, published_at = NULL WHERE id = ?",
            (reason, idea_id),
        )
        return enrich(conn, get_idea_or_404(conn, idea_id), None)


@router.post("/admin/ideas/{idea_id}/pin")
def pin_idea(idea_id: int, body: PinIn, admin: dict = Depends(get_admin)):
    with db() as conn:
        idea = get_idea_or_404(conn, idea_id)
        if idea["status"] != "approved":
            raise HTTPException(400, "Only approved ideas can be featured.")
        conn.execute(
            "UPDATE ideas SET is_featured = ? WHERE id = ?", (1 if body.pinned else 0, idea_id)
        )
        return enrich(conn, get_idea_or_404(conn, idea_id), None)


@router.post("/admin/ideas/{idea_id}/archive")
def archive_idea(idea_id: int, admin: dict = Depends(get_admin)):
    with db() as conn:
        get_idea_or_404(conn, idea_id)
        conn.execute(
            "UPDATE ideas SET status = 'archived', is_featured = 0 WHERE id = ?", (idea_id,)
        )
        return enrich(conn, get_idea_or_404(conn, idea_id), None)


# ---------- public chat ----------
@router.get("/chat")
def list_chat():
    with db() as conn:
        return rows(conn.execute(
            "SELECT * FROM (SELECT * FROM chat_messages ORDER BY id DESC LIMIT 200) ORDER BY id"
        ))


@router.post("/chat")
def send_chat(body: TextIn, user: dict = Depends(get_current_user)):
    text = body.content.strip()
    if not text:
        raise HTTPException(400, "Message cannot be empty.")
    if len(text) > 500:
        raise HTTPException(400, "Message is too long (500 characters max).")
    with db() as conn:
        cur = conn.execute(
            "INSERT INTO chat_messages (user_id, username, content, created_at) VALUES (?, ?, ?, ?)",
            (user["id"], user["username"], text, now()),
        )
        return one(conn.execute("SELECT * FROM chat_messages WHERE id = ?", (cur.lastrowid,)))


@router.delete("/chat/{message_id}")
def delete_chat(message_id: int, user: dict = Depends(get_current_user)):
    with db() as conn:
        m = one(conn.execute("SELECT * FROM chat_messages WHERE id = ?", (message_id,)))
        if m is None:
            raise HTTPException(404, "Message not found.")
        if m["user_id"] != user["id"] and user["role"] != "admin":
            raise HTTPException(403, "Access denied.")
        conn.execute("DELETE FROM chat_messages WHERE id = ?", (message_id,))
    return {"ok": True}