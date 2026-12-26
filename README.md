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
- **Custom Scenarios:** Paste a Job Description, presentation outline, or meeting agenda (or upload `.txt`/`.md`) so the mentor asks tailored questions.
- **Progress Dashboard & Personal Correction Bank:** Daily practice streak (🔥), score trend chart, category stats, and searchable personal correction bank synced to Supabase.
- **Supabase Auth, Cloud History & Edge Ephemeral Tokens:** Google OAuth + Email/Password auth with RLS (`profiles` & `practice_sessions`), plus 3 Supabase Edge Functions (`speakmate-practice`, `speakmate-summary`, `speakmate-live-token`) so `GEMINI_API_KEY` stays safely on the server for Vercel production.
- **MCP Ready:** Preconfigured with `components.json` (`@orbkit` + `@react-bits`) and `.vscode/mcp.json` (`npx shadcn@latest mcp init --client vscode`).

## Quick Start
```bash
npm install
cp .env.example .env   # Add VITE_SUPABASE_URL + VITE_SUPABASE_PUBLISHABLE_KEY
npm run dev
```
Open `http://localhost:5173`.

## Deploy to Vercel
1. Import `SatriaBaktiWijaya/speakmate` in Vercel (Framework: Vite, Output: `dist`).
2. Set Environment Variables in Vercel:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
3. Add `GEMINI_API_KEY` inside **Supabase Dashboard → Edge Functions → Secrets** (never exposed to browser!).
4. Add your Vercel production URL (e.g. `https://speakmate.vercel.app/**`) to **Supabase → Auth → URL Configuration → Redirect URLs** and **Google Cloud OAuth Authorized JavaScript Origins**.
