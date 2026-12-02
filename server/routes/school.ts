import { Router } from 'express';
import type { DbClient } from '../db/database';
import {
  createAuthMiddleware,
  generateId,
  generateInviteCode,
  isValidEmail,
  requireRole,
  type AuthenticatedRequest,
} from '../auth/security';

export function createSchoolRouter(db: DbClient): Router {
  const router = Router();
  const requireAuth = createAuthMiddleware(db);

  // Get schools managed by admin OR schools user belongs to
  router.get('/', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    if (user.role === 'admin') {
      const schools = db.queryAll(
        `SELECT sc.*,
                (SELECT COUNT(*) FROM school_members m WHERE m.school_id = sc.id AND m.member_role = 'teacher') AS teacher_count,
                (SELECT COUNT(*) FROM school_members m WHERE m.school_id = sc.id AND m.member_role = 'student') AS student_count,
                (SELECT COUNT(*) FROM classes c WHERE c.school_id = sc.id) AS class_count
         FROM schools sc
         WHERE sc.admin_id = ?
         ORDER BY sc.created_at DESC`,
        [user.id]
      );
      res.json({ schools });
      return;
    }

    const schools = db.queryAll(
      `SELECT sc.id, sc.name, sc.code, sc.city, sc.education_level, sc.description,
              m.member_role, m.department, m.joined_at, u.full_name AS admin_name
       FROM school_members m
       JOIN schools sc ON sc.id = m.school_id
       JOIN users u ON u.id = sc.admin_id
       WHERE m.user_id = ?
       ORDER BY m.joined_at DESC`,
      [user.id]
    );
    res.json({ schools });
  });

  // Admin creates a school
  router.post('/', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res) => {
    const name = String(req.body?.name || '').trim();
    const city = String(req.body?.city || '').trim();
    const educationLevel = String(req.body?.educationLevel || '').trim();
    const description = String(req.body?.description || '').trim();

    if (name.length < 2) {
      res.status(400).json({ error: 'نام مدرسه باید حداقل ۲ کاراکتر باشد.' });
      return;
    }

    const id = generateId('sch');
    let code = generateInviteCode('SCH');
    while (db.queryOne('SELECT id FROM schools WHERE code = ?', [code])) {
      code = generateInviteCode('SCH');
    }

    db.execute(
      `INSERT INTO schools (id, name, code, city, education_level, description, admin_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, name, code, city, educationLevel, description, req.user!.id]
    );

    const school = db.queryOne('SELECT * FROM schools WHERE id = ?', [id]);
    res.status(201).json({ school });
  });

  // Admin updates school profile details
  router.patch('/:schoolId', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res) => {
    const schoolId = String(req.params.schoolId);
    const existing = db.queryOne<{ id: string; name: string; city: string; education_level: string; description: string }>(
      'SELECT id, name, city, education_level, description FROM schools WHERE id = ? AND admin_id = ?',
      [schoolId, req.user!.id]
    );
    if (!existing) {
      res.status(404).json({ error: 'مدرسه یافت نشد یا متعلق به شما نیست.' });
      return;
    }

    const name = req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
    const city = req.body?.city !== undefined ? String(req.body.city).trim() : existing.city;
    const educationLevel =
      req.body?.educationLevel !== undefined ? String(req.body.educationLevel).trim() : existing.education_level;
    const description =
      req.body?.description !== undefined ? String(req.body.description).trim() : existing.description;

    if (name.length < 2) {
      res.status(400).json({ error: 'نام مدرسه باید حداقل ۲ کاراکتر باشد.' });
      return;
    }

    db.execute(
      `UPDATE schools SET name = ?, city = ?, education_level = ?, description = ? WHERE id = ? AND admin_id = ?`,
      [name, city, educationLevel, description, schoolId, req.user!.id]
    );

    const updated = db.queryOne('SELECT * FROM schools WHERE id = ?', [schoolId]);
    res.json({ school: updated });
  });

  // Teacher or Student joins a school using its school code
  router.post('/join', requireAuth, requireRole('teacher', 'student'), (req: AuthenticatedRequest, res) => {
    const code = String(req.body?.code || '').trim().toUpperCase();
    if (!code) {
      res.status(400).json({ error: 'کد اختصاصی مدرسه را وارد کنید.' });
      return;
    }

    const school = db.queryOne<{ id: string; name: string }>(
      'SELECT id, name FROM schools WHERE UPPER(code) = ?',
      [code]
    );
    if (!school) {
      res.status(404).json({ error: 'مدرسه‌ای با این کد یافت نشد.' });
      return;
    }

    const existing = db.queryOne(
      'SELECT id FROM school_members WHERE school_id = ? AND user_id = ?',
      [school.id, req.user!.id]
    );
    if (existing) {
      res.status(409).json({ error: 'شما هم‌اکنون عضو این مدرسه هستید.' });
      return;
    }

    db.execute(
      'INSERT INTO school_members (id, school_id, user_id, member_role) VALUES (?, ?, ?, ?)',
      [generateId('sm'), school.id, req.user!.id, req.user!.role]
    );

    res.status(201).json({ joined: true, school });
  });

  // Admin gets full school overview, members, classes, announcements, and real reports
  router.get('/:schoolId/overview', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res) => {
    const schoolId = String(req.params.schoolId);
    const school = db.queryOne('SELECT * FROM schools WHERE id = ? AND admin_id = ?', [
      schoolId,
      req.user!.id,
    ]);
    if (!school) {
      res.status(404).json({ error: 'مدرسه یافت نشد یا متعلق به شما نیست.' });
      return;
    }

    const members = db.queryAll(
      `SELECT m.id, m.member_role, m.department, m.joined_at,
              u.id AS user_id, u.full_name, u.email, u.grade_level
       FROM school_members m
       JOIN users u ON u.id = m.user_id
       WHERE m.school_id = ?
       ORDER BY m.member_role ASC, m.joined_at DESC`,
      [schoolId]
    );

    const classes = db.queryAll(
      `SELECT c.*, u.full_name AS teacher_name,
              (SELECT COUNT(*) FROM class_enrollments ce WHERE ce.class_id = c.id) AS student_count,
              (SELECT COUNT(*) FROM exams e WHERE e.class_id = c.id) AS exam_count,
              (SELECT COUNT(*) FROM assignments a WHERE a.class_id = c.id) AS assignment_count,
              (SELECT COUNT(*) FROM exam_submissions s JOIN exams e ON e.id = s.exam_id WHERE e.class_id = c.id) AS submission_count,
              (SELECT AVG(CASE WHEN s.total_points > 0 THEN ((s.auto_score + s.manual_score) * 100.0 / s.total_points) ELSE NULL END)
               FROM exam_submissions s
               JOIN exams e ON e.id = s.exam_id
               WHERE e.class_id = c.id) AS avg_percentage
       FROM classes c
       JOIN users u ON u.id = c.teacher_id
       WHERE c.school_id = ?
       ORDER BY c.created_at DESC`,
      [schoolId]
    );

    const announcements = db.queryAll(
      `SELECT an.*, u.full_name AS author_name
       FROM announcements an
       JOIN users u ON u.id = an.author_id
       WHERE an.school_id = ?
       ORDER BY an.created_at DESC`,
      [schoolId]
    );

    const reports = db.queryOne<{
      total_exams: number;
      total_submissions: number;
      avg_exam_percentage: number | null;
      total_assignments: number;
    }>(
      `SELECT
        (SELECT COUNT(*) FROM exams e JOIN classes c ON c.id = e.class_id WHERE c.school_id = ?) AS total_exams,
        (SELECT COUNT(*) FROM exam_submissions s
         JOIN exams e ON e.id = s.exam_id
         JOIN classes c ON c.id = e.class_id
         WHERE c.school_id = ?) AS total_submissions,
        (SELECT AVG(CASE WHEN s.total_points > 0 THEN ((s.auto_score + s.manual_score) * 100.0 / s.total_points) ELSE NULL END)
         FROM exam_submissions s
         JOIN exams e ON e.id = s.exam_id
         JOIN classes c ON c.id = e.class_id
         WHERE c.school_id = ?) AS avg_exam_percentage,
        (SELECT COUNT(*) FROM assignments a JOIN classes c ON c.id = a.class_id WHERE c.school_id = ?) AS total_assignments`,
      [schoolId, schoolId, schoolId, schoolId]
    );

    res.json({ school, members, classes, announcements, reports });
  });

  // Admin adds an existing registered teacher or student to their school by email
  router.post('/:schoolId/members', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res) => {
    const schoolId = String(req.params.schoolId);
    const email = String(req.body?.email || '').trim().toLowerCase();
    const department = String(req.body?.department || '').trim();

    const school = db.queryOne('SELECT id FROM schools WHERE id = ? AND admin_id = ?', [
      schoolId,
      req.user!.id,
    ]);
    if (!school) {
      res.status(403).json({ error: 'مدرسه متعلق به شما نیست.' });
      return;
    }

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'ایمیل معتبر وارد کنید.' });
      return;
    }

    const targetUser = db.queryOne<{ id: string; role: string; full_name: string }>(
      'SELECT id, role, full_name FROM users WHERE email = ?',
      [email]
    );
    if (!targetUser) {
      res.status(404).json({ error: 'کاربری با این ایمیل در سامانه ثبت‌نام نکرده است.' });
      return;
    }
    if (targetUser.role !== 'teacher' && targetUser.role !== 'student') {
      res.status(400).json({ error: 'تنها کاربران با نقش معلم یا دانش‌آموز می‌توانند به مدرسه افزوده شوند.' });
      return;
    }

    const existing = db.queryOne(
      'SELECT id FROM school_members WHERE school_id = ? AND user_id = ?',
      [schoolId, targetUser.id]
    );
    if (existing) {
      res.status(409).json({ error: 'این کاربر هم‌اکنون عضو مدرسه است.' });
      return;
    }

    db.execute(
      'INSERT INTO school_members (id, school_id, user_id, member_role, department) VALUES (?, ?, ?, ?, ?)',
      [generateId('sm'), schoolId, targetUser.id, targetUser.role, department]
    );

    res.status(201).json({ added: true, memberName: targetUser.full_name, role: targetUser.role });
  });

  // Admin removes a member from school
  router.delete('/:schoolId/members/:memberId', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res) => {
    const schoolId = String(req.params.schoolId);
    const memberId = String(req.params.memberId);

    const school = db.queryOne('SELECT id FROM schools WHERE id = ? AND admin_id = ?', [
      schoolId,
      req.user!.id,
    ]);
    if (!school) {
      res.status(403).json({ error: 'دسترسی غیرمجاز.' });
      return;
    }

    db.execute('DELETE FROM school_members WHERE id = ? AND school_id = ?', [memberId, schoolId]);
    res.json({ removed: true });
  });

  // Admin publishes a school-wide announcement
  router.post('/:schoolId/announcements', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res) => {
    const schoolId = String(req.params.schoolId);
    const title = String(req.body?.title || '').trim();
    const body = String(req.body?.body || '').trim();
    const targetRole = String(req.body?.targetRole || 'all');

    const school = db.queryOne('SELECT id FROM schools WHERE id = ? AND admin_id = ?', [
      schoolId,
      req.user!.id,
    ]);
    if (!school) {
      res.status(403).json({ error: 'مدرسه متعلق به شما نیست.' });
      return;
    }

    if (!title || !body) {
      res.status(400).json({ error: 'عنوان و متن اطلاعیه الزامی است.' });
      return;
    }

    const safeTarget = ['all', 'teacher', 'student'].includes(targetRole) ? targetRole : 'all';
    const id = generateId('ann');
    db.execute(
      `INSERT INTO announcements (id, school_id, author_id, title, body, target_role)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, schoolId, req.user!.id, title, body, safeTarget]
    );

    res.status(201).json({ announcement: db.queryOne('SELECT * FROM announcements WHERE id = ?', [id]) });
  });

  // Admin deletes an announcement from their school
  router.delete('/:schoolId/announcements/:announcementId', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res) => {
    const schoolId = String(req.params.schoolId);
    const announcementId = String(req.params.announcementId);

    const school = db.queryOne('SELECT id FROM schools WHERE id = ? AND admin_id = ?', [
      schoolId,
      req.user!.id,
    ]);
    if (!school) {
      res.status(403).json({ error: 'دسترسی غیرمجاز.' });
      return;
    }

    const result = db.execute('DELETE FROM announcements WHERE id = ? AND school_id = ?', [
      announcementId,
      schoolId,
    ]);
    if (result.changes === 0) {
      res.status(404).json({ error: 'اطلاعیه یافت نشد.' });
      return;
    }
    res.json({ deleted: true });
  });

  return router;
}
