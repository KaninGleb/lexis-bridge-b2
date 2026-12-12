# LexisBridge B2

**LexisBridge B2** is a bilingual (RU/EN) interactive English learning studio designed as a structured 8-week bridge from lower-intermediate (`A2–B1`) to confident Upper-Intermediate (`B2`).

---

## Key Features

- **8-Week Guided Bridge & 3D Skill Radar**: Interactive Three.js skill readiness model across six CEFR domains (`Vocabulary`, `Grammar`, `Listening`, `Speaking`, `Reading`, `Writing`), starting strictly at `0%` and tracking verified practice.
- **SM-2 Spaced Repetition & Live Dictionary**: 300+ flashcards across 12 curated decks plus live lookup powered by DictionaryAPI and Datamuse with one-click saving to personal SM-2 cards.
- **16 Grammar B2 Workshops**: Structured explanations paired with interactive fill-in, transformation, and error-correction drills.
- **Listening & AI Speaking Studio**: Multi-speaker AI audio synthesis (plus browser Web Speech fallback), comprehension & dictation checks, voice recording/transcription, and an AI speaking partner with CEFR scoring and persistent dialogue history.
- **Reading, Use of English & Writing B2**: Click-dictionary reading articles, Word Formation / Open Cloze / Key Word Transformation drills, and CEFR essay evaluation.
- **Cloud & Local Persistence**: Works out of the box with `localStorage` and JSON export/import, with optional Google Sign-In + Firebase Firestore cloud sync.
- **Bilingual UI, Dark Slate Theme & Focus Mode**: Full `RU / EN` interface switching, Light Academic Studio and Deep Night Slate themes, plus keyboard shortcuts (`F` for Focus Mode, `R` for 3D radar rotation).

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Motion, Three.js, Lucide Icons
- **Backend Proxy**: Express (`server.ts`)
- **AI & Open APIs**: `@google/genai` (Gemini API), Free Dictionary API (`dictionaryapi.dev`), Datamuse API, Web Speech API
- **Auth & Database**: Firebase Authentication (Google) & Cloud Firestore

---

## Local Setup

### 1. Prerequisites

- **Node.js** `20+` (recommended LTS)
- **npm** `10+`
- A **Google Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey) (required only for AI Speaking, Writing evaluation, AI audio synthesis, voice transcription, and AI contextual word tips)

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your key:

```bash
cp .env.example .env
```

```env
# Required for AI features (/api/ai/speaking, /api/ai/writing, /api/ai/tts, /api/ai/transcribe)
GEMINI_API_KEY="your_gemini_api_key_here"

# Optional locally (defaults to http://localhost:3000)
APP_URL="http://localhost:3000"
```

> **What works without any API key?**
> Vocabulary SM-2 flashcards, all 16 grammar workshops, reading comprehension & Use of English exercises, listening comprehension quizzes, browser TTS audio playback, and DictionaryAPI/Datamuse lookups work locally even without `GEMINI_API_KEY`.

### 4. Firebase Cloud Sync (Optional for Local Runs)

Firebase web configuration lives in `firebase-applet-config.json`. When running locally, make sure `localhost` is listed under **Authentication → Settings → Authorized domains** in your Firebase Console if you want Google Sign-In to work locally; otherwise, the app automatically stores all progress locally in the browser.

### 5. Run the App

Development server (Express + Vite middleware on port `3000`):

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Express + Vite development server on port `3000` |
| `npm run build` | Builds the production frontend bundle into `dist/` |
| `npm start` | Runs the production server (`node server.ts`) |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`) |
