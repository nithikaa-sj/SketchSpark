# SketchSpark — PRD

## Overview
SketchSpark is an AI-powered drawing-idea generator for artists & beginners. Users choose a difficulty, category, and mood, then the app generates a creative sketch brief (title, description, materials, time, level).

## Stack
- Backend: FastAPI + emergentintegrations (Claude Sonnet 4.5 via EMERGENT_LLM_KEY)
- Frontend: Expo Router, React Native, AsyncStorage for saved ideas
- Storage: AsyncStorage (local-only, no auth)

## Routes
- `/` Splash (logo + tagline, auto-routes after 1.8s)
- `/onboarding` 3-screen swiper, "Get Started" → marks onboarded and routes to tabs
- `/(tabs)` Bottom tabs (Generate, Saved)
- `/(tabs)/index` Home: Difficulty/Category/Mood selectors + Generate CTA
- `/(tabs)/saved` Pinterest-style masonry of saved ideas (delete)
- `/result` AI result with Save / Generate Again

## API
- `POST /api/generate-idea` body: `{difficulty, category, mood}` → returns `GeneratedIdea` (Claude Sonnet 4.5)
- `POST /api/generate-image` body: `{title, description, difficulty, category, mood}` → returns `{image_base64, mime_type}` (Gemini Nano Banana — pencil-sketch grayscale reference)

## Selectors on Home
- **Difficulty**: Beginner, Intermediate, Advanced
- **Category**: Portrait, Nature, Animals, Anime, Objects, Fantasy
- **Mood** (11): Calm, Dark, Happy, Aesthetic, Emotional, Rainy, Dreamy, Vintage, Magical, Romantic, Dramatic
- **Reference Style** (only shown in image mode): Pencil Sketch, Charcoal Drawing, Watercolor Painting, Oil Painting, Ink Drawing

## Reference Image Feature
- Home has a "Text only" / "Text + reference" mode toggle persisted in AsyncStorage
- Result screen shows the image at the top with purple-glow border, "Creating your visual inspiration…" loader, tap-to-zoom modal, Download (Save to Photos via `expo-media-library`) and Share (`expo-sharing`) buttons
- Saved ideas store the base64 image; Saved card uses it as background, opening it re-shows the result without re-fetching

## Design
Dark theme (#0F0C15) + Electric purple #9D4EDD/#B882FC + Amber #FFB703. Chunky rounded cards, Pinterest/Duolingo influence.
