"""MySQL database connection and query helpers using PyMySQL."""

from contextlib import contextmanager
import pymysql
from pymysql.cursors import DictCursor
from config import Config


def get_connection(include_db: bool = True):
    """Create a new PyMySQL connection configured with DictCursor."""
    params = {
        "host": Config.DB_HOST,
        "port": Config.DB_PORT,
        "user": Config.DB_USER,
        "password": Config.DB_PASSWORD,
        "charset": "utf8mb4",
        "cursorclass": DictCursor,
        "autocommit": False,
    }
    if Config.DB_SSL:
        # Cloud MySQL (e.g. TiDB Cloud) requires TLS; use the certifi CA bundle.
        import certifi
        params["ssl"] = {"ca": certifi.where()}
    if include_db:
        params["database"] = Config.DB_NAME
    return pymysql.connect(**params)


@contextmanager
def db_cursor(commit: bool = False, include_db: bool = True):
    """Context manager yielding a MySQL cursor with automatic commit/rollback."""
    conn = get_connection(include_db=include_db)
    try:
        with conn.cursor() as cursor:
            yield cursor
        if commit:
            conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()
