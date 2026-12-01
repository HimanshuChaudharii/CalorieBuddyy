import logging
from typing import Any

logger = logging.getLogger("nutriscan.segmentation")

CATEGORY_KEYWORDS = {
    "Bread & Roti": ["roti", "chapati", "naan", "paratha", "bread", "toast", "bun", "puri"],
    "Rice & Grains": ["rice", "biryani", "pulao", "poha", "upma", "khichdi", "oats", "quinoa"],
    "Curry & Gravy": ["paneer", "masala", "curry", "dal", "sambar", "chole", "rajma", "gravy", "korma"],
    "South Indian": ["idli", "dosa", "vada", "uttapam", "appam"],
    "Salad & Produce": ["salad", "sprouts", "vegetable", "fruit", "bowl", "greens", "cucumber"],
    "Protein & Dairy": ["chicken", "egg", "fish", "tofu", "curd", "yogurt", "milk", "lassi"],
    "Snacks & Beverages": ["samosa", "pakora", "chai", "coffee", "juice", "smoothie", "snack"],
}


def _classify_item(name: str) -> str:
    lower = (name or "").lower()
    for category, keywords in CATEGORY_KEYWORDS.items():
        if any(kw in lower for kw in keywords):
            return category
    return "Prepared Dish"


def _extract_ingredients(name: str, existing: list[str] | None = None) -> list[str]:
    if existing:
        return [str(x).strip() for x in existing if str(x).strip()][:8]
    # Derive clean ingredient hints from dish name
    stop_words = {"with", "and", "in", "on", "of", "the", "pcs", "pc", "bowl", "plate", "cup"}
    raw_tokens = [
        tok.strip("(),-.")
        for tok in (name or "").split()
    ]
    ingredients = [
        tok.capitalize()
        for tok in raw_tokens
        if len(tok) > 2 and tok.lower() not in stop_words and not tok.isdigit()
    ]
    return ingredients[:5] or ["Mixed Ingredients"]


def segment_detected_foods(analysis: dict[str, Any]) -> list[dict[str, Any]]:
    """
    Segment and enrich detected food items with dish category, key ingredients,
    and region-level metadata for downstream portion estimation and DB matching.
    """
    raw_items = analysis.get("detected_items") or []
    if not raw_items and analysis.get("food_name"):
        raw_items = [
            {
                "name": analysis["food_name"],
                "estimated_grams": analysis.get("serving_grams", 200),
                "calories": analysis.get("calories", 0),
                "protein_g": analysis.get("protein_g", 0),
                "carbs_g": analysis.get("carbs_g", 0),
                "fat_g": analysis.get("fat_g", 0),
                "fiber_g": analysis.get("fiber_g", 0),
                "sugar_g": analysis.get("sugar_g", 0),
                "sodium_mg": analysis.get("sodium_mg", 0),
            }
        ]

    segmented: list[dict[str, Any]] = []
    for idx, item in enumerate(raw_items, start=1):
        name = str(item.get("name") or f"Food Item {idx}").strip()
        segmented.append(
            {
                **item,
                "segment_id": idx,
                "name": name,
                "dish_category": item.get("dish_category") or _classify_item(name),
                "ingredients": _extract_ingredients(name, item.get("ingredients")),
            }
        )

    logger.debug("Segmented %d food items for '%s'.", len(segmented), analysis.get("food_name"))
    return segmented
