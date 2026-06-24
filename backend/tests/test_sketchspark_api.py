import os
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
