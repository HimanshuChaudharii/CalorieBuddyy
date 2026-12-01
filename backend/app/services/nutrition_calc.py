from datetime import datetime, timezone
from app.database import db_manager

ACTIVITY_MULTIPLIERS = {
    "Sedentary": 1.2,
    "Lightly Active": 1.375,
    "Moderately Active": 1.55,
    "Very Active": 1.725,
    "Extra Active": 1.9,
    "Extremely Active": 1.9,
}


def calculate_nutrition_targets(
    age: int,
    gender: str | None,
    height_cm: float,
    weight_kg: float,
    activity_level: str,
    health_goal: str,
    daily_activity_minutes: int = 30,
    water_goal_ml: int | None = None,
) -> dict:
    """Calculate personalized estimated calorie and macro targets using Mifflin-St Jeor."""
    g = (gender or "").strip().lower()
    if g == "male":
        bmr = 10 * weight_kg + 6.25 * height_cm - 5 * age + 5
    elif g == "female":
        bmr = 10 * weight_kg + 6.25 * height_cm - 5 * age - 161
    else:
        bmr = 10 * weight_kg + 6.25 * height_cm - 5 * age - 78

    multiplier = ACTIVITY_MULTIPLIERS.get(activity_level, 1.55)
    tdee = bmr * multiplier

    if daily_activity_minutes > 45:
        tdee += min((daily_activity_minutes - 45) * 3.5, 250)

    if health_goal in ("Weight Loss", "Lose Weight"):
        calories_target = max(1200.0, tdee - 450)
        protein_per_kg = 1.6
        fat_ratio = 0.25
    elif health_goal in ("Weight Gain", "Gain Weight"):
        calories_target = tdee + 400
        protein_per_kg = 1.6
        fat_ratio = 0.28
    elif health_goal in ("Muscle Gain", "Build Muscle"):
        calories_target = tdee + 250
        protein_per_kg = 2.0
        fat_ratio = 0.25
    else:  # Maintenance / Maintain Weight / Improve Overall Health
        calories_target = tdee
        protein_per_kg = 1.4
        fat_ratio = 0.28

    calories_target = round(calories_target)
    protein_g = round(max(50.0, min(weight_kg * protein_per_kg, (calories_target * 0.35) / 4)))
    fat_g = round((calories_target * fat_ratio) / 9)
    remaining_for_carbs = max(calories_target - (protein_g * 4 + fat_g * 9), 120)
    carbs_g = round(remaining_for_carbs / 4)

    fiber_g = round(max(25.0, (calories_target / 1000.0) * 14.0))
    sugar_limit_g = round(min(45.0, max(25.0, (calories_target * 0.08) / 4)))
    water_ml = water_goal_ml or round(max(2000, min(4000, weight_kg * 35)))

    return {
        "bmr": round(bmr),
        "tdee": round(tdee),
        "calories_target": calories_target,
        "protein_g": protein_g,
        "carbs_g": carbs_g,
        "fat_g": fat_g,
        "fiber_g": fiber_g,
        "sugar_limit_g": sugar_limit_g,
        "water_ml": water_ml,
        "fruit_veg_target": 5,
        "activity_minutes_target": max(20, daily_activity_minutes or 30),
        "sleep_hours_target": 7.5,
    }


def sync_daily_nutrition_history(user_id: str, date_str: str) -> dict:
    """Recompute and upsert the user's NutritionHistory summary for a given date."""
    meals = list(db_manager.meals.find({"user_id": user_id, "meal_date": date_str}))
    totals = {
        "calories": 0.0,
        "protein_g": 0.0,
        "carbs_g": 0.0,
        "fat_g": 0.0,
        "fiber_g": 0.0,
        "sugar_g": 0.0,
        "sodium_mg": 0.0,
        "meal_count": len(meals),
    }
    by_category = {
        "Breakfast": 0.0,
        "Lunch": 0.0,
        "Evening Snacks": 0.0,
        "Snacks": 0.0,
        "Dinner": 0.0,
    }

    for m in meals:
        cal = float(m.get("calories", 0) or 0)
        totals["calories"] += cal
        totals["protein_g"] += float(m.get("protein_g", 0) or 0)
        totals["carbs_g"] += float(m.get("carbs_g", 0) or 0)
        totals["fat_g"] += float(m.get("fat_g", 0) or 0)
        totals["fiber_g"] += float(m.get("fiber_g", 0) or 0)
        totals["sugar_g"] += float(m.get("sugar_g", 0) or 0)
        totals["sodium_mg"] += float(m.get("sodium_mg", 0) or 0)
        cat = m.get("category")
        if cat in by_category:
            by_category[cat] += cal

    rounded_totals = {k: round(v, 1) if isinstance(v, float) else v for k, v in totals.items()}
    rounded_categories = {k: round(v, 1) for k, v in by_category.items()}

    doc = {
        "user_id": user_id,
        "date": date_str,
        **rounded_totals,
        "calories_by_category": rounded_categories,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }

    db_manager.nutrition_history.update_one(
        {"user_id": user_id, "date": date_str},
        {"$set": doc},
        upsert=True,
    )
    return doc
