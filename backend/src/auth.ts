import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const ADMIN_TOKEN_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours
const STUDENT_TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
const SHORT_SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function getSecret(): string {
  return (
    process.env.AUTH_TOKEN_SECRET?.trim() ||
    process.env.ADMIN_TOKEN_SECRET?.trim() ||
    'dev-local-secret-change-in-production'
  );
}

// ---------- Password Hashing (scrypt + per-user random salt) ----------
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(hex, 'hex');
  return derived.length === stored.length && crypto.timingSafeEqual(derived, stored);
}

// ---------- Admin Auth ----------
export function verifyAdminCredentials(email: string, password: string): boolean {
  const expectedEmail = process.env.ADMIN_EMAIL?.trim() || '';
  const expectedPassword = process.env.ADMIN_PASSWORD?.trim() || '';
  if (!expectedEmail || !expectedPassword) return false;

  const emailMatch = email.trim().toLowerCase() === expectedEmail.toLowerCase();
  const a = Buffer.from(password);
  const b = Buffer.from(expectedPassword);
  const passMatch = a.length === b.length && crypto.timingSafeEqual(a, b);
  return emailMatch && passMatch;
}

export function signToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', email, exp: Date.now() + ADMIN_TOKEN_TTL_MS })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac('sha256', getSecret())
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      exp?: number;
      role?: string;
    };
    return (
      typeof parsed.exp === 'number' &&
      parsed.exp > Date.now() &&
      (!parsed.role || parsed.role === 'admin')
    );
  } catch {
    return false;
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token || !verifyToken(token)) {
    res.status(401).json({ error: 'Unauthorized: valid admin token required.' });
    return;
  }
  next();
}

// ---------- Student Auth ----------
export interface StudentTokenPayload {
  role: 'student';
  userId: string;
  email: string;
  fullName?: string;
  provider?: 'email' | 'google';
  avatarUrl?: string;
  exp: number;
}

export function signStudentToken(
  userId: string,
  email: string,
  rememberMe = true,
  profile?: {
    fullName?: string;
    provider?: 'email' | 'google';
    avatarUrl?: string;
  }
): string {
  const ttl = rememberMe ? STUDENT_TOKEN_TTL_MS : SHORT_SESSION_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({
      role: 'student',
      userId,
      email,
      fullName: profile?.fullName,
      provider: profile?.provider,
      avatarUrl: profile?.avatarUrl,
      exp: Date.now() + ttl,
    } satisfies StudentTokenPayload)
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyStudentToken(token: string): StudentTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac('sha256', getSecret())
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as Partial<StudentTokenPayload>;
    if (
      parsed.role === 'student' &&
      typeof parsed.userId === 'string' &&
      typeof parsed.email === 'string' &&
      typeof parsed.exp === 'number' &&
      parsed.exp > Date.now()
    ) {
      return parsed as StudentTokenPayload;
    }
    return null;
  } catch {
    return null;
  }
}

export interface AuthenticatedRequest extends Request {
  student?: StudentTokenPayload;
}

export function requireStudent(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const decoded = token ? verifyStudentToken(token) : null;
  if (!decoded) {
    res.status(401).json({ error: 'Authentication required. Please log in.' });
    return;
  }
  req.student = decoded;
  next();
}

export function signOAuthState(frontendRedirect: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      redirect: frontendRedirect,
      exp: Date.now() + 1000 * 60 * 10, // 10 minutes
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyOAuthState(state: string): { redirect: string } | null {
  const parts = state.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac('sha256', getSecret())
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as { redirect?: string; exp?: number };
    if (
      typeof parsed.redirect === 'string' &&
      typeof parsed.exp === 'number' &&
      parsed.exp > Date.now()
    ) {
      return { redirect: parsed.redirect };
    }
    return null;
  } catch {
    return null;
  }
}

export function hashResetToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}
