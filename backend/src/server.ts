import 'dotenv/config';
import crypto from 'node:crypto';
import cors from 'cors';
import express, { type Request, type Response } from 'express';
import {
  hashPassword,
  hashResetToken,
  requireAdmin,
  requireStudent,
  signOAuthState,
  signStudentToken,
  signToken,
  verifyAdminCredentials,
  verifyOAuthState,
  verifyPassword,
  type AuthenticatedRequest,
} from './auth.js';
import { readDb, writeDb } from './store.js';
import type { Chapter, MarkType, Question, StudentUser } from './types.js';

const app = express();

const DEFAULT_ORIGINS = [
  'https://12-th-economics.vercel.app',
  'http://127.0.0.1:5173',
  'http://localhost:5173',
  'http://127.0.0.1:5174',
  'http://localhost:5174',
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

function sanitizeUser(u: StudentUser) {
  return {
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    provider: u.provider,
    avatarUrl: u.avatarUrl,
    createdAt: u.createdAt,
  };
}

function getFrontendBaseUrl(req: Request): string {
  const envUrl = process.env.FRONTEND_URL?.trim().replace(/\/+$/, '');
  if (envUrl) return envUrl;
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) return origin;
  return process.env.VERCEL
    ? 'https://12-th-economics.vercel.app'
    : 'http://127.0.0.1:5173';
}

function getGoogleConfig(req: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() || '';
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() || '';
  const proto =
    (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
  const host = req.get('host') || '127.0.0.1:4000';
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI?.trim() ||
    `${proto}://${host}/api/auth/google/callback`;
  return {
    configured: Boolean(clientId && clientSecret),
    clientId,
    clientSecret,
    redirectUri,
  };
}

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
      '/api/auth/register',
      '/api/auth/login',
      '/api/auth/google',
      '/api/auth/forgot-password',
      '/api/auth/reset-password',
      '/api/auth/me',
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

// ---------- Student Authentication ----------
app.get('/api/auth/providers', (req: Request, res: Response) => {
  const google = getGoogleConfig(req);
  res.json({
    emailPassword: true,
    google: google.configured,
    googleRedirectUri: google.redirectUri,
  });
});

app.post('/api/auth/register', (req: Request, res: Response) => {
  const { fullName, email, password } = (req.body ?? {}) as {
    fullName?: string;
    email?: string;
    password?: string;
  };

  const cleanName = typeof fullName === 'string' ? fullName.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanPass = typeof password === 'string' ? password : '';

  if (cleanName.length < 2) {
    res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (cleanPass.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }

  const db = readDb();
  if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    res.status(409).json({
      error: 'An account with this email already exists. Please sign in.',
    });
    return;
  }

  const user: StudentUser = {
    id: `stu-${crypto.randomUUID().slice(0, 12)}`,
    fullName: cleanName,
    email: cleanEmail,
    passwordHash: hashPassword(cleanPass),
    provider: 'email',
    createdAt: new Date().toISOString(),
  };

  writeDb({ ...db, users: [...db.users, user] });
  const token = signStudentToken(user.id, user.email, true, {
    fullName: user.fullName,
    provider: user.provider,
    avatarUrl: user.avatarUrl,
  });
  res.status(201).json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const { email, password, rememberMe = true } = (req.body ?? {}) as {
    email?: string;
    password?: string;
    rememberMe?: boolean;
  };

  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanPass = typeof password === 'string' ? password : '';

  if (!cleanEmail || !cleanPass) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const db = readDb();
  const user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
  if (!user) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  if (!user.passwordHash) {
    res.status(401).json({
      error:
        'This account uses Google Sign-In. Please continue with Google or reset your password.',
    });
    return;
  }
  if (!verifyPassword(cleanPass, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signStudentToken(user.id, user.email, Boolean(rememberMe), {
    fullName: user.fullName,
    provider: user.provider,
    avatarUrl: user.avatarUrl,
  });
  res.json({ token, user: sanitizeUser(user) });
});

app.get('/api/auth/me', requireStudent, (req: AuthenticatedRequest, res: Response) => {
  const db = readDb();
  let user = db.users.find((u) => u.id === req.student?.userId);
  if (!user && req.student) {
    // Re-hydrate verified student on stateless/serverless instances (e.g. Vercel)
    user = {
      id: req.student.userId,
      fullName:
        req.student.fullName?.trim() ||
        req.student.email.split('@')[0] ||
        'மாணவர்',
      email: req.student.email,
      provider: req.student.provider === 'google' ? 'google' : 'email',
      avatarUrl: req.student.avatarUrl,
      createdAt: new Date().toISOString(),
    };
    writeDb({ ...db, users: [...db.users, user] });
  }
  if (!user) {
    res.status(404).json({ error: 'Student account not found.' });
    return;
  }
  res.json({ user: sanitizeUser(user) });
});

app.post('/api/auth/forgot-password', (req: Request, res: Response) => {
  const { email } = (req.body ?? {}) as { email?: string };
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }

  const db = readDb();
  const user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
  if (!user) {
    // Generic response to prevent email enumeration
    res.json({
      ok: true,
      message:
        'If an account exists for this email, a password reset link has been generated.',
    });
    return;
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  const tokenHash = hashResetToken(rawToken);
  const expiresAt = Date.now() + 1000 * 60 * 30; // 30 minutes
  const activeTokens = db.resetTokens.filter(
    (t) => t.expiresAt > Date.now() && t.userId !== user.id
  );
  activeTokens.push({ tokenHash, userId: user.id, email: user.email, expiresAt });
  writeDb({ ...db, resetTokens: activeTokens });

  const frontendUrl = getFrontendBaseUrl(req);
  const resetUrl = `${frontendUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;

  res.json({
    ok: true,
    message:
      'Password reset link created. Open the reset link below to set a new password.',
    resetUrl,
  });
});

app.post('/api/auth/reset-password', (req: Request, res: Response) => {
  const { token, newPassword } = (req.body ?? {}) as {
    token?: string;
    newPassword?: string;
  };
  const rawToken = typeof token === 'string' ? token.trim() : '';
  const cleanPass = typeof newPassword === 'string' ? newPassword : '';

  if (!rawToken) {
    res.status(400).json({ error: 'Reset token is missing.' });
    return;
  }
  if (cleanPass.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }

  const db = readDb();
  const tokenHash = hashResetToken(rawToken);
  const record = db.resetTokens.find(
    (t) => t.tokenHash === tokenHash && t.expiresAt > Date.now()
  );
  if (!record) {
    res.status(400).json({ error: 'Reset link is invalid or has expired.' });
    return;
  }

  const userIdx = db.users.findIndex((u) => u.id === record.userId);
  if (userIdx === -1) {
    res.status(404).json({ error: 'User account no longer exists.' });
    return;
  }

  const users = [...db.users];
  users[userIdx] = {
    ...users[userIdx],
    passwordHash: hashPassword(cleanPass),
  };
  const resetTokens = db.resetTokens.filter((t) => t.tokenHash !== tokenHash);
  writeDb({ ...db, users, resetTokens });

  res.json({ ok: true, message: 'Password updated successfully.' });
});

// ---------- Google OAuth 2.0 ----------
app.get('/api/auth/google', (req: Request, res: Response) => {
  const google = getGoogleConfig(req);
  const requestedRedirect =
    typeof req.query.redirect === 'string' && req.query.redirect.startsWith('http')
      ? req.query.redirect.replace(/\/+$/, '')
      : getFrontendBaseUrl(req);

  if (!google.configured) {
    res.redirect(
      `${requestedRedirect}/login?error=${encodeURIComponent(
        'Google OAuth is not configured on the backend yet. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.'
      )}`
    );
    return;
  }

  const state = signOAuthState(requestedRedirect);
  const params = new URLSearchParams({
    client_id: google.clientId,
    redirect_uri: google.redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'online',
    prompt: 'select_account',
    state,
  });

  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

app.get('/api/auth/google/callback', async (req: Request, res: Response) => {
  const google = getGoogleConfig(req);
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const stateParam = typeof req.query.state === 'string' ? req.query.state : '';
  const stateData = stateParam ? verifyOAuthState(stateParam) : null;
  const frontendUrl = stateData?.redirect || getFrontendBaseUrl(req);

  if (req.query.error) {
    res.redirect(
      `${frontendUrl}/login?error=${encodeURIComponent(
        'Google sign-in was cancelled or denied.'
      )}`
    );
    return;
  }

  if (!google.configured || !code || !stateData) {
    res.redirect(
      `${frontendUrl}/login?error=${encodeURIComponent(
        'Invalid Google OAuth callback state.'
      )}`
    );
    return;
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: google.clientId,
        client_secret: google.clientSecret,
        redirect_uri: google.redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      throw new Error('Google token exchange failed');
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      throw new Error('Missing Google access token');
    }

    const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    if (!userInfoRes.ok) {
      throw new Error('Failed to fetch Google user profile');
    }

    const profile = (await userInfoRes.json()) as {
      sub?: string;
      email?: string;
      name?: string;
      picture?: string;
    };

    const email = (profile.email || '').trim().toLowerCase();
    if (!email) {
      throw new Error('Google account has no email');
    }

    const db = readDb();
    let user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      const stableHash = crypto
        .createHash('sha256')
        .update(email)
        .digest('hex')
        .slice(0, 12);
      user = {
        id: `stu-${stableHash}`,
        fullName: profile.name?.trim() || email.split('@')[0],
        email,
        provider: 'google',
        googleId: profile.sub,
        avatarUrl: profile.picture,
        createdAt: new Date().toISOString(),
      };
      writeDb({ ...db, users: [...db.users, user] });
    } else if (!user.googleId && profile.sub) {
      const updatedUsers = db.users.map((u) =>
        u.id === user!.id
          ? {
              ...u,
              googleId: profile.sub,
              avatarUrl: u.avatarUrl || profile.picture,
            }
          : u
      );
      writeDb({ ...db, users: updatedUsers });
    }

    const studentToken = signStudentToken(user.id, user.email, true, {
      fullName: user.fullName,
      provider: 'google',
      avatarUrl: user.avatarUrl || profile.picture,
    });
    res.redirect(
      `${frontendUrl}/auth/callback#token=${encodeURIComponent(studentToken)}`
    );
  } catch (err) {
    res.redirect(
      `${frontendUrl}/login?error=${encodeURIComponent(
        err instanceof Error ? err.message : 'Google authentication failed.'
      )}`
    );
  }
});

// ---------- Public Student Study Material APIs ----------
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

// ---------- Student-Isolated Learning Progress (Ownership Enforced) ----------
app.get(
  '/api/student/:studentId/learning',
  requireStudent,
  (req: AuthenticatedRequest, res: Response) => {
    const studentId = String(req.params.studentId || '').trim();
    if (!req.student || req.student.userId !== studentId) {
      res.status(403).json({
        error: 'Forbidden: you can only access your own learning progress.',
      });
      return;
    }
    const db = readDb();
    const state = db.studentProgress[studentId] ?? null;
    res.json({ studentId, state });
  }
);

app.put(
  '/api/student/:studentId/learning',
  requireStudent,
  (req: AuthenticatedRequest, res: Response) => {
    const studentId = String(req.params.studentId || '').trim();
    if (!req.student || req.student.userId !== studentId) {
      res.status(403).json({
        error: 'Forbidden: you can only update your own learning progress.',
      });
      return;
    }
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
      streaks:
        body.streaks && typeof body.streaks === 'object'
          ? (body.streaks as {
              currentStreak: number;
              longestStreak: number;
              lastStudyDate: string | null;
              dailyCounts: Record<string, number>;
            })
          : existing?.streaks,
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
  }
);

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
