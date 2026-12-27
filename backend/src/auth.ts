import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

function getSecret(): string {
  return process.env.ADMIN_TOKEN_SECRET?.trim() || 'dev-local-secret-change-in-production';
}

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
    JSON.stringify({ email, exp: Date.now() + TOKEN_TTL_MS })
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
    };
    return typeof parsed.exp === 'number' && parsed.exp > Date.now();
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
