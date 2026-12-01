from datetime import datetime, timezone
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException
from app.auth.dependencies import get_current_user, serialize_doc
from app.database import db_manager
from app.models.schemas import GoalsUpdateRequest, ProfileUpdateRequest, SettingsUpdateRequest
from app.services.nutrition_calc import calculate_nutrition_targets

router = APIRouter(prefix="/api/profile", tags=["Profile & Goals"])


@router.get("")
def get_profile(current_user: dict = Depends(get_current_user)):
    goals = db_manager.user_goals.find_one({"user_id": current_user["id"]})
    return {
        "user": current_user,
        "goals": serialize_doc(goals) if goals else None,
    }


@router.put("")
def update_profile(payload: ProfileUpdateRequest, current_user: dict = Depends(get_current_user)):
    updates = {
        k: v
        for k, v in payload.model_dump(exclude={"recalculate_targets"}).items()
        if v is not None
    }
    if not updates:
        raise HTTPException(status_code=400, detail="No profile fields provided to update.")

    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    db_manager.users.update_one({"_id": ObjectId(current_user["id"])}, {"$set": updates})

    updated_user = serialize_doc(db_manager.users.find_one({"_id": ObjectId(current_user["id"])}))
    updated_user.pop("password_hash", None)

    if payload.recalculate_targets:
        targets = calculate_nutrition_targets(
            age=updated_user["age"],
            gender=updated_user.get("gender"),
            height_cm=updated_user["height_cm"],
            weight_kg=updated_user["weight_kg"],
            activity_level=updated_user["activity_level"],
            health_goal=updated_user["health_goal"],
            daily_activity_minutes=updated_user.get("daily_activity_minutes", 30),
            water_goal_ml=updated_user.get("water_goal_ml"),
        )
        db_manager.user_goals.update_one(
            {"user_id": current_user["id"]},
            {"$set": {**targets, "updated_at": updates["updated_at"]}},
            upsert=True,
        )

    goals = db_manager.user_goals.find_one({"user_id": current_user["id"]})
    return {"user": updated_user, "goals": serialize_doc(goals) if goals else None}


@router.put("/goals")
def update_goals(payload: GoalsUpdateRequest, current_user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc).isoformat()
    goal_updates = {**payload.model_dump(), "user_id": current_user["id"], "updated_at": now}
    db_manager.user_goals.update_one(
        {"user_id": current_user["id"]},
        {"$set": goal_updates},
        upsert=True,
    )
    goals = db_manager.user_goals.find_one({"user_id": current_user["id"]})
    return {"goals": serialize_doc(goals)}


@router.put("/settings")
def update_settings(payload: SettingsUpdateRequest, current_user: dict = Depends(get_current_user)):
    existing_settings = dict(current_user.get("settings") or {})
    for k, v in payload.model_dump().items():
        if v is not None:
            existing_settings[k] = v

    db_manager.users.update_one(
        {"_id": ObjectId(current_user["id"])},
        {
            "$set": {
                "settings": existing_settings,
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }
        },
    )
    return {"settings": existing_settings}
