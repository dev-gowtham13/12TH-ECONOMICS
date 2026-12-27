# 12th Economics (Tamil Medium) — Backend API

Standalone Express + TypeScript REST API serving all **12 chapters & 395 Tamil Economics questions** from [`data/db.json`](data/db.json), plus authenticated admin CRUD and feedback report endpoints.

## Run Locally
```bash
cd backend
npm install
cp .env.example .env
npm run dev
```
Runs at `http://127.0.0.1:4000` (health check: `http://127.0.0.1:4000/health`).

## Endpoints
- `GET /health` — server status + chapter/question counts
- `GET /api/home` — chapter list + compact question metadata for Dashboard
- `GET /api/chapters` — all 12 chapters
- `GET /api/chapters/:id` — single chapter + its questions
- `GET /api/questions?chapter_id=...&mark_type=1m|2m|5m&important=true` — filtered questions
- `GET /api/all` — all chapters + full question bank
- `POST /api/reports` — submit a student feedback/bug report
- `POST /api/admin/login` — obtain Bearer token (`ADMIN_EMAIL` & `ADMIN_PASSWORD` in `.env`)
- `POST / PUT / DELETE /api/admin/chapters` — manage chapters (Bearer token required)
- `POST / DELETE /api/admin/questions` — manage questions (Bearer token required)
- `GET /api/admin/reports` — view submitted feedback reports (Bearer token required)

## Deploy Separately (Vercel / Render / Railway)
- **Root Directory:** `backend`
- **Build Command:** `npm run build`
- **Start Command:** `npm start`
- **Env Vars:** `CORS_ORIGIN` (set to your deployed frontend URL), `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_TOKEN_SECRET`

Then in the **frontend** project, set `VITE_API_URL` to your deployed backend URL and redeploy.
