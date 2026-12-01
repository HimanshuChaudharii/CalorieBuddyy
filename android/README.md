# CalorieBuddy Android App

Native **Kotlin + Jetpack Compose + Retrofit** Android application that connects directly to the **CalorieBuddy FastAPI REST API** (`backend/`).

## Features Included

- **Authentication (`/api/auth/login`, `/api/auth/register`, `/api/auth/me`, `/api/auth/logout`)**: Sign in with the same account you created on the web app, or register a new profile.
- **Live Dashboard (`/api/analytics/dashboard`, `/api/habits/water`)**: Daily calorie progress, Protein/Carbs/Fat targets, Hydration tracker (`+250 ml`), dynamic Featured Meal card with Shuffle + `Log Featured Meal`, and Today's Meals list.
- **Food Diary & Search (`/api/food/search`, `/api/meals`, `DELETE /api/meals/{id}`)**: Search the backend food database, choose a meal category, log items, and remove meals.
- **NutriBot AI Coach (`/api/chat/history`, `/api/chat/message`)**: Chat with the AI nutrition assistant synced to your CalorieBuddy profile and daily goals.
- **Profile & Configurable Server URL**: View daily targets and switch between Emulator (`http://10.0.2.2:8000/`) and physical device Wi-Fi IP.

## How to Run

1. **Start the CalorieBuddy Backend**
   - For **Android Emulator**:
     ```bash
     python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000 --reload
     ```
     The app defaults to `http://10.0.2.2:8000/`, which maps to `localhost:8000` on your PC.
   - For a **Physical Android Phone** (on the same Wi-Fi):
     ```bash
     python -m uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000 --reload
     ```
     Then tap the **Settings** icon on the Sign In screen (or **Profile** tab) and set the API URL to `http://<YOUR_PC_LOCAL_IP>:8000/`.

2. **Open in Android Studio**
   - Open `nutritrack/android` as a project in **Android Studio**.
   - Let Gradle sync dependencies (Compose, Retrofit, OkHttp, Gson, Coil).
   - Click **Run** (`Shift+F10`) on an Android Emulator or connected phone (Android 8.0+ / API 26+).
