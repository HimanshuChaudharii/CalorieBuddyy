from datetime import date, datetime, timezone
from fastapi import APIRouter, Depends
from app.auth.dependencies import get_current_user, serialize_doc
from app.database import db_manager
from app.models.schemas import ChatMessageRequest
from app.services.gemini_service import chat_with_nutribot

router = APIRouter(prefix="/api/chat", tags=["NutriBot AI Assistant"])


@router.get("/history")
def get_chat_history(current_user: dict = Depends(get_current_user)):
    docs = list(
        db_manager.chat_history.find({"user_id": current_user["id"]})
        .sort("created_at", 1)
        .limit(60)
    )
    return {"messages": [serialize_doc(d) for d in docs]}


@router.post("/message")
def send_chat_message(
    payload: ChatMessageRequest,
    current_user: dict = Depends(get_current_user),
):
    today_str = date.today().isoformat()
    goals_doc = db_manager.user_goals.find_one({"user_id": current_user["id"]})
    goals = serialize_doc(goals_doc) if goals_doc else {
        "calories_target": 2000,
        "protein_g": 90,
        "carbs_g": 230,
        "fat_g": 65,
        "fiber_g": 30,
        "sugar_limit_g": 35,
    }

    today_meals = [
        serialize_doc(m)
        for m in db_manager.meals.find({"user_id": current_user["id"], "meal_date": today_str}).sort("meal_time", -1)
    ]
    today_summary = {
        "calories": round(sum(float(m.get("calories", 0) or 0) for m in today_meals), 1),
        "protein_g": round(sum(float(m.get("protein_g", 0) or 0) for m in today_meals), 1),
        "carbs_g": round(sum(float(m.get("carbs_g", 0) or 0) for m in today_meals), 1),
        "fat_g": round(sum(float(m.get("fat_g", 0) or 0) for m in today_meals), 1),
        "fiber_g": round(sum(float(m.get("fiber_g", 0) or 0) for m in today_meals), 1),
        "sugar_g": round(sum(float(m.get("sugar_g", 0) or 0) for m in today_meals), 1),
    }

    recent_meals = today_meals or [
        serialize_doc(m)
        for m in db_manager.meals.find({"user_id": current_user["id"]}).sort("created_at", -1).limit(8)
    ]

    history = [
        serialize_doc(d)
        for d in db_manager.chat_history.find({"user_id": current_user["id"]}).sort("created_at", 1).limit(12)
    ]

    ai_result = chat_with_nutribot(
        user=current_user,
        goals=goals,
        today_summary=today_summary,
        recent_meals=recent_meals,
        history=history,
        message=payload.message,
    )

    now_user = datetime.now(timezone.utc).isoformat()
    user_msg_doc = {
        "user_id": current_user["id"],
        "role": "user",
        "content": payload.message,
        "created_at": now_user,
    }
    res_u = db_manager.chat_history.insert_one(user_msg_doc)
    user_msg_doc["_id"] = res_u.inserted_id

    now_bot = datetime.now(timezone.utc).isoformat()
    bot_msg_doc = {
        "user_id": current_user["id"],
        "role": "assistant",
        "content": ai_result["reply"],
        "is_demo": ai_result["is_demo"],
        "created_at": now_bot,
    }
    res_b = db_manager.chat_history.insert_one(bot_msg_doc)
    bot_msg_doc["_id"] = res_b.inserted_id

    return {
        "user_message": serialize_doc(user_msg_doc),
        "assistant_message": serialize_doc(bot_msg_doc),
        "is_demo": ai_result["is_demo"],
        "disclaimer": ai_result["disclaimer"],
    }


@router.delete("/history")
def clear_chat_history(current_user: dict = Depends(get_current_user)):
    db_manager.chat_history.delete_many({"user_id": current_user["id"]})
    return {"message": "Chat history cleared."}
