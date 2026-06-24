import os
import time
import pytest
import requests

BASE_URL = os.environ.get('EXPO_PUBLIC_BACKEND_URL', 'https://spark-draw.preview.emergentagent.com').rstrip('/')

@pytest.fixture
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s

def test_health(api):
    r = api.get(f"{BASE_URL}/api/", timeout=30)
    assert r.status_code == 200
    assert r.json().get("message") == "SketchSpark API"

@pytest.mark.parametrize("difficulty,category,mood", [
    ("Beginner", "Portrait", "Calm"),
    ("Intermediate", "Nature", "Happy"),
    ("Advanced", "Fantasy", "Dark"),
    ("Beginner", "Anime", "Aesthetic"),
    ("Intermediate", "Animals", "Emotional"),
])
def test_generate_idea(api, difficulty, category, mood):
    r = api.post(f"{BASE_URL}/api/generate-idea",
                 json={"difficulty": difficulty, "category": category, "mood": mood},
                 timeout=90)
    assert r.status_code == 200, r.text
    d = r.json()
    for k in ["id", "title", "description", "materials", "estimated_time", "difficulty", "category", "mood", "created_at"]:
        assert k in d, f"missing {k}"
    assert isinstance(d["materials"], list) and 1 <= len(d["materials"]) <= 10
    assert d["category"] == category
    assert d["mood"] == mood
    assert len(d["title"]) > 0
    assert len(d["description"]) > 0

# Image generation tests for Gemini Nano Banana reference image feature
@pytest.mark.parametrize("payload", [
    {
        "title": "Moonlit Portrait Study",
        "description": "A soft front-facing portrait of a young woman under moonlight, gentle shading, calm gaze.",
        "difficulty": "Intermediate",
        "category": "Portrait",
        "mood": "Aesthetic",
    },
    {
        "title": "Quiet Mountain Lake",
        "description": "A still lake reflecting pine trees and a soft sunrise sky, calm composition.",
        "difficulty": "Beginner",
        "category": "Nature",
        "mood": "Calm",
    },
])
def test_generate_image(api, payload):
    last_err = None
    for attempt in range(2):
        try:
            r = api.post(f"{BASE_URL}/api/generate-image", json=payload, timeout=120)
            if r.status_code == 200:
                data = r.json()
                assert "image_base64" in data, "missing image_base64"
                assert "mime_type" in data, "missing mime_type"
                assert isinstance(data["image_base64"], str)
                # base64 length should be substantially > 1000 chars for a real image
                assert len(data["image_base64"]) > 1000, f"base64 too short: {len(data['image_base64'])}"
                assert data["mime_type"].startswith("image/")
                return
            last_err = f"status={r.status_code} body={r.text[:300]}"
        except Exception as e:
            last_err = str(e)
        time.sleep(3)
    pytest.fail(f"/api/generate-image failed after 2 attempts: {last_err}")

