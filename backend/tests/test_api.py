import io
import os
import sys
from datetime import date
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image

os.environ["USE_MOCK_DB"] = "true"
os.environ["GEMINI_API_KEY"] = ""
os.environ["ENVIRONMENT"] = "test"

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def _make_png_bytes() -> bytes:
    img = Image.new("RGB", (120, 120), color=(34, 197, 94))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_full_nutriscan_user_journey(client: TestClient):
    today = date.today().isoformat()

    # 1. Health check
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    # 2. Register user A
    reg_payload = {
        "name": "Aarav Sharma",
        "email": "aarav@example.com",
        "password": "Password123!",
        "age": 28,
        "gender": "Male",
        "height_cm": 175,
        "weight_kg": 76,
        "activity_level": "Moderately Active",
        "daily_activity_minutes": 40,
        "dietary_preference": "Vegetarian",
        "health_goal": "Muscle Gain",
    }
    reg = client.post("/api/auth/register", json=reg_payload)
    assert reg.status_code == 201
    reg_data = reg.json()
    assert reg_data["user"]["email"] == "aarav@example.com"
    assert reg_data["goals"]["calories_target"] > 2000

    # 3. Login
    login = client.post(
        "/api/auth/login",
        json={"email": "aarav@example.com", "password": "Password123!"},
    )
    assert login.status_code == 200
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 4. Update Profile
    prof = client.put(
        "/api/profile",
        json={"weight_kg": 74, "health_goal": "Weight Loss", "recalculate_targets": True},
        headers=headers,
    )
    assert prof.status_code == 200
    assert prof.json()["user"]["health_goal"] == "Weight Loss"

    # 5. Invalid image upload returns 400
    bad_img = client.post(
        "/api/food/analyze",
        files={"file": ("broken.png", b"not-an-image", "image/png")},
        headers=headers,
    )
    assert bad_img.status_code == 400

    # 6a. Without GEMINI_API_KEY, food analysis must NOT return dummy/hardcoded calories
    from unittest.mock import MagicMock, patch
    from app.config import settings

    img_bytes = _make_png_bytes()
    with patch("app.services.gemini_service.get_gemini_api_key", return_value=""):
        no_key_res = client.post(
            "/api/food/analyze",
            files={"file": ("paneer_butter_masala.png", img_bytes, "image/png")},
            headers=headers,
        )
    assert no_key_res.status_code == 503
    assert "GEMINI_API_KEY" in no_key_res.json()["detail"]

    # 6b. With GEMINI_API_KEY & mocked Gemini response returning exact structured JSON

    fake_gemini_json = """{
      "isFood": true,
      "foodName": "Paneer Butter Masala with 2 Rotis",
      "portionSize": "280g (1 bowl + 2 rotis)",
      "calories": 485,
      "protein": 22,
      "carbs": 44,
      "fats": 24,
      "fiber": 5,
      "sugar": 6,
      "sodium": 590,
      "confidence": "high",
      "detectedItems": [
        {"name": "Paneer Butter Masala", "estimated_grams": 200, "calories": 350, "protein": 18, "carbs": 15, "fats": 24},
        {"name": "Whole Wheat Roti", "estimated_grams": 80, "calories": 135, "protein": 4, "carbs": 29, "fats": 0}
      ]
    }"""

    mock_response = MagicMock()
    mock_response.text = fake_gemini_json
    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = mock_response

    with patch("app.services.gemini_service.get_gemini_api_key", return_value="test-gemini-key"), patch(
        "google.genai.Client", return_value=mock_client
    ):
        analyze = client.post(
            "/api/food/analyze",
            files={"file": ("paneer_butter_masala.png", img_bytes, "image/png")},
            headers=headers,
        )
        assert analyze.status_code == 200
        ai = analyze.json()
        assert ai["foodName"] == "Paneer Butter Masala with 2 Rotis"
        assert ai["portionSize"] == "280g (1 bowl + 2 rotis)"
        assert ai["calories"] == 485
        assert ai["protein"] == 22
        assert ai["carbs"] == 44
        assert ai["fats"] == 24
        assert ai["is_demo"] is False
        assert len(ai["nutrition_sources"]) >= 1

        # 6c. 7-stage background pipeline start + status polling
        start_job = client.post(
            "/api/food/analyze/start",
            files={"file": ("paneer_butter_masala.png", img_bytes, "image/png")},
            headers=headers,
        )
        assert start_job.status_code == 200
        job_id = start_job.json()["job_id"]
        status_res = client.get(f"/api/food/analyze/status/{job_id}", headers=headers)
        assert status_res.status_code == 200
        job_data = status_res.json()
        assert job_data["status"] == "completed"
        assert job_data["progress_pct"] == 100
        assert len(job_data["completed_stages"]) == 7

        # 6d. Non-food image returns 422
        mock_response.text = '{"isFood": false, "reason": "This image shows a laptop keyboard, not food."}'
        non_food = client.post(
            "/api/food/analyze",
            files={"file": ("laptop.png", img_bytes, "image/png")},
            headers=headers,
        )
        assert non_food.status_code == 422
        assert "laptop" in non_food.json()["detail"].lower()
    assert "stage_message" in job_data
    assert job_data["result"]["confidence_score"] > 0
    assert len(job_data["result"]["detected_items"]) >= 1
    assert "portion_label" in job_data["result"]["detected_items"][0]

    # 7. Confirm & Save Meal to Food Diary
    meal_res = client.post(
        "/api/meals",
        json={
            "food_name": ai["food_name"],
            "category": "Lunch",
            "meal_date": today,
            "meal_time": "13:15",
            "serving_grams": ai["serving_grams"],
            "calories": ai["calories"],
            "protein_g": ai["protein_g"],
            "carbs_g": ai["carbs_g"],
            "fat_g": ai["fat_g"],
            "fiber_g": ai["fiber_g"],
            "sugar_g": ai["sugar_g"],
            "sodium_mg": ai["sodium_mg"],
            "micronutrients": ai["micronutrients"],
            "image_url": ai["image_url"],
            "source": "ai_scan",
        },
        headers=headers,
    )
    assert meal_res.status_code == 201
    meal_id = meal_res.json()["meal"]["id"]

    # 8. View Dashboard & verify real totals
    dash = client.get(f"/api/analytics/dashboard?target_date={today}", headers=headers)
    assert dash.status_code == 200
    dash_data = dash.json()
    assert dash_data["consumed"]["calories"] == ai["calories"]
    assert len(dash_data["meals"]) == 1

    # 9. View Analytics Reports
    rep = client.get("/api/analytics/reports?days=7", headers=headers)
    assert rep.status_code == 200
    assert rep.json()["summary"]["total_meals"] == 1

    # 10. NutriBot Chat
    with patch("app.services.gemini_service.get_gemini_api_key", return_value=""):
        chat = client.post(
            "/api/chat/message",
            json={"message": "How much protein do I need daily?"},
            headers=headers,
        )
    assert chat.status_code == 200
    assert "protein" in chat.json()["assistant_message"]["content"].lower()

    # 11. Personalized Recommendations (respecting Vegetarian)
    recs = client.get("/api/recommendations", headers=headers)
    assert recs.status_code == 200
    rec_groups = recs.json()["recommendations"]
    assert len(rec_groups["Breakfast"]) > 0
    assert len(rec_groups["Dinner"]) > 0

    # 12. Blood Sugar Logging
    bs = client.post(
        "/api/blood-sugar",
        json={
            "value_mg_dl": 112,
            "reading_type": "Post-Meal",
            "date": today,
            "time": "15:00",
            "notes": "2 hours after lunch",
        },
        headers=headers,
    )
    assert bs.status_code == 201
    bs_get = client.get("/api/blood-sugar", headers=headers)
    assert bs_get.status_code == 200
    assert bs_get.json()["summary"]["total_readings"] == 1

    # 13. Habits & Water tracking
    water = client.post("/api/habits/water", json={"date": today, "amount_ml": 500}, headers=headers)
    assert water.status_code == 200
    assert water.json()["habit"]["water_ml"] == 500

    # 14. Food Search & Export
    foods = client.get("/api/food/search?q=Poha", headers=headers)
    assert foods.status_code == 200
    assert len(foods.json()["items"]) >= 1

    csv_exp = client.get("/api/export/csv", headers=headers)
    assert csv_exp.status_code == 200
    assert "Food Name" in csv_exp.text

    # 15. Privacy isolation: Register user B and ensure User B cannot see or delete User A's meal
    reg_b = client.post(
        "/api/auth/register",
        json={
            "name": "Priya Verma",
            "email": "priya@example.com",
            "password": "Password123!",
            "age": 25,
            "height_cm": 162,
            "weight_kg": 58,
            "activity_level": "Lightly Active",
            "dietary_preference": "Vegan",
            "health_goal": "Maintenance",
        },
    )
    assert reg_b.status_code == 201
    headers_b = {"Authorization": f"Bearer {reg_b.json()['access_token']}"}
    dash_b = client.get(f"/api/analytics/dashboard?target_date={today}", headers=headers_b)
    assert dash_b.status_code == 200
    assert dash_b.json()["consumed"]["calories"] == 0

    del_attempt = client.delete(f"/api/meals/{meal_id}", headers=headers_b)
    assert del_attempt.status_code == 404

    # 16. Forgot & Reset Password
    fp = client.post("/api/auth/forgot-password", json={"email": "aarav@example.com"})
    assert fp.status_code == 200
    reset_token = fp.json()["dev_reset_token"]
    rp = client.post(
        "/api/auth/reset-password",
        json={"token": reset_token, "new_password": "NewPassword456!"},
    )
    assert rp.status_code == 200
    relogin = client.post(
        "/api/auth/login",
        json={"email": "aarav@example.com", "password": "NewPassword456!"},
    )
    assert relogin.status_code == 200

    # 17. Smart Notifications
    notif_res = client.get("/api/notifications", headers=headers)
    assert notif_res.status_code == 200
    assert "notifications" in notif_res.json()
    read_res = client.post("/api/notifications/read", headers=headers)
    assert read_res.status_code == 200
    assert read_res.json()["status"] == "ok"

    # 18. Job isolation, duplicate registration, and meal update/delete synchronization
    job_iso = client.get(f"/api/food/analyze/status/{job_id}", headers=headers_b)
    assert job_iso.status_code == 404

    dup_reg = client.post("/api/auth/register", json=reg_payload)
    assert dup_reg.status_code in (400, 409)

    upd = client.put(
        f"/api/meals/{meal_id}",
        json={"calories": 600, "protein_g": 30},
        headers=headers,
    )
    assert upd.status_code == 200
    dash_upd = client.get(f"/api/analytics/dashboard?target_date={today}", headers=headers)
    assert dash_upd.status_code == 200
    assert dash_upd.json()["consumed"]["calories"] == 600

    deleted = client.delete(f"/api/meals/{meal_id}", headers=headers)
    assert deleted.status_code == 200
    dash_after_del = client.get(f"/api/analytics/dashboard?target_date={today}", headers=headers)
    assert dash_after_del.status_code == 200
    assert dash_after_del.json()["consumed"]["calories"] == 0
