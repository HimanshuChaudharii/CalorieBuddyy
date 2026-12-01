from typing import Any

MEAL_CATALOG = [
    # Breakfast
    {
        "id": "rec-poha-curd",
        "meal_type": "Breakfast",
        "name": "Vegetable Kanda Poha with Roasted Peanuts & Curd",
        "description": "Light flattened rice tempered with mustard seeds, curry leaves, peas, and served with probiotic curd.",
        "serving_grams": 260,
        "calories": 320,
        "protein_g": 10.5,
        "carbs_g": 48.0,
        "fat_g": 9.0,
        "fiber_g": 4.8,
        "sugar_g": 6.0,
        "dietary": ["Vegetarian"],
        "goals": ["Weight Loss", "Maintenance", "Weight Gain"],
        "prep_time": "15 min",
        "tags": ["Indian Classic", "Balanced Energy"],
    },
    {
        "id": "rec-idli-sambar",
        "meal_type": "Breakfast",
        "name": "Steamed Idli (3 pcs) with Lentil Sambar",
        "description": "Fermented rice-lentil cakes paired with protein-rich vegetable sambar for steady morning energy.",
        "serving_grams": 300,
        "calories": 310,
        "protein_g": 11.5,
        "carbs_g": 56.0,
        "fat_g": 4.0,
        "fiber_g": 6.2,
        "sugar_g": 3.5,
        "dietary": ["Vegetarian", "Vegan"],
        "goals": ["Weight Loss", "Maintenance", "Muscle Gain"],
        "prep_time": "15 min",
        "tags": ["Gut Friendly", "Low Fat"],
    },
    {
        "id": "rec-besan-chilla",
        "meal_type": "Breakfast",
        "name": "Besan & Sprouts Chilla with Mint Chutney",
        "description": "Savory chickpea flour crepes stuffed with crunchy moong sprouts and spinach.",
        "serving_grams": 200,
        "calories": 295,
        "protein_g": 16.5,
        "carbs_g": 34.0,
        "fat_g": 9.0,
        "fiber_g": 7.5,
        "sugar_g": 2.5,
        "dietary": ["Vegetarian", "Vegan"],
        "goals": ["Weight Loss", "Muscle Gain", "Maintenance"],
        "prep_time": "15 min",
        "tags": ["High Protein", "Low Glycemic"],
    },
    {
        "id": "rec-egg-dosa",
        "meal_type": "Breakfast",
        "name": "Crisp Dosa with Egg Bhurji & Tomato Chutney",
        "description": "South Indian dosa topped with spiced scrambled eggs for extra breakfast protein.",
        "serving_grams": 230,
        "calories": 375,
        "protein_g": 19.5,
        "carbs_g": 39.0,
        "fat_g": 14.5,
        "fiber_g": 3.2,
        "sugar_g": 2.5,
        "dietary": ["Non-Vegetarian"],
        "goals": ["Muscle Gain", "Maintenance", "Weight Gain"],
        "prep_time": "15 min",
        "tags": ["High Protein", "Indian Fusion"],
    },
    # Lunch
    {
        "id": "rec-dal-roti-salad",
        "meal_type": "Lunch",
        "name": "Dal Tadka, 2 Whole Wheat Rotis, Curd & Vegetable Salad",
        "description": "Wholesome Indian thali with yellow lentils, fiber-rich rotis, cooling curd, and fresh kachumber salad.",
        "serving_grams": 460,
        "calories": 510,
        "protein_g": 21.0,
        "carbs_g": 78.0,
        "fat_g": 12.5,
        "fiber_g": 14.0,
        "sugar_g": 8.0,
        "dietary": ["Vegetarian"],
        "goals": ["Maintenance", "Weight Loss", "Weight Gain"],
        "prep_time": "25 min",
        "tags": ["Complete Meal", "High Fiber"],
    },
    {
        "id": "rec-paneer-bhurji-roti",
        "meal_type": "Lunch",
        "name": "Paneer Bhurji, 2 Rotis & Fresh Vegetable Salad",
        "description": "Protein-packed crumbled paneer sauteed with bell peppers and tomatoes, served with rotis and salad.",
        "serving_grams": 410,
        "calories": 545,
        "protein_g": 29.0,
        "carbs_g": 54.0,
        "fat_g": 22.0,
        "fiber_g": 10.5,
        "sugar_g": 6.5,
        "dietary": ["Vegetarian"],
        "goals": ["Muscle Gain", "Weight Gain", "Maintenance"],
        "prep_time": "20 min",
        "tags": ["High Protein", "Indian Favorite"],
    },
    {
        "id": "rec-tofu-dal-bowl",
        "meal_type": "Lunch",
        "name": "Spiced Tofu, Dal Tadka, Brown Rice & Vegetable Salad",
        "description": "100% plant-based power lunch combining complete soy and lentil proteins with high-fiber greens.",
        "serving_grams": 450,
        "calories": 495,
        "protein_g": 27.5,
        "carbs_g": 64.0,
        "fat_g": 13.0,
        "fiber_g": 12.0,
        "sugar_g": 5.0,
        "dietary": ["Vegetarian", "Vegan"],
        "goals": ["Muscle Gain", "Maintenance", "Weight Loss"],
        "prep_time": "25 min",
        "tags": ["Vegan Protein", "High Fiber"],
    },
    {
        "id": "rec-chicken-roti-salad",
        "meal_type": "Lunch",
        "name": "Tandoori Grilled Chicken, 2 Rotis & Mint Vegetable Salad",
        "description": "Lean herb-spiced grilled chicken paired with whole wheat rotis and crisp salad.",
        "serving_grams": 420,
        "calories": 520,
        "protein_g": 46.0,
        "carbs_g": 48.0,
        "fat_g": 13.5,
        "fiber_g": 8.5,
        "sugar_g": 5.0,
        "dietary": ["Non-Vegetarian"],
        "goals": ["Muscle Gain", "Weight Loss", "Maintenance"],
        "prep_time": "25 min",
        "tags": ["Lean Protein", "Fitness"],
    },
    # Healthy Snacks
    {
        "id": "rec-sprouts-chaat",
        "meal_type": "Healthy Snacks",
        "name": "Moong Sprouts & Pomegranate Chaat",
        "description": "Steamed green moong sprouts tossed with cucumber, tomato, lemon juice, and roasted cumin.",
        "serving_grams": 160,
        "calories": 165,
        "protein_g": 11.5,
        "carbs_g": 26.0,
        "fat_g": 1.6,
        "fiber_g": 7.0,
        "sugar_g": 4.0,
        "dietary": ["Vegetarian", "Vegan"],
        "goals": ["Weight Loss", "Maintenance", "Muscle Gain"],
        "prep_time": "10 min",
        "tags": ["Low Calorie", "High Fiber"],
    },
    {
        "id": "rec-curd-makhana",
        "meal_type": "Healthy Snacks",
        "name": "Roasted Makhana & Spiced Curd Dip",
        "description": "Crunchy roasted fox nuts paired with cooling herb-spiced curd.",
        "serving_grams": 140,
        "calories": 185,
        "protein_g": 8.0,
        "carbs_g": 24.0,
        "fat_g": 5.5,
        "fiber_g": 2.5,
        "sugar_g": 5.0,
        "dietary": ["Vegetarian"],
        "goals": ["Weight Loss", "Maintenance"],
        "prep_time": "8 min",
        "tags": ["Light Crunch", "Probiotic"],
    },
    {
        "id": "rec-veg-salad-seeds",
        "meal_type": "Healthy Snacks",
        "name": "Crisp Vegetable Salad with Roasted Pumpkin Seeds",
        "description": "Cucumber, carrot, bell pepper, and cherry tomatoes topped with toasted seeds and lemon dressing.",
        "serving_grams": 200,
        "calories": 145,
        "protein_g": 5.5,
        "carbs_g": 14.0,
        "fat_g": 7.5,
        "fiber_g": 5.2,
        "sugar_g": 5.0,
        "dietary": ["Vegetarian", "Vegan"],
        "goals": ["Weight Loss", "Maintenance"],
        "prep_time": "8 min",
        "tags": ["Micronutrient Rich", "Low Sugar"],
    },
    {
        "id": "rec-boiled-eggs-salad",
        "meal_type": "Healthy Snacks",
        "name": "2 Boiled Eggs with Pepper & Cucumber Slices",
        "description": "Simple, portable high-protein evening snack.",
        "serving_grams": 160,
        "calories": 175,
        "protein_g": 13.8,
        "carbs_g": 4.0,
        "fat_g": 10.8,
        "fiber_g": 1.2,
        "sugar_g": 2.0,
        "dietary": ["Non-Vegetarian"],
        "goals": ["Muscle Gain", "Weight Loss", "Maintenance"],
        "prep_time": "10 min",
        "tags": ["High Protein", "Zero Prep"],
    },
    # Dinner
    {
        "id": "rec-khichdi-curd",
        "meal_type": "Dinner",
        "name": "Vegetable Moong Dal Khichdi with Curd & Salad",
        "description": "Warm, comforting one-pot lentil and rice meal with carrots, peas, and a side of curd.",
        "serving_grams": 400,
        "calories": 390,
        "protein_g": 16.5,
        "carbs_g": 58.0,
        "fat_g": 9.5,
        "fiber_g": 8.0,
        "sugar_g": 6.0,
        "dietary": ["Vegetarian"],
        "goals": ["Weight Loss", "Maintenance", "Weight Gain"],
        "prep_time": "25 min",
        "tags": ["Comfort Food", "Easy Digestion"],
    },
    {
        "id": "rec-dosa-sambar-dinner",
        "meal_type": "Dinner",
        "name": "2 Plain Dosas with Vegetable Sambar",
        "description": "Crisp fermented crepes served with warm lentil-vegetable sambar for a lighter evening meal.",
        "serving_grams": 320,
        "calories": 365,
        "protein_g": 11.0,
        "carbs_g": 62.0,
        "fat_g": 8.0,
        "fiber_g": 6.5,
        "sugar_g": 3.8,
        "dietary": ["Vegetarian", "Vegan"],
        "goals": ["Weight Loss", "Maintenance"],
        "prep_time": "20 min",
        "tags": ["South Indian", "Light Dinner"],
    },
    {
        "id": "rec-paneer-salad-dinner",
        "meal_type": "Dinner",
        "name": "Grilled Paneer & Quinoa Vegetable Bowl",
        "description": "High-protein seared paneer cubes over mixed greens, bell peppers, and light lemon-herb dressing.",
        "serving_grams": 320,
        "calories": 410,
        "protein_g": 25.0,
        "carbs_g": 28.0,
        "fat_g": 21.0,
        "fiber_g": 6.5,
        "sugar_g": 4.2,
        "dietary": ["Vegetarian"],
        "goals": ["Muscle Gain", "Weight Loss", "Maintenance"],
        "prep_time": "20 min",
        "tags": ["High Protein", "Low Refined Carb"],
    },
    {
        "id": "rec-chicken-veg-soup",
        "meal_type": "Dinner",
        "name": "Herb Grilled Chicken with Roasted Vegetables & Clear Dal",
        "description": "High-protein, calorie-controlled dinner built for recovery and satiety.",
        "serving_grams": 360,
        "calories": 370,
        "protein_g": 41.0,
        "carbs_g": 22.0,
        "fat_g": 11.0,
        "fiber_g": 6.0,
        "sugar_g": 4.5,
        "dietary": ["Non-Vegetarian"],
        "goals": ["Weight Loss", "Muscle Gain", "Maintenance"],
        "prep_time": "25 min",
        "tags": ["High Protein", "Low Calorie"],
    },
]


def _diet_matches(meal_dietary: list[str], preference: str) -> bool:
    if preference == "Vegan":
        return "Vegan" in meal_dietary
    if preference == "Vegetarian":
        return "Vegetarian" in meal_dietary or "Vegan" in meal_dietary
    return True  # Non-Vegetarian can enjoy all options


def generate_meal_recommendations(
    user: dict,
    goals: dict,
    today_summary: dict,
    recent_meal_names: list[str],
) -> dict[str, Any]:
    """Generate personalized recommendations across Breakfast, Lunch, Healthy Snacks, and Dinner."""
    dietary_pref = user.get("dietary_preference", "Vegetarian")
    health_goal = user.get("health_goal", "Maintenance")
    cal_target = float(goals.get("calories_target", 2000))
    cal_consumed = float(today_summary.get("calories", 0))
    remaining_calories = max(0.0, round(cal_target - cal_consumed))
    protein_target = float(goals.get("protein_g", 90))
    protein_consumed = float(today_summary.get("protein_g", 0))
    remaining_protein = max(0.0, round(protein_target - protein_consumed, 1))

    recent_lower = {n.lower() for n in recent_meal_names}

    grouped: dict[str, list[dict]] = {
        "Breakfast": [],
        "Lunch": [],
        "Healthy Snacks": [],
        "Dinner": [],
    }

    for item in MEAL_CATALOG:
        if not _diet_matches(item["dietary"], dietary_pref):
            continue

        score = 0
        if health_goal in item["goals"]:
            score += 30
        if remaining_protein >= 20 and item["protein_g"] >= 18:
            score += 20
        if remaining_calories > 0 and item["calories"] <= remaining_calories + 120:
            score += 15
        if item["name"].lower() not in recent_lower:
            score += 10

        reason_parts = [f"Matches your {dietary_pref} preference"]
        if health_goal in item["goals"]:
            reason_parts.append(f"tailored for {health_goal}")
        if item["protein_g"] >= 15:
            reason_parts.append(f"strong protein boost ({item['protein_g']}g)")

        enriched = {
            **item,
            "match_score": score,
            "reason": " • ".join(reason_parts),
        }
        grouped[item["meal_type"]].append(enriched)

    for category in grouped:
        grouped[category].sort(key=lambda x: x["match_score"], reverse=True)

    return {
        "context": {
            "dietary_preference": dietary_pref,
            "health_goal": health_goal,
            "calories_target": cal_target,
            "calories_consumed": cal_consumed,
            "remaining_calories": remaining_calories,
            "protein_target_g": protein_target,
            "remaining_protein_g": remaining_protein,
        },
        "recommendations": grouped,
    }
