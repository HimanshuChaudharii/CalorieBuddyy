import logging
import time
import uuid
from typing import Any
from fastapi import HTTPException
from app.services.food_segmentation import segment_detected_foods
from app.services.gemini_service import analyze_food_image
from app.services.image_processing import store_processed_image, validate_and_compress_image
from app.services.nutrition_db_service import match_nutrition_sources
from app.services.portion_estimation import aggregate_meal_nutrition, estimate_portions_and_density

logger = logging.getLogger("nutriscan.pipeline")

PIPELINE_STAGES = [
    {"id": 1, "key": "upload", "label": "Uploading Food Image", "message": "Validating, optimizing, and securely storing your meal photo..."},
    {"id": 2, "key": "detect", "label": "Detecting Food Items", "message": "Running computer vision to detect dishes on your plate..."},
    {"id": 3, "key": "ingredients", "label": "Identifying Ingredients", "message": "Segmenting dish components and key ingredients..."},
    {"id": 4, "key": "portions", "label": "Estimating Portion Sizes", "message": "Calculating serving weights and caloric density..."},
    {"id": 5, "key": "database", "label": "Searching Nutrition Database", "message": "Cross-referencing Verified Indian DB, USDA & Open Food Facts..."},
    {"id": 6, "key": "calculate", "label": "Calculating Calories and Nutrients", "message": "Aggregating macro & micronutrient totals..."},
    {"id": 7, "key": "report", "label": "Preparing Nutrition Report", "message": "Finalizing confidence score and interactive report..."},
]

# In-memory job store keyed by job_id (auto-pruned after 30 minutes)
_ANALYSIS_JOBS: dict[str, dict[str, Any]] = {}


def _prune_old_jobs() -> None:
    now = time.time()
    expired = [jid for jid, job in _ANALYSIS_JOBS.items() if now - job.get("created_ts", now) > 1800]
    for jid in expired:
        _ANALYSIS_JOBS.pop(jid, None)


def create_analysis_job(user_id: str) -> str:
    _prune_old_jobs()
    job_id = uuid.uuid4().hex
    _ANALYSIS_JOBS[job_id] = {
        "job_id": job_id,
        "user_id": user_id,
        "status": "processing",  # processing | completed | failed
        "current_stage": 1,
        "completed_stages": [],
        "progress_pct": 6,
        "stage_message": PIPELINE_STAGES[0]["message"],
        "stages": PIPELINE_STAGES,
        "result": None,
        "error": None,
        "created_ts": time.time(),
    }
    return job_id


def get_analysis_job(job_id: str, user_id: str) -> dict[str, Any]:
    job = _ANALYSIS_JOBS.get(job_id)
    if not job or job.get("user_id") != user_id:
        raise HTTPException(status_code=404, detail="Analysis job not found or expired.")
    return {
        "job_id": job["job_id"],
        "status": job["status"],
        "current_stage": job["current_stage"],
        "completed_stages": job["completed_stages"],
        "progress_pct": job["progress_pct"],
        "stage_message": job.get("stage_message", ""),
        "stages": job["stages"],
        "result": job["result"],
        "error": job["error"],
    }


def _mark_stage_done(job_id: str, stage_num: int, next_stage: int, pct: int) -> None:
    job = _ANALYSIS_JOBS.get(job_id)
    if not job:
        return
    if stage_num not in job["completed_stages"]:
        job["completed_stages"].append(stage_num)
    job["current_stage"] = next_stage
    job["progress_pct"] = pct
    next_info = next((s for s in PIPELINE_STAGES if s["id"] == next_stage), None)
    if next_info:
        job["stage_message"] = next_info["message"]


def execute_food_analysis_sync(raw_bytes: bytes, filename: str = "") -> dict[str, Any]:
    """Run all 7 real processing stages synchronously and return the final nutrition report."""
    optimized_bytes, ext, width, height = validate_and_compress_image(raw_bytes)
    mime_type = f"image/{'jpeg' if ext == 'jpg' else ext}"
    image_url = store_processed_image(optimized_bytes, ext)

    analysis = analyze_food_image(
        image_bytes=optimized_bytes,
        mime_type=mime_type,
        filename=filename,
    )
    segmented_items = segment_detected_foods(analysis)
    portioned_items = estimate_portions_and_density(segmented_items)
    nutrition_sources = match_nutrition_sources(portioned_items)
    totals = aggregate_meal_nutrition(analysis, portioned_items)

    return {
        **analysis,
        **totals,
        "detected_items": portioned_items,
        "image_url": image_url,
        "image_dimensions": {"width": width, "height": height},
        "nutrition_sources": nutrition_sources,
        "disclaimer": (
            "Nutrition values are visual estimates, not guaranteed measurements. "
            "Please review and confirm the detected food and portion size before saving."
        ),
    }


def run_analysis_job(job_id: str, raw_bytes: bytes, filename: str = "") -> None:
    """Background worker that executes each real stage and updates progress only upon completion."""
    try:
        # Stage 1: Validate, optimize/compress & store food image
        optimized_bytes, ext, width, height = validate_and_compress_image(raw_bytes)
        mime_type = f"image/{'jpeg' if ext == 'jpg' else ext}"
        image_url = store_processed_image(optimized_bytes, ext)
        _mark_stage_done(job_id, 1, 2, 16)

        # Stage 2: AI Food Detection
        analysis = analyze_food_image(
            image_bytes=optimized_bytes,
            mime_type=mime_type,
            filename=filename,
        )
        _mark_stage_done(job_id, 2, 3, 34)

        # Stage 3: Food Segmentation & Ingredient Identification
        segmented_items = segment_detected_foods(analysis)
        _mark_stage_done(job_id, 3, 4, 50)

        # Stage 4: Portion Size & Density Estimation
        portioned_items = estimate_portions_and_density(segmented_items)
        _mark_stage_done(job_id, 4, 5, 66)

        # Stage 5: Search Nutrition Databases (Verified Indian DB + USDA + Open Food Facts)
        nutrition_sources = match_nutrition_sources(portioned_items)
        _mark_stage_done(job_id, 5, 6, 82)

        # Stage 6: Aggregate & verify calories/nutrients
        totals = aggregate_meal_nutrition(analysis, portioned_items)
        _mark_stage_done(job_id, 6, 7, 94)

        # Stage 7: Prepare final nutrition report
        final_result = {
            **analysis,
            **totals,
            "detected_items": portioned_items,
            "image_url": image_url,
            "image_dimensions": {"width": width, "height": height},
            "nutrition_sources": nutrition_sources,
            "disclaimer": (
                "Nutrition values are visual estimates, not guaranteed measurements. "
                "Please review and confirm the detected food and portion size before saving."
            ),
        }
        job = _ANALYSIS_JOBS.get(job_id)
        if job:
            if 7 not in job["completed_stages"]:
                job["completed_stages"].append(7)
            job["current_stage"] = 7
            job["progress_pct"] = 100
            job["stage_message"] = "Nutrition report ready!"
            job["status"] = "completed"
            job["result"] = final_result
    except HTTPException as exc:
        logger.warning("Food analysis job %s failed with HTTP %s: %s", job_id, exc.status_code, exc.detail)
        job = _ANALYSIS_JOBS.get(job_id)
        if job:
            job["status"] = "failed"
            job["error"] = {"code": exc.status_code, "message": str(exc.detail)}
    except Exception as exc:
        logger.error("Food analysis job %s unexpected failure: %s", job_id, exc)
        job = _ANALYSIS_JOBS.get(job_id)
        if job:
            job["status"] = "failed"
            job["error"] = {
                "code": 502,
                "message": "We could not complete the AI food analysis right now. Please try another photo or enter the meal manually.",
            }
