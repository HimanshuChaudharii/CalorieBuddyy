from datetime import date
from fastapi import APIRouter, Depends
from app.auth.dependencies import get_current_user, serialize_doc
from app.database import db_manager
from app.services.recommendations import generate_meal_recommendations

router = APIRouter(prefix="/api/recommendations", tags=["Meal Recommendations"])


@router.get("")
def get_recommendations(current_user: dict = Depends(get_current_user)):
    today_str = date.today().isoformat()
    goals_doc = db_manager.user_goals.find_one({"user_id": current_user["id"]})
    goals = serialize_doc(goals_doc) if goals_doc else {
        "calories_target": 2000,
        "protein_g": 90,
    }

    today_meals = list(db_manager.meals.find({"user_id": current_user["id"], "meal_date": today_str}))
    today_summary = {
        "calories": round(sum(float(m.get("calories", 0) or 0) for m in today_meals), 1),
        "protein_g": round(sum(float(m.get("protein_g", 0) or 0) for m in today_meals), 1),
    }

    recent_docs = list(
        db_manager.meals.find({"user_id": current_user["id"]}).sort("created_at", -1).limit(10)
    )
    recent_names = [m.get("food_name", "") for m in recent_docs]

    return generate_meal_recommendations(
        user=current_user,
        goals=goals,
        today_summary=today_summary,
        recent_meal_names=recent_names,
    )
