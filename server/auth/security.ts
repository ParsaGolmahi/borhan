import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import type { DbClient } from '../db/database';

export type UserRole = 'student' | 'teacher' | 'admin';

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  grade_level: string;
  bio: string;
  created_at: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
  sessionTokenHash?: string;
}

const SCRYPT_KEYLEN = 64;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export function generateId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(10).toString('hex')}`;
}

export function generateInviteCode(prefix: 'CLS' | 'SCH'): string {
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const bytes = crypto.randomBytes(6);
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return `${prefix}-${code}`;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function createSession(db: DbClient, userId: string): { token: string; expiresAt: string } {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  db.execute(
    'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)',
    [tokenHash, userId, expiresAt]
  );
  return { token, expiresAt };
}

export function revokeSession(db: DbClient, tokenHash: string): void {
  db.execute('DELETE FROM sessions WHERE token_hash = ?', [tokenHash]);
}

export function createAuthMiddleware(db: DbClient) {
  return function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'برای دسترسی به این بخش ابتدا وارد حساب کاربری خود شوید.' });
      return;
    }

    const token = authHeader.slice(7).trim();
    if (!token || token.length < 32) {
      res.status(401).json({ error: 'نشست کاربری نامعتبر است.' });
      return;
    }

    const tokenHash = hashSessionToken(token);
    const row = db.queryOne<{
      user_id: string;
      expires_at: string;
      id: string;
      email: string;
      full_name: string;
      role: UserRole;
      grade_level: string;
      bio: string;
      created_at: string;
    }>(
      `SELECT s.user_id, s.expires_at, u.id, u.email, u.full_name, u.role, u.grade_level, u.bio, u.created_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`,
      [tokenHash]
    );

    if (!row) {
      res.status(401).json({ error: 'نشست شما منقضی شده یا نامعتبر است. لطفاً دوباره وارد شوید.' });
      return;
    }

    if (new Date(row.expires_at).getTime() <= Date.now()) {
      db.execute('DELETE FROM sessions WHERE token_hash = ?', [tokenHash]);
      res.status(401).json({ error: 'مدت اعتبار نشست به پایان رسیده است. لطفاً مجدداً وارد شوید.' });
      return;
    }

    req.user = {
      id: row.id,
      email: row.email,
      full_name: row.full_name,
      role: row.role,
      grade_level: row.grade_level,
      bio: row.bio,
      created_at: row.created_at,
    };
    req.sessionTokenHash = tokenHash;
    next();
  };
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'احراز هویت انجام نشده است.' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'شما مجوز دسترسی به این بخش را ندارید.' });
      return;
    }
    next();
  };
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function normalizeNumericText(raw: string): string {
  return raw
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[−–—]/g, '-')
    .trim();
}

export function evaluateAnswerMatch(
  questionType: 'mcq' | 'numeric' | 'descriptive',
  studentAnswer: string,
  correctAnswer: string
): boolean | null {
  if (questionType === 'descriptive') return null; // Requires manual teacher grading
  const cleanStudent = normalizeNumericText(studentAnswer);
  const cleanCorrect = normalizeNumericText(correctAnswer);
  if (!cleanStudent) return false;

  if (questionType === 'mcq') {
    return cleanStudent.toLowerCase() === cleanCorrect.toLowerCase();
  }

  // Numeric with fraction & small tolerance support
  const parseNum = (s: string): number => {
    if (s.includes('/')) {
      const [n, d] = s.split('/').map(Number);
      if (Number.isFinite(n) && Number.isFinite(d) && d !== 0) return n / d;
    }
    return Number(s);
  };
  const sVal = parseNum(cleanStudent);
  const cVal = parseNum(cleanCorrect);
  if (Number.isFinite(sVal) && Number.isFinite(cVal)) {
    return Math.abs(sVal - cVal) <= 0.015;
  }
  return cleanStudent.toLowerCase() === cleanCorrect.toLowerCase();
}
