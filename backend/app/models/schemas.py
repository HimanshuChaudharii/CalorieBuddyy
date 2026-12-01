from typing import Any, Literal, Optional
from pydantic import BaseModel, EmailStr, Field

ActivityLevel = Literal[
    "Sedentary",
    "Lightly Active",
    "Moderately Active",
    "Very Active",
    "Extra Active",
    "Extremely Active",
]

DietaryPreference = Literal[
    "Vegetarian",
    "Vegan",
    "Eggetarian",
    "Non-Vegetarian",
    "Pescatarian",
]

HealthGoal = Literal[
    "Weight Loss",
    "Weight Gain",
    "Maintenance",
    "Muscle Gain",
    "Lose Weight",
    "Gain Weight",
    "Maintain Weight",
    "Build Muscle",
    "Improve Overall Health",
]

MealCategory = Literal["Breakfast", "Lunch", "Evening Snacks", "Dinner", "Snacks"]


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    age: int = Field(default=25, ge=10, le=120)
    gender: Optional[str] = Field(default="Prefer not to say")
    country: Optional[str] = Field(default="")
    profile_picture: Optional[str] = Field(default="")
    height_cm: float = Field(default=170, ge=80, le=260)
    weight_kg: float = Field(default=68, ge=25, le=350)
    target_weight_kg: Optional[float] = Field(default=None, ge=25, le=350)
    body_measurements: Optional[dict[str, Any]] = Field(default_factory=dict)
    activity_level: ActivityLevel = "Moderately Active"
    daily_activity_minutes: int = Field(default=30, ge=0, le=480)
    dietary_preference: DietaryPreference = "Vegetarian"
    allergies: list[str] = Field(default_factory=list)
    health_goal: HealthGoal = "Maintain Weight"
    blood_sugar_tracking: bool = False
    water_goal_ml: int = Field(default=2500, ge=500, le=8000)
    meal_preferences: Optional[str] = Field(default="")
    health_conditions: Optional[str] = Field(default="")
    profile_completed: bool = True


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(..., min_length=10)
    new_password: str = Field(..., min_length=6, max_length=128)


class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    age: Optional[int] = Field(default=None, ge=10, le=120)
    gender: Optional[str] = None
    country: Optional[str] = None
    profile_picture: Optional[str] = None
    height_cm: Optional[float] = Field(default=None, ge=80, le=260)
    weight_kg: Optional[float] = Field(default=None, ge=25, le=350)
    target_weight_kg: Optional[float] = Field(default=None, ge=25, le=350)
    body_measurements: Optional[dict[str, Any]] = None
    activity_level: Optional[ActivityLevel] = None
    daily_activity_minutes: Optional[int] = Field(default=None, ge=0, le=480)
    dietary_preference: Optional[DietaryPreference] = None
    allergies: Optional[list[str]] = None
    health_goal: Optional[HealthGoal] = None
    blood_sugar_tracking: Optional[bool] = None
    water_goal_ml: Optional[int] = Field(default=None, ge=500, le=8000)
    meal_preferences: Optional[str] = None
    health_conditions: Optional[str] = None
    profile_completed: Optional[bool] = None
    recalculate_targets: bool = True


class GoalsUpdateRequest(BaseModel):
    calories_target: float = Field(..., ge=800, le=6000)
    protein_g: float = Field(..., ge=20, le=400)
    carbs_g: float = Field(..., ge=20, le=800)
    fat_g: float = Field(..., ge=15, le=300)
    fiber_g: float = Field(default=30, ge=5, le=120)
    sugar_limit_g: float = Field(default=35, ge=5, le=150)
    water_ml: int = Field(default=2500, ge=500, le=8000)
    fruit_veg_target: int = Field(default=5, ge=1, le=15)
    activity_minutes_target: int = Field(default=30, ge=5, le=300)
    sleep_hours_target: float = Field(default=7.5, ge=4, le=12)


class SettingsUpdateRequest(BaseModel):
    theme: Optional[Literal["light", "dark"]] = None
    unit_system: Optional[Literal["metric", "imperial"]] = None
    glucose_unit: Optional[Literal["mg/dL", "mmol/L"]] = None
    reminders_enabled: Optional[bool] = None
    meal_reminder_times: Optional[dict[str, str]] = None
    water_reminder_interval_min: Optional[int] = Field(default=None, ge=15, le=240)


class MealCreateRequest(BaseModel):
    food_name: str = Field(..., min_length=1, max_length=200)
    category: MealCategory
    meal_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    meal_time: str = Field(default="12:00", pattern=r"^\d{2}:\d{2}$")
    serving_grams: float = Field(..., gt=0, le=5000)
    calories: float = Field(..., ge=0, le=5000)
    protein_g: float = Field(..., ge=0, le=500)
    carbs_g: float = Field(..., ge=0, le=500)
    fat_g: float = Field(..., ge=0, le=500)
    fiber_g: float = Field(default=0, ge=0, le=200)
    sugar_g: float = Field(default=0, ge=0, le=300)
    sodium_mg: float = Field(default=0, ge=0, le=10000)
    micronutrients: dict[str, Any] = Field(default_factory=dict)
    image_url: Optional[str] = None
    source: Literal["manual", "ai_scan", "database", "recommendation", "barcode"] = "manual"
    is_favorite: bool = False
    notes: Optional[str] = Field(default="", max_length=500)
    detected_items: list[dict[str, Any]] = Field(default_factory=list)


class MealUpdateRequest(BaseModel):
    food_name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    category: Optional[MealCategory] = None
    meal_date: Optional[str] = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    meal_time: Optional[str] = Field(default=None, pattern=r"^\d{2}:\d{2}$")
    serving_grams: Optional[float] = Field(default=None, gt=0, le=5000)
    calories: Optional[float] = Field(default=None, ge=0, le=5000)
    protein_g: Optional[float] = Field(default=None, ge=0, le=500)
    carbs_g: Optional[float] = Field(default=None, ge=0, le=500)
    fat_g: Optional[float] = Field(default=None, ge=0, le=500)
    fiber_g: Optional[float] = Field(default=None, ge=0, le=200)
    sugar_g: Optional[float] = Field(default=None, ge=0, le=300)
    sodium_mg: Optional[float] = Field(default=None, ge=0, le=10000)
    micronutrients: Optional[dict[str, Any]] = None
    is_favorite: Optional[bool] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class FoodItemCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=150)
    category: str = Field(default="General", max_length=80)
    serving_grams: float = Field(..., gt=0, le=2000)
    serving_label: str = Field(default="1 serving", max_length=60)
    calories: float = Field(..., ge=0, le=5000)
    protein_g: float = Field(..., ge=0, le=500)
    carbs_g: float = Field(..., ge=0, le=500)
    fat_g: float = Field(..., ge=0, le=500)
    fiber_g: float = Field(default=0, ge=0, le=200)
    sugar_g: float = Field(default=0, ge=0, le=300)
    sodium_mg: float = Field(default=0, ge=0, le=10000)
    dietary_tags: list[str] = Field(default_factory=list)


class BloodGlucoseCreateRequest(BaseModel):
    value_mg_dl: float = Field(..., ge=20, le=600)
    reading_type: Literal["Fasting", "Pre-Meal", "Post-Meal", "Bedtime", "Random"]
    date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    time: str = Field(default="08:00", pattern=r"^\d{2}:\d{2}$")
    meal_context: Optional[str] = Field(default="", max_length=200)
    notes: Optional[str] = Field(default="", max_length=500)


class WaterAddRequest(BaseModel):
    date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    amount_ml: int = Field(..., ge=-2000, le=3000)


class HabitUpdateRequest(BaseModel):
    date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    water_ml: Optional[int] = Field(default=None, ge=0, le=10000)
    fruit_veg_servings: Optional[int] = Field(default=None, ge=0, le=30)
    activity_minutes: Optional[int] = Field(default=None, ge=0, le=600)
    activity_type: Optional[str] = Field(default=None, max_length=100)
    sleep_hours: Optional[float] = Field(default=None, ge=0, le=24)
    sleep_quality: Optional[Literal["Poor", "Fair", "Good", "Excellent"]] = None


class ChatMessageRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
