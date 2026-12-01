from datetime import date, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, Query
from app.auth.dependencies import get_current_user, serialize_doc
from app.database import db_manager

router = APIRouter(prefix="/api/analytics", tags=["Dashboard & Analytics"])


def _compute_streak(user_id: str, ref_date: date) -> int:
    """Count consecutive days up to ref_date (or ref_date - 1) where the user logged at least one meal."""
    dates = set()
    for m in db_manager.meals.find({"user_id": user_id}, {"meal_date": 1}):
        if m.get("meal_date"):
            dates.add(m["meal_date"])

    streak = 0
    cursor = ref_date
    if cursor.isoformat() not in dates:
        cursor = ref_date - timedelta(days=1)
    while cursor.isoformat() in dates:
        streak += 1
        cursor -= timedelta(days=1)
    return streak


@router.get("/dashboard")
def get_dashboard(
    target_date: Optional[str] = Query(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$"),
    current_user: dict = Depends(get_current_user),
):
    day_str = target_date or date.today().isoformat()
    goals_doc = db_manager.user_goals.find_one({"user_id": current_user["id"]})
    goals = serialize_doc(goals_doc) if goals_doc else {
        "calories_target": 2000,
        "protein_g": 90,
        "carbs_g": 230,
        "fat_g": 65,
        "fiber_g": 30,
        "sugar_limit_g": 35,
        "water_ml": 2500,
        "fruit_veg_target": 5,
        "activity_minutes_target": 30,
        "sleep_hours_target": 7.5,
    }

    meals = [
        serialize_doc(m)
        for m in db_manager.meals.find({"user_id": current_user["id"], "meal_date": day_str}).sort("meal_time", 1)
    ]

    consumed = {
        "calories": round(sum(float(m.get("calories", 0) or 0) for m in meals), 1),
        "protein_g": round(sum(float(m.get("protein_g", 0) or 0) for m in meals), 1),
        "carbs_g": round(sum(float(m.get("carbs_g", 0) or 0) for m in meals), 1),
        "fat_g": round(sum(float(m.get("fat_g", 0) or 0) for m in meals), 1),
        "fiber_g": round(sum(float(m.get("fiber_g", 0) or 0) for m in meals), 1),
        "sugar_g": round(sum(float(m.get("sugar_g", 0) or 0) for m in meals), 1),
        "sodium_mg": round(sum(float(m.get("sodium_mg", 0) or 0) for m in meals), 1),
    }

    cal_target = float(goals.get("calories_target", 2000))
    remaining_calories = round(max(0.0, cal_target - consumed["calories"]), 1)
    over_calories = round(max(0.0, consumed["calories"] - cal_target), 1)

    habit_doc = db_manager.water_logs.find_one({"user_id": current_user["id"], "date": day_str})
    habit = serialize_doc(habit_doc) if habit_doc else {
        "date": day_str,
        "water_ml": 0,
        "fruit_veg_servings": 0,
        "activity_minutes": 0,
        "activity_type": "",
        "sleep_hours": 0,
        "sleep_quality": "Good",
    }

    latest_glucose = db_manager.blood_glucose_logs.find_one(
        {"user_id": current_user["id"]},
        sort=[("date", -1), ("time", -1)],
    )

    category_breakdown = {"Breakfast": 0.0, "Lunch": 0.0, "Evening Snacks": 0.0, "Dinner": 0.0}
    for m in meals:
        cat = m.get("category")
        if cat in category_breakdown:
            category_breakdown[cat] = round(category_breakdown[cat] + float(m.get("calories", 0) or 0), 1)

    return {
        "date": day_str,
        "goals": goals,
        "consumed": consumed,
        "remaining_calories": remaining_calories,
        "over_calories": over_calories,
        "meals": meals,
        "category_breakdown": category_breakdown,
        "habit": habit,
        "streak_days": _compute_streak(current_user["id"], date.fromisoformat(day_str)),
        "latest_glucose": serialize_doc(latest_glucose) if latest_glucose else None,
    }


@router.get("/reports")
def get_reports(
    start_date: Optional[str] = Query(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$"),
    end_date: Optional[str] = Query(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$"),
    days: int = Query(default=7, ge=1, le=90),
    current_user: dict = Depends(get_current_user),
):
    end_dt = date.fromisoformat(end_date) if end_date else date.today()
    start_dt = date.fromisoformat(start_date) if start_date else end_dt - timedelta(days=days - 1)
    if start_dt > end_dt:
        start_dt, end_dt = end_dt, start_dt

    start_str = start_dt.isoformat()
    end_str = end_dt.isoformat()

    goals_doc = db_manager.user_goals.find_one({"user_id": current_user["id"]})
    cal_target = float((goals_doc or {}).get("calories_target", 2000))
    protein_target = float((goals_doc or {}).get("protein_g", 90))

    meals = [
        serialize_doc(m)
        for m in db_manager.meals.find(
            {
                "user_id": current_user["id"],
                "meal_date": {"$gte": start_str, "$lte": end_str},
            }
        ).sort([("meal_date", -1), ("meal_time", -1)])
    ]

    by_day: dict[str, dict] = {}
    cursor = start_dt
    while cursor <= end_dt:
        ds = cursor.isoformat()
        by_day[ds] = {
            "date": ds,
            "calories": 0.0,
            "protein_g": 0.0,
            "carbs_g": 0.0,
            "fat_g": 0.0,
            "fiber_g": 0.0,
            "sugar_g": 0.0,
            "sodium_mg": 0.0,
            "meal_count": 0,
            "calorie_target": cal_target,
        }
        cursor += timedelta(days=1)

    for m in meals:
        ds = m.get("meal_date")
        if ds in by_day:
            by_day[ds]["calories"] += float(m.get("calories", 0) or 0)
            by_day[ds]["protein_g"] += float(m.get("protein_g", 0) or 0)
            by_day[ds]["carbs_g"] += float(m.get("carbs_g", 0) or 0)
            by_day[ds]["fat_g"] += float(m.get("fat_g", 0) or 0)
            by_day[ds]["fiber_g"] += float(m.get("fiber_g", 0) or 0)
            by_day[ds]["sugar_g"] += float(m.get("sugar_g", 0) or 0)
            by_day[ds]["sodium_mg"] += float(m.get("sodium_mg", 0) or 0)
            by_day[ds]["meal_count"] += 1

    daily_series = []
    days_logged = 0
    days_on_target = 0
    for ds in sorted(by_day.keys()):
        row = by_day[ds]
        for k in ["calories", "protein_g", "carbs_g", "fat_g", "fiber_g", "sugar_g", "sodium_mg"]:
            row[k] = round(row[k], 1)
        if row["meal_count"] > 0:
            days_logged += 1
            if 0.8 * cal_target <= row["calories"] <= 1.15 * cal_target:
                days_on_target += 1
        daily_series.append(row)

    total_calories = round(sum(d["calories"] for d in daily_series), 1)
    total_protein = round(sum(d["protein_g"] for d in daily_series), 1)
    total_carbs = round(sum(d["carbs_g"] for d in daily_series), 1)
    total_fat = round(sum(d["fat_g"] for d in daily_series), 1)
    total_fiber = round(sum(d["fiber_g"] for d in daily_series), 1)
    total_sugar = round(sum(d["sugar_g"] for d in daily_series), 1)

    denom = max(1, days_logged)
    avg_calories = round(total_calories / denom, 1)
    avg_protein = round(total_protein / denom, 1)
    goal_completion_pct = round((days_on_target / max(1, days_logged)) * 100, 1) if days_logged > 0 else 0.0

    # Macro energy distribution (kcal)
    macro_distribution = [
        {"name": "Protein", "grams": total_protein, "calories": round(total_protein * 4, 1)},
        {"name": "Carbs", "grams": total_carbs, "calories": round(total_carbs * 4, 1)},
        {"name": "Fat", "grams": total_fat, "calories": round(total_fat * 9, 1)},
    ]

    return {
        "range": {"start_date": start_str, "end_date": end_str, "total_days": len(daily_series)},
        "summary": {
            "days_logged": days_logged,
            "total_meals": len(meals),
            "avg_daily_calories": avg_calories,
            "avg_daily_protein_g": avg_protein,
            "total_fiber_g": total_fiber,
            "total_sugar_g": total_sugar,
            "calorie_target": cal_target,
            "protein_target_g": protein_target,
            "goal_completion_pct": goal_completion_pct,
        },
        "daily_series": daily_series,
        "macro_distribution": macro_distribution,
        "meal_history": meals[:100],
    }
