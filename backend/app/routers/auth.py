from datetime import datetime, timezone
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status
from app.auth.dependencies import get_current_user, serialize_doc
from app.auth.security import (
    create_access_token,
    create_password_reset_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.config import settings
from app.database import db_manager
from app.models.schemas import (
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
)
from app.services.nutrition_calc import calculate_nutrition_targets

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _get_or_create_goals(user_doc: dict) -> dict:
    user_id = str(user_doc.get("_id") or user_doc.get("id"))
    goals = db_manager.user_goals.find_one({"user_id": user_id})
    if goals:
        return serialize_doc(goals)
    targets = calculate_nutrition_targets(
        age=user_doc["age"],
        gender=user_doc.get("gender"),
        height_cm=user_doc["height_cm"],
        weight_kg=user_doc["weight_kg"],
        activity_level=user_doc["activity_level"],
        health_goal=user_doc["health_goal"],
        daily_activity_minutes=user_doc.get("daily_activity_minutes", 30),
    )
    goal_doc = {
        "user_id": user_id,
        **targets,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    res = db_manager.user_goals.insert_one(goal_doc)
    goal_doc["_id"] = res.inserted_id
    return serialize_doc(goal_doc)


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest):
    email_lower = payload.email.lower().strip()
    if db_manager.users.find_one({"email": email_lower}):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    now = datetime.now(timezone.utc).isoformat()
    user_doc = {
        "name": payload.name.strip(),
        "email": email_lower,
        "password_hash": hash_password(payload.password),
        "age": payload.age,
        "gender": payload.gender or "Prefer not to say",
        "country": payload.country or "",
        "profile_picture": payload.profile_picture or "",
        "height_cm": payload.height_cm,
        "weight_kg": payload.weight_kg,
        "target_weight_kg": payload.target_weight_kg or payload.weight_kg,
        "body_measurements": payload.body_measurements or {},
        "activity_level": payload.activity_level,
        "daily_activity_minutes": payload.daily_activity_minutes,
        "dietary_preference": payload.dietary_preference,
        "allergies": payload.allergies or [],
        "health_goal": payload.health_goal,
        "blood_sugar_tracking": payload.blood_sugar_tracking,
        "water_goal_ml": payload.water_goal_ml,
        "meal_preferences": payload.meal_preferences or "",
        "health_conditions": payload.health_conditions or "",
        "profile_completed": payload.profile_completed,
        "settings": {
            "theme": "light",
            "unit_system": "metric",
            "glucose_unit": "mg/dL",
            "reminders_enabled": True,
            "meal_reminder_times": {
                "Breakfast": "08:30",
                "Lunch": "13:00",
                "Evening Snacks": "17:30",
                "Dinner": "20:00",
            },
            "water_reminder_interval_min": 90,
        },
        "created_at": now,
        "updated_at": now,
    }
    result = db_manager.users.insert_one(user_doc)
    user_id = str(result.inserted_id)

    targets = calculate_nutrition_targets(
        age=payload.age,
        gender=payload.gender,
        height_cm=payload.height_cm,
        weight_kg=payload.weight_kg,
        activity_level=payload.activity_level,
        health_goal=payload.health_goal,
        daily_activity_minutes=payload.daily_activity_minutes,
        water_goal_ml=payload.water_goal_ml,
    )
    goal_doc = {
        "user_id": user_id,
        **targets,
        "updated_at": now,
    }
    db_manager.user_goals.insert_one(goal_doc)

    token = create_access_token(user_id)
    user_out = serialize_doc(db_manager.users.find_one({"_id": result.inserted_id}))
    user_out.pop("password_hash", None)
    goals_out = _get_or_create_goals(user_out)

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user_out,
        "goals": goals_out,
    }


@router.post("/login")
def login(payload: LoginRequest):
    email_lower = payload.email.lower().strip()
    user = db_manager.users.find_one({"email": email_lower})
    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    user_id = str(user["_id"])
    token = create_access_token(user_id)
    user_out = serialize_doc(user)
    user_out.pop("password_hash", None)
    goals_out = _get_or_create_goals(user_out)

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user_out,
        "goals": goals_out,
    }


@router.post("/logout")
def logout(current_user: dict = Depends(get_current_user)):
    return {"message": "Logged out successfully."}


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest):
    email_lower = payload.email.lower().strip()
    user = db_manager.users.find_one({"email": email_lower})
    response = {
        "message": "If an account exists for that email, a password reset link/token has been generated.",
    }
    if user:
        reset_token = create_password_reset_token(str(user["_id"]))
        # Only return reset_token directly in development/test so local users can test end-to-end without SMTP
        if settings.ENVIRONMENT != "production":
            response["dev_reset_token"] = reset_token
    return response


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest):
    user_id = decode_token(payload.token, expected_type="password_reset")
    if not user_id or not ObjectId.is_valid(user_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset token.",
        )

    user = db_manager.users.find_one({"_id": ObjectId(user_id)})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User account not found.",
        )

    db_manager.users.update_one(
        {"_id": ObjectId(user_id)},
        {
            "$set": {
                "password_hash": hash_password(payload.new_password),
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }
        },
    )
    return {"message": "Password reset successfully. You can now sign in with your new password."}


@router.get("/me")
def get_me(current_user: dict = Depends(get_current_user)):
    goals = _get_or_create_goals(current_user)
    return {"user": current_user, "goals": goals}
