from datetime import date, datetime, timedelta, timezone
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, status
from app.auth.dependencies import get_current_user, serialize_doc
from app.database import db_manager
from app.models.schemas import BloodGlucoseCreateRequest

router = APIRouter(prefix="/api/blood-sugar", tags=["Blood Sugar Awareness"])

EDUCATIONAL_TIPS = [
    {
        "title": "Pair Carbohydrates with Protein & Fiber",
        "detail": "Combining whole grains or rice with dal, paneer, sprouts, or non-starchy vegetables slows digestion and supports steadier post-meal energy.",
    },
    {
        "title": "Choose Whole Foods Over Refined Sugars",
        "detail": "Opt for whole fruits, plain curd, and unsweetened beverages instead of fruit juices, sodas, or refined sweets.",
    },
    {
        "title": "Gentle Post-Meal Movement",
        "detail": "A light 10-15 minute walk after lunch or dinner is a simple, evidence-backed habit for supporting healthy post-meal glucose balance.",
    },
    {
        "title": "Consistent Meal Timing & Hydration",
        "detail": "Regularly spaced balanced meals and adequate water intake throughout the day help avoid sharp hunger-driven spikes.",
    },
]


@router.get("")
def get_blood_sugar_overview(
    days: int = Query(default=14, ge=1, le=90),
    current_user: dict = Depends(get_current_user),
):
    end_dt = date.today()
    start_dt = end_dt - timedelta(days=days - 1)
    start_str = start_dt.isoformat()
    end_str = end_dt.isoformat()

    logs = [
        serialize_doc(doc)
        for doc in db_manager.blood_glucose_logs.find(
            {
                "user_id": current_user["id"],
                "date": {"$gte": start_str, "$lte": end_str},
            }
        ).sort([("date", 1), ("time", 1)])
    ]

    # Daily carbohydrate and sugar intake from Meals
    meals = list(
        db_manager.meals.find(
            {
                "user_id": current_user["id"],
                "meal_date": {"$gte": start_str, "$lte": end_str},
            }
        )
    )
    daily_carb_sugar: dict[str, dict] = {}
    cursor = start_dt
    while cursor <= end_dt:
        ds = cursor.isoformat()
        daily_carb_sugar[ds] = {"date": ds, "carbs_g": 0.0, "sugar_g": 0.0, "fiber_g": 0.0}
        cursor += timedelta(days=1)

    for m in meals:
        ds = m.get("meal_date")
        if ds in daily_carb_sugar:
            daily_carb_sugar[ds]["carbs_g"] += float(m.get("carbs_g", 0) or 0)
            daily_carb_sugar[ds]["sugar_g"] += float(m.get("sugar_g", 0) or 0)
            daily_carb_sugar[ds]["fiber_g"] += float(m.get("fiber_g", 0) or 0)

    carb_sugar_series = [
        {
            "date": ds,
            "carbs_g": round(v["carbs_g"], 1),
            "sugar_g": round(v["sugar_g"], 1),
            "fiber_g": round(v["fiber_g"], 1),
        }
        for ds, v in sorted(daily_carb_sugar.items())
    ]

    fasting_vals = [l["value_mg_dl"] for l in logs if l.get("reading_type") == "Fasting"]
    post_meal_vals = [l["value_mg_dl"] for l in logs if l.get("reading_type") == "Post-Meal"]

    return {
        "logs": list(reversed(logs)),
        "chart_series": logs,
        "carb_sugar_series": carb_sugar_series,
        "summary": {
            "total_readings": len(logs),
            "avg_fasting_mg_dl": round(sum(fasting_vals) / len(fasting_vals), 1) if fasting_vals else None,
            "avg_post_meal_mg_dl": round(sum(post_meal_vals) / len(post_meal_vals), 1) if post_meal_vals else None,
            "today_carbs_g": daily_carb_sugar.get(end_str, {}).get("carbs_g", 0),
            "today_sugar_g": daily_carb_sugar.get(end_str, {}).get("sugar_g", 0),
        },
        "tips": EDUCATIONAL_TIPS,
        "disclaimer": (
            "Food-image analysis cannot measure blood glucose or predict an individual's glucose response. "
            "CalorieBuddy does not diagnose diabetes or recommend medication changes. "
            "Consult a qualified healthcare provider for medical advice."
        ),
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def create_blood_glucose_log(
    payload: BloodGlucoseCreateRequest,
    current_user: dict = Depends(get_current_user),
):
    recorded_at = f"{payload.date}T{payload.time}:00"
    doc = {
        **payload.model_dump(),
        "user_id": current_user["id"],
        "recorded_at": recorded_at,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    res = db_manager.blood_glucose_logs.insert_one(doc)
    doc["_id"] = res.inserted_id
    return {"log": serialize_doc(doc)}


@router.delete("/{log_id}")
def delete_blood_glucose_log(log_id: str, current_user: dict = Depends(get_current_user)):
    if not ObjectId.is_valid(log_id):
        raise HTTPException(status_code=400, detail="Invalid reading ID.")
    res = db_manager.blood_glucose_logs.delete_one(
        {"_id": ObjectId(log_id), "user_id": current_user["id"]}
    )
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Reading not found.")
    return {"message": "Reading deleted."}
