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
- `POST /api/generate-idea` body: `{difficulty, category, mood}` → returns `GeneratedIdea`

## Design
Dark theme (#0F0C15) + Electric purple #9D4EDD/#B882FC + Amber #FFB703. Chunky rounded cards, Pinterest/Duolingo influence.
