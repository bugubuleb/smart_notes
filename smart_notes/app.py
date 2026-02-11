import os
import sqlite3

from flask import Flask, jsonify, render_template, request, session
from werkzeug.security import check_password_hash, generate_password_hash


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_FILE = os.path.join(BASE_DIR, "notes.db")

app = Flask(__name__)
app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "dev-secret-change-me")


def get_db():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn


def json_error(message, status, code):
    return jsonify({"ok": False, "error": message, "error_code": code}), status


def init_db():
    with get_db() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS notes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                title TEXT NOT NULL DEFAULT '',
                description TEXT NOT NULL DEFAULT '',
                content TEXT NOT NULL DEFAULT '',
                priority INTEGER NOT NULL DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(user_id) REFERENCES users(id)
            )
            """
        )

        columns = conn.execute("PRAGMA table_info(notes)").fetchall()
        names = [row["name"] for row in columns]

        if "priority" not in names:
            conn.execute("ALTER TABLE notes ADD COLUMN priority INTEGER NOT NULL DEFAULT 0")
        if "title" not in names:
            conn.execute("ALTER TABLE notes ADD COLUMN title TEXT NOT NULL DEFAULT ''")
        if "description" not in names:
            conn.execute("ALTER TABLE notes ADD COLUMN description TEXT NOT NULL DEFAULT ''")

        conn.execute(
            """
            UPDATE notes
            SET description = content
            WHERE TRIM(description) = '' AND TRIM(content) != ''
            """
        )
        conn.execute(
            """
            UPDATE notes
            SET title = SUBSTR(TRIM(description), 1, 60)
            WHERE TRIM(title) = '' AND TRIM(description) != ''
            """
        )
        conn.commit()


@app.get("/")
def index():
    return render_template("index.html")


@app.post("/api/register")
def register():
    data = request.get_json(silent=True) or {}
    name = (data.get("username") or "").strip()
    password = (data.get("password") or "").strip()

    if len(name) < 3:
        return json_error("Username must be at least 3 characters.", 400, "username_too_short")
    if len(password) < 6:
        return json_error("Password must be at least 6 characters.", 400, "password_too_short")

    password_hash = generate_password_hash(password)

    try:
        with get_db() as conn:
            cursor = conn.execute(
                "INSERT INTO users (username, password_hash) VALUES (?, ?)",
                (name, password_hash),
            )
            conn.commit()
            uid = cursor.lastrowid
    except sqlite3.IntegrityError:
        return json_error("Username already exists.", 409, "username_exists")

    session["user_id"] = uid
    session["username"] = name
    return jsonify({"ok": True, "username": name})


@app.post("/api/login")
def login():
    data = request.get_json(silent=True) or {}
    name = (data.get("username") or "").strip()
    password = (data.get("password") or "").strip()

    if not name or not password:
        return json_error("Username and password are required.", 400, "auth_required_fields")

    with get_db() as conn:
        user = conn.execute(
            "SELECT id, username, password_hash FROM users WHERE username = ?",
            (name,),
        ).fetchone()

    if not user or not check_password_hash(user["password_hash"], password):
        return json_error("Invalid credentials.", 401, "invalid_credentials")

    session["user_id"] = user["id"]
    session["username"] = user["username"]
    return jsonify({"ok": True, "username": user["username"]})


@app.post("/api/logout")
def logout():
    session.clear()
    return jsonify({"ok": True})


@app.get("/api/me")
def me():
    if not session.get("user_id"):
        return jsonify({"ok": True, "authenticated": False})
    return jsonify(
        {
            "ok": True,
            "authenticated": True,
            "username": session.get("username"),
        }
    )


@app.get("/api/notes")
def list_notes():
    uid = session.get("user_id")
    if not uid:
        return json_error("Unauthorized.", 401, "unauthorized")

    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT id, title, description, priority, created_at
            FROM notes
            WHERE user_id = ?
            ORDER BY priority DESC, id DESC
            """,
            (uid,),
        ).fetchall()

    notes = []
    for row in rows:
        notes.append(dict(row))
    return jsonify({"ok": True, "notes": notes})


@app.post("/api/notes")
def create_note():
    uid = session.get("user_id")
    if not uid:
        return json_error("Unauthorized.", 401, "unauthorized")

    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    desc = (data.get("description") or "").strip()

    if not title:
        return json_error("Note title cannot be empty.", 400, "note_title_empty")
    if not desc:
        return json_error("Note description cannot be empty.", 400, "note_description_empty")
    if len(title) > 120:
        return json_error("Title is too long (max 120 characters).", 400, "note_title_too_long")
    if len(desc) > 1000:
        return json_error(
            "Description is too long (max 1000 characters).",
            400,
            "note_description_too_long",
        )

    with get_db() as conn:
        cursor = conn.execute(
            """
            INSERT INTO notes (user_id, title, description, content, priority)
            VALUES (?, ?, ?, ?, 0)
            """,
            (uid, title, desc, desc),
        )
        conn.commit()
        note_id = cursor.lastrowid
        note = conn.execute(
            "SELECT id, title, description, priority, created_at FROM notes WHERE id = ?",
            (note_id,),
        ).fetchone()

    return jsonify({"ok": True, "note": dict(note)})


@app.delete("/api/notes/<int:note_id>")
def delete_note(note_id):
    uid = session.get("user_id")
    if not uid:
        return json_error("Unauthorized.", 401, "unauthorized")

    with get_db() as conn:
        cursor = conn.execute(
            "DELETE FROM notes WHERE id = ? AND user_id = ?",
            (note_id, uid),
        )
        conn.commit()

    if cursor.rowcount == 0:
        return json_error("Note not found.", 404, "note_not_found")
    return jsonify({"ok": True})


@app.post("/api/notes/<int:note_id>/raise")
def raise_note_priority(note_id):
    uid = session.get("user_id")
    if not uid:
        return json_error("Unauthorized.", 401, "unauthorized")

    with get_db() as conn:
        cursor = conn.execute(
            """
            UPDATE notes
            SET priority = priority + 1
            WHERE id = ? AND user_id = ?
            """,
            (note_id, uid),
        )
        conn.commit()

        if cursor.rowcount == 0:
            return json_error("Note not found.", 404, "note_not_found")

        note = conn.execute(
            "SELECT id, title, description, priority, created_at FROM notes WHERE id = ?",
            (note_id,),
        ).fetchone()

    return jsonify({"ok": True, "note": dict(note)})


@app.post("/api/notes/<int:note_id>/lower")
def lower_note_priority(note_id):
    uid = session.get("user_id")
    if not uid:
        return json_error("Unauthorized.", 401, "unauthorized")

    with get_db() as conn:
        cursor = conn.execute(
            """
            UPDATE notes
            SET priority = CASE WHEN priority > 0 THEN priority - 1 ELSE 0 END
            WHERE id = ? AND user_id = ?
            """,
            (note_id, uid),
        )
        conn.commit()

        if cursor.rowcount == 0:
            return json_error("Note not found.", 404, "note_not_found")

        note = conn.execute(
            "SELECT id, title, description, priority, created_at FROM notes WHERE id = ?",
            (note_id,),
        ).fetchone()

    return jsonify({"ok": True, "note": dict(note)})


if __name__ == "__main__":
    init_db()
    port = int(os.environ.get("PORT", "8000"))
    app.run(debug=True, host="127.0.0.1", port=port)
