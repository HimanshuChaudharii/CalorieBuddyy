from datetime import date, datetime, timezone
from fastapi import APIRouter, Depends
from app.auth.dependencies import get_current_user
from app.database import db_manager

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])


@router.get("")
def get_notifications(current_user: dict = Depends(get_current_user)):
    """Generate personalized, real-time nutrition & habit notifications from database state."""
    user_id = current_user["id"]
    today = date.today().isoformat()

    goals = db_manager.user_goals.find_one({"user_id": user_id}) or {}
    history = db_manager.nutrition_history.find_one({"user_id": user_id, "date": today}) or {}
    water_log = db_manager.water_logs.find_one({"user_id": user_id, "date": today}) or {}

    cal_target = float(goals.get("calories_target", 2000) or 2000)
    cal_consumed = float(history.get("calories", 0) or 0)
    prot_target = float(goals.get("protein_g", 100) or 100)
    prot_consumed = float(history.get("protein_g", 0) or 0)
    water_target = float(goals.get("water_ml", 2500) or 2500)
    water_consumed = float(water_log.get("water_ml", 0) or 0)
    meals_count = int(history.get("meals_count", 0) or 0)

    settings_doc = current_user.get("settings") or {}
    last_read_at = settings_doc.get("notifications_read_at", "")
    reminders_enabled = settings_doc.get("reminders_enabled", True)

    items = []
    if meals_count == 0:
        items.append({
            "id": f"no-meals-{today}",
            "title": "Ready to log today's first meal?",
            "message": "Snap a food photo or search our verified nutrition database to start your daily diary.",
            "type": "reminder",
            "action_path": "/scan",
        })
    elif cal_consumed >= cal_target * 0.9:
        items.append({
            "id": f"cal-goal-{today}",
            "title": "Calorie target almost reached",
            "message": f"You've logged {round(cal_consumed)} of {round(cal_target)} kcal today.",
            "type": "success",
            "action_path": "/dashboard",
        })

    if prot_consumed < prot_target * 0.5 and meals_count > 0:
        items.append({
            "id": f"protein-nudge-{today}",
            "title": "Protein boost opportunity",
            "message": f"You're at {round(prot_consumed)}g / {round(prot_target)}g protein. Check Meal Planner for high-protein ideas.",
            "type": "info",
            "action_path": "/recommendations",
        })

    if water_consumed < water_target * 0.6:
        items.append({
            "id": f"water-nudge-{today}",
            "title": "Stay hydrated",
            "message": f"You've logged {round(water_consumed)} ml of your {round(water_target)} ml water goal today.",
            "type": "info",
            "action_path": "/water-tracker",
        })

    if reminders_enabled:
        meal_times = settings_doc.get("meal_reminder_times") or {
            "Breakfast": "08:30",
            "Lunch": "13:00",
            "Dinner": "20:00",
        }
        items.append({
            "id": f"schedule-{today}",
            "title": "Meal reminders active",
            "message": f"Scheduled for {', '.join(f'{k} ({v})' for k, v in list(meal_times.items())[:3])}.",
            "type": "schedule",
            "action_path": "/settings",
        })

    unread_count = 0 if last_read_at.startswith(today) else len(items)
    return {
        "notifications": items,
        "unread_count": unread_count,
        "last_read_at": last_read_at,
    }


@router.post("/read")
def mark_notifications_read(current_user: dict = Depends(get_current_user)):
    """Mark today's notifications as read for the authenticated user."""
    now = datetime.now(timezone.utc).isoformat()
    from bson import ObjectId

    db_manager.users.update_one(
        {"_id": ObjectId(current_user["id"])},
        {"$set": {"settings.notifications_read_at": now}},
    )
    return {"status": "ok", "read_at": now}
