# NutriScan AI — Full-Stack AI Nutrition & Wellness Tracker

**NutriScan AI** is a modern, full-stack, AI-powered nutrition tracking web application built with **React (Vite) + Tailwind CSS + Recharts** on the frontend and **Python FastAPI + MongoDB + Google Gemini Vision API** on the backend.

It helps users analyze meal photos for nutritional estimates, log daily meals, monitor calories and macronutrients, track healthy habits and blood glucose readings for awareness, and chat with **NutriBot**, an AI nutrition assistant.

---

## Features

- **JWT Authentication & Personalized Onboarding**: Registration collects age, gender (optional), height, weight, activity level, daily activity minutes, dietary preference (`Vegetarian`, `Vegan`, `Non-Vegetarian`), and health goal (`Weight Loss`, `Weight Gain`, `Maintenance`, `Muscle Gain`) to compute custom BMR/TDEE calorie & macro targets. Includes Login, Logout, Forgot Password, and Reset Password.
- **AI Food Image Recognition (`POST /api/food/analyze`)**:
  - Upload photos or capture directly using your device camera.
  - Powered by **Gemini Vision API** (`gemini-2.5-flash`) returning structured estimates for detected food items, portion size (grams), calories, protein, carbs, fat, fiber, sugar, sodium, and micronutrients.
  - Editable food name and serving size with optional proportional macro scaling and explicit user confirmation before saving.
  - Clearly labeled **Demo Mode** when `GEMINI_API_KEY` is not configured.
- **Daily Food Diary**: Four categories (`Breakfast`, `Lunch`, `Evening Snacks`, `Dinner`), food search database (25+ Indian & global staples), manual nutrition entry, OpenFoodFacts barcode lookup, favorites, recent meals, edit/delete, and date history.
- **Nutrition Dashboard**: Animated circular progress rings and color-coded progress bars for Calories, Remaining Calories, Protein, Carbohydrates, Fats, Fiber, and Sugar.
- **Smart AI Nutrition Assistant (`NutriBot`)**: Context-aware chat grounded in the user's profile and daily food diary, with strict medical disclaimers.
- **Personalized Meal Recommendations**: Tailored Indian & balanced meal suggestions (Poha, Idli, Dal, Roti, Paneer, Sprouts, Khichdi, Dosa, Curd, Vegetable Salad, and more) with one-click meal logging.
- **Blood Sugar Awareness**: Optional manual blood glucose logging (`Fasting`, `Pre-Meal`, `Post-Meal`, `Bedtime`), Recharts trends, meal carb/sugar comparison, educational tips, and clear non-diagnostic disclaimers.
- **Weekly & Monthly Analytics**: Interactive Recharts bar, area, line, and pie charts with date filtering and CSV/JSON report export.
- **Healthy Habit Tracker**: Water intake tracker, fruit & vegetable servings, meal logging streak, daily activity, and optional sleep tracking.
- **Dark & Light Mode** + **Responsive Desktop/Mobile UI**.

---

## Project Structure

```text
nutritrack/
├── .env.example
├── docker-compose.yml
├── README.md
├── backend/
│   ├── .env.example
│   ├── requirements.txt
│   ├── uploads/
│   ├── tests/
│   │   └── test_api.py
│   └── app/
│       ├── main.py
│       ├── config.py
│       ├── database.py
│       ├── auth/
│       ├── models/
│       ├── routers/
│       └── services/
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    └── src/
        ├── api/
        ├── components/
        ├── context/
        └── pages/
```

---

## MongoDB Collections

- `Users` — Account credentials, profile metrics, preferences, and settings
- `UserGoals` — Calculated or customized daily calorie, macro, and habit targets
- `Meals` — User-scoped food diary entries
- `FoodItems` — Curated Indian & global nutrition database + custom user foods
- `NutritionHistory` — Aggregated daily calorie & nutrient summaries
- `BloodGlucoseLogs` — Optional manual glucose readings
- `WaterLogs` — Daily water intake, produce servings, activity, and sleep logs
- `ChatHistory` — Persistent NutriBot conversation history

---

## Quick Start (Local Development)

### 1. Configure Environment Variables

Copy `.env.example` to `.env` (or `backend/.env`):

```bash
cp .env.example backend/.env
```

Key variables in `backend/.env`:
- `MONGO_URI`: MongoDB connection string (default: `mongodb://localhost:27017`)
- `MONGO_DB_NAME`: Database name (default: `nutriscan_ai`)
- `JWT_SECRET_KEY`: Long random secret key for signing JWTs
- `GEMINI_API_KEY`: Your Google Gemini API key (leave empty to test in clearly labeled **Demo Mode**)
- `GEMINI_MODEL`: Defaults to `gemini-2.5-flash`
- `USE_MOCK_DB`: Set to `false` for MongoDB (`true` only for in-memory testing without MongoDB)

### 2. Start MongoDB

Option A — Using Docker Compose:
```bash
docker compose up -d
```

Option B — Use a local MongoDB Community Server on `mongodb://localhost:27017` or a MongoDB Atlas URI in `MONGO_URI`.

### 3. Run the Backend (FastAPI)

```bash
cd backend
python -m pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000` (Swagger docs at `http://localhost:8000/docs`).

### 4. Run the Frontend (React + Vite)

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api` and `/uploads` requests to `http://127.0.0.1:8000`.

---

## Running Tests

### Backend API Integration Tests

```bash
python -m pytest backend/tests/test_api.py -v
```

### Frontend Production Build

```bash
npm --prefix frontend run build
```

---

## Important Disclaimers

- **Nutrition Estimates**: AI food recognition provides visual estimates of portion sizes and nutritional values, not guaranteed laboratory measurements. Users should review and confirm detected items before saving.
- **Blood Sugar & Medical Guidance**: Food-image analysis cannot measure blood glucose or predict an individual's glycemic response. NutriScan AI and NutriBot do not provide medical diagnoses, treat diseases, or recommend medication changes.
