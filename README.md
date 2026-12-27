# 12ஆம் வகுப்பு பொருளியல் (தமிழ் வழி) — Exam Pass App

TN State Board (Samacheer Kalvi) 12th Economics Tamil-medium web app with **no unwanted features**:
- **1M:** Instant-feedback MCQs + optional Flashcard view
- **2M & 5M:** Text-only flip flashcards with **bold key scoring words**
- **Pass-focus:** Important / Repeated questions filter + simple `தெரியும்` / `மீண்டும் படி` mastery bar (saved in `localStorage`, no student login)
- **Hidden Admin (`/admin`):** Add/edit/delete chapters & questions live + Bulk JSON Import (protected by Supabase Auth)

## Folder Structure
- `frontend/` — React + Vite + Tailwind web app (deploy this folder to Vercel / Netlify)
- `supabase/schema.sql` — Postgres tables + Row Level Security policies

## Quick Start (Local Preview)
```bash
cd frontend
npm install
npm run dev
```
Without `.env`, the app runs in **demo preview mode** using a sample Chapter 1 so you can check the UI immediately.

## Connect Live Supabase Backend (Free Tier)
1. Create a free project at https://supabase.com.
2. Open **SQL Editor** → paste and run [`supabase/schema.sql`](supabase/schema.sql).
3. Open **Authentication → Users → Add User** and create **one** Admin email + password (disable public signups under Authentication settings).
4. Copy `frontend/.env.example` to `frontend/.env` and fill in:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Restart `npm run dev` and visit `/admin` to add chapters & questions (or paste Bulk JSON).

## Deploy (Vercel / Netlify Free Hosting)
- Set **Root Directory** to `frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Add environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- SPA routing files (`vercel.json` and `public/_redirects`) are already included.
