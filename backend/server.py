from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import json
import logging
import re
import uuid
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List
from datetime import datetime, timezone

from emergentintegrations.llm.chat import LlmChat, UserMessage
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

EMERGENT_LLM_KEY = os.environ['EMERGENT_LLM_KEY']

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

app = FastAPI()
api_router = APIRouter(prefix="/api")


class GenerateImageRequest(BaseModel):
    title: str
    description: str
    difficulty: str
    category: str
    mood: str
    style: str = "Pencil Sketch"


class GeneratedImage(BaseModel):
    image_base64: str
    mime_type: str = "image/png"


class GenerateIdeaRequest(BaseModel):
    difficulty: str
    category: str
    mood: str


class GeneratedIdea(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    materials: List[str]
    estimated_time: str
    difficulty: str
    category: str
    mood: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


SYSTEM_PROMPT = """You are SketchSpark, a creative AI muse for artists. You generate sketch / drawing prompts that are evocative, specific, and beginner-to-advanced friendly.

You MUST respond with ONLY a valid JSON object (no markdown, no code fences, no commentary). The JSON must match this exact schema:

{
  "title": "string - short evocative title, 3-7 words",
  "description": "string - 2-4 sentences describing the drawing idea: what to draw, composition, lighting, key details, the feeling. Vivid and inspiring.",
  "materials": ["string", ...]  // 3-6 items, e.g. "HB pencil", "blending stump", "kneaded eraser"
  "estimated_time": "string - e.g. '30-45 min' or '1-2 hours'",
  "difficulty": "string - must echo the requested difficulty exactly"
}

Tailor the materials to the difficulty (Beginner: simple; Advanced: more refined). Match the mood in tone and subject."""


def _extract_json(raw: str) -> dict:
    raw = raw.strip()
    # strip ```json fences if any
    raw = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw, flags=re.MULTILINE).strip()
    # find first {...}
    match = re.search(r"\{[\s\S]*\}", raw)
    if not match:
        raise ValueError(f"No JSON object found in LLM response: {raw[:200]}")
    return json.loads(match.group(0))


@api_router.get("/")
async def root():
    return {"message": "SketchSpark API"}


@api_router.post("/generate-idea", response_model=GeneratedIdea)
async def generate_idea(req: GenerateIdeaRequest):
    session_id = f"sketchspark-{uuid.uuid4()}"
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message=SYSTEM_PROMPT,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")

    user_text = (
        f"Generate a single drawing idea.\n"
        f"Difficulty: {req.difficulty}\n"
        f"Category: {req.category}\n"
        f"Mood: {req.mood}\n\n"
        f"Return only the JSON object."
    )

    try:
        response = await chat.send_message(UserMessage(text=user_text))
        data = _extract_json(response if isinstance(response, str) else str(response))
    except Exception as exc:
        logger.exception("LLM generation failed")
        raise HTTPException(status_code=502, detail=f"Idea generation failed: {exc}")

    idea = GeneratedIdea(
        title=str(data.get("title", "Untitled Sketch")).strip(),
        description=str(data.get("description", "")).strip(),
        materials=[str(m).strip() for m in data.get("materials", []) if str(m).strip()],
        estimated_time=str(data.get("estimated_time", "30-45 min")).strip(),
        difficulty=str(data.get("difficulty", req.difficulty)).strip(),
        category=req.category,
        mood=req.mood,
    )
    return idea


STYLE_DIRECTIONS: dict[str, str] = {
    "Pencil Sketch": (
        "Pencil sketch on white paper. Soft graphite shading, light construction lines, "
        "loose hatching. Monochrome, no color. Looks like a reference sketch — NOT a finished piece."
    ),
    "Charcoal Drawing": (
        "Charcoal drawing. Rich dark blacks, smudged greys, rough paper texture, expressive smearing "
        "and broad strokes. Monochrome dramatic value range."
    ),
    "Watercolor Painting": (
        "Watercolor painting. Soft translucent washes, gentle color bleeds, visible paper texture, "
        "loose brush strokes, light pigment. Subtle natural colors."
    ),
    "Oil Painting": (
        "Oil painting. Rich impasto brush strokes, painterly visible texture, saturated layered colors, "
        "classical fine-art feel."
    ),
    "Ink Drawing": (
        "Ink drawing on white paper. Strong confident black outlines, cross-hatching for shadow, "
        "pure black ink only, no greys, no color."
    ),
}

MOOD_DIRECTIONS: dict[str, str] = {
    "Calm": "calm peaceful atmosphere, gentle balanced composition, soft natural light",
    "Dark": "dark moody atmosphere, deep shadows, low-key lighting, heavy negative space",
    "Happy": "bright cheerful atmosphere, open airy composition, warm friendly light",
    "Aesthetic": "elegant aesthetic composition, refined details, tasteful lighting",
    "Emotional": "intimate emotional atmosphere, expressive gesture, evocative lighting",
    "Rainy": "rainy moody atmosphere, rain streaks, wet glistening surfaces, overcast diffused light, soft reflections",
    "Dreamy": "dreamy ethereal atmosphere, hazy soft focus, gentle pastel light, floating weightless feel",
    "Vintage": "vintage retro feeling, old-art look, slightly aged paper or canvas, classical proportions, nostalgic styling",
    "Magical": "magical fantasy atmosphere, glowing highlights, sparkles or wisps of light, enchanted whimsical mood",
    "Romantic": "romantic warm atmosphere, soft golden light, tender intimate composition, gentle emotion",
    "Dramatic": "dramatic high-contrast lighting, strong rim/back light, deep shadows, cinematic composition",
}


def _build_image_prompt(req: GenerateImageRequest) -> str:
    style_block = STYLE_DIRECTIONS.get(req.style, STYLE_DIRECTIONS["Pencil Sketch"])
    mood_block = MOOD_DIRECTIONS.get(req.mood, req.mood)
    return (
        f"An artist reference image — a study an artist would draw or paint from. "
        f"This is a reference, NOT a polished finished artwork.\n"
        f"Subject: {req.title}. {req.description}\n"
        f"Category: {req.category}.\n"
        f"Mood: {mood_block}.\n"
        f"Difficulty level: {req.difficulty} (simpler composition for Beginner, more detailed for Advanced).\n"
        f"Style: {style_block}\n"
        f"Simple readable composition suitable as a reference. Clear silhouette. "
        f"No text, no watermarks, no signatures."
    )


@api_router.post("/generate-image", response_model=GeneratedImage)
async def generate_image(req: GenerateImageRequest):
    session_id = f"sketchspark-img-{uuid.uuid4()}"
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message="You generate pencil sketch reference images for artists.",
    ).with_model("gemini", "gemini-3.1-flash-image-preview").with_params(modalities=["image", "text"])

    prompt = _build_image_prompt(req)
    try:
        _, images = await chat.send_message_multimodal_response(UserMessage(text=prompt))
    except Exception as exc:
        logger.exception("Image generation failed")
        raise HTTPException(status_code=502, detail=f"Image generation failed: {exc}")

    if not images:
        raise HTTPException(status_code=502, detail="Model returned no image")

    img = images[0]
    return GeneratedImage(image_base64=img["data"], mime_type=img.get("mime_type", "image/png"))


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
