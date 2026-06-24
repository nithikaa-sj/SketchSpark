import os
import time
import pytest
import requests

BASE_URL = (os.environ.get('EXPO_PUBLIC_BACKEND_URL') or 'https://spark-draw.preview.emergentagent.com').rstrip('/')


@pytest.fixture
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ---- Health ----
def test_health(api):
    r = api.get(f"{BASE_URL}/api/", timeout=30)
    assert r.status_code == 200
    assert r.json().get("message") == "SketchSpark API"


# ---- /api/generate-idea regression incl. new moods ----
@pytest.mark.parametrize("difficulty,category,mood", [
    ("Beginner", "Portrait", "Calm"),
    ("Intermediate", "Nature", "Rainy"),
    ("Advanced", "Fantasy", "Magical"),
    ("Beginner", "Anime", "Vintage"),
    ("Intermediate", "Animals", "Dramatic"),
])
def test_generate_idea(api, difficulty, category, mood):
    last_err = None
    for attempt in range(2):
        r = api.post(f"{BASE_URL}/api/generate-idea",
                     json={"difficulty": difficulty, "category": category, "mood": mood},
                     timeout=90)
        if r.status_code == 200:
            d = r.json()
            for k in ["id", "title", "description", "materials", "estimated_time",
                      "difficulty", "category", "mood", "created_at"]:
                assert k in d, f"missing {k}"
            assert isinstance(d["materials"], list) and 1 <= len(d["materials"]) <= 10
            assert d["category"] == category
            assert d["mood"] == mood
            assert len(d["title"]) > 0
            assert len(d["description"]) > 0
            return
        last_err = f"status={r.status_code} body={r.text[:300]}"
        time.sleep(3)
    pytest.fail(f"/api/generate-idea failed: {last_err}")


# ---- /api/generate-image with style field (new) ----
@pytest.mark.parametrize("payload", [
    {
        "title": "Moonlit Portrait Study",
        "description": "A soft front-facing portrait under moonlight, gentle shading, intimate gaze.",
        "difficulty": "Intermediate",
        "category": "Portrait",
        "mood": "Emotional",
        "style": "Charcoal Drawing",
    },
    {
        "title": "Quiet Mountain Lake in Rain",
        "description": "A still lake reflecting pines under a gentle rain shower.",
        "difficulty": "Beginner",
        "category": "Nature",
        "mood": "Rainy",
        "style": "Watercolor Painting",
    },
    {
        "title": "Wizard Tower at Dawn",
        "description": "A tall ancient wizard tower with dramatic light cutting through clouds.",
        "difficulty": "Advanced",
        "category": "Fantasy",
        "mood": "Dramatic",
        "style": "Oil Painting",
    },
])
def test_generate_image_with_style(api, payload):
    last_err = None
    for attempt in range(2):
        try:
            r = api.post(f"{BASE_URL}/api/generate-image", json=payload, timeout=180)
            if r.status_code == 200:
                data = r.json()
                assert "image_base64" in data and "mime_type" in data
                assert isinstance(data["image_base64"], str)
                # >100KB image after base64 -> base64 length should be > ~140000
                assert len(data["image_base64"]) > 140000, (
                    f"image too small: {len(data['image_base64'])} chars"
                )
                assert data["mime_type"].startswith("image/")
                return
            last_err = f"status={r.status_code} body={r.text[:300]}"
        except Exception as e:
            last_err = str(e)
        time.sleep(5)
    pytest.fail(f"/api/generate-image failed: {last_err}")


# ---- /api/generate-image without style (default Pencil Sketch) ----
def test_generate_image_without_style_defaults(api):
    payload = {
        "title": "Simple Apple Still Life",
        "description": "A single red apple on a wooden table, soft natural light.",
        "difficulty": "Beginner",
        "category": "Objects",
        "mood": "Calm",
    }
    last_err = None
    for attempt in range(2):
        r = api.post(f"{BASE_URL}/api/generate-image", json=payload, timeout=180)
        if r.status_code == 200:
            data = r.json()
            assert len(data["image_base64"]) > 50000
            assert data["mime_type"].startswith("image/")
            return
        last_err = f"status={r.status_code} body={r.text[:300]}"
        time.sleep(5)
    pytest.fail(f"/api/generate-image (no style) failed: {last_err}")


# ---- Style differentiation: same prompt, two styles -> different bytes ----
def test_style_differentiates_output(api):
    base = {
        "title": "Lone Tree on a Hill",
        "description": "A single tree standing on a quiet hill, simple silhouette.",
        "difficulty": "Beginner",
        "category": "Nature",
        "mood": "Calm",
    }

    def _gen(style: str) -> str:
        last_err = None
        for _ in range(2):
            r = api.post(f"{BASE_URL}/api/generate-image",
                         json={**base, "style": style}, timeout=180)
            if r.status_code == 200:
                return r.json()["image_base64"]
            last_err = f"status={r.status_code} body={r.text[:200]}"
            time.sleep(5)
        pytest.fail(f"style={style} failed: {last_err}")

    pencil = _gen("Pencil Sketch")
    charcoal = _gen("Charcoal Drawing")
    # Compare first 256 chars of base64 — extremely unlikely to match if model honored style
    assert pencil[:256] != charcoal[:256], "pencil & charcoal images appear identical"
