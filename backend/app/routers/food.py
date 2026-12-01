from typing import Optional
import httpx
from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, Query, UploadFile, status
from app.auth.dependencies import get_current_user, serialize_doc
from app.database import db_manager
from app.models.schemas import FoodItemCreateRequest
from app.services.food_analysis_pipeline import (
    create_analysis_job,
    execute_food_analysis_sync,
    get_analysis_job,
    run_analysis_job,
)
from app.services.image_processing import validate_and_compress_image
from app.services.rate_limiter import rate_limit

router = APIRouter(prefix="/api/food", tags=["Food & AI Recognition"])

DEMO_BARCODES = {
    "8901491101837": {
        "name": "Rolled Oats (High Fiber)",
        "brand": "NutriDemo Grains",
        "serving_grams": 40,
        "calories": 152,
        "protein_g": 5.4,
        "carbs_g": 27.0,
        "fat_g": 2.8,
        "fiber_g": 4.0,
        "sugar_g": 0.4,
        "sodium_mg": 5,
    },
    "8901058851298": {
        "name": "Roasted Makhana (Fox Nuts)",
        "brand": "NutriDemo Snacks",
        "serving_grams": 30,
        "calories": 110,
        "protein_g": 3.0,
        "carbs_g": 21.0,
        "fat_g": 1.2,
        "fiber_g": 2.2,
        "sugar_g": 0.5,
        "sodium_mg": 145,
    },
}


@router.post("/analyze", dependencies=[Depends(rate_limit(20, 60))])
async def analyze_food(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    """Synchronous AI food image analysis endpoint."""
    image_bytes = await file.read()
    return execute_food_analysis_sync(image_bytes, file.filename or "")


@router.post("/analyze/start", dependencies=[Depends(rate_limit(20, 60))])
async def start_food_analysis(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    """Start background 7-stage AI food analysis job and return job_id for real-time progress polling."""
    image_bytes = await file.read()
    # Validate image upfront so invalid/corrupt files fail immediately with a clear 400/413
    validate_and_compress_image(image_bytes)
    job_id = create_analysis_job(current_user["id"])
    background_tasks.add_task(run_analysis_job, job_id, image_bytes, file.filename or "")
    return {"job_id": job_id, "status": "processing"}


@router.get("/analyze/status/{job_id}")
def get_food_analysis_status(
    job_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Poll real-time stage progress and final nutrition report for a food analysis job."""
    return get_analysis_job(job_id, current_user["id"])


@router.get("/search")
def search_foods(
    q: Optional[str] = Query(default="", max_length=100),
    category: Optional[str] = Query(default=None, max_length=80),
    current_user: dict = Depends(get_current_user),
):
    query: dict = {
        "$or": [
            {"is_system": True},
            {"created_by": current_user["id"]},
        ]
    }
    if q and q.strip():
        query["name"] = {"$regex": q.strip(), "$options": "i"}
    if category and category != "All":
        query["category"] = category

    items = [serialize_doc(doc) for doc in db_manager.food_items.find(query).limit(60)]
    return {"items": items}


@router.post("/items", status_code=status.HTTP_201_CREATED)
def create_custom_food_item(
    payload: FoodItemCreateRequest,
    current_user: dict = Depends(get_current_user),
):
    doc = {
        **payload.model_dump(),
        "is_system": False,
        "created_by": current_user["id"],
    }
    res = db_manager.food_items.insert_one(doc)
    doc["_id"] = res.inserted_id
    return {"item": serialize_doc(doc)}


@router.get("/barcode/{barcode}")
def lookup_barcode(barcode: str, current_user: dict = Depends(get_current_user)):
    clean_code = barcode.strip()
    if not clean_code.isdigit() or len(clean_code) < 6:
        raise HTTPException(status_code=400, detail="Please enter a valid numeric barcode.")

    if clean_code in DEMO_BARCODES:
        return {"found": True, "source": "local_sample", "product": DEMO_BARCODES[clean_code]}

    try:
        resp = httpx.get(
            f"https://world.openfoodfacts.org/api/v2/product/{clean_code}.json",
            timeout=6.0,
        )
        if resp.status_code == 200:
            data = resp.json()
            if data.get("status") == 1 and data.get("product"):
                p = data["product"]
                nutr = p.get("nutriments", {})
                return {
                    "found": True,
                    "source": "openfoodfacts",
                    "product": {
                        "name": p.get("product_name") or "Packaged Food Item",
                        "brand": p.get("brands", ""),
                        "serving_grams": 100,
                        "calories": round(float(nutr.get("energy-kcal_100g", 0) or 0), 1),
                        "protein_g": round(float(nutr.get("proteins_100g", 0) or 0), 1),
                        "carbs_g": round(float(nutr.get("carbohydrates_100g", 0) or 0), 1),
                        "fat_g": round(float(nutr.get("fat_100g", 0) or 0), 1),
                        "fiber_g": round(float(nutr.get("fiber_100g", 0) or 0), 1),
                        "sugar_g": round(float(nutr.get("sugars_100g", 0) or 0), 1),
                        "sodium_mg": round(float(nutr.get("sodium_100g", 0) or 0) * 1000, 1),
                    },
                }
    except Exception:
        pass

    raise HTTPException(
        status_code=404,
        detail="Barcode product not found (or offline). Try sample codes 8901491101837 / 8901058851298 or enter nutrition manually.",
    )
