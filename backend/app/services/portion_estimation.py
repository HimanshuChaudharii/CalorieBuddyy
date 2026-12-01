import logging
from typing import Any

logger = logging.getLogger("nutriscan.portions")


def estimate_portions_and_density(segmented_items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """
    Validate and enrich each segmented food item with portion-size descriptors
    and caloric density (kcal per 100g) for transparent user review.
    """
    enriched: list[dict[str, Any]] = []
    for item in segmented_items:
        grams = max(1.0, float(item.get("estimated_grams") or 100.0))
        calories = max(0.0, float(item.get("calories") or 0.0))
        kcal_per_100g = round((calories / grams) * 100.0, 1) if grams > 0 else 0.0

        if grams <= 60:
            portion_label = "Small portion"
        elif grams <= 180:
            portion_label = "Standard serving"
        elif grams <= 320:
            portion_label = "Generous serving"
        else:
            portion_label = "Large plate / sharing"

        enriched.append(
            {
                **item,
                "estimated_grams": round(grams, 1),
                "portion_label": portion_label,
                "kcal_per_100g": kcal_per_100g,
            }
        )
    return enriched


def aggregate_meal_nutrition(
    analysis: dict[str, Any],
    items: list[dict[str, Any]],
) -> dict[str, Any]:
    """
    Reconcile total meal nutrition from segmented items when available,
    and compute confidence + uncertainty guidance.
    """
    if items:
        total_grams = round(sum(float(i.get("estimated_grams", 0) or 0) for i in items), 1)
        total_calories = round(sum(float(i.get("calories", 0) or 0) for i in items), 1)
        total_protein = round(sum(float(i.get("protein_g", 0) or 0) for i in items), 1)
        total_carbs = round(sum(float(i.get("carbs_g", 0) or 0) for i in items), 1)
        total_fat = round(sum(float(i.get("fat_g", 0) or 0) for i in items), 1)
        total_fiber = round(sum(float(i.get("fiber_g", 0) or 0) for i in items), 1)
        total_sugar = round(sum(float(i.get("sugar_g", 0) or 0) for i in items), 1)
        total_sodium = round(sum(float(i.get("sodium_mg", 0) or 0) for i in items), 1)
    else:
        total_grams = round(float(analysis.get("serving_grams", 200) or 200), 1)
        total_calories = round(float(analysis.get("calories", 0) or 0), 1)
        total_protein = round(float(analysis.get("protein_g", 0) or 0), 1)
        total_carbs = round(float(analysis.get("carbs_g", 0) or 0), 1)
        total_fat = round(float(analysis.get("fat_g", 0) or 0), 1)
        total_fiber = round(float(analysis.get("fiber_g", 0) or 0), 1)
        total_sugar = round(float(analysis.get("sugar_g", 0) or 0), 1)
        total_sodium = round(float(analysis.get("sodium_mg", 0) or 0), 1)

    confidence = str(analysis.get("confidence", "medium")).lower()
    if confidence == "demo":
        confidence_score = 72
        uncertainty_note = (
            "Demo Mode estimate: configure GEMINI_API_KEY in backend/.env for live Gemini Vision analysis. "
            "Please review and adjust portions before saving."
        )
    elif confidence == "low":
        confidence_score = 58
        uncertainty_note = (
            "Low visual confidence: lighting, camera angle, or mixed gravies may affect portion accuracy. "
            "Please review and adjust grams before saving."
        )
    elif confidence == "high":
        confidence_score = 91
        uncertainty_note = (
            "High visual confidence: detected items and portion weights matched against reference nutrition databases."
        )
    else:
        confidence_score = 80
        uncertainty_note = (
            "Visual portion estimates are derived from standard serving density and matched against nutrition databases."
        )

    return {
        "serving_grams": total_grams if total_grams > 0 else float(analysis.get("serving_grams", 200) or 200),
        "calories": total_calories if total_calories > 0 else float(analysis.get("calories", 0) or 0),
        "protein_g": total_protein,
        "carbs_g": total_carbs,
        "fat_g": total_fat,
        "fiber_g": total_fiber,
        "sugar_g": total_sugar,
        "sodium_mg": total_sodium,
        "confidence": confidence,
        "confidence_score": confidence_score,
        "uncertainty_note": uncertainty_note,
    }
