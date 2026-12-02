import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import type { DbClient } from '../db/database';
import {
  createAuthMiddleware,
  generateId,
  generateInviteCode,
  requireRole,
  type AuthenticatedRequest,
} from '../auth/security';
import { parseSafeVideoUrl } from '../utils/videoEmbed';

const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB strict cap

const ALLOWED_MIME_EXT: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'text/plain': '.txt',
};

function getUploadsDir(): string {
  const dir = path.resolve(process.cwd(), 'data', 'uploads');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function sanitizeDisplayFileName(raw: string, fallbackExt: string): string {
  const base = path.basename(String(raw || '').replace(/[\r\n\0/\\]+/g, ' ')).trim();
  const clean = base.replace(/[^\u0600-\u06FFa-zA-Z0-9._ -]/g, '').slice(0, 80);
  if (!clean) return `homework${fallbackExt}`;
  return clean;
}

export function createClassesRouter(db: DbClient): Router {
  const router = Router();
  const requireAuth = createAuthMiddleware(db);

  // List classes relevant to current user (owned for teacher, enrolled for student)
  router.get('/', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;

    if (user.role === 'teacher') {
      const classes = db.queryAll(
        `SELECT c.*,
                s.name AS school_name,
                (SELECT COUNT(*) FROM class_enrollments ce WHERE ce.class_id = c.id) AS student_count,
                (SELECT COUNT(*) FROM exams e WHERE e.class_id = c.id) AS exam_count,
                (SELECT COUNT(*) FROM assignments a WHERE a.class_id = c.id) AS assignment_count
         FROM classes c
         LEFT JOIN schools s ON s.id = c.school_id
         WHERE c.teacher_id = ?
         ORDER BY c.created_at DESC`,
        [user.id]
      );
      res.json({ classes });
      return;
    }

    if (user.role === 'student') {
      const classes = db.queryAll(
        `SELECT c.id, c.title, c.subject, c.grade_level, c.description, c.invite_code, c.created_at,
                u.full_name AS teacher_name,
                u.email AS teacher_email,
                s.name AS school_name,
                ce.joined_at,
                (SELECT COUNT(*) FROM exams e WHERE e.class_id = c.id AND e.is_published = 1) AS exam_count,
                (SELECT COUNT(*) FROM assignments a WHERE a.class_id = c.id) AS assignment_count
         FROM class_enrollments ce
         JOIN classes c ON c.id = ce.class_id
         JOIN users u ON u.id = c.teacher_id
         LEFT JOIN schools s ON s.id = c.school_id
         WHERE ce.student_id = ?
         ORDER BY ce.joined_at DESC`,
        [user.id]
      );
      res.json({ classes });
      return;
    }

    // Admin sees classes linked to their managed schools
    const classes = db.queryAll(
      `SELECT c.*, u.full_name AS teacher_name, s.name AS school_name,
              (SELECT COUNT(*) FROM class_enrollments ce WHERE ce.class_id = c.id) AS student_count
       FROM classes c
       JOIN schools s ON s.id = c.school_id
       JOIN users u ON u.id = c.teacher_id
       WHERE s.admin_id = ?
       ORDER BY c.created_at DESC`,
      [user.id]
    );
    res.json({ classes });
  });

  // Teacher creates unlimited classes
  router.post('/', requireAuth, requireRole('teacher'), (req: AuthenticatedRequest, res) => {
    const title = String(req.body?.title || '').trim();
    const subject = String(req.body?.subject || 'ریاضیات').trim();
    const gradeLevel = String(req.body?.gradeLevel || '').trim();
    const description = String(req.body?.description || '').trim();
    const requestedSchoolId = req.body?.schoolId ? String(req.body.schoolId).trim() : null;

    if (title.length < 2) {
      res.status(400).json({ error: 'عنوان کلاس باید حداقل ۲ کاراکتر باشد.' });
      return;
    }

    let validSchoolId: string | null = null;
    if (requestedSchoolId) {
      const membership = db.queryOne(
        `SELECT id FROM school_members WHERE school_id = ? AND user_id = ? AND member_role = 'teacher'`,
        [requestedSchoolId, req.user!.id]
      );
      if (!membership) {
        res.status(403).json({ error: 'شما عضو کادر آموزشی این مدرسه نیستید.' });
        return;
      }
      validSchoolId = requestedSchoolId;
    }

    const id = generateId('cls');
    let inviteCode = generateInviteCode('CLS');
    while (db.queryOne('SELECT id FROM classes WHERE invite_code = ?', [inviteCode])) {
      inviteCode = generateInviteCode('CLS');
    }

    db.execute(
      `INSERT INTO classes (id, teacher_id, school_id, title, subject, grade_level, description, invite_code)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, req.user!.id, validSchoolId, title, subject, gradeLevel, description, inviteCode]
    );

    const created = db.queryOne('SELECT * FROM classes WHERE id = ?', [id]);
    res.status(201).json({ class: created });
  });

  // Student joins a class by invite code
  router.post('/join', requireAuth, requireRole('student'), (req: AuthenticatedRequest, res) => {
    const inviteCode = String(req.body?.inviteCode || '').trim().toUpperCase();
    if (!inviteCode) {
      res.status(400).json({ error: 'لطفاً کد دعوت کلاس را وارد کنید.' });
      return;
    }

    const targetClass = db.queryOne<{ id: string; title: string }>(
      'SELECT id, title FROM classes WHERE UPPER(invite_code) = ?',
      [inviteCode]
    );
    if (!targetClass) {
      res.status(404).json({ error: 'کلاسی با این کد دعوت یافت نشد.' });
      return;
    }

    const existing = db.queryOne(
      'SELECT id FROM class_enrollments WHERE class_id = ? AND student_id = ?',
      [targetClass.id, req.user!.id]
    );
    if (existing) {
      res.status(409).json({ error: 'شما هم‌اکنون عضو این کلاس هستید.' });
      return;
    }

    db.execute('INSERT INTO class_enrollments (id, class_id, student_id) VALUES (?, ?, ?)', [
      generateId('enr'),
      targetClass.id,
      req.user!.id,
    ]);

    res.status(201).json({ joined: true, classId: targetClass.id, title: targetClass.title });
  });

  // Class detail: members, assignments, announcements, messages, videos, and class exams
  router.get('/:classId', requireAuth, (req: AuthenticatedRequest, res) => {
    const classId = String(req.params.classId);
    const user = req.user!;

    const cls = db.queryOne<{ id: string; teacher_id: string; school_id: string | null }>(
      `SELECT c.*, u.full_name AS teacher_name, s.name AS school_name
       FROM classes c
       JOIN users u ON u.id = c.teacher_id
       LEFT JOIN schools s ON s.id = c.school_id
       WHERE c.id = ?`,
      [classId]
    );
    if (!cls) {
      res.status(404).json({ error: 'کلاس مورد نظر یافت نشد.' });
      return;
    }

    const isOwner = cls.teacher_id === user.id;
    const isEnrolled = Boolean(
      db.queryOne('SELECT id FROM class_enrollments WHERE class_id = ? AND student_id = ?', [
        classId,
        user.id,
      ])
    );
    const isSchoolAdmin =
      user.role === 'admin' &&
      cls.school_id &&
      Boolean(
        db.queryOne('SELECT id FROM schools WHERE id = ? AND admin_id = ?', [cls.school_id, user.id])
      );

    if (!isOwner && !isEnrolled && !isSchoolAdmin) {
      res.status(403).json({ error: 'شما مجاز به مشاهده اطلاعات این کلاس نیستید.' });
      return;
    }

    const members =
      isOwner || isSchoolAdmin
        ? db.queryAll(
            `SELECT u.id, u.full_name, u.email, u.grade_level, ce.joined_at
             FROM class_enrollments ce
             JOIN users u ON u.id = ce.student_id
             WHERE ce.class_id = ?
             ORDER BY ce.joined_at DESC`,
            [classId]
          )
        : [];

    const assignments = db.queryAll(
      `SELECT a.*,
              (SELECT COUNT(*) FROM assignment_submissions s WHERE s.assignment_id = a.id) AS submission_count
       FROM assignments a
       WHERE a.class_id = ?
       ORDER BY a.created_at DESC`,
      [classId]
    );

    const mySubmissions =
      user.role === 'student'
        ? db.queryAll(
            `SELECT s.id, s.assignment_id, s.student_id, s.content, s.grade, s.feedback,
                    s.submitted_at, s.graded_at, s.attachment_name, s.attachment_mime
             FROM assignment_submissions s
             JOIN assignments a ON a.id = s.assignment_id
             WHERE a.class_id = ? AND s.student_id = ?`,
            [classId, user.id]
          )
        : [];

    const announcements = db.queryAll(
      `SELECT an.*, u.full_name AS author_name
       FROM announcements an
       JOIN users u ON u.id = an.author_id
       WHERE an.class_id = ?
       ORDER BY an.created_at DESC`,
      [classId]
    );

    const messages = db.queryAll(
      `SELECT m.id, m.class_id, m.author_id, m.body, m.created_at,
              u.full_name AS author_name, u.role AS author_role
       FROM class_messages m
       JOIN users u ON u.id = m.author_id
       WHERE m.class_id = ?
       ORDER BY m.created_at ASC
       LIMIT 100`,
      [classId]
    );

    const videos = db.queryAll(
      `SELECT v.id, v.class_id, v.teacher_id, v.title, v.description, v.platform, v.video_url, v.embed_url, v.created_at,
              u.full_name AS teacher_name
       FROM class_videos v
       JOIN users u ON u.id = v.teacher_id
       WHERE v.class_id = ?
       ORDER BY v.created_at DESC`,
      [classId]
    );

    const classExams =
      user.role === 'student'
        ? db.queryAll(
            `SELECT e.*,
                    (SELECT COUNT(*) FROM exam_questions q WHERE q.exam_id = e.id) AS question_count,
                    (SELECT COALESCE(SUM(q.points), 0) FROM exam_questions q WHERE q.exam_id = e.id) AS total_points,
                    sub.id AS submission_id,
                    sub.status AS submission_status,
                    sub.auto_score,
                    sub.manual_score,
                    sub.total_points AS submission_total_points
             FROM exams e
             LEFT JOIN exam_submissions sub ON sub.exam_id = e.id AND sub.student_id = ?
             WHERE e.class_id = ? AND e.is_published = 1
             ORDER BY e.created_at DESC`,
            [user.id, classId]
          )
        : db.queryAll(
            `SELECT e.*,
                    (SELECT COUNT(*) FROM exam_questions q WHERE q.exam_id = e.id) AS question_count,
                    (SELECT COALESCE(SUM(q.points), 0) FROM exam_questions q WHERE q.exam_id = e.id) AS total_points,
                    (SELECT COUNT(*) FROM exam_submissions s WHERE s.exam_id = e.id) AS submission_count
             FROM exams e
             WHERE e.class_id = ?
             ORDER BY e.created_at DESC`,
            [classId]
          );

    res.json({
      class: cls,
      members,
      assignments,
      mySubmissions,
      announcements,
      messages,
      videos,
      classExams,
    });
  });

  // Teacher deletes a class
  router.delete('/:classId', requireAuth, requireRole('teacher'), (req: AuthenticatedRequest, res) => {
    const classId = String(req.params.classId);
    const result = db.execute('DELETE FROM classes WHERE id = ? AND teacher_id = ?', [
      classId,
      req.user!.id,
    ]);
    if (result.changes === 0) {
      res.status(404).json({ error: 'کلاس یافت نشد یا متعلق به شما نیست.' });
      return;
    }
    res.json({ deleted: true });
  });

  // Teacher removes a student OR Student leaves a class
  router.delete('/:classId/members/:studentId', requireAuth, (req: AuthenticatedRequest, res) => {
    const classId = String(req.params.classId);
    const studentId = String(req.params.studentId);
    const user = req.user!;

    const cls = db.queryOne<{ teacher_id: string }>('SELECT teacher_id FROM classes WHERE id = ?', [
      classId,
    ]);
    if (!cls) {
      res.status(404).json({ error: 'کلاس یافت نشد.' });
      return;
    }

    const canRemove =
      (user.role === 'teacher' && cls.teacher_id === user.id) ||
      (user.role === 'student' && user.id === studentId);

    if (!canRemove) {
      res.status(403).json({ error: 'شما مجوز حذف این عضویت را ندارید.' });
      return;
    }

    db.execute('DELETE FROM class_enrollments WHERE class_id = ? AND student_id = ?', [
      classId,
      studentId,
    ]);
    res.json({ removed: true });
  });

  // Class Message Feed (teacher owner or enrolled student)
  router.post('/:classId/messages', requireAuth, (req: AuthenticatedRequest, res) => {
    const classId = String(req.params.classId);
    const body = String(req.body?.body || '').trim();
    const user = req.user!;

    if (!body || body.length > 1500) {
      res.status(400).json({ error: 'متن پیام باید بین ۱ تا ۱۵۰۰ کاراکتر باشد.' });
      return;
    }

    const cls = db.queryOne<{ teacher_id: string }>('SELECT teacher_id FROM classes WHERE id = ?', [classId]);
    if (!cls) {
      res.status(404).json({ error: 'کلاس یافت نشد.' });
      return;
    }

    const isOwner = cls.teacher_id === user.id;
    const isEnrolled = Boolean(
      db.queryOne('SELECT id FROM class_enrollments WHERE class_id = ? AND student_id = ?', [
        classId,
        user.id,
      ])
    );
    if (!isOwner && !isEnrolled) {
      res.status(403).json({ error: 'فقط دبیر یا دانش‌آموزان این کلاس می‌توانند پیام ارسال کنند.' });
      return;
    }

    const id = generateId('cmsg');
    db.execute('INSERT INTO class_messages (id, class_id, author_id, body) VALUES (?, ?, ?, ?)', [
      id,
      classId,
      user.id,
      body,
    ]);

    const message = db.queryOne(
      `SELECT m.id, m.class_id, m.author_id, m.body, m.created_at,
              u.full_name AS author_name, u.role AS author_role
       FROM class_messages m
       JOIN users u ON u.id = m.author_id
       WHERE m.id = ?`,
      [id]
    );
    res.status(201).json({ message });
  });

  // Teacher adds validated Aparat or YouTube educational video to class
  router.post('/:classId/videos', requireAuth, requireRole('teacher'), (req: AuthenticatedRequest, res) => {
    const classId = String(req.params.classId);
    const title = String(req.body?.title || '').trim();
    const description = String(req.body?.description || '').trim();
    const rawUrl = String(req.body?.videoUrl || '').trim();

    if (title.length < 2) {
      res.status(400).json({ error: 'عنوان ویدیو آموزشی الزامی است.' });
      return;
    }

    const cls = db.queryOne('SELECT id FROM classes WHERE id = ? AND teacher_id = ?', [
      classId,
      req.user!.id,
    ]);
    if (!cls) {
      res.status(403).json({ error: 'کلاس متعلق به شما نیست.' });
      return;
    }

    const parsed = parseSafeVideoUrl(rawUrl);
    if (!parsed) {
      res.status(400).json({
        error:
          'لینک ویدیو معتبر نیست. تنها لینک‌های مستقیم آپارات (aparat.com/v/...) یا یوتیوب (youtube.com / youtu.be) پذیرفته می‌شوند.',
      });
      return;
    }

    const id = generateId('vid');
    db.execute(
      `INSERT INTO class_videos (id, class_id, teacher_id, title, description, platform, video_url, embed_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, classId, req.user!.id, title, description, parsed.platform, parsed.videoUrl, parsed.embedUrl]
    );

    const video = db.queryOne('SELECT * FROM class_videos WHERE id = ?', [id]);
    res.status(201).json({ video });
  });

  // Teacher deletes a class video
  router.delete('/:classId/videos/:videoId', requireAuth, requireRole('teacher'), (req: AuthenticatedRequest, res) => {
    const classId = String(req.params.classId);
    const videoId = String(req.params.videoId);
    const result = db.execute(
      'DELETE FROM class_videos WHERE id = ? AND class_id = ? AND teacher_id = ?',
      [videoId, classId, req.user!.id]
    );
    if (result.changes === 0) {
      res.status(404).json({ error: 'ویدیو یافت نشد یا متعلق به شما نیست.' });
      return;
    }
    res.json({ deleted: true });
  });

  // Teacher creates assignment in class
  router.post('/:classId/assignments', requireAuth, requireRole('teacher'), (req: AuthenticatedRequest, res) => {
    const classId = String(req.params.classId);
    const cls = db.queryOne('SELECT id FROM classes WHERE id = ? AND teacher_id = ?', [
      classId,
      req.user!.id,
    ]);
    if (!cls) {
      res.status(403).json({ error: 'کلاس متعلق به شما نیست.' });
      return;
    }

    const title = String(req.body?.title || '').trim();
    const instructions = String(req.body?.instructions || '').trim();
    const dueDate = String(req.body?.dueDate || '').trim();
    const maxPoints = Number(req.body?.maxPoints) > 0 ? Number(req.body.maxPoints) : 20;

    if (title.length < 2) {
      res.status(400).json({ error: 'عنوان تکلیف الزامی است.' });
      return;
    }

    const id = generateId('asg');
    db.execute(
      `INSERT INTO assignments (id, class_id, teacher_id, title, instructions, due_date, max_points)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, classId, req.user!.id, title, instructions, dueDate, maxPoints]
    );
    const assignment = db.queryOne('SELECT * FROM assignments WHERE id = ?', [id]);
    res.status(201).json({ assignment });
  });

  // Student submits assignment (text and/or validated file attachment <= 5MB)
  router.post('/assignments/:assignmentId/submit', requireAuth, requireRole('student'), (req: AuthenticatedRequest, res) => {
    const assignmentId = String(req.params.assignmentId);
    const content = String(req.body?.content || '').trim();
    const attachment = req.body?.attachment as
      | { fileName?: string; mimeType?: string; base64Data?: string }
      | undefined;

    if (!content && !attachment?.base64Data) {
      res.status(400).json({ error: 'لطفاً متن پاسخ یا فایل تکلیف را ارسال کنید.' });
      return;
    }

    const assignment = db.queryOne<{ class_id: string }>('SELECT class_id FROM assignments WHERE id = ?', [
      assignmentId,
    ]);
    if (!assignment) {
      res.status(404).json({ error: 'تکلیف یافت نشد.' });
      return;
    }

    const enrolled = db.queryOne(
      'SELECT id FROM class_enrollments WHERE class_id = ? AND student_id = ?',
      [assignment.class_id, req.user!.id]
    );
    if (!enrolled) {
      res.status(403).json({ error: 'شما عضو کلاس مربوط به این تکلیف نیستید.' });
      return;
    }

    let attachmentName = '';
    let attachmentPath = '';
    let attachmentMime = '';

    if (attachment && attachment.base64Data) {
      const mime = String(attachment.mimeType || '').toLowerCase().trim();
      const ext = ALLOWED_MIME_EXT[mime];
      if (!ext) {
        res.status(400).json({
          error: 'فرمت فایل مجاز نیست. تنها فایل‌های PDF، PNG، JPG، WEBP و TXT قابل بارگذاری هستند.',
        });
        return;
      }

      const rawB64 = String(attachment.base64Data).replace(/^data:[^;]+;base64,/, '');
      const buf = Buffer.from(rawB64, 'base64');
      if (buf.length === 0 || buf.length > MAX_ATTACHMENT_BYTES) {
        res.status(400).json({ error: 'حجم فایل تکلیف باید کمتر از ۵ مگابایت باشد.' });
        return;
      }

      const uploadsDir = getUploadsDir();
      const storedFileName = `${generateId('att')}${ext}`;
      const targetPath = path.resolve(uploadsDir, storedFileName);
      if (!targetPath.startsWith(uploadsDir + path.sep)) {
        res.status(400).json({ error: 'مسیر ذخیره فایل نامعتبر است.' });
        return;
      }

      fs.writeFileSync(targetPath, buf);
      attachmentName = sanitizeDisplayFileName(attachment.fileName || storedFileName, ext);
      attachmentPath = storedFileName;
      attachmentMime = mime;
    }

    const existing = db.queryOne<{ id: string; attachment_path: string }>(
      'SELECT id, attachment_path FROM assignment_submissions WHERE assignment_id = ? AND student_id = ?',
      [assignmentId, req.user!.id]
    );
    if (existing) {
      const finalName = attachmentName || '';
      const finalPath = attachmentPath || existing.attachment_path || '';
      const finalMime = attachmentMime || '';
      db.execute(
        `UPDATE assignment_submissions
         SET content = ?,
             attachment_name = CASE WHEN ? != '' THEN ? ELSE attachment_name END,
             attachment_path = CASE WHEN ? != '' THEN ? ELSE attachment_path END,
             attachment_mime = CASE WHEN ? != '' THEN ? ELSE attachment_mime END,
             submitted_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [content || 'ارسال فایل پیوست', finalName, finalName, attachmentPath, finalPath, finalMime, finalMime, existing.id]
      );
      res.json({ updated: true, id: existing.id, attachmentName: finalName });
      return;
    }

    const id = generateId('asub');
    db.execute(
      `INSERT INTO assignment_submissions
       (id, assignment_id, student_id, content, attachment_name, attachment_path, attachment_mime)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, assignmentId, req.user!.id, content || 'ارسال فایل پیوست', attachmentName, attachmentPath, attachmentMime]
    );
    res.status(201).json({ submitted: true, id, attachmentName });
  });

  // Authenticated download of student assignment attachment (strictly student owner or class teacher)
  router.get('/assignment-submissions/:submissionId/attachment', requireAuth, (req: AuthenticatedRequest, res) => {
    const submissionId = String(req.params.submissionId);
    const user = req.user!;

    const row = db.queryOne<{
      student_id: string;
      teacher_id: string;
      attachment_name: string;
      attachment_path: string;
      attachment_mime: string;
    }>(
      `SELECT s.student_id, a.teacher_id, s.attachment_name, s.attachment_path, s.attachment_mime
       FROM assignment_submissions s
       JOIN assignments a ON a.id = s.assignment_id
       WHERE s.id = ?`,
      [submissionId]
    );

    if (!row || !row.attachment_path) {
      res.status(404).json({ error: 'فایل پیوست برای این تکلیف یافت نشد.' });
      return;
    }

    if (user.id !== row.student_id && user.id !== row.teacher_id) {
      res.status(403).json({ error: 'شما مجاز به دریافت این فایل نیستید.' });
      return;
    }

    const uploadsDir = getUploadsDir();
    const resolved = path.resolve(uploadsDir, path.basename(row.attachment_path));
    if (!resolved.startsWith(uploadsDir + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'فایل روی سرور یافت نشد.' });
      return;
    }

    const safeMime = ALLOWED_MIME_EXT[row.attachment_mime] ? row.attachment_mime : 'application/octet-stream';
    res.setHeader('Content-Type', safeMime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent(row.attachment_name || 'attachment')}`
    );
    res.sendFile(resolved);
  });

  // Teacher lists submissions for an assignment
  router.get('/assignments/:assignmentId/submissions', requireAuth, requireRole('teacher'), (req: AuthenticatedRequest, res) => {
    const assignmentId = String(req.params.assignmentId);
    const assignment = db.queryOne('SELECT * FROM assignments WHERE id = ? AND teacher_id = ?', [
      assignmentId,
      req.user!.id,
    ]);
    if (!assignment) {
      res.status(403).json({ error: 'دسترسی به این تکلیف مجاز نیست.' });
      return;
    }

    const submissions = db.queryAll(
      `SELECT s.id, s.assignment_id, s.student_id, s.content, s.grade, s.feedback,
              s.submitted_at, s.graded_at, s.attachment_name, s.attachment_mime,
              u.full_name AS student_name, u.email AS student_email
       FROM assignment_submissions s
       JOIN users u ON u.id = s.student_id
       WHERE s.assignment_id = ?
       ORDER BY s.submitted_at DESC`,
      [assignmentId]
    );
    res.json({ assignment, submissions });
  });

  // Teacher grades an assignment submission
  router.patch('/assignment-submissions/:submissionId/grade', requireAuth, requireRole('teacher'), (req: AuthenticatedRequest, res) => {
    const submissionId = String(req.params.submissionId);
    const grade = Number(req.body?.grade);
    const feedback = String(req.body?.feedback || '').trim();

    if (!Number.isFinite(grade) || grade < 0) {
      res.status(400).json({ error: 'نمره واردشده معتبر نیست.' });
      return;
    }

    const row = db.queryOne<{ teacher_id: string; max_points: number }>(
      `SELECT a.teacher_id, a.max_points
       FROM assignment_submissions s
       JOIN assignments a ON a.id = s.assignment_id
       WHERE s.id = ?`,
      [submissionId]
    );

    if (!row || row.teacher_id !== req.user!.id) {
      res.status(403).json({ error: 'شما مجاز به تصحیح این تکلیف نیستید.' });
      return;
    }

    const clamped = Math.min(grade, row.max_points);
    db.execute(
      `UPDATE assignment_submissions
       SET grade = ?, feedback = ?, graded_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [clamped, feedback, submissionId]
    );

    res.json({ graded: true, grade: clamped });
  });

  // Teacher posts announcement to a class
  router.post('/:classId/announcements', requireAuth, requireRole('teacher'), (req: AuthenticatedRequest, res) => {
    const classId = String(req.params.classId);
    const title = String(req.body?.title || '').trim();
    const body = String(req.body?.body || '').trim();

    if (!title || !body) {
      res.status(400).json({ error: 'عنوان و متن اطلاعیه الزامی است.' });
      return;
    }

    const cls = db.queryOne('SELECT id FROM classes WHERE id = ? AND teacher_id = ?', [
      classId,
      req.user!.id,
    ]);
    if (!cls) {
      res.status(403).json({ error: 'کلاس متعلق به شما نیست.' });
      return;
    }

    const id = generateId('ann');
    db.execute(
      `INSERT INTO announcements (id, class_id, author_id, title, body, target_role)
       VALUES (?, ?, ?, ?, ?, 'student')`,
      [id, classId, req.user!.id, title, body]
    );
    res.status(201).json({ announcement: db.queryOne('SELECT * FROM announcements WHERE id = ?', [id]) });
  });

  return router;
}
