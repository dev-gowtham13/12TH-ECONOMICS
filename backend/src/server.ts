import 'dotenv/config';
import crypto from 'node:crypto';
import cors from 'cors';
import express, { type Request, type Response } from 'express';
import { requireAdmin, signToken, verifyAdminCredentials } from './auth.js';
import { readDb, writeDb } from './store.js';
import type { Chapter, MarkType, Question } from './types.js';

const app = express();

const DEFAULT_ORIGINS = [
  'https://12-th-economics.vercel.app',
  'http://127.0.0.1:5173',
  'http://localhost:5173',
];
const envOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);
const allowedOrigins = Array.from(new Set([...DEFAULT_ORIGINS, ...envOrigins]));

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));

// ---------- Root & Health ----------
app.get('/', (_req: Request, res: Response) => {
  const db = readDb();
  res.json({
    status: 'ok',
    service: '12th-economics-tamil-backend',
    chapters: db.chapters.length,
    questions: db.questions.length,
    endpoints: [
      '/health',
      '/api/home',
      '/api/chapters',
      '/api/chapters/:id',
      '/api/questions',
      '/api/all',
    ],
  });
});

app.get('/health', (_req: Request, res: Response) => {
  const db = readDb();
  res.json({
    status: 'ok',
    service: '12th-economics-tamil-backend',
    chapters: db.chapters.length,
    questions: db.questions.length,
  });
});

// ---------- Public Student APIs ----------
app.get('/api/home', (_req: Request, res: Response) => {
  const db = readDb();
  const chapters = [...db.chapters].sort((a, b) => a.chapter_no - b.chapter_no);
  const questions = db.questions.map(({ id, chapter_id, mark_type, is_important }) => ({
    id,
    chapter_id,
    mark_type,
    is_important,
  }));
  res.json({ chapters, questions });
});

app.get('/api/chapters', (_req: Request, res: Response) => {
  const db = readDb();
  const chapters = [...db.chapters].sort((a, b) => a.chapter_no - b.chapter_no);
  res.json({ chapters });
});

app.get('/api/chapters/:id', (req: Request, res: Response) => {
  const db = readDb();
  const chapter = db.chapters.find((c) => c.id === req.params.id) ?? null;
  if (!chapter) {
    res.status(404).json({ error: 'Chapter not found' });
    return;
  }
  const questions = db.questions
    .filter((q) => q.chapter_id === chapter.id)
    .sort((a, b) => a.sort_order - b.sort_order);
  res.json({ chapter, questions });
});

app.get('/api/questions', (req: Request, res: Response) => {
  const db = readDb();
  const chapterId = typeof req.query.chapter_id === 'string' ? req.query.chapter_id : '';
  const markType = typeof req.query.mark_type === 'string' ? req.query.mark_type : '';
  const important = req.query.important === 'true';

  const questions = db.questions
    .filter((q) => {
      if (chapterId && q.chapter_id !== chapterId) return false;
      if (markType && q.mark_type !== markType) return false;
      if (important && !q.is_important) return false;
      return true;
    })
    .sort((a, b) => a.sort_order - b.sort_order);

  res.json({ questions });
});

app.get('/api/all', (_req: Request, res: Response) => {
  const db = readDb();
  const chapters = [...db.chapters].sort((a, b) => a.chapter_no - b.chapter_no);
  const questions = [...db.questions].sort((a, b) => a.sort_order - b.sort_order);
  res.json({ chapters, questions });
});

// Optional feedback/bug report endpoint
app.post('/api/reports', (req: Request, res: Response) => {
  const body = req.body as Record<string, unknown>;
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  if (!title && !description) {
    res.status(400).json({ error: 'title or description is required' });
    return;
  }

  const db = readDb();
  const report = {
    id: `bd-${crypto.randomUUID().slice(0, 8)}`,
    title: title || 'Student feedback',
    description,
    category: typeof body.category === 'string' ? body.category : 'bug',
    page_url: typeof body.page_url === 'string' ? body.page_url : undefined,
    reporter_name: typeof body.reporter_name === 'string' ? body.reporter_name : undefined,
    reporter_email: typeof body.reporter_email === 'string' ? body.reporter_email : undefined,
    created_at: new Date().toISOString(),
  };

  writeDb({ ...db, reports: [report, ...db.reports] });
  res.status(201).json({ id: report.id, status: 'created' });
});

// ---------- Student Learning Progress Persistence ----------
app.get('/api/student/:studentId/learning', (req: Request, res: Response) => {
  const studentId = String(req.params.studentId || 'default').trim() || 'default';
  const db = readDb();
  const state = db.studentProgress[studentId] ?? null;
  res.json({ studentId, state });
});

app.put('/api/student/:studentId/learning', (req: Request, res: Response) => {
  const studentId = String(req.params.studentId || 'default').trim() || 'default';
  const body = (req.body ?? {}) as Record<string, unknown>;
  const db = readDb();
  const existing = db.studentProgress[studentId];

  const nextState = {
    studentId,
    studentName:
      typeof body.studentName === 'string'
        ? body.studentName
        : existing?.studentName ?? 'மாணவர்',
    progressMap:
      body.progressMap && typeof body.progressMap === 'object'
        ? (body.progressMap as Record<string, 'got_it' | 'practice'>)
        : existing?.progressMap ?? {},
    bookmarks: Array.isArray(body.bookmarks)
      ? (body.bookmarks as string[])
      : existing?.bookmarks ?? [],
    oneMark:
      body.oneMark && typeof body.oneMark === 'object'
        ? (body.oneMark as {
            selectedUnits: string[];
            currentBatchIndex: number;
            masteredIds: string[];
            retryQueue: string[];
          })
        : existing?.oneMark ?? {
            selectedUnits: [],
            currentBatchIndex: 0,
            masteredIds: [],
            retryQueue: [],
          },
    twoMark:
      body.twoMark && typeof body.twoMark === 'object'
        ? (body.twoMark as {
            selectedUnits: string[];
            currentBatchIndex: number;
            readingStages: Record<string, [boolean, boolean, boolean]>;
            testHistory: Array<{
              id: string;
              batchIndex: number;
              score: number;
              total: number;
              wrongQuestionIds: string[];
              createdAt: string;
            }>;
          })
        : existing?.twoMark ?? {
            selectedUnits: [],
            currentBatchIndex: 0,
            readingStages: {},
            testHistory: [],
          },
    updatedAt: new Date().toISOString(),
  };

  writeDb({
    ...db,
    studentProgress: {
      ...db.studentProgress,
      [studentId]: nextState,
    },
  });

  res.json({ ok: true, state: nextState });
});

// ---------- Admin Auth & CRUD ----------
app.post('/api/admin/login', (req: Request, res: Response) => {
  const { email, password } = (req.body ?? {}) as { email?: string; password?: string };
  if (!email || !password || !verifyAdminCredentials(email, password)) {
    res.status(401).json({ error: 'Invalid admin credentials' });
    return;
  }
  res.json({ token: signToken(email) });
});

app.post('/api/admin/chapters', requireAdmin, (req: Request, res: Response) => {
  const { chapter_no, title_ta } = (req.body ?? {}) as {
    chapter_no?: number;
    title_ta?: string;
  };
  const num = Number(chapter_no);
  if (!Number.isInteger(num) || num < 1 || !title_ta?.trim()) {
    res.status(400).json({ error: 'Valid chapter_no and title_ta are required' });
    return;
  }

  const db = readDb();
  if (db.chapters.some((c) => c.chapter_no === num)) {
    res.status(409).json({ error: `Chapter ${num} already exists` });
    return;
  }

  const chapter: Chapter = {
    id: `ch-${crypto.randomUUID().slice(0, 8)}`,
    chapter_no: num,
    title_ta: title_ta.trim(),
    created_at: new Date().toISOString(),
  };

  writeDb({ ...db, chapters: [...db.chapters, chapter] });
  res.status(201).json({ chapter });
});

app.put('/api/admin/chapters/:id', requireAdmin, (req: Request, res: Response) => {
  const db = readDb();
  const idx = db.chapters.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Chapter not found' });
    return;
  }

  const { chapter_no, title_ta } = (req.body ?? {}) as {
    chapter_no?: number;
    title_ta?: string;
  };
  const updated: Chapter = {
    ...db.chapters[idx],
    ...(Number.isInteger(Number(chapter_no)) ? { chapter_no: Number(chapter_no) } : {}),
    ...(typeof title_ta === 'string' && title_ta.trim() ? { title_ta: title_ta.trim() } : {}),
  };

  const chapters = [...db.chapters];
  chapters[idx] = updated;
  writeDb({ ...db, chapters });
  res.json({ chapter: updated });
});

app.delete('/api/admin/chapters/:id', requireAdmin, (req: Request, res: Response) => {
  const db = readDb();
  const chapters = db.chapters.filter((c) => c.id !== req.params.id);
  if (chapters.length === db.chapters.length) {
    res.status(404).json({ error: 'Chapter not found' });
    return;
  }
  const questions = db.questions.filter((q) => q.chapter_id !== req.params.id);
  writeDb({ ...db, chapters, questions });
  res.json({ deleted: true });
});

app.post('/api/admin/questions', requireAdmin, (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Partial<Question>;
  const mark = body.mark_type;
  if (
    !body.chapter_id ||
    (mark !== '1m' && mark !== '2m' && mark !== '5m') ||
    !body.question_ta?.trim() ||
    !body.answer_ta?.trim()
  ) {
    res.status(400).json({ error: 'Missing required question fields' });
    return;
  }

  const db = readDb();
  if (!db.chapters.some((c) => c.id === body.chapter_id)) {
    res.status(404).json({ error: 'Target chapter not found' });
    return;
  }

  const question: Question = {
    id: `q-${crypto.randomUUID().slice(0, 8)}`,
    chapter_id: body.chapter_id,
    mark_type: mark as MarkType,
    question_ta: body.question_ta.trim(),
    options_ta: mark === '1m' && Array.isArray(body.options_ta) ? body.options_ta : null,
    correct_option:
      mark === '1m' && typeof body.correct_option === 'number'
        ? body.correct_option
        : null,
    answer_ta: body.answer_ta.trim(),
    is_important: Boolean(body.is_important),
    sort_order: typeof body.sort_order === 'number' ? body.sort_order : 0,
    created_at: new Date().toISOString(),
  };

  writeDb({ ...db, questions: [...db.questions, question] });
  res.status(201).json({ question });
});

app.delete('/api/admin/questions/:id', requireAdmin, (req: Request, res: Response) => {
  const db = readDb();
  const questions = db.questions.filter((q) => q.id !== req.params.id);
  if (questions.length === db.questions.length) {
    res.status(404).json({ error: 'Question not found' });
    return;
  }
  writeDb({ ...db, questions });
  res.json({ deleted: true });
});

app.get('/api/admin/reports', requireAdmin, (_req: Request, res: Response) => {
  res.json({ reports: readDb().reports });
});

// Start local server (skipped inside Vercel serverless runtime)
if (!process.env.VERCEL) {
  const port = Number(process.env.PORT) || 4000;
  app.listen(port, () => {
    console.log(`12th Economics Backend running at http://127.0.0.1:${port}`);
  });
}

export default app;
