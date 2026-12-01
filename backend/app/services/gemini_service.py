import base64
import io
import json
import logging
import re
from typing import Any
from PIL import Image, UnidentifiedImageError
from fastapi import HTTPException, status
from app.config import get_gemini_api_key, settings

logger = logging.getLogger("nutriscan.ai")


def validate_image_bytes(image_bytes: bytes) -> tuple[str, int, int]:
    """Verify uploaded bytes represent a valid image and return (format, width, height)."""
    if not image_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image file is empty.",
        )
    if len(image_bytes) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image size exceeds 10 MB limit.",
        )
    try:
        with Image.open(io.BytesIO(image_bytes)) as img:
            img.verify()
        with Image.open(io.BytesIO(image_bytes)) as img:
            fmt = (img.format or "JPEG").upper()
            width, height = img.size
            if fmt not in {"JPEG", "JPG", "PNG", "WEBP"}:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Unsupported image format '{fmt}'. Please upload JPEG, PNG, or WEBP.",
                )
            return fmt, width, height
    except HTTPException:
        raise
    except (UnidentifiedImageError, Exception):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or corrupted image file. Please upload a valid JPEG, PNG, or WEBP food photo.",
        )


def _extract_json_block(raw_text: str) -> dict[str, Any]:
    """Parse JSON from model response, stripping markdown fences if present."""
    cleaned = raw_text.strip()
    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)```", cleaned)
    if fence_match:
        cleaned = fence_match.group(1).strip()
    return json.loads(cleaned)


def _parse_grams_from_portion(portion_size: str) -> float:
    """Extract numeric grams from portionSize string like '250g' or '2 rotis (80g)', defaulting to 150."""
    match = re.search(r"(\d+(?:\.\d+)?)\s*g\b", (portion_size or "").lower())
    if match:
        return round(float(match.group(1)), 1)
    num_match = re.search(r"(\d+(?:\.\d+)?)", portion_size or "")
    if num_match:
        val = float(num_match.group(1))
        return round(val if val >= 15 else val * 50, 1)
    return 150.0


def _normalize_analysis_payload(data: dict[str, Any]) -> dict[str, Any]:
    """Normalize Gemini JSON output while preserving exact required fields and UI compatibility."""
    food_name = str(data.get("foodName") or data.get("food_name") or "Analyzed Meal").strip()
    portion_size = str(data.get("portionSize") or data.get("portion_size") or "1 serving").strip()
    serving_grams = round(float(data.get("serving_grams") or _parse_grams_from_portion(portion_size)), 1)

    calories = round(float(data.get("calories", 0) or 0), 1)
    protein = round(float(data.get("protein", data.get("protein_g", 0)) or 0), 1)
    carbs = round(float(data.get("carbs", data.get("carbs_g", 0)) or 0), 1)
    fats = round(float(data.get("fats", data.get("fat_g", 0)) or 0), 1)
    fiber = round(float(data.get("fiber", data.get("fiber_g", 0)) or 0), 1)
    sugar = round(float(data.get("sugar", data.get("sugar_g", 0)) or 0), 1)
    sodium = round(float(data.get("sodium", data.get("sodium_mg", 0)) or 0), 1)

    items_raw = data.get("detectedItems") or data.get("detected_items") or []
    detected_items = []
    for item in items_raw:
        if not isinstance(item, dict):
            continue
        detected_items.append(
            {
                "name": str(item.get("name", "Food Item")),
                "estimated_grams": round(float(item.get("estimated_grams", item.get("grams", 100)) or 100), 1),
                "calories": round(float(item.get("calories", 0) or 0), 1),
                "protein_g": round(float(item.get("protein", item.get("protein_g", 0)) or 0), 1),
                "carbs_g": round(float(item.get("carbs", item.get("carbs_g", 0)) or 0), 1),
                "fat_g": round(float(item.get("fats", item.get("fat_g", 0)) or 0), 1),
                "fiber_g": round(float(item.get("fiber", item.get("fiber_g", 0)) or 0), 1),
                "sugar_g": round(float(item.get("sugar", item.get("sugar_g", 0)) or 0), 1),
                "sodium_mg": round(float(item.get("sodium", item.get("sodium_mg", 0)) or 0), 1),
            }
        )

    micros = data.get("micronutrients") or {}
    normalized_micros = {
        "calcium_mg": round(float(micros.get("calcium_mg", 0) or 0), 1),
        "iron_mg": round(float(micros.get("iron_mg", 0) or 0), 1),
        "potassium_mg": round(float(micros.get("potassium_mg", 0) or 0), 1),
        "vitamin_a_mcg": round(float(micros.get("vitamin_a_mcg", 0) or 0), 1),
        "vitamin_c_mg": round(float(micros.get("vitamin_c_mg", 0) or 0), 1),
    }

    return {
        # Exact requested fields
        "foodName": food_name,
        "portionSize": portion_size,
        "calories": calories,
        "protein": protein,
        "carbs": carbs,
        "fats": fats,
        # Extended compatibility fields for diary/results UI
        "food_name": food_name,
        "portion_size": portion_size,
        "serving_grams": serving_grams,
        "protein_g": protein,
        "carbs_g": carbs,
        "fat_g": fats,
        "fiber_g": fiber,
        "sugar_g": sugar,
        "sodium_mg": sodium,
        "micronutrients": normalized_micros,
        "detected_items": detected_items,
        "confidence": str(data.get("confidence", "high")),
        "notes": str(
            data.get(
                "notes",
                "Values are AI-generated visual estimates, not guaranteed laboratory measurements. Please review and adjust before saving.",
            )
        ),
        "is_food": True,
        "is_demo": False,
        "demo_notice": "",
    }


def analyze_food_image(image_bytes: bytes, mime_type: str, filename: str = "") -> dict[str, Any]:
    """Convert uploaded food image to Base64 and analyze it using Google Gemini (gemini-2.5-flash)."""
    validate_image_bytes(image_bytes)

    api_key = get_gemini_api_key()
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="GEMINI_API_KEY is not configured. Please paste your Google Gemini API key into backend/.env (or .env.local) and restart the backend server.",
        )

    image_b64 = base64.b64encode(image_bytes).decode("utf-8")

    prompt = """You are an expert nutritionist and food vision analyst.
Analyze the food in this image (including Indian meals and standard servings).
Return ONLY valid JSON (no markdown, no extra text) with these exact fields:
{
  "isFood": true,
  "foodName": "Name of the dish or meal",
  "portionSize": "Estimated portion e.g. '250g' or '2 rotis (80g)'",
  "calories": 350,
  "protein": 18,
  "carbs": 32,
  "fats": 14,
  "fiber": 5,
  "sugar": 4,
  "sodium": 420,
  "confidence": "high",
  "detectedItems": [
    {
      "name": "Individual food item",
      "estimated_grams": 200,
      "calories": 280,
      "protein": 15,
      "carbs": 20,
      "fats": 12
    }
  ]
}
If the image is NOT food or a beverage, return ONLY:
{
  "isFood": false,
  "reason": "Brief explanation of what is in the image instead of food"
}
All numeric fields (calories, protein, carbs, fats) must be realistic non-negative numbers."""

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(
                timeout=35000,
                retry_options=types.HttpRetryOptions(attempts=1),
            ),
        )
        primary_model = settings.GEMINI_MODEL or "gemini-3.5-flash"
        candidate_models = list(
            dict.fromkeys(
                [
                    primary_model,
                    "gemini-3.5-flash-lite",
                    "gemini-3.1-flash-lite",
                    "gemini-3.5-flash",
                    "gemini-3.8-flash",
                ]
            )
        )

        response = None
        last_exc: Exception | None = None
        for model_name in candidate_models:
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=[
                        types.Part.from_bytes(
                            data=base64.b64decode(image_b64),
                            mime_type=mime_type,
                        ),
                        prompt,
                    ],
                    config=types.GenerateContentConfig(
                        temperature=0.2,
                        response_mime_type="application/json",
                    ),
                )
                break
            except Exception as exc:
                last_exc = exc
                err_str = str(exc)
                if any(
                    code in err_str
                    for code in (
                        "503",
                        "UNAVAILABLE",
                        "504",
                        "DEADLINE_EXCEEDED",
                        "404",
                        "NOT_FOUND",
                        "429",
                        "RESOURCE_EXHAUSTED",
                        "timed out",
                        "ReadTimeout",
                        "Timeout",
                    )
                ):
                    logger.warning("Model %s unavailable (%s); trying next fallback model.", model_name, err_str[:120])
                    continue
                raise

        if response is None:
            raise last_exc or RuntimeError("All configured Gemini models are temporarily unavailable.")

        raw_text = response.text or ""
        parsed = _extract_json_block(raw_text)

        if parsed.get("isFood") is False or parsed.get("is_food") is False:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=parsed.get("reason")
                or parsed.get("notes")
                or "This image does not appear to contain food. Please upload a clear photo of a meal.",
            )

        return _normalize_analysis_payload(parsed)
    except HTTPException:
        raise
    except json.JSONDecodeError:
        logger.error("Gemini returned invalid JSON for food analysis.")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Gemini AI returned an unexpected response format. Please try scanning the photo again.",
        )
    except Exception as exc:
        logger.error("Gemini Vision API error: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Gemini AI food analysis failed: {str(exc)}",
        )


def _demo_nutribot_reply(
    user: dict, goals: dict, today_summary: dict, recent_meals: list[dict], message: str
) -> dict[str, Any]:
    msg = message.lower()
    name = user.get("name", "there").split(" ")[0]
    cal_target = goals.get("calories_target", 2000)
    cal_consumed = today_summary.get("calories", 0)
    cal_remaining = max(0, round(cal_target - cal_consumed))
    prot_target = goals.get("protein_g", 90)
    prot_consumed = today_summary.get("protein_g", 0)
    prot_remaining = max(0, round(prot_target - prot_consumed))
    diet = user.get("dietary_preference", "Vegetarian")
    goal = user.get("health_goal", "Maintenance")

    if "protein" in msg and ("how much" in msg or "need" in msg or "consumed" in msg):
        reply = (
            f"Hi {name}! Based on your profile (weight {user.get('weight_kg', 70)} kg, goal: {goal}), "
            f"your personalized daily protein target is **{prot_target}g**.\n\n"
            f"So far today you have logged **{prot_consumed}g**, leaving **{prot_remaining}g** to reach your target."
        )
    elif "breakfast" in msg:
        reply = (
            f"For a balanced **{diet}** breakfast supporting **{goal}**, try:\n"
            f"- **Besan Chilla (2 pcs) + Mint Chutney**: ~240 kcal, 12.5g protein\n"
            f"- **Kanda Poha with Peanuts + Curd**: ~345 kcal, 11g protein\n"
            f"You have **{cal_remaining} kcal** remaining today."
        )
    else:
        reply = (
            f"Hi {name}! Today you've consumed **{cal_consumed} / {cal_target} kcal** (**{cal_remaining} kcal** remaining) "
            f"and **{prot_consumed} / {prot_target}g** protein."
        )

    return {
        "reply": reply,
        "is_demo": True,
        "disclaimer": "NutriBot provides general nutrition guidance only and does not offer medical diagnoses or disease treatment advice.",
    }


def chat_with_nutribot(
    user: dict,
    goals: dict,
    today_summary: dict,
    recent_meals: list[dict],
    history: list[dict],
    message: str,
) -> dict[str, Any]:
    """Generate a personalized NutriBot response using Gemini."""
    api_key = get_gemini_api_key()
    if not api_key:
        return _demo_nutribot_reply(user, goals, today_summary, recent_meals, message)

    meals_text = "\n".join(
        f"- {m.get('meal_date')} {m.get('meal_time')} ({m.get('category')}): {m.get('food_name')} "
        f"({m.get('calories')} kcal, P:{m.get('protein_g')}g, C:{m.get('carbs_g')}g, F:{m.get('fat_g')}g, Sugar:{m.get('sugar_g')}g)"
        for m in recent_meals[:10]
    ) or "No meals logged today yet."

    system_instruction = f"""You are NutriBot, the friendly AI nutrition assistant inside CalorieBuddy.
User Profile: {user.get('name')}, Age: {user.get('age')}, Diet: {user.get('dietary_preference')}, Goal: {user.get('health_goal')}.
Daily Targets: {goals.get('calories_target')} kcal, Protein: {goals.get('protein_g')}g, Carbs: {goals.get('carbs_g')}g, Fat: {goals.get('fat_g')}g.
Today's Intake: {today_summary.get('calories', 0)} kcal, Protein: {today_summary.get('protein_g', 0)}g.
Recent Meals:
{meals_text}
Never provide medical diagnoses or medication advice."""

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(
                timeout=20000,
                retry_options=types.HttpRetryOptions(attempts=1),
            ),
        )
        contents = []
        for item in history[-8:]:
            role = "user" if item.get("role") == "user" else "model"
            contents.append(types.Content(role=role, parts=[types.Part.from_text(text=item.get("content", ""))]))
        contents.append(types.Content(role="user", parts=[types.Part.from_text(text=message)]))

        primary_model = settings.GEMINI_MODEL or "gemini-3.5-flash"
        candidate_models = list(
            dict.fromkeys(
                [
                    primary_model,
                    "gemini-3.5-flash",
                    "gemini-3.5-flash-lite",
                    "gemini-3.1-flash-lite",
                    "gemini-3.8-flash",
                ]
            )
        )

        response = None
        last_exc: Exception | None = None
        for model_name in candidate_models:
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=contents,
                    config=types.GenerateContentConfig(
                        system_instruction=system_instruction,
                        temperature=0.6,
                    ),
                )
                break
            except Exception as exc:
                last_exc = exc
                err_str = str(exc)
                if any(
                    code in err_str
                    for code in ("503", "UNAVAILABLE", "504", "DEADLINE_EXCEEDED", "404", "NOT_FOUND", "429", "RESOURCE_EXHAUSTED")
                ):
                    continue
                raise

        if response is None:
            raise last_exc or RuntimeError("All Gemini models are temporarily unavailable.")
        return {
            "reply": response.text or "I'm sorry, I couldn't generate a response right now.",
            "is_demo": False,
            "disclaimer": "NutriBot provides general nutrition guidance only and does not offer medical diagnoses or disease treatment advice.",
        }
    except Exception as exc:
        logger.error("Gemini Chat API error: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"NutriBot AI request failed: {str(exc)}",
        )
