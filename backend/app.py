"""Flask backend API & SPA host for Modern Time Table Built As Per Requirement."""

from datetime import date, datetime, time, timedelta
import json
from pathlib import Path
from flask import Flask, jsonify, request, g, send_from_directory
from pymysql.err import IntegrityError

from auth import create_access_token, hash_password, require_auth, verify_password
from config import Config
from db import db_cursor
from seed_data import DAYS_ORDER, day_date_for_week, get_week_start

FRONTEND_DIST_DIR = Path(__file__).resolve().parent.parent / "frontend" / "dist"


def create_app() -> Flask:
    """Create and configure the Flask application."""
    static_folder = str(FRONTEND_DIST_DIR) if FRONTEND_DIST_DIR.exists() else None
    app = Flask(__name__, static_folder=static_folder, static_url_path="")
    app.config.from_object(Config)

    @app.after_request
    def add_cors_headers(response):
        """Allow the Android app (Capacitor WebView) to call the API."""
        response.headers["Access-Control-Allow-Origin"] = "*"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
        response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
        return response

    @app.route("/api/<path:_any>", methods=["OPTIONS"])
    def api_preflight(_any):
        return ("", 204)

    register_routes(app)
    return app


def _format_time_str(val) -> str:
    """Convert MySQL TIME (timedelta, time, or str) into HH:MM string."""
    if val is None:
        return "09:00"
    if isinstance(val, timedelta):
        total_seconds = int(val.total_seconds())
        hours = (total_seconds // 3600) % 24
        minutes = (total_seconds % 3600) // 60
        return f"{hours:02d}:{minutes:02d}"
    if isinstance(val, time):
        return val.strftime("%H:%M")
    text = str(val)
    return text[:5]


def _serialize_task(row: dict) -> dict:
    """Convert a MySQL timetable_tasks row into a JSON-safe dictionary."""
    return {
        "id": row["id"],
        "user_id": row["user_id"],
        "week_start": row["week_start"].isoformat() if isinstance(row["week_start"], date) else str(row["week_start"]),
        "day_of_week": row["day_of_week"],
        "task_date": row["task_date"].isoformat() if isinstance(row["task_date"], date) else str(row["task_date"]),
        "title": row["title"],
        "category": row["category"],
        "start_time": _format_time_str(row["start_time"]),
        "end_time": _format_time_str(row["end_time"]),
        "priority": row["priority"],
        "notes": row.get("notes") or "",
        "status": row["status"],
        "is_pending_carryover": bool(row.get("is_pending_carryover", 0)),
        "carried_from_task_id": row.get("carried_from_task_id"),
        "carried_to_day": row.get("carried_to_day"),
        "completed_at": row["completed_at"].isoformat() if isinstance(row.get("completed_at"), datetime) else None,
        "sort_order": row.get("sort_order", 0),
    }


def _parse_week_start(raw: str | None) -> date:
    """Parse optional YYYY-MM-DD query/body param and normalize to Monday."""
    if not raw:
        return get_week_start()
    parsed = date.fromisoformat(raw[:10])
    return get_week_start(parsed)


def _validate_time_range(start_str: str, end_str: str) -> tuple[str, str]:
    """Validate HH:MM time inputs and return HH:MM:SS strings."""
    try:
        sh, sm = map(int, start_str.strip()[:5].split(":"))
        eh, em = map(int, end_str.strip()[:5].split(":"))
        s_time = time(sh, sm)
        e_time = time(eh, em)
    except Exception as exc:
        raise ValueError("Invalid time format. Expected HH:MM.") from exc

    if s_time >= e_time:
        raise ValueError("End time must be after start time.")
    return s_time.strftime("%H:%M:%S"), e_time.strftime("%H:%M:%S")


def _next_day_name(day_name: str) -> str:
    """Return the second/next day in the week (wraps Sunday -> Monday)."""
    idx = DAYS_ORDER.index(day_name)
    return DAYS_ORDER[(idx + 1) % len(DAYS_ORDER)]


def _find_free_slot(existing_tasks: list[dict], preferred_hour: int = 10) -> tuple[str, str]:
    """Find an available 60-minute non-overlapping slot between 07:00 and 21:00."""
    occupied = []
    for t in existing_tasks:
        st = _format_time_str(t["start_time"])
        et = _format_time_str(t["end_time"])
        sh, sm = map(int, st.split(":"))
        eh, em = map(int, et.split(":"))
        occupied.append((sh * 60 + sm, eh * 60 + em))

    for hour in range(preferred_hour, 21):
        cand_start = hour * 60
        cand_end = cand_start + 60
        if all(cand_end <= o_s or cand_start >= o_e for o_s, o_e in occupied):
            return f"{hour:02d}:00:00", f"{hour + 1:02d}:00:00"

    for hour in range(7, preferred_hour):
        cand_start = hour * 60
        cand_end = cand_start + 60
        if all(cand_end <= o_s or cand_start >= o_e for o_s, o_e in occupied):
            return f"{hour:02d}:00:00", f"{hour + 1:02d}:00:00"

    return "20:00:00", "21:00:00"


def _mark_overdue_tasks_pending(cursor, user_id: int, up_to_date: date | None = None) -> int:
    """Promote scheduled tasks whose calendar date has passed to 'pending'."""
    cutoff = up_to_date or date.today()
    cursor.execute(
        """
        UPDATE timetable_tasks
        SET status = 'pending'
        WHERE user_id = %s AND task_date < %s AND status = 'scheduled'
        """,
        (user_id, cutoff),
    )
    return cursor.rowcount


def _archive_week_stats(cursor, user_id: int, week_start: date) -> dict:
    """Compute and upsert weekly_archives entry for a given user and week."""
    cursor.execute(
        """
        SELECT status, category, COUNT(*) AS cnt
        FROM timetable_tasks
        WHERE user_id = %s AND week_start = %s
        GROUP BY status, category
        """,
        (user_id, week_start),
    )
    rows = cursor.fetchall()

    total = 0
    completed = 0
    pending = 0
    rescheduled = 0
    by_category: dict[str, dict[str, int]] = {}

    for r in rows:
        cnt = int(r["cnt"])
        cat = r["category"] or "General"
        st = r["status"]
        total += cnt
        by_category.setdefault(cat, {"total": 0, "completed": 0, "pending": 0})
        by_category[cat]["total"] += cnt
        if st == "completed":
            completed += cnt
            by_category[cat]["completed"] += cnt
        elif st == "pending":
            pending += cnt
            by_category[cat]["pending"] += cnt
        elif st == "rescheduled":
            rescheduled += cnt

    rate = round((completed / total) * 100, 2) if total else 0.0
    week_end = week_start + timedelta(days=6)
    summary = {"by_category": by_category}

    cursor.execute(
        """
        INSERT INTO weekly_archives (
            user_id, week_start, week_end, total_tasks, completed_tasks,
            pending_tasks, rescheduled_tasks, completion_rate, summary_json
        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
        ON DUPLICATE KEY UPDATE
            week_end = VALUES(week_end),
            total_tasks = VALUES(total_tasks),
            completed_tasks = VALUES(completed_tasks),
            pending_tasks = VALUES(pending_tasks),
            rescheduled_tasks = VALUES(rescheduled_tasks),
            completion_rate = VALUES(completion_rate),
            summary_json = VALUES(summary_json),
            archived_at = CURRENT_TIMESTAMP
        """,
        (user_id, week_start, week_end, total, completed, pending, rescheduled, rate, json.dumps(summary)),
    )

    return {
        "week_start": week_start.isoformat(),
        "week_end": week_end.isoformat(),
        "total_tasks": total,
        "completed_tasks": completed,
        "pending_tasks": pending,
        "rescheduled_tasks": rescheduled,
        "completion_rate": rate,
    }


def _get_user_free_day(cursor, user_id: int) -> str:
    """Return the user's configured weekly Free Day (defaults to Saturday)."""
    cursor.execute("SELECT free_day FROM users WHERE id = %s", (user_id,))
    row = cursor.fetchone()
    day = row.get("free_day") if row else None
    return day if day in DAYS_ORDER else "Saturday"


def register_routes(app: Flask) -> None:
    """Attach all REST API and SPA fallback routes to the Flask app."""

    @app.get("/api/health")
    def health():
        try:
            with db_cursor() as cursor:
                cursor.execute("SELECT 1 AS ok")
                cursor.fetchone()
            return jsonify({"status": "ok", "database": "connected"})
        except Exception as exc:
            return jsonify({"status": "error", "database": "disconnected", "detail": str(exc)}), 500

    # -------------------- AUTH ROUTES --------------------

    @app.post("/api/auth/signup")
    def signup():
        data = request.get_json(silent=True) or {}
        full_name = (data.get("full_name") or "").strip()
        email = (data.get("email") or "").strip().lower()
        password = data.get("password") or ""

        if len(full_name) < 2:
            return jsonify({"error": "Please enter your full name (at least 2 characters)."}), 400
        if "@" not in email or "." not in email.split("@")[-1]:
            return jsonify({"error": "Please enter a valid email address."}), 400
        if len(password) < 6:
            return jsonify({"error": "Password must be at least 6 characters long."}), 400

        pw_hash = hash_password(password)
        try:
            with db_cursor(commit=True) as cursor:
                cursor.execute(
                    "INSERT INTO users (full_name, email, password_hash) VALUES (%s, %s, %s)",
                    (full_name, email, pw_hash),
                )
                user_id = cursor.lastrowid
        except IntegrityError:
            return jsonify({"error": "An account with this email already exists."}), 409

        token = create_access_token(user_id, email)
        return jsonify({
            "token": token,
            "user": {"id": user_id, "full_name": full_name, "email": email, "free_day": "Saturday"},
        }), 201

    @app.post("/api/auth/login")
    def login():
        data = request.get_json(silent=True) or {}
        email = (data.get("email") or "").strip().lower()
        password = data.get("password") or ""

        if not email or not password:
            return jsonify({"error": "Email and password are required."}), 400

        with db_cursor() as cursor:
            cursor.execute(
                "SELECT id, full_name, email, password_hash, free_day FROM users WHERE email = %s",
                (email,),
            )
            user = cursor.fetchone()

        if not user or not verify_password(password, user["password_hash"]):
            return jsonify({"error": "Invalid email or password."}), 401

        token = create_access_token(user["id"], user["email"])
        return jsonify({
            "token": token,
            "user": {
                "id": user["id"],
                "full_name": user["full_name"],
                "email": user["email"],
                "free_day": user.get("free_day") or "Saturday",
            },
        })

    @app.get("/api/auth/me")
    @require_auth
    def me():
        with db_cursor() as cursor:
            cursor.execute(
                "SELECT id, full_name, email, free_day, created_at FROM users WHERE id = %s",
                (g.current_user_id,),
            )
            user = cursor.fetchone()
        if not user:
            return jsonify({"error": "User not found."}), 404
        return jsonify({
            "user": {
                "id": user["id"],
                "full_name": user["full_name"],
                "email": user["email"],
                "free_day": user.get("free_day") or "Saturday",
                "created_at": user["created_at"].isoformat() if user.get("created_at") else None,
            }
        })

    @app.put("/api/user/free-day")
    @require_auth
    def update_free_day():
        data = request.get_json(silent=True) or {}
        free_day = data.get("free_day")
        if free_day not in DAYS_ORDER:
            return jsonify({"error": "Select a valid day of the week for your Free Day."}), 400
        with db_cursor(commit=True) as cursor:
            cursor.execute(
                "UPDATE users SET free_day = %s WHERE id = %s",
                (free_day, g.current_user_id),
            )
        return jsonify({"free_day": free_day, "message": f"{free_day} is now set as your Free Day."})

    # -------------------- READYMADE TEMPLATES --------------------

    @app.get("/api/templates")
    @require_auth
    def list_templates():
        with db_cursor() as cursor:
            cursor.execute(
                "SELECT id, slug, name, category, description, slots_json FROM readymade_templates ORDER BY id ASC"
            )
            rows = cursor.fetchall()

        templates = []
        for row in rows:
            slots = row["slots_json"]
            if isinstance(slots, str):
                slots = json.loads(slots)
            templates.append({
                "id": row["id"],
                "slug": row["slug"],
                "name": row["name"],
                "category": row["category"],
                "description": row["description"],
                "slots": slots,
            })
        return jsonify({"templates": templates})

    @app.post("/api/templates/<slug>/apply")
    @require_auth
    def apply_template(slug: str):
        data = request.get_json(silent=True) or {}
        week_start = _parse_week_start(data.get("week_start"))
        mode = data.get("mode", "replace")
        if mode not in ("replace", "merge"):
            return jsonify({"error": "Invalid mode. Choose 'replace' or 'merge'."}), 400

        with db_cursor(commit=True) as cursor:
            cursor.execute(
                "SELECT id, name, slots_json FROM readymade_templates WHERE slug = %s",
                (slug,),
            )
            tpl = cursor.fetchone()
            if not tpl:
                return jsonify({"error": "Template not found."}), 404

            slots = tpl["slots_json"]
            if isinstance(slots, str):
                slots = json.loads(slots)

            user_free_day = data.get("free_day")
            if user_free_day in DAYS_ORDER:
                cursor.execute(
                    "UPDATE users SET free_day = %s WHERE id = %s",
                    (user_free_day, g.current_user_id),
                )
            else:
                user_free_day = _get_user_free_day(cursor, g.current_user_id)

            # Respect the user's chosen Free Day by swapping Saturday's empty slot with user_free_day
            if user_free_day != "Saturday":
                swapped = dict(slots)
                swapped["Saturday"], swapped[user_free_day] = (
                    slots.get(user_free_day, []),
                    slots.get("Saturday", []),
                )
                slots = swapped

            if mode == "replace":
                cursor.execute(
                    "DELETE FROM timetable_tasks WHERE user_id = %s AND week_start = %s",
                    (g.current_user_id, week_start),
                )

            insert_sql = """
                INSERT INTO timetable_tasks (
                    user_id, week_start, day_of_week, task_date, title, category,
                    start_time, end_time, priority, notes, status, sort_order
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """
            today = date.today()
            inserted = 0
            for day_name in DAYS_ORDER:
                day_dt = day_date_for_week(week_start, day_name)
                day_slots = slots.get(day_name, [])
                for idx, item in enumerate(day_slots):
                    status = "pending" if day_dt < today else "scheduled"
                    cursor.execute(
                        insert_sql,
                        (
                            g.current_user_id,
                            week_start,
                            day_name,
                            day_dt,
                            item["title"],
                            item.get("category", "Study"),
                            f"{item['start_time']}:00",
                            f"{item['end_time']}:00",
                            item.get("priority", "medium"),
                            item.get("notes", ""),
                            status,
                            idx,
                        ),
                    )
                    inserted += 1

        return jsonify({
            "message": f"Applied '{tpl['name']}' ({inserted} tasks scheduled, {user_free_day} kept free).",
            "inserted": inserted,
            "free_day": user_free_day,
            "week_start": week_start.isoformat(),
        })

    # -------------------- TIMETABLE CRUD & WORKFLOW --------------------

    @app.get("/api/timetable")
    @require_auth
    def get_timetable():
        week_start = _parse_week_start(request.args.get("week_start"))
        week_end = week_start + timedelta(days=6)

        with db_cursor(commit=True) as cursor:
            # Automatically flag past-date unfinished tasks in this week as 'pending'
            _mark_overdue_tasks_pending(cursor, g.current_user_id, date.today())
            free_day = _get_user_free_day(cursor, g.current_user_id)

            cursor.execute(
                """
                SELECT * FROM timetable_tasks
                WHERE user_id = %s AND week_start = %s
                ORDER BY FIELD(day_of_week, 'Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'),
                         start_time ASC, sort_order ASC, id ASC
                """,
                (g.current_user_id, week_start),
            )
            rows = cursor.fetchall()

        days_map = {day: [] for day in DAYS_ORDER}
        pending_tasks = []
        stats = {"total": 0, "completed": 0, "pending": 0, "scheduled": 0, "rescheduled": 0}

        for r in rows:
            t = _serialize_task(r)
            days_map[t["day_of_week"]].append(t)
            stats["total"] += 1
            if t["status"] in stats:
                stats[t["status"]] += 1
            if t["status"] == "pending":
                pending_tasks.append(t)

        free_day_tasks = days_map[free_day]
        is_free_day_empty = len(free_day_tasks) == 0

        day_dates = {
            day: day_date_for_week(week_start, day).isoformat()
            for day in DAYS_ORDER
        }

        return jsonify({
            "week_start": week_start.isoformat(),
            "week_end": week_end.isoformat(),
            "today": date.today().isoformat(),
            "free_day": free_day,
            "is_free_day_empty": is_free_day_empty,
            "is_saturday_free": is_free_day_empty,
            "day_dates": day_dates,
            "days": days_map,
            "pending_tasks": pending_tasks,
            "stats": stats,
        })

    @app.post("/api/timetable/tasks")
    @require_auth
    def create_tasks():
        data = request.get_json(silent=True) or {}
        week_start = _parse_week_start(data.get("week_start"))
        title = (data.get("title") or "").strip()
        category = (data.get("category") or "Study").strip() or "Study"
        priority = data.get("priority", "medium")
        notes = (data.get("notes") or "").strip()

        # Support creating for one day or multiple/all days
        days = data.get("days")
        if not days and data.get("day_of_week"):
            days = [data["day_of_week"]]

        if not title:
            return jsonify({"error": "Task title is required."}), 400
        if not days or not isinstance(days, list):
            return jsonify({"error": "Select at least one day of the week."}), 400
        if any(d not in DAYS_ORDER for d in days):
            return jsonify({"error": "Invalid day_of_week provided."}), 400
        if priority not in ("low", "medium", "high"):
            return jsonify({"error": "Invalid priority value."}), 400

        try:
            start_sql, end_sql = _validate_time_range(data.get("start_time", ""), data.get("end_time", ""))
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 400

        today = date.today()
        created = []
        requested_free_day = data.get("free_day")
        if requested_free_day and requested_free_day not in DAYS_ORDER:
            return jsonify({"error": "Invalid free_day provided."}), 400

        with db_cursor(commit=True) as cursor:
            if requested_free_day:
                cursor.execute(
                    "UPDATE users SET free_day = %s WHERE id = %s",
                    (requested_free_day, g.current_user_id),
                )
            active_free_day = requested_free_day or _get_user_free_day(cursor, g.current_user_id)

            for d_name in days:
                task_dt = day_date_for_week(week_start, d_name)
                status = "pending" if task_dt < today else "scheduled"
                cursor.execute(
                    """
                    INSERT INTO timetable_tasks (
                        user_id, week_start, day_of_week, task_date, title, category,
                        start_time, end_time, priority, notes, status
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    """,
                    (
                        g.current_user_id,
                        week_start,
                        d_name,
                        task_dt,
                        title,
                        category,
                        start_sql,
                        end_sql,
                        priority,
                        notes,
                        status,
                    ),
                )
                task_id = cursor.lastrowid
                cursor.execute("SELECT * FROM timetable_tasks WHERE id = %s", (task_id,))
                created.append(_serialize_task(cursor.fetchone()))

        return jsonify({"tasks": created, "count": len(created), "free_day": active_free_day}), 201

    @app.put("/api/timetable/tasks/<int:task_id>")
    @require_auth
    def update_task(task_id: int):
        data = request.get_json(silent=True) or {}
        with db_cursor(commit=True) as cursor:
            cursor.execute(
                "SELECT * FROM timetable_tasks WHERE id = %s AND user_id = %s",
                (task_id, g.current_user_id),
            )
            existing = cursor.fetchone()
            if not existing:
                return jsonify({"error": "Task not found."}), 404

            title = (data.get("title") or existing["title"]).strip()
            category = (data.get("category") or existing["category"]).strip()
            priority = data.get("priority") or existing["priority"]
            notes = data.get("notes") if data.get("notes") is not None else (existing.get("notes") or "")
            day_of_week = data.get("day_of_week") or existing["day_of_week"]

            if not title:
                return jsonify({"error": "Task title cannot be empty."}), 400
            if day_of_week not in DAYS_ORDER:
                return jsonify({"error": "Invalid day_of_week."}), 400
            if priority not in ("low", "medium", "high"):
                return jsonify({"error": "Invalid priority."}), 400

            start_in = data.get("start_time") or _format_time_str(existing["start_time"])
            end_in = data.get("end_time") or _format_time_str(existing["end_time"])
            try:
                start_sql, end_sql = _validate_time_range(start_in, end_in)
            except ValueError as exc:
                return jsonify({"error": str(exc)}), 400

            wk_start = existing["week_start"]
            new_task_date = day_date_for_week(wk_start, day_of_week)

            cursor.execute(
                """
                UPDATE timetable_tasks
                SET title = %s, category = %s, start_time = %s, end_time = %s,
                    priority = %s, notes = %s, day_of_week = %s, task_date = %s
                WHERE id = %s AND user_id = %s
                """,
                (
                    title,
                    category,
                    start_sql,
                    end_sql,
                    priority,
                    notes,
                    day_of_week,
                    new_task_date,
                    task_id,
                    g.current_user_id,
                ),
            )
            cursor.execute("SELECT * FROM timetable_tasks WHERE id = %s", (task_id,))
            updated = _serialize_task(cursor.fetchone())

        return jsonify({"task": updated})

    @app.patch("/api/timetable/tasks/<int:task_id>/toggle")
    @require_auth
    def toggle_task(task_id: int):
        """Tick or untick a task; when completed, return the next uncompleted task on that day."""
        with db_cursor(commit=True) as cursor:
            cursor.execute(
                "SELECT * FROM timetable_tasks WHERE id = %s AND user_id = %s",
                (task_id, g.current_user_id),
            )
            task = cursor.fetchone()
            if not task:
                return jsonify({"error": "Task not found."}), 404

            if task["status"] == "completed":
                # Reverting completion: restore to pending if past date, else scheduled
                reverted_status = "pending" if task["task_date"] < date.today() else "scheduled"
                cursor.execute(
                    "UPDATE timetable_tasks SET status = %s, completed_at = NULL WHERE id = %s",
                    (reverted_status, task_id),
                )
            else:
                cursor.execute(
                    "UPDATE timetable_tasks SET status = 'completed', completed_at = %s WHERE id = %s",
                    (datetime.now(), task_id),
                )

            cursor.execute("SELECT * FROM timetable_tasks WHERE id = %s", (task_id,))
            updated_row = cursor.fetchone()
            updated = _serialize_task(updated_row)

            # Find next uncompleted task on the same day to switch focus cleanly
            cursor.execute(
                """
                SELECT * FROM timetable_tasks
                WHERE user_id = %s AND week_start = %s AND day_of_week = %s
                  AND status IN ('scheduled', 'pending') AND id != %s
                ORDER BY start_time ASC, sort_order ASC, id ASC
                """,
                (g.current_user_id, task["week_start"], task["day_of_week"], task_id),
            )
            candidates = cursor.fetchall()
            next_task = None
            if candidates:
                # Prefer first task at or after current task's start time, else first remaining
                cur_start = updated_row["start_time"]
                after = [c for c in candidates if c["start_time"] >= cur_start]
                chosen = after[0] if after else candidates[0]
                next_task = _serialize_task(chosen)

        return jsonify({
            "task": updated,
            "next_task": next_task,
        })

    @app.delete("/api/timetable/tasks/<int:task_id>")
    @require_auth
    def delete_task(task_id: int):
        with db_cursor(commit=True) as cursor:
            cursor.execute(
                "DELETE FROM timetable_tasks WHERE id = %s AND user_id = %s",
                (task_id, g.current_user_id),
            )
            if cursor.rowcount == 0:
                return jsonify({"error": "Task not found."}), 404
        return jsonify({"deleted": True, "id": task_id})

    @app.post("/api/timetable/end-day")
    @require_auth
    def end_day():
        """Finish a day and flag all remaining uncompleted tasks as 'pending' (red warning)."""
        data = request.get_json(silent=True) or {}
        week_start = _parse_week_start(data.get("week_start"))
        day_of_week = data.get("day_of_week")
        if day_of_week not in DAYS_ORDER:
            return jsonify({"error": "Valid day_of_week is required."}), 400

        with db_cursor(commit=True) as cursor:
            cursor.execute(
                """
                UPDATE timetable_tasks
                SET status = 'pending'
                WHERE user_id = %s AND week_start = %s AND day_of_week = %s AND status = 'scheduled'
                """,
                (g.current_user_id, week_start, day_of_week),
            )
            flagged = cursor.rowcount

        return jsonify({
            "day_of_week": day_of_week,
            "flagged_pending": flagged,
            "message": f"{flagged} unfinished task(s) on {day_of_week} marked as pending." if flagged else f"All tasks on {day_of_week} are already complete!",
        })

    @app.post("/api/timetable/reschedule")
    @require_auth
    def reschedule_pending_task():
        """Schedule a pending task onto the second day (next day) or Saturday free day."""
        data = request.get_json(silent=True) or {}
        task_id = data.get("task_id")
        target_day = data.get("target_day")

        if not task_id:
            return jsonify({"error": "task_id is required."}), 400
        if target_day not in DAYS_ORDER:
            return jsonify({"error": "Valid target_day is required."}), 400

        try:
            start_sql, end_sql = _validate_time_range(data.get("start_time", ""), data.get("end_time", ""))
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 400

        with db_cursor(commit=True) as cursor:
            cursor.execute(
                "SELECT * FROM timetable_tasks WHERE id = %s AND user_id = %s",
                (task_id, g.current_user_id),
            )
            orig = cursor.fetchone()
            if not orig:
                return jsonify({"error": "Pending task not found."}), 404

            wk_start = orig["week_start"]
            # If wrapping Sunday -> next week Monday
            if orig["day_of_week"] == "Sunday" and target_day == "Monday":
                target_week = wk_start + timedelta(days=7)
            else:
                target_week = wk_start

            target_date = day_date_for_week(target_week, target_day)
            notes = orig.get("notes") or ""
            carry_note = f"Carried over from {orig['day_of_week']}. {notes}".strip()

            cursor.execute(
                """
                INSERT INTO timetable_tasks (
                    user_id, week_start, day_of_week, task_date, title, category,
                    start_time, end_time, priority, notes, status,
                    is_pending_carryover, carried_from_task_id
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'scheduled', 1, %s)
                """,
                (
                    g.current_user_id,
                    target_week,
                    target_day,
                    target_date,
                    orig["title"],
                    orig["category"],
                    start_sql,
                    end_sql,
                    "high",
                    carry_note,
                    orig["id"],
                ),
            )
            new_id = cursor.lastrowid

            cursor.execute(
                "UPDATE timetable_tasks SET status = 'rescheduled', carried_to_day = %s WHERE id = %s",
                (target_day, orig["id"]),
            )
            cursor.execute("SELECT * FROM timetable_tasks WHERE id = %s", (new_id,))
            new_task = _serialize_task(cursor.fetchone())

        return jsonify({
            "message": f"Pending work scheduled into {target_day} ({start_sql[:5]}–{end_sql[:5]}).",
            "new_task": new_task,
            "original_task_id": orig["id"],
        }), 201

    @app.post("/api/timetable/auto-reschedule-pending")
    @require_auth
    def auto_reschedule_pending():
        """Automatically move all pending tasks into next-day slots or the user's Free Day."""
        data = request.get_json(silent=True) or {}
        week_start = _parse_week_start(data.get("week_start"))
        strategy = data.get("strategy", "free_day")
        if strategy not in ("free_day", "saturday", "next_day"):
            return jsonify({"error": "Strategy must be 'free_day', 'saturday', or 'next_day'."}), 400

        with db_cursor(commit=True) as cursor:
            user_free_day = _get_user_free_day(cursor, g.current_user_id)
            cursor.execute(
                """
                SELECT * FROM timetable_tasks
                WHERE user_id = %s AND week_start = %s AND status = 'pending'
                ORDER BY task_date ASC, start_time ASC, id ASC
                """,
                (g.current_user_id, week_start),
            )
            pending_rows = cursor.fetchall()
            if not pending_rows:
                return jsonify({"moved": 0, "message": "No pending tasks to reschedule."})

            moved_items = []
            for orig in pending_rows:
                target_day = user_free_day if strategy in ("free_day", "saturday") else _next_day_name(orig["day_of_week"])
                target_week = (
                    week_start + timedelta(days=7)
                    if strategy == "next_day" and orig["day_of_week"] == "Sunday"
                    else week_start
                )
                target_date = day_date_for_week(target_week, target_day)

                cursor.execute(
                    """
                    SELECT start_time, end_time FROM timetable_tasks
                    WHERE user_id = %s AND week_start = %s AND day_of_week = %s AND status != 'rescheduled'
                    """,
                    (g.current_user_id, target_week, target_day),
                )
                existing_target = cursor.fetchall()
                start_sql, end_sql = _find_free_slot(existing_target, preferred_hour=10)

                carry_note = f"Auto-scheduled from {orig['day_of_week']} pending work."
                if orig.get("notes"):
                    carry_note = f"{carry_note} {orig['notes']}"

                cursor.execute(
                    """
                    INSERT INTO timetable_tasks (
                        user_id, week_start, day_of_week, task_date, title, category,
                        start_time, end_time, priority, notes, status,
                        is_pending_carryover, carried_from_task_id
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'scheduled', 1, %s)
                    """,
                    (
                        g.current_user_id,
                        target_week,
                        target_day,
                        target_date,
                        orig["title"],
                        orig["category"],
                        start_sql,
                        end_sql,
                        "high",
                        carry_note,
                        orig["id"],
                    ),
                )
                cursor.execute(
                    "UPDATE timetable_tasks SET status = 'rescheduled', carried_to_day = %s WHERE id = %s",
                    (target_day, orig["id"]),
                )
                moved_items.append({
                    "title": orig["title"],
                    "from": orig["day_of_week"],
                    "to": target_day,
                    "time": f"{start_sql[:5]}-{end_sql[:5]}",
                })

        return jsonify({
            "moved": len(moved_items),
            "target_free_day": user_free_day,
            "items": moved_items,
            "message": f"Scheduled {len(moved_items)} pending task(s) into {user_free_day} (Free Day)." if strategy in ("free_day", "saturday") else f"Scheduled {len(moved_items)} pending task(s) into the next day.",
        })

    @app.post("/api/timetable/weekly-refresh")
    @require_auth
    def weekly_refresh():
        """Archive the finished week into weekly_archives and initialize the refreshed next week."""
        data = request.get_json(silent=True) or {}
        week_start = _parse_week_start(data.get("week_start"))
        refresh_mode = data.get("refresh_mode", "repeat_unchecked")
        carry_pending = bool(data.get("carry_pending", True))

        if refresh_mode not in ("repeat_unchecked", "blank"):
            return jsonify({"error": "Invalid refresh_mode."}), 400

        next_week_start = week_start + timedelta(days=7)

        with db_cursor(commit=True) as cursor:
            # Mark any unfinished scheduled items in the finishing week as pending before archiving
            cursor.execute(
                """
                UPDATE timetable_tasks
                SET status = 'pending'
                WHERE user_id = %s AND week_start = %s AND status = 'scheduled'
                """,
                (g.current_user_id, week_start),
            )

            archive_summary = _archive_week_stats(cursor, g.current_user_id, week_start)

            # Fetch finishing week tasks to build the refreshed week
            cursor.execute(
                """
                SELECT * FROM timetable_tasks
                WHERE user_id = %s AND week_start = %s
                ORDER BY start_time ASC, id ASC
                """,
                (g.current_user_id, week_start),
            )
            old_tasks = cursor.fetchall()

            # Clear existing tasks in next_week_start if refreshing cleanly
            cursor.execute(
                "DELETE FROM timetable_tasks WHERE user_id = %s AND week_start = %s",
                (g.current_user_id, next_week_start),
            )

            created_count = 0
            user_free_day = _get_user_free_day(cursor, g.current_user_id)
            if refresh_mode == "repeat_unchecked":
                for t in old_tasks:
                    # Keep the user's chosen Free Day empty by default when refreshing a week
                    if t["is_pending_carryover"] or t["day_of_week"] == user_free_day:
                        continue
                    new_date = day_date_for_week(next_week_start, t["day_of_week"])
                    cursor.execute(
                        """
                        INSERT INTO timetable_tasks (
                            user_id, week_start, day_of_week, task_date, title, category,
                            start_time, end_time, priority, notes, status, sort_order
                        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'scheduled', %s)
                        """,
                        (
                            g.current_user_id,
                            next_week_start,
                            t["day_of_week"],
                            new_date,
                            t["title"],
                            t["category"],
                            t["start_time"],
                            t["end_time"],
                            t["priority"],
                            t.get("notes") or "",
                            t.get("sort_order", 0),
                        ),
                    )
                    created_count += 1

            carried_count = 0
            if carry_pending:
                pending_left = [t for t in old_tasks if t["status"] == "pending"]
                for t in pending_left:
                    cursor.execute(
                        """
                        SELECT start_time, end_time FROM timetable_tasks
                        WHERE user_id = %s AND week_start = %s AND day_of_week = 'Monday'
                        """,
                        (g.current_user_id, next_week_start),
                    )
                    mon_existing = cursor.fetchall()
                    s_sql, e_sql = _find_free_slot(mon_existing, preferred_hour=8)
                    mon_date = day_date_for_week(next_week_start, "Monday")
                    cursor.execute(
                        """
                        INSERT INTO timetable_tasks (
                            user_id, week_start, day_of_week, task_date, title, category,
                            start_time, end_time, priority, notes, status,
                            is_pending_carryover, carried_from_task_id
                        ) VALUES (%s, %s, 'Monday', %s, %s, %s, %s, %s, 'high', %s, 'scheduled', 1, %s)
                        """,
                        (
                            g.current_user_id,
                            next_week_start,
                            mon_date,
                            t["title"],
                            t["category"],
                            s_sql,
                            e_sql,
                            f"Carried from last week ({t['day_of_week']}).",
                            t["id"],
                        ),
                    )
                    cursor.execute(
                        "UPDATE timetable_tasks SET status = 'rescheduled', carried_to_day = 'Next Monday' WHERE id = %s",
                        (t["id"],),
                    )
                    carried_count += 1

        return jsonify({
            "archived_week": archive_summary,
            "new_week_start": next_week_start.isoformat(),
            "created_tasks": created_count,
            "carried_pending": carried_count,
            "message": f"Week archived to MySQL! Refreshed timetable for {next_week_start.isoformat()}.",
        })

    # -------------------- MONTHLY ANALYTICS & HISTORY --------------------

    @app.get("/api/analytics/monthly")
    @require_auth
    def monthly_analytics():
        """Return last month (35 days) performance metrics and week-by-week timetables."""
        today = date.today()
        since_date = today - timedelta(days=35)

        with db_cursor() as cursor:
            cursor.execute(
                """
                SELECT * FROM timetable_tasks
                WHERE user_id = %s AND task_date >= %s
                ORDER BY week_start DESC, task_date ASC, start_time ASC
                """,
                (g.current_user_id, since_date),
            )
            all_tasks = cursor.fetchall()

            cursor.execute(
                """
                SELECT * FROM weekly_archives
                WHERE user_id = %s AND week_end >= %s
                ORDER BY week_start DESC
                """,
                (g.current_user_id, since_date),
            )
            archives = cursor.fetchall()

        total = len(all_tasks)
        completed = sum(1 for t in all_tasks if t["status"] == "completed")
        pending = sum(1 for t in all_tasks if t["status"] == "pending")
        rescheduled = sum(1 for t in all_tasks if t["status"] == "rescheduled")
        scheduled = sum(1 for t in all_tasks if t["status"] == "scheduled")
        completion_rate = round((completed / total) * 100, 1) if total else 0.0

        # Category breakdown
        cat_map: dict[str, dict] = {}
        weeks_map: dict[str, list[dict]] = {}
        day_trend_map: dict[str, dict] = {}

        for row in all_tasks:
            t = _serialize_task(row)
            cat = t["category"]
            cat_map.setdefault(cat, {"category": cat, "total": 0, "completed": 0, "pending": 0})
            cat_map[cat]["total"] += 1
            if t["status"] == "completed":
                cat_map[cat]["completed"] += 1
            elif t["status"] == "pending":
                cat_map[cat]["pending"] += 1

            wk = t["week_start"]
            weeks_map.setdefault(wk, []).append(t)

            dt = t["task_date"]
            day_trend_map.setdefault(dt, {"date": dt, "total": 0, "completed": 0})
            day_trend_map[dt]["total"] += 1
            if t["status"] == "completed":
                day_trend_map[dt]["completed"] += 1

        archive_by_week = {
            (a["week_start"].isoformat() if isinstance(a["week_start"], date) else str(a["week_start"])): a
            for a in archives
        }

        weekly_history = []
        for wk_start in sorted(weeks_map.keys(), reverse=True):
            wk_tasks = weeks_map[wk_start]
            wk_total = len(wk_tasks)
            wk_comp = sum(1 for x in wk_tasks if x["status"] == "completed")
            wk_pend = sum(1 for x in wk_tasks if x["status"] == "pending")
            wk_resc = sum(1 for x in wk_tasks if x["status"] == "rescheduled")
            wk_rate = round((wk_comp / wk_total) * 100, 1) if wk_total else 0.0
            wk_end = (date.fromisoformat(wk_start) + timedelta(days=6)).isoformat()

            days_grouped = {d: [] for d in DAYS_ORDER}
            for item in wk_tasks:
                days_grouped[item["day_of_week"]].append(item)

            weekly_history.append({
                "week_start": wk_start,
                "week_end": wk_end,
                "is_archived": wk_start in archive_by_week,
                "total_tasks": wk_total,
                "completed_tasks": wk_comp,
                "pending_tasks": wk_pend,
                "rescheduled_tasks": wk_resc,
                "completion_rate": wk_rate,
                "days": days_grouped,
            })

        # Compute best streak (consecutive days with >= 1 task and >= 75% completion)
        best_streak = 0
        running = 0
        for dt_key in sorted(day_trend_map.keys()):
            d_info = day_trend_map[dt_key]
            if d_info["total"] > 0 and (d_info["completed"] / d_info["total"]) >= 0.75:
                running += 1
                best_streak = max(best_streak, running)
            else:
                running = 0

        categories = []
        for c in cat_map.values():
            c["rate"] = round((c["completed"] / c["total"]) * 100, 1) if c["total"] else 0.0
            categories.append(c)
        categories.sort(key=lambda x: x["total"], reverse=True)

        daily_trend = []
        for dt_key in sorted(day_trend_map.keys())[-14:]:
            d = day_trend_map[dt_key]
            d["rate"] = round((d["completed"] / d["total"]) * 100, 1) if d["total"] else 0.0
            daily_trend.append(d)

        return jsonify({
            "period_start": since_date.isoformat(),
            "period_end": today.isoformat(),
            "kpis": {
                "total_tasks": total,
                "completed_tasks": completed,
                "pending_tasks": pending,
                "rescheduled_tasks": rescheduled,
                "scheduled_tasks": scheduled,
                "completion_rate": completion_rate,
                "best_streak_days": best_streak,
                "weeks_tracked": len(weekly_history),
            },
            "categories": categories,
            "daily_trend": daily_trend,
            "weekly_history": weekly_history,
        })

    # -------------------- SPA FRONTEND SERVING --------------------

    @app.get("/")
    def serve_index():
        if FRONTEND_DIST_DIR.exists():
            return send_from_directory(FRONTEND_DIST_DIR, "index.html")
        return jsonify({"message": "API running. Build frontend in /frontend to serve UI."})

    @app.errorhandler(404)
    def fallback_spa(err):
        if request.path.startswith("/api/"):
            return jsonify({"error": "Endpoint not found."}), 404
        if FRONTEND_DIST_DIR.exists():
            candidate = FRONTEND_DIST_DIR / request.path.lstrip("/")
            if candidate.is_file():
                return send_from_directory(FRONTEND_DIST_DIR, request.path.lstrip("/"))
            return send_from_directory(FRONTEND_DIST_DIR, "index.html")
        return jsonify({"error": "Not found"}), 404


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=Config.PORT, debug=True)
