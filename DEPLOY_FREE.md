# Free hosting: TiDB Cloud (MySQL) + Render (Flask)

## A. Database (TiDB Cloud Starter, free, no card)
1. Sign up at https://tidbcloud.com -> Create Resource -> Starter (MySQL Compatible).
2. Click Connect -> create a password. Note: host, port (4000), user, password.
3. On your PC, create `.env` in the project root:
   DB_HOST=<host>  DB_PORT=4000  DB_USER=<user>  DB_PASSWORD=<password>
   DB_NAME=modern_timetable_db  DB_SSL=true  SECRET_KEY=<any long random text>
4. Run once from the project root:  python backend/init_db.py

## B. Backend (Render, free web service)
1. Push this project to a GitHub repo (do NOT commit .env).
2. Render -> New -> Web Service -> pick the repo.
   Root directory: backend
   Build command:  pip install -r requirements.txt
   Start command:  gunicorn app:app
3. Environment tab: add the same variables as the .env above (DB_*, DB_SSL=true, SECRET_KEY).
4. After deploy you get https://<name>.onrender.com ; test https://<name>.onrender.com/api/health

## C. Rebuild the APK
frontend/.env.production -> VITE_API_BASE=https://<name>.onrender.com
cd frontend && npm run build && npx cap sync android
Android Studio -> Build > Generate App Bundles or APKs > Generate APKs
Also set androidScheme to "https" in frontend/capacitor.config.json (and remove cleartext).

Note: Render free sleeps after 15 min idle; the first request then takes ~1 minute.
