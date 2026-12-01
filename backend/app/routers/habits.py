from datetime import date, datetime, timedelta, timezone
from typing import Optional
from fastapi import APIRouter, Depends, Query
from app.auth.dependencies import get_current_user, serialize_doc
from app.database import db_manager
from app.models.schemas import HabitUpdateRequest, WaterAddRequest
from app.routers.analytics import _compute_streak

router = APIRouter(prefix="/api/habits", tags=["Healthy Habits"])


def _default_habit(user_id: str, date_str: str) -> dict:
    return {
        "user_id": user_id,
        "date": date_str,
        "water_ml": 0,
        "fruit_veg_servings": 0,
        "activity_minutes": 0,
        "activity_type": "Walking",
        "sleep_hours": 0.0,
        "sleep_quality": "Good",
    }


@router.get("")
def get_habits(
    target_date: Optional[str] = Query(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$"),
    current_user: dict = Depends(get_current_user),
):
    day_str = target_date or date.today().isoformat()
    doc = db_manager.water_logs.find_one({"user_id": current_user["id"], "date": day_str})
    today_habit = serialize_doc(doc) if doc else _default_habit(current_user["id"], day_str)

    goals_doc = db_manager.user_goals.find_one({"user_id": current_user["id"]})
    goals = serialize_doc(goals_doc) if goals_doc else {
        "water_ml": 2500,
        "fruit_veg_target": 5,
        "activity_minutes_target": 30,
        "sleep_hours_target": 7.5,
    }

    # Weekly history (7 days ending on target_date)
    end_dt = date.fromisoformat(day_str)
    start_dt = end_dt - timedelta(days=6)
    logs_map = {
        d["date"]: serialize_doc(d)
        for d in db_manager.water_logs.find(
            {
                "user_id": current_user["id"],
                "date": {"$gte": start_dt.isoformat(), "$lte": day_str},
            }
        )
    }

    weekly = []
    cursor = start_dt
    while cursor <= end_dt:
        ds = cursor.isoformat()
        weekly.append(logs_map.get(ds, _default_habit(current_user["id"], ds)))
        cursor += timedelta(days=1)

    return {
        "today": today_habit,
        "goals": {
            "water_ml": goals.get("water_ml", 2500),
            "fruit_veg_target": goals.get("fruit_veg_target", 5),
            "activity_minutes_target": goals.get("activity_minutes_target", 30),
            "sleep_hours_target": goals.get("sleep_hours_target", 7.5),
        },
        "streak_days": _compute_streak(current_user["id"], end_dt),
        "weekly": weekly,
    }


@router.post("/water")
def add_water(payload: WaterAddRequest, current_user: dict = Depends(get_current_user)):
    existing = db_manager.water_logs.find_one({"user_id": current_user["id"], "date": payload.date})
    base = serialize_doc(existing) if existing else _default_habit(current_user["id"], payload.date)
    new_water = max(0, min(10000, int(base.get("water_ml", 0)) + payload.amount_ml))
    now = datetime.now(timezone.utc).isoformat()

    db_manager.water_logs.update_one(
        {"user_id": current_user["id"], "date": payload.date},
        {
            "$set": {
                "user_id": current_user["id"],
                "date": payload.date,
                "water_ml": new_water,
                "fruit_veg_servings": base.get("fruit_veg_servings", 0),
                "activity_minutes": base.get("activity_minutes", 0),
                "activity_type": base.get("activity_type", "Walking"),
                "sleep_hours": base.get("sleep_hours", 0.0),
                "sleep_quality": base.get("sleep_quality", "Good"),
                "updated_at": now,
            }
        },
        upsert=True,
    )
    updated = db_manager.water_logs.find_one({"user_id": current_user["id"], "date": payload.date})
    return {"habit": serialize_doc(updated)}


@router.put("")
def update_habits(payload: HabitUpdateRequest, current_user: dict = Depends(get_current_user)):
    existing = db_manager.water_logs.find_one({"user_id": current_user["id"], "date": payload.date})
    merged = _default_habit(current_user["id"], payload.date)
    if existing:
        merged.update(serialize_doc(existing))
        merged.pop("id", None)

    for k, v in payload.model_dump(exclude={"date"}).items():
        if v is not None:
            merged[k] = v

    merged["user_id"] = current_user["id"]
    merged["date"] = payload.date
    merged["updated_at"] = datetime.now(timezone.utc).isoformat()

    db_manager.water_logs.update_one(
        {"user_id": current_user["id"], "date": payload.date},
        {"$set": merged},
        upsert=True,
    )
    updated = db_manager.water_logs.find_one({"user_id": current_user["id"], "date": payload.date})
    return {"habit": serialize_doc(updated)}
