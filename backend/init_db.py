"""Initialize MySQL database, create tables, and seed templates & demo data."""

import sys
from pathlib import Path
from config import Config
from db import db_cursor
from seed_data import seed_templates, seed_demo_user_and_history


def initialize_database(seed_demo: bool = True) -> None:
    """Create database if needed, apply schema.sql tables, and seed initial data."""
    schema_path = Path(__file__).resolve().parent / "schema.sql"
    raw_sql = schema_path.read_text(encoding="utf-8")

    # Execute schema statements (create DB + tables)
    with db_cursor(commit=True, include_db=False) as cursor:
        for statement in raw_sql.split(";"):
            stmt = statement.strip()
            if stmt:
                cursor.execute(stmt)

    # Seed templates and optional demo account
    with db_cursor(commit=True, include_db=True) as cursor:
        cursor.execute(
            """
            SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = %s AND TABLE_NAME = 'users' AND COLUMN_NAME = 'free_day'
            """,
            (Config.DB_NAME,),
        )
        col_check = cursor.fetchone()
        if col_check and col_check["cnt"] == 0:
            cursor.execute(
                """
                ALTER TABLE users
                ADD COLUMN free_day ENUM('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday')
                NOT NULL DEFAULT 'Saturday'
                AFTER password_hash
                """
            )
        seed_templates(cursor)
        if seed_demo:
            seed_demo_user_and_history(cursor)

    print(f"Database '{Config.DB_NAME}' initialized and seeded successfully.")


if __name__ == "__main__":
    no_demo = "--no-demo" in sys.argv
    try:
        initialize_database(seed_demo=not no_demo)
    except Exception as exc:
        print(f"Failed to initialize MySQL database: {exc}", file=sys.stderr)
        sys.exit(1)
