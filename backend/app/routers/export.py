import csv
import io
from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse, StreamingResponse
from app.auth.dependencies import get_current_user, serialize_doc
from app.database import db_manager

router = APIRouter(prefix="/api/export", tags=["Data Export"])


@router.get("/csv")
def export_meals_csv(current_user: dict = Depends(get_current_user)):
    meals = list(
        db_manager.meals.find({"user_id": current_user["id"]}).sort([("meal_date", -1), ("meal_time", 1)])
    )
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "Date",
            "Time",
            "Category",
            "Food Name",
            "Serving (g)",
            "Calories (kcal)",
            "Protein (g)",
            "Carbs (g)",
            "Fat (g)",
            "Fiber (g)",
            "Sugar (g)",
            "Sodium (mg)",
            "Source",
        ]
    )
    for m in meals:
        writer.writerow(
            [
                m.get("meal_date", ""),
                m.get("meal_time", ""),
                m.get("category", ""),
                m.get("food_name", ""),
                m.get("serving_grams", 0),
                m.get("calories", 0),
                m.get("protein_g", 0),
                m.get("carbs_g", 0),
                m.get("fat_g", 0),
                m.get("fiber_g", 0),
                m.get("sugar_g", 0),
                m.get("sodium_mg", 0),
                m.get("source", "manual"),
            ]
        )

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="nutriscan-nutrition-report.csv"'},
    )


@router.get("/json")
def export_full_json(current_user: dict = Depends(get_current_user)):
    uid = current_user["id"]
    payload = {
        "user": current_user,
        "goals": serialize_doc(db_manager.user_goals.find_one({"user_id": uid}) or {}),
        "meals": [serialize_doc(d) for d in db_manager.meals.find({"user_id": uid})],
        "blood_glucose_logs": [serialize_doc(d) for d in db_manager.blood_glucose_logs.find({"user_id": uid})],
        "habits": [serialize_doc(d) for d in db_manager.water_logs.find({"user_id": uid})],
        "nutrition_history": [serialize_doc(d) for d in db_manager.nutrition_history.find({"user_id": uid})],
    }
    return JSONResponse(
        content=payload,
        headers={"Content-Disposition": 'attachment; filename="nutriscan-account-export.json"'},
    )
