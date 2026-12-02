import { Router } from 'express';
import type { DbClient } from '../db/database';
import {
  createAuthMiddleware,
  createSession,
  generateId,
  hashPassword,
  isValidEmail,
  revokeSession,
  verifyPassword,
  type AuthenticatedRequest,
  type UserRole,
} from '../auth/security';

const MIDDLE_SCHOOL_GRADES: Record<string, string> = {
  'هفتم': 'پایه هفتم',
  'پایه هفتم': 'پایه هفتم',
  '7': 'پایه هفتم',
  'هشتم': 'پایه هشتم',
  'پایه هشتم': 'پایه هشتم',
  '8': 'پایه هشتم',
  'نهم': 'پایه نهم',
  'پایه نهم': 'پایه نهم',
  '9': 'پایه نهم',
};

export function createAuthRouter(db: DbClient): Router {
  const router = Router();
  const requireAuth = createAuthMiddleware(db);

  router.post('/register', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const fullName = String(req.body?.fullName || '').trim();
    const role = String(req.body?.role || '') as UserRole;
    const rawGrade = String(req.body?.gradeLevel || '').trim();

    if (!fullName || fullName.length < 2) {
      res.status(400).json({ error: 'نام و نام خانوادگی باید حداقل ۲ کاراکتر باشد.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'نشانی ایمیل معتبر نیست.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'رمز عبور باید حداقل ۶ کاراکتر باشد.' });
      return;
    }
    if (role !== 'student' && role !== 'teacher' && role !== 'admin') {
      res.status(400).json({ error: 'نقش کاربری باید یکی از دانش‌آموز، معلم یا مدیر مدرسه باشد.' });
      return;
    }

    let gradeLevel = rawGrade;
    if (role === 'student') {
      const normalized = MIDDLE_SCHOOL_GRADES[rawGrade];
      if (!normalized) {
        res.status(400).json({ error: 'انتخاب پایه تحصیلی (هفتم، هشتم یا نهم) برای دانش‌آموز الزامی است.' });
        return;
      }
      gradeLevel = normalized;
    }

    const existing = db.queryOne<{ id: string }>('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
      res.status(409).json({ error: 'حساب کاربری با این ایمیل قبلاً ثبت شده است.' });
      return;
    }

    const id = generateId('usr');
    const passwordHash = hashPassword(password);

    db.execute(
      'INSERT INTO users (id, email, password_hash, full_name, role, grade_level) VALUES (?, ?, ?, ?, ?, ?)',
      [id, email, passwordHash, fullName, role, gradeLevel]
    );

    const { token, expiresAt } = createSession(db, id);
    const user = db.queryOne(
      'SELECT id, email, full_name, role, grade_level, bio, created_at FROM users WHERE id = ?',
      [id]
    );

    res.status(201).json({ user, token, expiresAt });
  });

  router.post('/login', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'ایمیل و رمز عبور الزامی هستند.' });
      return;
    }

    const row = db.queryOne<{
      id: string;
      email: string;
      password_hash: string;
      full_name: string;
      role: UserRole;
      grade_level: string;
      bio: string;
      created_at: string;
    }>(
      'SELECT id, email, password_hash, full_name, role, grade_level, bio, created_at FROM users WHERE email = ?',
      [email]
    );

    if (!row || !verifyPassword(password, row.password_hash)) {
      res.status(401).json({ error: 'ایمیل یا رمز عبور نادرست است.' });
      return;
    }

    const { token, expiresAt } = createSession(db, row.id);
    const { password_hash: _ignored, ...safeUser } = row;
    res.json({ user: safeUser, token, expiresAt });
  });

  router.post('/logout', requireAuth, (req: AuthenticatedRequest, res) => {
    if (req.sessionTokenHash) {
      revokeSession(db, req.sessionTokenHash);
    }
    res.json({ ok: true });
  });

  router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.user });
  });

  router.patch('/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const fullName = String(req.body?.fullName || req.user!.full_name).trim();
    const gradeLevel = String(req.body?.gradeLevel ?? req.user!.grade_level).trim();
    const bio = String(req.body?.bio ?? req.user!.bio).trim();

    if (fullName.length < 2) {
      res.status(400).json({ error: 'نام و نام خانوادگی معتبر نیست.' });
      return;
    }

    db.execute('UPDATE users SET full_name = ?, grade_level = ?, bio = ? WHERE id = ?', [
      fullName,
      gradeLevel,
      bio,
      req.user!.id,
    ]);

    const user = db.queryOne(
      'SELECT id, email, full_name, role, grade_level, bio, created_at FROM users WHERE id = ?',
      [req.user!.id]
    );
    res.json({ user });
  });

  return router;
}
