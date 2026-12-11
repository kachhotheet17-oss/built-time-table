# Build the ChronoFlow APK

1. Install Android Studio (https://developer.android.com/studio).
2. File > Open > select the `frontend/android` folder. Wait for Gradle sync.
3. Build > Build Bundle(s) / APK(s) > Build APK(s).
4. APK: `frontend/android/app/build/outputs/apk/debug/app-debug.apk`

## Backend address (important)
The app talks to your Flask + MySQL backend. Set it BEFORE building, in `frontend/.env.production`:
- Android emulator + backend on your PC: `VITE_API_BASE=http://10.0.2.2:5000` (default)
- Real phone on same Wi-Fi: `VITE_API_BASE=http://<your-PC-IPv4>:5000`
- Hosted backend (works anywhere): `VITE_API_BASE=https://your-server.com`

After changing it, run in `frontend/`:
    npm install
    npm run build
    npx cap sync android
then rebuild in Android Studio. Keep the backend running (`python backend/app.py`).
