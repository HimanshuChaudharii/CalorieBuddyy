from datetime import date, datetime, timezone
from typing import Optional
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, status
from app.auth.dependencies import get_current_user, serialize_doc
from app.database import db_manager
from app.models.schemas import MealCreateRequest, MealUpdateRequest
from app.services.nutrition_calc import sync_daily_nutrition_history

router = APIRouter(prefix="/api/meals", tags=["Meals & Food Diary"])


@router.get("")
def list_meals(
    meal_date: Optional[str] = Query(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$"),
    start_date: Optional[str] = Query(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$"),
    end_date: Optional[str] = Query(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$"),
    current_user: dict = Depends(get_current_user),
):
    query: dict = {"user_id": current_user["id"]}
    if meal_date:
        query["meal_date"] = meal_date
    elif start_date or end_date:
        date_filter = {}
        if start_date:
            date_filter["$gte"] = start_date
        if end_date:
            date_filter["$lte"] = end_date
        query["meal_date"] = date_filter
    else:
        query["meal_date"] = date.today().isoformat()

    docs = list(db_manager.meals.find(query).sort([("meal_date", -1), ("meal_time", 1)]))
    meals = [serialize_doc(d) for d in docs]

    totals = {
        "calories": round(sum(float(m.get("calories", 0) or 0) for m in meals), 1),
        "protein_g": round(sum(float(m.get("protein_g", 0) or 0) for m in meals), 1),
        "carbs_g": round(sum(float(m.get("carbs_g", 0) or 0) for m in meals), 1),
        "fat_g": round(sum(float(m.get("fat_g", 0) or 0) for m in meals), 1),
        "fiber_g": round(sum(float(m.get("fiber_g", 0) or 0) for m in meals), 1),
        "sugar_g": round(sum(float(m.get("sugar_g", 0) or 0) for m in meals), 1),
        "sodium_mg": round(sum(float(m.get("sodium_mg", 0) or 0) for m in meals), 1),
    }

    return {"meals": meals, "totals": totals}


@router.get("/favorites")
def list_favorite_meals(current_user: dict = Depends(get_current_user)):
    docs = list(
        db_manager.meals.find({"user_id": current_user["id"], "is_favorite": True})
        .sort([("created_at", -1)])
        .limit(30)
    )
    # Deduplicate by food_name
    seen = set()
    unique = []
    for d in docs:
        key = d.get("food_name", "").lower()
        if key not in seen:
            seen.add(key)
            unique.append(serialize_doc(d))
    return {"favorites": unique}


@router.get("/recent")
def list_recent_meals(current_user: dict = Depends(get_current_user)):
    docs = list(
        db_manager.meals.find({"user_id": current_user["id"]})
        .sort([("created_at", -1)])
        .limit(20)
    )
    seen = set()
    unique = []
    for d in docs:
        key = d.get("food_name", "").lower()
        if key not in seen:
            seen.add(key)
            unique.append(serialize_doc(d))
    return {"recent": unique[:10]}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_meal(payload: MealCreateRequest, current_user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc).isoformat()
    doc = {
        **payload.model_dump(),
        "user_id": current_user["id"],
        "created_at": now,
        "updated_at": now,
    }
    res = db_manager.meals.insert_one(doc)
    doc["_id"] = res.inserted_id
    history = sync_daily_nutrition_history(current_user["id"], payload.meal_date)
    return {"meal": serialize_doc(doc), "daily_summary": history}


@router.put("/{meal_id}")
def update_meal(
    meal_id: str,
    payload: MealUpdateRequest,
    current_user: dict = Depends(get_current_user),
):
    if not ObjectId.is_valid(meal_id):
        raise HTTPException(status_code=400, detail="Invalid meal ID.")

    existing = db_manager.meals.find_one({"_id": ObjectId(meal_id), "user_id": current_user["id"]})
    if not existing:
        raise HTTPException(status_code=404, detail="Meal not found.")

    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="No fields provided for update.")

    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    db_manager.meals.update_one({"_id": ObjectId(meal_id)}, {"$set": updates})

    old_date = existing["meal_date"]
    new_date = updates.get("meal_date", old_date)
    sync_daily_nutrition_history(current_user["id"], old_date)
    if new_date != old_date:
        sync_daily_nutrition_history(current_user["id"], new_date)

    updated = db_manager.meals.find_one({"_id": ObjectId(meal_id)})
    return {"meal": serialize_doc(updated)}


@router.patch("/{meal_id}/favorite")
def toggle_favorite(meal_id: str, current_user: dict = Depends(get_current_user)):
    if not ObjectId.is_valid(meal_id):
        raise HTTPException(status_code=400, detail="Invalid meal ID.")

    existing = db_manager.meals.find_one({"_id": ObjectId(meal_id), "user_id": current_user["id"]})
    if not existing:
        raise HTTPException(status_code=404, detail="Meal not found.")

    new_val = not bool(existing.get("is_favorite", False))
    db_manager.meals.update_one(
        {"_id": ObjectId(meal_id)},
        {"$set": {"is_favorite": new_val, "updated_at": datetime.now(timezone.utc).isoformat()}},
    )
    return {"id": meal_id, "is_favorite": new_val}


@router.delete("/{meal_id}")
def delete_meal(meal_id: str, current_user: dict = Depends(get_current_user)):
    if not ObjectId.is_valid(meal_id):
        raise HTTPException(status_code=400, detail="Invalid meal ID.")

    existing = db_manager.meals.find_one({"_id": ObjectId(meal_id), "user_id": current_user["id"]})
    if not existing:
        raise HTTPException(status_code=404, detail="Meal not found.")

    db_manager.meals.delete_one({"_id": ObjectId(meal_id), "user_id": current_user["id"]})
    history = sync_daily_nutrition_history(current_user["id"], existing["meal_date"])
    return {"message": "Meal deleted.", "daily_summary": history}
