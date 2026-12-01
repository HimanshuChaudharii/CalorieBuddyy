import logging
import time
from typing import Any, Optional
import httpx
from app.config import settings
from app.database import db_manager

logger = logging.getLogger("nutriscan.nutrition_db")

_NUTRITION_CACHE: dict[str, tuple[float, dict[str, Any]]] = {}
CACHE_TTL_SECONDS = 900


def _get_cached(key: str) -> Optional[dict[str, Any]]:
    entry = _NUTRITION_CACHE.get(key)
    if not entry:
        return None
    ts, data = entry
    if time.time() - ts > CACHE_TTL_SECONDS:
        _NUTRITION_CACHE.pop(key, None)
        return None
    return data


def _set_cached(key: str, data: dict[str, Any]) -> None:
    _NUTRITION_CACHE[key] = (time.time(), data)


def lookup_indian_food_db(food_name: str) -> Optional[dict[str, Any]]:
    """Search verified Indian & general FoodItems collection in MongoDB."""
    clean = (food_name or "").strip()
    if not clean:
        return None

    cache_key = f"indian:{clean.lower()}"
    cached = _get_cached(cache_key)
    if cached:
        return cached

    doc = db_manager.food_items.find_one({"name": {"$regex": clean, "$options": "i"}})
    if not doc:
        tokens = [t for t in clean.split() if len(t) > 3]
        for tok in tokens[:2]:
            doc = db_manager.food_items.find_one({"name": {"$regex": tok, "$options": "i"}})
            if doc:
                break

    if not doc:
        return None

    result = {
        "source": "Verified Indian & General Food DB",
        "matched_name": doc.get("name"),
        "serving_grams": float(doc.get("serving_grams", 100) or 100),
        "calories": float(doc.get("calories", 0) or 0),
        "protein_g": float(doc.get("protein_g", 0) or 0),
        "carbs_g": float(doc.get("carbs_g", 0) or 0),
        "fat_g": float(doc.get("fat_g", 0) or 0),
        "fiber_g": float(doc.get("fiber_g", 0) or 0),
        "sugar_g": float(doc.get("sugar_g", 0) or 0),
        "sodium_mg": float(doc.get("sodium_mg", 0) or 0),
    }
    _set_cached(cache_key, result)
    return result


def lookup_usda_fooddata(food_name: str) -> Optional[dict[str, Any]]:
    """Query USDA FoodData Central API when USDA_API_KEY is configured."""
    if not settings.USDA_API_KEY:
        return None

    clean = (food_name or "").strip()
    if not clean:
        return None

    cache_key = f"usda:{clean.lower()}"
    cached = _get_cached(cache_key)
    if cached:
        return cached

    try:
        resp = httpx.get(
            "https://api.nal.usda.gov/fdc/v1/foods/search",
            params={"api_key": settings.USDA_API_KEY, "query": clean, "pageSize": 1},
            timeout=4.0,
        )
        if resp.status_code == 200:
            foods = resp.json().get("foods") or []
            if foods:
                f = foods[0]
                nutrients = {n.get("nutrientName"): n.get("value", 0) for n in f.get("foodNutrients", [])}
                result = {
                    "source": "USDA FoodData Central",
                    "matched_name": f.get("description", clean),
                    "serving_grams": 100.0,
                    "calories": float(nutrients.get("Energy", 0) or 0),
                    "protein_g": float(nutrients.get("Protein", 0) or 0),
                    "carbs_g": float(nutrients.get("Carbohydrate, by difference", 0) or 0),
                    "fat_g": float(nutrients.get("Total lipid (fat)", 0) or 0),
                    "fiber_g": float(nutrients.get("Fiber, total dietary", 0) or 0),
                    "sugar_g": float(nutrients.get("Sugars, total including NLEA", 0) or 0),
                    "sodium_mg": float(nutrients.get("Sodium, Na", 0) or 0),
                }
                _set_cached(cache_key, result)
                return result
    except Exception as exc:
        logger.debug("USDA lookup skipped/failed for '%s': %s", clean, exc)

    return None


def lookup_openfoodfacts(food_name: str) -> Optional[dict[str, Any]]:
    """Query Open Food Facts search API with in-memory TTL caching."""
    clean = (food_name or "").strip()
    if not clean:
        return None

    cache_key = f"off:{clean.lower()}"
    cached = _get_cached(cache_key)
    if cached:
        return cached

    try:
        resp = httpx.get(
            "https://world.openfoodfacts.org/cgi/search.pl",
            params={
                "search_terms": clean,
                "search_simple": 1,
                "action": "process",
                "json": 1,
                "page_size": 1,
            },
            timeout=3.5,
        )
        if resp.status_code == 200:
            products = resp.json().get("products") or []
            if products:
                p = products[0]
                nutr = p.get("nutriments", {})
                result = {
                    "source": "Open Food Facts",
                    "matched_name": p.get("product_name") or clean,
                    "serving_grams": 100.0,
                    "calories": float(nutr.get("energy-kcal_100g", 0) or 0),
                    "protein_g": float(nutr.get("proteins_100g", 0) or 0),
                    "carbs_g": float(nutr.get("carbohydrates_100g", 0) or 0),
                    "fat_g": float(nutr.get("fat_100g", 0) or 0),
                    "fiber_g": float(nutr.get("fiber_100g", 0) or 0),
                    "sugar_g": float(nutr.get("sugars_100g", 0) or 0),
                    "sodium_mg": float(nutr.get("sodium_100g", 0) or 0) * 1000,
                }
                _set_cached(cache_key, result)
                return result
    except Exception as exc:
        logger.debug("Open Food Facts lookup skipped/failed for '%s': %s", clean, exc)

    return None


def match_nutrition_sources(detected_items: list[dict[str, Any]]) -> list[str]:
    """
    Match detected food items against Verified Indian Food DB, USDA FoodData Central,
    and Open Food Facts. Returns the list of nutrition databases consulted/matched.
    """
    sources = ["Gemini Vision AI" if settings.GEMINI_API_KEY else "NutriScan Demo Vision"]
    for item in detected_items:
        name = item.get("name", "")
        indian_match = lookup_indian_food_db(name)
        if indian_match:
            if indian_match["source"] not in sources:
                sources.append(indian_match["source"])
            item["db_match"] = indian_match["matched_name"]
            item["db_source"] = indian_match["source"]
            continue

        usda_match = lookup_usda_fooddata(name)
        if usda_match:
            if usda_match["source"] not in sources:
                sources.append(usda_match["source"])
            item["db_match"] = usda_match["matched_name"]
            item["db_source"] = usda_match["source"]
            continue

        off_match = lookup_openfoodfacts(name)
        if off_match:
            if off_match["source"] not in sources:
                sources.append(off_match["source"])
            item["db_match"] = off_match["matched_name"]
            item["db_source"] = off_match["source"]

    return sources
