# SpeakMate

Minimalist dark-mode real-time voice & grammar mentor powered by **Gemini 4 Live** (`BidiGenerateContent` WebSocket) and **Gemini 3.5 Flash Lite**, built with React, Vite, **Orbkit WebGL Shaders**, and **React Bits**.

## Highlights
- **6 Mentors with Unique WebGL Orbs & Voices:**
  - `Grammar Corrector` — `shdr-01` (Dispersion)
  - `Job Interview` — `shdr-11` (Hydrogen)
  - `Daily Chat` — `shdr-21` (Nimbus)
  - `Travel & Café` — `shdr-02` (Rocaille)
  - `Business Meeting` — `shdr-28` (Bitdumb)
  - `Presentation` — `shdr-31` (Corona)
- **Strict AI Topic Guardrails:** Each mentor stays strictly in character and refuses off-topic requests (e.g., no coding or math inside Daily Chat, Travel & Café, or Job Interview).
- **Hands-Free Real-Time Voice:** Click the center orb or **Bicara** to converse directly via **Gemini 4 Live** (supports `ID + EN`, `EN`, and `ID`), with automatic grammar corrections powered by **Gemini 3.5 Flash Lite**.
- **Supabase Auth & Cloud History:** Supports Google OAuth and Email/Password authentication with Row Level Security (`profiles` & `practice_sessions`), plus instant Guest Mode fallback.
- **MCP Ready:** Preconfigured with `components.json` (`@orbkit` + `@react-bits`) and `.vscode/mcp.json` (`npx shadcn@latest mcp init --client vscode`).

## Quick Start
```bash
npm install
cp .env.example .env   # Add GEMINI_API_KEY + VITE_SUPABASE_URL + VITE_SUPABASE_PUBLISHABLE_KEY
npm run dev
```
Open `http://localhost:5173`.
