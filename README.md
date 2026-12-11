# ChronoFlow — Modern Time Table Built As Per Requirement

A full-stack modern timetable web application built with **HTML, CSS, React, JavaScript, Python (Flask), and MySQL**.

## Key Features

- **User Authentication**: Secure Sign Up & Sign In with `bcrypt` password hashing and signed bearer tokens stored in MySQL (`users` table), plus a 1-click Demo account.
- **3D Interactive Landing Page**: Includes a live **Three.js 3D Chrono-Core** WebGL sculpture, 3D perspective tilt cards, 3D flip workflow cards, and an interactive tick-mark preview.
- **Custom All-Day & Readymade Timetables**:
  - Add tasks to any single day, weekdays (`Mon–Fri`), or all days at once, and choose your preferred weekly **Free Day** (Saturday by default).
  - Apply curated **Readymade Timetables** (Balanced Study & Coding, Exam Sprint, Project Builder, Early Bird Wellness).
- **Tick Mark & Auto-Switch to Next Task**: Tick off completed tasks and automatically shift active focus to the next scheduled task.
- **End-of-Day Red Pending Warning & Next-Day / Saturday Carryover**:
  - Unfinished tasks at the end of a day appear in **red warning color** (`"This work is pending"`).
  - Reschedule pending tasks into the **second day's timetable** or route overflow tasks into **Saturday's Free Day** so work is never pending forever.
- **Weekly Refresh & Last Month Performance Analytics**:
  - Weekly refresh archives weekly data to `weekly_archives` in MySQL and prepares a fresh week (with Saturday reset to Free Day).
  - View **Last Month Performance** (completion rate, category breakdown, daily bar chart, and past weekly timetables).
- **Consistent Light & Dark Mode**: Unified CSS design tokens using `color-scheme` and `light-dark()` across every page.

---

## Project Structure

```text
f:\timetable\
├── backend/
│   ├── app.py              # Flask REST API & SPA server
│   ├── auth.py             # Password hashing & bearer token auth
│   ├── config.py           # Environment configuration
│   ├── db.py               # PyMySQL connection manager
│   ├── init_db.py          # Creates MySQL DB, tables & seeds templates/demo user
│   ├── schema.sql          # MySQL 8.0 DDL schema
│   ├── seed_data.py        # Readymade templates & 1-month demo history
│   └── tests/test_api.py   # Automated API & workflow unit tests
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/                # React UI, Three.js 3D scenes, Light/Dark CSS tokens
├── .env.example
└── README.md
```

---

## Setup & Run Instructions

### 1. Configure MySQL Credentials

Copy `.env.example` to `.env` in `f:\timetable\.env` and enter your MySQL credentials:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=modern_timetable_db
SECRET_KEY=replace-with-a-random-secret
```

### 2. Initialize MySQL Database & Seed Data

```powershell
python backend/init_db.py
```

This creates `modern_timetable_db`, all 4 MySQL tables (`users`, `readymade_templates`, `timetable_tasks`, `weekly_archives`), the 4 readymade timetable templates, and a demo student account (`student@timetable.edu` / `Demo@1234`) with 1 month of sample performance data.

### 3. Build Frontend & Run Full-Stack Server

```powershell
cd frontend
npm install
npm run build
cd ..
python backend/app.py
```

Open **http://localhost:5000** in your browser.

For frontend hot-reload during development, run `python backend/app.py` in one terminal and `cd frontend; npm run dev` in another (http://localhost:5173).
