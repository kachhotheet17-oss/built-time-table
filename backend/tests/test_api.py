"""Automated unit & integration tests for ChronoFlow Flask API routes and business logic."""

from contextlib import contextmanager
from datetime import date, datetime, timedelta
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

import app as app_module  # noqa: E402
from seed_data import READYMADE_TEMPLATES, day_date_for_week, get_week_start  # noqa: E402


class InMemoryDB:
    """Lightweight in-memory relational store mimicking MySQL tables for API tests."""

    def __init__(self):
        self.users = []
        self.templates = []
        self.tasks = []
        self.archives = []
        self._seq = {"users": 0, "templates": 0, "tasks": 0, "archives": 0}

        for tpl in READYMADE_TEMPLATES:
            self._seq["templates"] += 1
            self.templates.append({
                "id": self._seq["templates"],
                "slug": tpl["slug"],
                "name": tpl["name"],
                "category": tpl["category"],
                "description": tpl["description"],
                "slots_json": json.dumps(tpl["slots"]),
            })


class FakeCursor:
    """Simulated DictCursor handling the exact SQL statements issued by backend/app.py."""

    def __init__(self, store: InMemoryDB):
        self.store = store
        self.lastrowid = 0
        self.rowcount = 0
        self._results = []

    def execute(self, sql: str, params=()):
        q = " ".join(sql.strip().split())
        self.rowcount = 0
        self._results = []

        if q.startswith("SELECT 1"):
            self._results = [{"ok": 1}]
            return

        if q.startswith("INSERT INTO users"):
            full_name, email, pw_hash = params
            if any(u["email"] == email for u in self.store.users):
                from pymysql.err import IntegrityError
                raise IntegrityError(1062, "Duplicate entry")
            self.store._seq["users"] += 1
            uid = self.store._seq["users"]
            self.store.users.append({
                "id": uid,
                "full_name": full_name,
                "email": email,
                "password_hash": pw_hash,
                "free_day": "Saturday",
                "created_at": datetime.now(),
            })
            self.lastrowid = uid
            self.rowcount = 1
            return

        if q.startswith("SELECT free_day FROM users WHERE id = %s"):
            uid = params[0]
            self._results = [{"free_day": u.get("free_day", "Saturday")} for u in self.store.users if u["id"] == uid]
            return

        if q.startswith("UPDATE users SET free_day = %s WHERE id = %s"):
            fday, uid = params
            for u in self.store.users:
                if u["id"] == uid:
                    u["free_day"] = fday
                    self.rowcount = 1
            return

        if "FROM users WHERE email =" in q:
            email = params[0]
            self._results = [dict(u) for u in self.store.users if u["email"] == email]
            return

        if "FROM users WHERE id =" in q:
            uid = params[0]
            self._results = [dict(u) for u in self.store.users if u["id"] == uid]
            return

        if "FROM readymade_templates ORDER BY" in q:
            self._results = [dict(t) for t in self.store.templates]
            return

        if "FROM readymade_templates WHERE slug =" in q:
            slug = params[0]
            self._results = [dict(t) for t in self.store.templates if t["slug"] == slug]
            return

        if q.startswith("DELETE FROM timetable_tasks WHERE user_id = %s AND week_start = %s"):
            uid, wk = params
            before = len(self.store.tasks)
            self.store.tasks = [t for t in self.store.tasks if not (t["user_id"] == uid and t["week_start"] == wk)]
            self.rowcount = before - len(self.store.tasks)
            return

        if q.startswith("DELETE FROM timetable_tasks WHERE id = %s AND user_id = %s"):
            tid, uid = params
            before = len(self.store.tasks)
            self.store.tasks = [t for t in self.store.tasks if not (t["id"] == tid and t["user_id"] == uid)]
            self.rowcount = before - len(self.store.tasks)
            return

        if q.startswith("UPDATE timetable_tasks SET status = 'pending' WHERE user_id = %s AND task_date < %s"):
            uid, cutoff = params
            cnt = 0
            for t in self.store.tasks:
                if t["user_id"] == uid and t["task_date"] < cutoff and t["status"] == "scheduled":
                    t["status"] = "pending"
                    cnt += 1
            self.rowcount = cnt
            return

        if q.startswith("UPDATE timetable_tasks SET status = 'pending' WHERE user_id = %s AND week_start = %s AND day_of_week = %s"):
            uid, wk, day = params
            cnt = 0
            for t in self.store.tasks:
                if t["user_id"] == uid and t["week_start"] == wk and t["day_of_week"] == day and t["status"] == "scheduled":
                    t["status"] = "pending"
                    cnt += 1
            self.rowcount = cnt
            return

        if q.startswith("UPDATE timetable_tasks SET status = 'pending' WHERE user_id = %s AND week_start = %s AND status = 'scheduled'"):
            uid, wk = params
            cnt = 0
            for t in self.store.tasks:
                if t["user_id"] == uid and t["week_start"] == wk and t["status"] == "scheduled":
                    t["status"] = "pending"
                    cnt += 1
            self.rowcount = cnt
            return

        if q.startswith("INSERT INTO timetable_tasks"):
            self.store._seq["tasks"] += 1
            tid = self.store._seq["tasks"]
            if "is_pending_carryover, carried_from_task_id" in q and "'Monday'" in q:
                uid, wk, mon_date, title, cat, st, et, notes, from_id = params
                row = {
                    "id": tid, "user_id": uid, "week_start": wk, "day_of_week": "Monday",
                    "task_date": mon_date, "title": title, "category": cat,
                    "start_time": st, "end_time": et, "priority": "high", "notes": notes,
                    "status": "scheduled", "is_pending_carryover": 1,
                    "carried_from_task_id": from_id, "carried_to_day": None,
                    "completed_at": None, "sort_order": 0,
                }
            elif "is_pending_carryover, carried_from_task_id" in q:
                uid, wk, day, dt, title, cat, st, et, prio, notes, from_id = params
                row = {
                    "id": tid, "user_id": uid, "week_start": wk, "day_of_week": day,
                    "task_date": dt, "title": title, "category": cat,
                    "start_time": st, "end_time": et, "priority": prio, "notes": notes,
                    "status": "scheduled", "is_pending_carryover": 1,
                    "carried_from_task_id": from_id, "carried_to_day": None,
                    "completed_at": None, "sort_order": 0,
                }
            elif "'scheduled'" in q and "sort_order" in q:
                uid, wk, day, dt, title, cat, st, et, prio, notes, sort_o = params
                row = {
                    "id": tid, "user_id": uid, "week_start": wk, "day_of_week": day,
                    "task_date": dt, "title": title, "category": cat,
                    "start_time": st, "end_time": et, "priority": prio, "notes": notes,
                    "status": "scheduled", "is_pending_carryover": 0,
                    "carried_from_task_id": None, "carried_to_day": None,
                    "completed_at": None, "sort_order": sort_o,
                }
            elif "sort_order" in q:
                uid, wk, day, dt, title, cat, st, et, prio, notes, status, sort_o = params
                row = {
                    "id": tid, "user_id": uid, "week_start": wk, "day_of_week": day,
                    "task_date": dt, "title": title, "category": cat,
                    "start_time": st, "end_time": et, "priority": prio, "notes": notes,
                    "status": status, "is_pending_carryover": 0,
                    "carried_from_task_id": None, "carried_to_day": None,
                    "completed_at": None, "sort_order": sort_o,
                }
            else:
                uid, wk, day, dt, title, cat, st, et, prio, notes, status = params
                row = {
                    "id": tid, "user_id": uid, "week_start": wk, "day_of_week": day,
                    "task_date": dt, "title": title, "category": cat,
                    "start_time": st, "end_time": et, "priority": prio, "notes": notes,
                    "status": status, "is_pending_carryover": 0,
                    "carried_from_task_id": None, "carried_to_day": None,
                    "completed_at": None, "sort_order": 0,
                }
            self.store.tasks.append(row)
            self.lastrowid = tid
            self.rowcount = 1
            return

        if q.startswith("SELECT * FROM timetable_tasks WHERE id = %s AND user_id = %s"):
            tid, uid = params
            self._results = [dict(t) for t in self.store.tasks if t["id"] == tid and t["user_id"] == uid]
            return

        if q.startswith("SELECT * FROM timetable_tasks WHERE id = %s"):
            tid = params[0]
            self._results = [dict(t) for t in self.store.tasks if t["id"] == tid]
            return

        if "FROM timetable_tasks WHERE user_id = %s AND week_start = %s AND day_of_week = %s AND status IN" in q:
            uid, wk, day, excl_id = params
            res = [
                dict(t) for t in self.store.tasks
                if t["user_id"] == uid and t["week_start"] == wk and t["day_of_week"] == day
                and t["status"] in ("scheduled", "pending") and t["id"] != excl_id
            ]
            res.sort(key=lambda x: (str(x["start_time"]), x["sort_order"], x["id"]))
            self._results = res
            return

        if "SELECT start_time, end_time FROM timetable_tasks WHERE user_id = %s AND week_start = %s AND day_of_week =" in q:
            if len(params) == 3:
                uid, wk, day = params
                self._results = [
                    {"start_time": t["start_time"], "end_time": t["end_time"]}
                    for t in self.store.tasks
                    if t["user_id"] == uid and t["week_start"] == wk and t["day_of_week"] == day and t["status"] != "rescheduled"
                ]
            else:
                uid, wk = params
                self._results = [
                    {"start_time": t["start_time"], "end_time": t["end_time"]}
                    for t in self.store.tasks
                    if t["user_id"] == uid and t["week_start"] == wk and t["day_of_week"] == "Monday"
                ]
            return

        if "FROM timetable_tasks WHERE user_id = %s AND week_start = %s AND status = 'pending'" in q:
            uid, wk = params
            self._results = [dict(t) for t in self.store.tasks if t["user_id"] == uid and t["week_start"] == wk and t["status"] == "pending"]
            return

        if "SELECT status, category, COUNT(*) AS cnt FROM timetable_tasks" in q:
            uid, wk = params
            counts = {}
            for t in self.store.tasks:
                if t["user_id"] == uid and t["week_start"] == wk:
                    k = (t["status"], t["category"])
                    counts[k] = counts.get(k, 0) + 1
            self._results = [{"status": k[0], "category": k[1], "cnt": v} for k, v in counts.items()]
            return

        if "FROM timetable_tasks WHERE user_id = %s AND week_start = %s" in q:
            uid, wk = params
            res = [dict(t) for t in self.store.tasks if t["user_id"] == uid and t["week_start"] == wk]
            res.sort(key=lambda x: (str(x["start_time"]), x["id"]))
            self._results = res
            return

        if "FROM timetable_tasks WHERE user_id = %s AND task_date >= %s" in q:
            uid, since_dt = params
            self._results = [dict(t) for t in self.store.tasks if t["user_id"] == uid and t["task_date"] >= since_dt]
            return

        if q.startswith("UPDATE timetable_tasks SET status = 'completed'"):
            comp_at, tid = params
            for t in self.store.tasks:
                if t["id"] == tid:
                    t["status"] = "completed"
                    t["completed_at"] = comp_at
                    self.rowcount = 1
            return

        if q.startswith("UPDATE timetable_tasks SET status = %s, completed_at = NULL"):
            st, tid = params
            for t in self.store.tasks:
                if t["id"] == tid:
                    t["status"] = st
                    t["completed_at"] = None
                    self.rowcount = 1
            return

        if q.startswith("UPDATE timetable_tasks SET status = 'rescheduled', carried_to_day = %s"):
            to_day, tid = params
            for t in self.store.tasks:
                if t["id"] == tid:
                    t["status"] = "rescheduled"
                    t["carried_to_day"] = to_day
                    self.rowcount = 1
            return

        if q.startswith("INSERT INTO weekly_archives"):
            uid, wk_start, wk_end, total, comp, pend, resc, rate, summ = params
            existing = [a for a in self.store.archives if a["user_id"] == uid and a["week_start"] == wk_start]
            if existing:
                existing[0].update({
                    "week_end": wk_end, "total_tasks": total, "completed_tasks": comp,
                    "pending_tasks": pend, "rescheduled_tasks": resc, "completion_rate": rate, "summary_json": summ,
                })
            else:
                self.store._seq["archives"] += 1
                self.store.archives.append({
                    "id": self.store._seq["archives"], "user_id": uid,
                    "week_start": wk_start, "week_end": wk_end,
                    "total_tasks": total, "completed_tasks": comp,
                    "pending_tasks": pend, "rescheduled_tasks": resc,
                    "completion_rate": rate, "summary_json": summ,
                })
            self.rowcount = 1
            return

        if "FROM weekly_archives WHERE user_id = %s" in q:
            uid, since_dt = params
            self._results = [dict(a) for a in self.store.archives if a["user_id"] == uid and a["week_end"] >= since_dt]
            return

    def fetchone(self):
        return self._results[0] if self._results else None

    def fetchall(self):
        return list(self._results)


class TimetableAPITestCase(unittest.TestCase):
    def setUp(self):
        self.db = InMemoryDB()

        @contextmanager
        def fake_db_cursor(commit=False, include_db=True):
            yield FakeCursor(self.db)

        self.patcher = patch.object(app_module, "db_cursor", fake_db_cursor)
        self.patcher.start()
        self.flask_app = app_module.create_app()
        self.client = self.flask_app.test_client()

    def tearDown(self):
        self.patcher.stop()

    def _signup_and_headers(self):
        res = self.client.post("/api/auth/signup", json={
            "full_name": "Riya Sharma",
            "email": "riya@ce.edu",
            "password": "Password123",
        })
        self.assertEqual(res.status_code, 201)
        token = res.get_json()["token"]
        return {"Authorization": f"Bearer {token}"}

    def test_full_timetable_pending_saturday_and_refresh_flow(self):
        headers = self._signup_and_headers()

        # 1. Apply readymade template -> Saturday must be free
        tpl_res = self.client.get("/api/templates", headers=headers)
        self.assertEqual(tpl_res.status_code, 200)
        self.assertGreaterEqual(len(tpl_res.get_json()["templates"]), 4)

        wk_start = get_week_start().isoformat()
        apply_res = self.client.post(
            "/api/templates/balanced-student-routine/apply",
            headers=headers,
            json={"week_start": wk_start, "mode": "replace"},
        )
        self.assertEqual(apply_res.status_code, 200)

        tt_res = self.client.get(f"/api/timetable?week_start={wk_start}", headers=headers)
        tt = tt_res.get_json()
        self.assertTrue(tt["is_saturday_free"])
        self.assertEqual(len(tt["days"]["Saturday"]), 0)

        # 2. Tick first Monday task -> switches focus to next task
        monday_tasks = tt["days"]["Monday"]
        first_id = monday_tasks[0]["id"]
        tog_res = self.client.patch(f"/api/timetable/tasks/{first_id}/toggle", headers=headers)
        self.assertEqual(tog_res.status_code, 200)
        tog_data = tog_res.get_json()
        self.assertEqual(tog_data["task"]["status"], "completed")
        self.assertIsNotNone(tog_data["next_task"])

        # 3. End Friday -> uncompleted Friday tasks turn 'pending'
        end_res = self.client.post(
            "/api/timetable/end-day",
            headers=headers,
            json={"week_start": wk_start, "day_of_week": "Friday"},
        )
        self.assertEqual(end_res.status_code, 200)
        self.assertGreater(end_res.get_json()["flagged_pending"], 0)

        # 4. Auto-reschedule pending tasks into Saturday Free Day
        auto_res = self.client.post(
            "/api/timetable/auto-reschedule-pending",
            headers=headers,
            json={"week_start": wk_start, "strategy": "saturday"},
        )
        self.assertEqual(auto_res.status_code, 200)
        self.assertGreater(auto_res.get_json()["moved"], 0)

        tt_after = self.client.get(f"/api/timetable?week_start={wk_start}", headers=headers).get_json()
        self.assertFalse(tt_after["is_saturday_free"])
        self.assertGreater(len(tt_after["days"]["Saturday"]), 0)
        self.assertTrue(tt_after["days"]["Saturday"][0]["is_pending_carryover"])

        # 5. Weekly refresh archives current week and resets Saturday to free in next week
        ref_res = self.client.post(
            "/api/timetable/weekly-refresh",
            headers=headers,
            json={"week_start": wk_start, "refresh_mode": "repeat_unchecked", "carry_pending": False},
        )
        self.assertEqual(ref_res.status_code, 200)
        new_wk = ref_res.get_json()["new_week_start"]
        next_tt = self.client.get(f"/api/timetable?week_start={new_wk}", headers=headers).get_json()
        self.assertTrue(next_tt["is_saturday_free"])
        self.assertGreater(len(next_tt["days"]["Monday"]), 0)

        # 6. Monthly analytics returns archived week + KPIs
        ana_res = self.client.get("/api/analytics/monthly", headers=headers)
        self.assertEqual(ana_res.status_code, 200)
        ana = ana_res.get_json()
        self.assertGreater(ana["kpis"]["total_tasks"], 0)
        self.assertTrue(any(w["is_archived"] for w in ana["weekly_history"]))

    def test_custom_all_day_creation_and_single_reschedule(self):
        headers = self._signup_and_headers()
        wk_start = get_week_start().isoformat()

        # Create task across Mon, Tue, Wed
        create_res = self.client.post(
            "/api/timetable/tasks",
            headers=headers,
            json={
                "week_start": wk_start,
                "title": "Daily Coding Practice",
                "category": "Coding",
                "start_time": "17:00",
                "end_time": "18:00",
                "priority": "high",
                "days": ["Monday", "Tuesday", "Wednesday"],
            },
        )
        self.assertEqual(create_res.status_code, 201)
        tasks = create_res.get_json()["tasks"]
        self.assertEqual(len(tasks), 3)

        # Mark Monday task pending via end-day, then reschedule it into Tuesday (second day)
        mon_task = tasks[0]
        self.client.post(
            "/api/timetable/end-day",
            headers=headers,
            json={"week_start": wk_start, "day_of_week": "Monday"},
        )
        resc_res = self.client.post(
            "/api/timetable/reschedule",
            headers=headers,
            json={
                "task_id": mon_task["id"],
                "target_day": "Tuesday",
                "start_time": "18:30",
                "end_time": "19:30",
            },
        )
        self.assertEqual(resc_res.status_code, 201)
        new_t = resc_res.get_json()["new_task"]
        self.assertEqual(new_t["day_of_week"], "Tuesday")
        self.assertTrue(new_t["is_pending_carryover"])

    def test_custom_free_day_selection_and_pending_routing(self):
        headers = self._signup_and_headers()
        wk_start = get_week_start().isoformat()
        from seed_data import DAYS_ORDER
        today_name = DAYS_ORDER[date.today().weekday()]
        chosen_free_day = "Sunday" if today_name != "Sunday" else "Saturday"

        # User sets chosen_free_day while adding a task for today
        create_res = self.client.post(
            "/api/timetable/tasks",
            headers=headers,
            json={
                "week_start": wk_start,
                "title": "System Design Practice",
                "category": "Study",
                "start_time": "10:00",
                "end_time": "11:00",
                "priority": "medium",
                "free_day": chosen_free_day,
                "days": [today_name],
            },
        )
        self.assertEqual(create_res.status_code, 201)
        self.assertEqual(create_res.get_json()["free_day"], chosen_free_day)

        # Mark today pending and auto-route to user's chosen Free Day
        self.client.post(
            "/api/timetable/end-day",
            headers=headers,
            json={"week_start": wk_start, "day_of_week": today_name},
        )
        auto_res = self.client.post(
            "/api/timetable/auto-reschedule-pending",
            headers=headers,
            json={"week_start": wk_start, "strategy": "free_day"},
        )
        self.assertEqual(auto_res.status_code, 200)
        self.assertEqual(auto_res.get_json()["target_free_day"], chosen_free_day)

        tt = self.client.get(f"/api/timetable?week_start={wk_start}", headers=headers).get_json()
        self.assertEqual(tt["free_day"], chosen_free_day)
        self.assertEqual(len(tt["days"][chosen_free_day]), 1)
        self.assertTrue(tt["days"][chosen_free_day][0]["is_pending_carryover"])


if __name__ == "__main__":
    unittest.main()
