"""Readymade timetable templates and demo historical data seeding."""

from datetime import date, datetime, timedelta
import json
from auth import hash_password

DAYS_ORDER = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

READYMADE_TEMPLATES = [
    {
        "slug": "balanced-student-routine",
        "name": "Balanced Study & Coding Routine",
        "category": "Academic",
        "description": (
            "Designed for focused learners and developers. Balances daily study blocks, "
            "Python & MySQL lab practice, project development, and revision—keeping your Free Day open."
        ),
        "slots": {
            "Monday": [
                {"title": "Morning Planning & Daily Goals", "category": "Planning", "start_time": "08:00", "end_time": "08:30", "priority": "medium", "notes": "Review today's subject targets"},
                {"title": "Python & Backend Architecture Session", "category": "Study", "start_time": "09:00", "end_time": "10:30", "priority": "high", "notes": "Focus on Flask REST APIs and decorators"},
                {"title": "MySQL Database Design Lab", "category": "Lab", "start_time": "11:00", "end_time": "12:30", "priority": "high", "notes": "Normalization, joins, and indexing"},
                {"title": "React & Modern CSS Practice", "category": "Coding", "start_time": "14:30", "end_time": "16:00", "priority": "medium", "notes": "Build reusable UI components"},
                {"title": "Evening Notes Revision", "category": "Revision", "start_time": "18:30", "end_time": "19:30", "priority": "low", "notes": "Summarize key formulas and queries"},
            ],
            "Tuesday": [
                {"title": "Data Structures & Problem Solving", "category": "Coding", "start_time": "08:30", "end_time": "10:00", "priority": "high", "notes": "Solve 3 linked list & tree problems"},
                {"title": "Operating Systems Concepts", "category": "Study", "start_time": "10:30", "end_time": "12:00", "priority": "medium", "notes": "Scheduling algorithms and deadlocks"},
                {"title": "Capstone Project Sprint", "category": "Project", "start_time": "14:30", "end_time": "16:30", "priority": "high", "notes": "Work on timetable backend & UI integration"},
                {"title": "Lab Journal & Review Prep", "category": "Revision", "start_time": "18:00", "end_time": "19:00", "priority": "medium", "notes": "Write lab observations cleanly"},
            ],
            "Wednesday": [
                {"title": "Computer Networks Review", "category": "Study", "start_time": "09:00", "end_time": "10:30", "priority": "medium", "notes": "TCP/IP model and subnetting"},
                {"title": "SQL Query Optimization Workshop", "category": "Lab", "start_time": "11:00", "end_time": "12:30", "priority": "high", "notes": "EXPLAIN plans and foreign keys"},
                {"title": "Frontend Animation & 3D UI Polish", "category": "Project", "start_time": "15:00", "end_time": "16:30", "priority": "medium", "notes": "Refine interactive card transitions"},
                {"title": "Quick Quiz & Recall Session", "category": "Revision", "start_time": "19:00", "end_time": "19:45", "priority": "low", "notes": "Self-test on week's topics"},
            ],
            "Thursday": [
                {"title": "Software Engineering & UML Modeling", "category": "Study", "start_time": "09:00", "end_time": "10:30", "priority": "medium", "notes": "DFD, ER diagram, and use-case diagrams"},
                {"title": "Python API Testing & Debugging", "category": "Coding", "start_time": "11:00", "end_time": "12:30", "priority": "high", "notes": "Write unit tests for timetable routes"},
                {"title": "Project Milestone Check", "category": "Project", "start_time": "15:00", "end_time": "16:15", "priority": "high", "notes": "Review database persistence and pending flow"},
                {"title": "Documentation & Code Cleanup", "category": "Revision", "start_time": "18:00", "end_time": "19:00", "priority": "low", "notes": "Update README and comments"},
            ],
            "Friday": [
                {"title": "Mock Test: Core Subjects", "category": "Study", "start_time": "09:00", "end_time": "10:30", "priority": "high", "notes": "Timed practice paper"},
                {"title": "Full-Stack Deployment Walkthrough", "category": "Lab", "start_time": "11:00", "end_time": "12:30", "priority": "medium", "notes": "Verify MySQL schema and production build"},
                {"title": "Weekly Wrap-up & Pending Audit", "category": "Planning", "start_time": "16:00", "end_time": "17:00", "priority": "medium", "notes": "Clear unfinished items before weekend"},
            ],
            "Saturday": [],
            "Sunday": [
                {"title": "Light Weekly Review & Next-Week Plan", "category": "Planning", "start_time": "10:00", "end_time": "11:00", "priority": "medium", "notes": "Inspect monthly analytics and set next week's priorities"},
                {"title": "Tech Reading & Portfolio Ideas", "category": "Personal", "start_time": "17:00", "end_time": "18:00", "priority": "low", "notes": "Explore modern web & Python patterns"},
            ],
        },
    },
    {
        "slug": "exam-sprint-focus",
        "name": "Exam Sprint & Subject Mastery",
        "category": "Exam Prep",
        "description": (
            "High-retention timetable built for unit tests and board exam preparation. "
            "Combines deep morning study blocks, past papers, and active recall with your Free Day open."
        ),
        "slots": {
            "Monday": [
                {"title": "Unit 1 Core Theory Deep Study", "category": "Study", "start_time": "07:30", "end_time": "09:30", "priority": "high", "notes": "Read textbook chapters and highlight definitions"},
                {"title": "Previous Year Question Paper (Set A)", "category": "Revision", "start_time": "10:30", "end_time": "12:00", "priority": "high", "notes": "Solve 3-mark and 4-mark questions"},
                {"title": "Practical Program Writing", "category": "Coding", "start_time": "15:00", "end_time": "16:30", "priority": "medium", "notes": "Dry-run code snippets on paper"},
                {"title": "Flashcard Active Recall", "category": "Revision", "start_time": "20:00", "end_time": "20:45", "priority": "low", "notes": "Review tricky concepts before sleep"},
            ],
            "Tuesday": [
                {"title": "DBMS & SQL Queries Mastery", "category": "Study", "start_time": "07:30", "end_time": "09:30", "priority": "high", "notes": "Practice subqueries, triggers, and views"},
                {"title": "Diagram & Flowchart Practice", "category": "Revision", "start_time": "10:30", "end_time": "12:00", "priority": "medium", "notes": "Draw clean labeled architecture diagrams"},
                {"title": "Timed 45-Minute Mini Test", "category": "Study", "start_time": "16:00", "end_time": "17:00", "priority": "high", "notes": "Evaluate speed and accuracy"},
            ],
            "Wednesday": [
                {"title": "Operating Systems & Memory Management", "category": "Study", "start_time": "07:30", "end_time": "09:30", "priority": "high", "notes": "Paging, segmentation, and page replacement"},
                {"title": "Numerical & Algorithm Trace", "category": "Coding", "start_time": "11:00", "end_time": "12:30", "priority": "high", "notes": "CPU scheduling Gantt charts"},
                {"title": "Weak Topic Remediation", "category": "Revision", "start_time": "17:00", "end_time": "18:30", "priority": "medium", "notes": "Re-study mistakes from Tuesday mini test"},
            ],
            "Thursday": [
                {"title": "Web Technologies & JavaScript DOM", "category": "Study", "start_time": "08:00", "end_time": "09:45", "priority": "high", "notes": "Events, async fetch, and state management"},
                {"title": "Past Paper Solving (Set B)", "category": "Revision", "start_time": "11:00", "end_time": "13:00", "priority": "high", "notes": "Simulate full exam conditions"},
                {"title": "Formula & Syntax Cheat-Sheet", "category": "Revision", "start_time": "18:30", "end_time": "19:30", "priority": "low", "notes": "Condense key points to 2 pages"},
            ],
            "Friday": [
                {"title": "Full Syllabus Rapid Revision", "category": "Revision", "start_time": "08:30", "end_time": "10:30", "priority": "high", "notes": "Cover all 5 units at high level"},
                {"title": "Viva Voce & Practical Q&A Prep", "category": "Lab", "start_time": "14:00", "end_time": "15:30", "priority": "medium", "notes": "Prepare concise oral explanations"},
            ],
            "Saturday": [],
            "Sunday": [
                {"title": "Light Summary Read & Rest", "category": "Personal", "start_time": "11:00", "end_time": "12:00", "priority": "low", "notes": "Keep mind fresh for the upcoming week"},
            ],
        },
    },
    {
        "slug": "project-builder",
        "name": "Full-Stack Project Sprint",
        "category": "Project",
        "description": (
            "Structured daily workflow for building and shipping your full-stack software project "
            "across React, Python, and MySQL while keeping your Free Day open as a buffer."
        ),
        "slots": {
            "Monday": [
                {"title": "Sprint Planning & Issue Triage", "category": "Planning", "start_time": "09:00", "end_time": "09:45", "priority": "medium", "notes": "Break down weekly deliverables"},
                {"title": "MySQL Schema & Migrations", "category": "Lab", "start_time": "10:00", "end_time": "12:00", "priority": "high", "notes": "Design tables, constraints, and indexes"},
                {"title": "Python Flask API Endpoints", "category": "Coding", "start_time": "14:00", "end_time": "16:30", "priority": "high", "notes": "Build CRUD endpoints with validation"},
            ],
            "Tuesday": [
                {"title": "React UI Component Architecture", "category": "Project", "start_time": "09:30", "end_time": "11:30", "priority": "high", "notes": "Implement responsive grid and theme tokens"},
                {"title": "Authentication & Session Flow", "category": "Coding", "start_time": "14:00", "end_time": "16:00", "priority": "high", "notes": "Connect Sign In / Sign Up to MySQL"},
                {"title": "CSS Motion & 3D Tilt Effects", "category": "Project", "start_time": "17:00", "end_time": "18:00", "priority": "low", "notes": "Add accessible hover perspective"},
            ],
            "Wednesday": [
                {"title": "Pending Task Carryover Logic", "category": "Coding", "start_time": "09:30", "end_time": "11:30", "priority": "high", "notes": "Red warnings & next-day/Saturday rescheduler"},
                {"title": "Integration Testing & Bug Fixes", "category": "Lab", "start_time": "14:00", "end_time": "16:00", "priority": "medium", "notes": "Test edge cases across mobile and desktop"},
            ],
            "Thursday": [
                {"title": "Analytics Dashboard & Charts", "category": "Project", "start_time": "09:30", "end_time": "11:30", "priority": "high", "notes": "Visualize last month completion metrics"},
                {"title": "Accessibility & Dark Mode Audit", "category": "Project", "start_time": "14:30", "end_time": "16:00", "priority": "medium", "notes": "Verify contrast ratios in both themes"},
            ],
            "Friday": [
                {"title": "Project Report & ER Diagram Docs", "category": "Study", "start_time": "10:00", "end_time": "12:00", "priority": "medium", "notes": "Prepare final project documentation"},
                {"title": "Live Demo Rehearsal", "category": "Project", "start_time": "15:00", "end_time": "16:30", "priority": "high", "notes": "Test full flow from landing page to analytics"},
            ],
            "Saturday": [],
            "Sunday": [
                {"title": "Retrospective & Backup", "category": "Planning", "start_time": "16:00", "end_time": "17:00", "priority": "low", "notes": "Archive weekly progress and plan next sprint"},
            ],
        },
    },
    {
        "slug": "early-bird-wellness",
        "name": "Early Bird Academics + Wellness",
        "category": "Balanced",
        "description": (
            "Holistic routine pairing morning fitness and mindfulness with focused academic blocks, "
            "coding practice, and a guilt-free Saturday rest day."
        ),
        "slots": {
            "Monday": [
                {"title": "Morning Walk & Mobility Stretch", "category": "Personal", "start_time": "06:30", "end_time": "07:15", "priority": "medium", "notes": "Energize before study blocks"},
                {"title": "Core Subject Study Block", "category": "Study", "start_time": "09:00", "end_time": "11:00", "priority": "high", "notes": "Deep focus with zero phone distractions"},
                {"title": "Coding & Lab Exercises", "category": "Coding", "start_time": "14:30", "end_time": "16:00", "priority": "high", "notes": "Hands-on implementation"},
                {"title": "Evening Reading & Journal", "category": "Personal", "start_time": "20:00", "end_time": "20:30", "priority": "low", "notes": "Reflect on wins for the day"},
            ],
            "Tuesday": [
                {"title": "Strength / Yoga Session", "category": "Personal", "start_time": "06:30", "end_time": "07:15", "priority": "medium", "notes": "30-45 mins movement"},
                {"title": "Technical Assignment Work", "category": "Study", "start_time": "09:30", "end_time": "11:30", "priority": "high", "notes": "Complete scheduled coursework"},
                {"title": "Peer Study / Doubt Clearing", "category": "Revision", "start_time": "16:00", "end_time": "17:15", "priority": "medium", "notes": "Discuss tricky questions"},
            ],
            "Wednesday": [
                {"title": "Mindful Breathing & Hydration", "category": "Personal", "start_time": "07:00", "end_time": "07:30", "priority": "low", "notes": "Calm start to mid-week"},
                {"title": "Lab Practical & Debugging", "category": "Lab", "start_time": "10:00", "end_time": "12:00", "priority": "high", "notes": "Verify outputs and screenshots"},
                {"title": "Mini Project Enhancement", "category": "Project", "start_time": "15:00", "end_time": "16:30", "priority": "medium", "notes": "Ship one small feature"},
            ],
            "Thursday": [
                {"title": "Morning Cardio / Jog", "category": "Personal", "start_time": "06:30", "end_time": "07:15", "priority": "medium", "notes": "Keep stamina high"},
                {"title": "Concept Deep Dive & Notes", "category": "Study", "start_time": "09:30", "end_time": "11:30", "priority": "high", "notes": "Create mind maps"},
                {"title": "Revision & Self-Quiz", "category": "Revision", "start_time": "17:30", "end_time": "18:30", "priority": "medium", "notes": "Check retention rate"},
            ],
            "Friday": [
                {"title": "Morning Stretch & Goal Review", "category": "Planning", "start_time": "07:00", "end_time": "07:30", "priority": "low", "notes": "Audit remaining weekly tasks"},
                {"title": "Weekly Practical Submission", "category": "Lab", "start_time": "10:00", "end_time": "12:00", "priority": "high", "notes": "Finalize all pending lab files"},
            ],
            "Saturday": [],
            "Sunday": [
                {"title": "Family Time & Meal/Study Prep", "category": "Personal", "start_time": "10:30", "end_time": "11:30", "priority": "low", "notes": "Reset desk and organize notes"},
            ],
        },
    },
]


def get_week_start(target_date: date | None = None) -> date:
    """Return the Monday of the week containing target_date."""
    ref = target_date or date.today()
    return ref - timedelta(days=ref.weekday())


def day_date_for_week(week_start: date, day_name: str) -> date:
    """Compute the calendar date for a day name within a Monday-anchored week."""
    idx = DAYS_ORDER.index(day_name)
    return week_start + timedelta(days=idx)


def seed_templates(cursor) -> None:
    """Upsert all readymade templates into MySQL and remove deprecated slugs."""
    cursor.execute("DELETE FROM readymade_templates WHERE slug = 'diploma-ce-sem5'")
    sql = """
        INSERT INTO readymade_templates (slug, name, category, description, slots_json)
        VALUES (%s, %s, %s, %s, %s)
        ON DUPLICATE KEY UPDATE
            name = VALUES(name),
            category = VALUES(category),
            description = VALUES(description),
            slots_json = VALUES(slots_json)
    """
    for tpl in READYMADE_TEMPLATES:
        cursor.execute(
            sql,
            (
                tpl["slug"],
                tpl["name"],
                tpl["category"],
                tpl["description"],
                json.dumps(tpl["slots"]),
            ),
        )


def seed_demo_user_and_history(cursor) -> None:
    """Create a demo student account with 4 weeks of last-month history + active current week."""
    demo_email = "student@timetable.edu"
    cursor.execute("SELECT id FROM users WHERE email = %s", (demo_email,))
    row = cursor.fetchone()
    if row:
        cursor.execute(
            "UPDATE users SET full_name = 'Demo Student' WHERE id = %s AND full_name LIKE '%%Sem-5%%'",
            (row["id"],),
        )
        cursor.execute(
            "UPDATE timetable_tasks SET title = REPLACE(title, 'Sem-5 ', '') WHERE user_id = %s AND title LIKE '%%Sem-5%%'",
            (row["id"],),
        )
        return

    pw_hash = hash_password("Demo@1234")
    cursor.execute(
        "INSERT INTO users (full_name, email, password_hash) VALUES (%s, %s, %s)",
        ("Demo Student", demo_email, pw_hash),
    )
    user_id = cursor.lastrowid

    today = date.today()
    current_week = get_week_start(today)
    base_slots = READYMADE_TEMPLATES[0]["slots"]

    # Seed 4 previous weeks so "Last Month Data & Performance" has rich real MySQL records
    week_profiles = [
        # (weeks_ago, completion_pattern)
        (4, {"completed_ratio": 0.72, "saturday_carryover": True}),
        (3, {"completed_ratio": 0.80, "saturday_carryover": True}),
        (2, {"completed_ratio": 0.88, "saturday_carryover": False}),
        (1, {"completed_ratio": 0.92, "saturday_carryover": False}),
    ]

    insert_task_sql = """
        INSERT INTO timetable_tasks (
            user_id, week_start, day_of_week, task_date, title, category,
            start_time, end_time, priority, notes, status,
            is_pending_carryover, carried_to_day, completed_at, sort_order
        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
    """

    for weeks_ago, profile in week_profiles:
        wk_start = current_week - timedelta(days=7 * weeks_ago)
        wk_end = wk_start + timedelta(days=6)
        total = 0
        completed = 0
        pending = 0
        rescheduled = 0
        carried_items = []
        cat_stats = {}

        for day_name in DAYS_ORDER:
            day_dt = day_date_for_week(wk_start, day_name)
            slots = list(base_slots.get(day_name, []))

            # If this past week had carryover into Saturday, place them in Saturday!
            if day_name == "Saturday" and profile["saturday_carryover"] and carried_items:
                for idx, item in enumerate(carried_items):
                    start_h = 10 + idx * 2
                    c_start = f"{start_h:02d}:00:00"
                    c_end = f"{start_h + 1:02d}:30:00"
                    cursor.execute(
                        insert_task_sql,
                        (
                            user_id,
                            wk_start,
                            "Saturday",
                            day_dt,
                            f"[Carryover] {item['title']}",
                            item["category"],
                            c_start,
                            c_end,
                            "high",
                            "Rescheduled into Saturday free day and completed",
                            "completed",
                            1,
                            None,
                            datetime.combine(day_dt, datetime.min.time()) + timedelta(hours=start_h + 1),
                            idx,
                        ),
                    )
                    total += 1
                    completed += 1
                    cat = item["category"]
                    cat_stats.setdefault(cat, {"total": 0, "completed": 0})
                    cat_stats[cat]["total"] += 1
                    cat_stats[cat]["completed"] += 1
                continue

            for idx, slot in enumerate(slots):
                total += 1
                cat = slot["category"]
                cat_stats.setdefault(cat, {"total": 0, "completed": 0})
                cat_stats[cat]["total"] += 1

                # Deterministically mark most completed, some rescheduled/pending for realism
                is_miss = ((total + weeks_ago) % int(round(1 / max(0.05, 1 - profile["completed_ratio"])))) == 0
                if not is_miss:
                    status = "completed"
                    completed += 1
                    cat_stats[cat]["completed"] += 1
                    comp_at = datetime.combine(day_dt, datetime.min.time()) + timedelta(hours=18)
                    carried_to = None
                elif profile["saturday_carryover"] and day_name in ("Monday", "Tuesday", "Wednesday", "Thursday", "Friday") and len(carried_items) < 2:
                    status = "rescheduled"
                    rescheduled += 1
                    carried_to = "Saturday"
                    comp_at = None
                    carried_items.append(slot)
                else:
                    status = "pending"
                    pending += 1
                    carried_to = None
                    comp_at = None

                cursor.execute(
                    insert_task_sql,
                    (
                        user_id,
                        wk_start,
                        day_name,
                        day_dt,
                        slot["title"],
                        cat,
                        f"{slot['start_time']}:00",
                        f"{slot['end_time']}:00",
                        slot["priority"],
                        slot["notes"],
                        status,
                        0,
                        carried_to,
                        comp_at,
                        idx,
                    ),
                )

        rate = round((completed / total) * 100, 2) if total else 0.0
        summary = {"by_category": cat_stats}
        cursor.execute(
            """
            INSERT INTO weekly_archives (
                user_id, week_start, week_end, total_tasks, completed_tasks,
                pending_tasks, rescheduled_tasks, completion_rate, summary_json
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (user_id, wk_start, wk_end, total, completed, pending, rescheduled, rate, json.dumps(summary)),
        )

    # Seed current week with realistic state relative to today
    for day_name in DAYS_ORDER:
        day_dt = day_date_for_week(current_week, day_name)
        slots = base_slots.get(day_name, [])
        for idx, slot in enumerate(slots):
            if day_dt < today:
                # Complete most past-day tasks, leave 1 pending to showcase red warning & carryover!
                if idx == len(slots) - 1 and day_name in ("Monday", "Wednesday", "Thursday"):
                    status = "pending"
                    comp_at = None
                else:
                    status = "completed"
                    comp_at = datetime.combine(day_dt, datetime.min.time()) + timedelta(hours=17)
            elif day_dt == today and idx == 0:
                status = "completed"
                comp_at = datetime.now()
            else:
                status = "scheduled"
                comp_at = None

            cursor.execute(
                insert_task_sql,
                (
                    user_id,
                    current_week,
                    day_name,
                    day_dt,
                    slot["title"],
                    slot["category"],
                    f"{slot['start_time']}:00",
                    f"{slot['end_time']}:00",
                    slot["priority"],
                    slot["notes"],
                    status,
                    0,
                    None,
                    comp_at,
                    idx,
                ),
            )
