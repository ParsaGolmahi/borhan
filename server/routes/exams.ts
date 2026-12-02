import { Router } from 'express';
import type { DbClient } from '../db/database';
import {
  createAuthMiddleware,
  evaluateAnswerMatch,
  generateId,
  requireRole,
  type AuthenticatedRequest,
} from '../auth/security';

export function createExamsRouter(db: DbClient): Router {
  const router = Router();
  const requireAuth = createAuthMiddleware(db);

  // List exams visible to user
  router.get('/', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;

    if (user.role === 'teacher') {
      const exams = db.queryAll(
        `SELECT e.*,
                c.title AS class_title,
                (SELECT COUNT(*) FROM exam_questions q WHERE q.exam_id = e.id) AS question_count,
                (SELECT COALESCE(SUM(q.points), 0) FROM exam_questions q WHERE q.exam_id = e.id) AS total_points,
                (SELECT COUNT(*) FROM exam_submissions s WHERE s.exam_id = e.id) AS submission_count,
                (SELECT COUNT(*) FROM exam_submissions s WHERE s.exam_id = e.id AND s.status = 'submitted') AS pending_grading_count
         FROM exams e
         LEFT JOIN classes c ON c.id = e.class_id
         WHERE e.creator_id = ?
         ORDER BY e.created_at DESC`,
        [user.id]
      );
      res.json({ exams });
      return;
    }

    if (user.role === 'student') {
      const exams = db.queryAll(
        `SELECT e.id, e.title, e.description, e.topic, e.grade_level, e.difficulty, e.show_solutions,
                e.duration_minutes, e.class_id, e.is_public_practice, e.created_at,
                c.title AS class_title,
                u.full_name AS teacher_name,
                (SELECT COUNT(*) FROM exam_questions q WHERE q.exam_id = e.id) AS question_count,
                (SELECT COALESCE(SUM(q.points), 0) FROM exam_questions q WHERE q.exam_id = e.id) AS total_points,
                s.id AS submission_id,
                s.status AS submission_status,
                s.auto_score,
                s.manual_score,
                s.total_points AS submission_total_points,
                s.submitted_at
         FROM exams e
         JOIN users u ON u.id = e.creator_id
         LEFT JOIN classes c ON c.id = e.class_id
         LEFT JOIN exam_submissions s ON s.exam_id = e.id AND s.student_id = ?
         WHERE e.is_published = 1
           AND (
             e.is_public_practice = 1
             OR e.class_id IN (SELECT class_id FROM class_enrollments WHERE student_id = ?)
           )
         ORDER BY e.created_at DESC`,
        [user.id, user.id]
      );
      res.json({ exams });
      return;
    }

    // Admin sees exams in their school's classes
    const exams = db.queryAll(
      `SELECT e.*, c.title AS class_title, u.full_name AS teacher_name,
              (SELECT COUNT(*) FROM exam_submissions s WHERE s.exam_id = e.id) AS submission_count
       FROM exams e
       JOIN classes c ON c.id = e.class_id
       JOIN schools sc ON sc.id = c.school_id
       JOIN users u ON u.id = e.creator_id
       WHERE sc.admin_id = ?
       ORDER BY e.created_at DESC`,
      [user.id]
    );
    res.json({ exams });
  });

  // Teacher creates an exam
  router.post('/', requireAuth, requireRole('teacher'), (req: AuthenticatedRequest, res) => {
    const title = String(req.body?.title || '').trim();
    const description = String(req.body?.description || '').trim();
    const topic = String(req.body?.topic || 'ریاضی متوسطه اول').trim();
    const gradeLevel = String(req.body?.gradeLevel || 'پایه هفتم').trim();
    const difficulty = String(req.body?.difficulty || 'متوسط').trim();
    const showSolutions = req.body?.showSolutions === false ? 0 : 1;
    const durationMinutes = Math.max(5, Math.min(240, Number(req.body?.durationMinutes) || 30));
    const classId = req.body?.classId ? String(req.body.classId).trim() : null;
    const isPublicPractice = req.body?.isPublicPractice ? 1 : 0;

    if (title.length < 2) {
      res.status(400).json({ error: 'عنوان آزمون باید حداقل ۲ کاراکتر باشد.' });
      return;
    }

    if (classId) {
      const cls = db.queryOne('SELECT id FROM classes WHERE id = ? AND teacher_id = ?', [
        classId,
        req.user!.id,
      ]);
      if (!cls) {
        res.status(403).json({ error: 'کلاس انتخاب‌شده متعلق به شما نیست.' });
        return;
      }
    }

    const id = generateId('exm');
    db.execute(
      `INSERT INTO exams (id, creator_id, class_id, title, description, topic, grade_level, difficulty, show_solutions, duration_minutes, is_published, is_public_practice)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
      [id, req.user!.id, classId, title, description, topic, gradeLevel, difficulty, showSolutions, durationMinutes, isPublicPractice]
    );

    const exam = db.queryOne('SELECT * FROM exams WHERE id = ?', [id]);
    res.status(201).json({ exam });
  });

  // Get exam details & questions (strips answer keys for students who haven't submitted)
  router.get('/:examId', requireAuth, (req: AuthenticatedRequest, res) => {
    const examId = String(req.params.examId);
    const user = req.user!;

    const exam = db.queryOne<{
      id: string;
      creator_id: string;
      class_id: string | null;
      is_published: number;
      is_public_practice: number;
    }>(
      `SELECT e.*, c.title AS class_title, u.full_name AS teacher_name
       FROM exams e
       JOIN users u ON u.id = e.creator_id
       LEFT JOIN classes c ON c.id = e.class_id
       WHERE e.id = ?`,
      [examId]
    );
    if (!exam) {
      res.status(404).json({ error: 'آزمون یافت نشد.' });
      return;
    }

    const isOwner = exam.creator_id === user.id;
    let studentSubmission: Record<string, unknown> | undefined;

    if (!isOwner) {
      if (user.role !== 'student' || !exam.is_published) {
        res.status(403).json({ error: 'دسترسی به این آزمون مجاز نیست.' });
        return;
      }
      if (!exam.is_public_practice) {
        const enrolled = db.queryOne(
          'SELECT id FROM class_enrollments WHERE class_id = ? AND student_id = ?',
          [exam.class_id, user.id]
        );
        if (!enrolled) {
          res.status(403).json({ error: 'این آزمون مخصوص اعضای کلاس مربوطه است.' });
          return;
        }
      }
      studentSubmission = db.queryOne(
        'SELECT * FROM exam_submissions WHERE exam_id = ? AND student_id = ?',
        [examId, user.id]
      );
    }

    const rawQuestions = db.queryAll<{
      id: string;
      order_index: number;
      question_type: 'mcq' | 'numeric' | 'descriptive';
      prompt: string;
      options_json: string;
      correct_answer: string;
      points: number;
      solution_explanation: string;
    }>('SELECT * FROM exam_questions WHERE exam_id = ? ORDER BY order_index ASC', [examId]);

    const revealAnswers = isOwner || Boolean(studentSubmission);

    const questions = rawQuestions.map((q) => ({
      id: q.id,
      order_index: q.order_index,
      question_type: q.question_type,
      prompt: q.prompt,
      options: JSON.parse(q.options_json || '[]') as string[],
      points: q.points,
      ...(revealAnswers
        ? { correct_answer: q.correct_answer, solution_explanation: q.solution_explanation }
        : {}),
    }));

    const studentAnswers = studentSubmission
      ? db.queryAll('SELECT * FROM exam_answers WHERE submission_id = ?', [studentSubmission.id])
      : [];

    res.json({ exam, questions, submission: studentSubmission || null, answers: studentAnswers });
  });

  // Teacher adds one or multiple questions to an exam (supports bulk import from Teacher AI Copilot!)
  router.post('/:examId/questions', requireAuth, requireRole('teacher'), (req: AuthenticatedRequest, res) => {
    const examId = String(req.params.examId);
    const exam = db.queryOne('SELECT id FROM exams WHERE id = ? AND creator_id = ?', [
      examId,
      req.user!.id,
    ]);
    if (!exam) {
      res.status(403).json({ error: 'آزمون متعلق به شما نیست.' });
      return;
    }

    const incoming = Array.isArray(req.body?.questions) ? req.body.questions : [req.body];
    if (incoming.length === 0) {
      res.status(400).json({ error: 'حداقل یک سؤال برای ثبت لازم است.' });
      return;
    }

    const maxOrderRow = db.queryOne<{ max_idx: number | null }>(
      'SELECT MAX(order_index) AS max_idx FROM exam_questions WHERE exam_id = ?',
      [examId]
    );
    let nextIdx = (maxOrderRow?.max_idx ?? -1) + 1;

    const insertedIds: string[] = [];
    db.transaction(() => {
      for (const item of incoming) {
        const qType = item?.question_type;
        const prompt = String(item?.prompt || '').trim();
        if (!prompt || (qType !== 'mcq' && qType !== 'numeric' && qType !== 'descriptive')) {
          throw new Error('ساختار یکی از سؤالات نامعتبر است.');
        }
        const options = qType === 'mcq' && Array.isArray(item?.options) ? item.options.map(String) : [];
        const correctAnswer = String(item?.correct_answer || '').trim();
        const points = Number(item?.points) > 0 ? Number(item.points) : 2;
        const explanation = String(item?.solution_explanation || '').trim();

        const qid = generateId('qst');
        db.execute(
          `INSERT INTO exam_questions (id, exam_id, order_index, question_type, prompt, options_json, correct_answer, points, solution_explanation)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [qid, examId, nextIdx++, qType, prompt, JSON.stringify(options), correctAnswer, points, explanation]
        );
        insertedIds.push(qid);
      }
    });

    res.status(201).json({ addedCount: insertedIds.length, questionIds: insertedIds });
  });

  // Teacher deletes a question
  router.delete('/:examId/questions/:questionId', requireAuth, requireRole('teacher'), (req: AuthenticatedRequest, res) => {
    const examId = String(req.params.examId);
    const questionId = String(req.params.questionId);
    const exam = db.queryOne('SELECT id FROM exams WHERE id = ? AND creator_id = ?', [
      examId,
      req.user!.id,
    ]);
    if (!exam) {
      res.status(403).json({ error: 'آزمون متعلق به شما نیست.' });
      return;
    }
    db.execute('DELETE FROM exam_questions WHERE id = ? AND exam_id = ?', [questionId, examId]);
    res.json({ deleted: true });
  });

  // Teacher publishes or unpublishes an exam
  router.patch('/:examId/publish', requireAuth, requireRole('teacher'), (req: AuthenticatedRequest, res) => {
    const examId = String(req.params.examId);
    const publish = Boolean(req.body?.isPublished);

    const exam = db.queryOne('SELECT id FROM exams WHERE id = ? AND creator_id = ?', [
      examId,
      req.user!.id,
    ]);
    if (!exam) {
      res.status(403).json({ error: 'آزمون متعلق به شما نیست.' });
      return;
    }

    if (publish) {
      const qCount = db.queryOne<{ cnt: number }>(
        'SELECT COUNT(*) AS cnt FROM exam_questions WHERE exam_id = ?',
        [examId]
      );
      if (!qCount || qCount.cnt === 0) {
        res.status(400).json({ error: 'قبل از انتشار آزمون باید حداقل یک سؤال اضافه کنید.' });
        return;
      }
    }

    db.execute('UPDATE exams SET is_published = ? WHERE id = ?', [publish ? 1 : 0, examId]);
    res.json({ isPublished: publish });
  });

  // Student submits an exam (auto-grades mcq & numeric; queues descriptive for teacher grading)
  router.post('/:examId/submit', requireAuth, requireRole('student'), (req: AuthenticatedRequest, res) => {
    const examId = String(req.params.examId);
    const answersMap = (req.body?.answers || {}) as Record<string, string>;

    const exam = db.queryOne<{
      id: string;
      class_id: string | null;
      is_published: number;
      is_public_practice: number;
    }>('SELECT id, class_id, is_published, is_public_practice FROM exams WHERE id = ?', [examId]);

    if (!exam || !exam.is_published) {
      res.status(404).json({ error: 'آزمون فعال یافت نشد.' });
      return;
    }

    if (!exam.is_public_practice) {
      const enrolled = db.queryOne(
        'SELECT id FROM class_enrollments WHERE class_id = ? AND student_id = ?',
        [exam.class_id, req.user!.id]
      );
      if (!enrolled) {
        res.status(403).json({ error: 'برای شرکت در این آزمون باید عضو کلاس مربوطه باشید.' });
        return;
      }
    }

    const existing = db.queryOne(
      'SELECT id FROM exam_submissions WHERE exam_id = ? AND student_id = ?',
      [examId, req.user!.id]
    );
    if (existing) {
      res.status(409).json({ error: 'شما قبلاً پاسخنامه خود را برای این آزمون ثبت کرده‌اید.' });
      return;
    }

    const questions = db.queryAll<{
      id: string;
      question_type: 'mcq' | 'numeric' | 'descriptive';
      correct_answer: string;
      points: number;
    }>('SELECT id, question_type, correct_answer, points FROM exam_questions WHERE exam_id = ?', [examId]);

    let autoScore = 0;
    let totalPoints = 0;
    let hasDescriptive = false;

    const submissionId = generateId('sub');

    db.transaction(() => {
      for (const q of questions) {
        totalPoints += q.points;
        const studentAns = String(answersMap[q.id] || '').trim();
        const match = evaluateAnswerMatch(q.question_type, studentAns, q.correct_answer);
        if (q.question_type === 'descriptive') {
          hasDescriptive = true;
        }
        const awarded = match === true ? q.points : 0;
        autoScore += awarded;
      }

      const status = hasDescriptive ? 'submitted' : 'graded';
      db.execute(
        `INSERT INTO exam_submissions (id, exam_id, student_id, status, auto_score, manual_score, total_points, graded_at)
         VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
        [
          submissionId,
          examId,
          req.user!.id,
          status,
          autoScore,
          totalPoints,
          hasDescriptive ? null : new Date().toISOString(),
        ]
      );

      for (const q of questions) {
        const studentAns = String(answersMap[q.id] || '').trim();
        const match = evaluateAnswerMatch(q.question_type, studentAns, q.correct_answer);
        const awarded = match === true ? q.points : 0;
        db.execute(
          `INSERT INTO exam_answers (id, submission_id, question_id, answer_text, is_correct, awarded_points)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            generateId('ans'),
            submissionId,
            q.id,
            studentAns,
            match === null ? null : match ? 1 : 0,
            awarded,
          ]
        );
      }
    });

    const submission = db.queryOne('SELECT * FROM exam_submissions WHERE id = ?', [submissionId]);
    res.status(201).json({ submission });
  });

  // Teacher lists all student submissions for an exam + real exam analytics
  router.get('/:examId/submissions', requireAuth, requireRole('teacher'), (req: AuthenticatedRequest, res) => {
    const examId = String(req.params.examId);
    const exam = db.queryOne('SELECT * FROM exams WHERE id = ? AND creator_id = ?', [
      examId,
      req.user!.id,
    ]);
    if (!exam) {
      res.status(403).json({ error: 'آزمون متعلق به شما نیست.' });
      return;
    }

    const submissions = db.queryAll<{
      id: string;
      student_id: string;
      student_name: string;
      student_email: string;
      status: string;
      auto_score: number;
      manual_score: number;
      total_points: number;
      teacher_feedback: string;
      submitted_at: string;
      graded_at: string | null;
    }>(
      `SELECT s.*, u.full_name AS student_name, u.email AS student_email
       FROM exam_submissions s
       JOIN users u ON u.id = s.student_id
       WHERE s.exam_id = ?
       ORDER BY s.submitted_at DESC`,
      [examId]
    );

    const questions = db.queryAll<{
      id: string;
      order_index: number;
      question_type: string;
      prompt: string;
      correct_answer: string;
      points: number;
      solution_explanation: string;
    }>('SELECT * FROM exam_questions WHERE exam_id = ? ORDER BY order_index ASC', [examId]);

    const detailedSubmissions = submissions.map((sub) => {
      const answers = db.queryAll('SELECT * FROM exam_answers WHERE submission_id = ?', [sub.id]);
      return { ...sub, answers };
    });

    res.json({ exam, questions, submissions: detailedSubmissions });
  });

  // Teacher grades a student's submission (updates manual points & per-question feedback)
  router.patch('/submissions/:submissionId/grade', requireAuth, requireRole('teacher'), (req: AuthenticatedRequest, res) => {
    const submissionId = String(req.params.submissionId);
    const teacherFeedback = String(req.body?.teacherFeedback || '').trim();
    const questionGrades = (req.body?.questionGrades || []) as {
      questionId: string;
      awardedPoints: number;
      feedback?: string;
    }[];

    const sub = db.queryOne<{ id: string; exam_id: string; creator_id: string }>(
      `SELECT s.id, s.exam_id, e.creator_id
       FROM exam_submissions s
       JOIN exams e ON e.id = s.exam_id
       WHERE s.id = ?`,
      [submissionId]
    );
    if (!sub || sub.creator_id !== req.user!.id) {
      res.status(403).json({ error: 'شما مجاز به تصحیح این برگه نیستید.' });
      return;
    }

    db.transaction(() => {
      for (const g of questionGrades) {
        const q = db.queryOne<{ points: number; question_type: string }>(
          'SELECT points, question_type FROM exam_questions WHERE id = ? AND exam_id = ?',
          [g.questionId, sub.exam_id]
        );
        if (!q) continue;
        const pts = Math.max(0, Math.min(q.points, Number(g.awardedPoints) || 0));
        db.execute(
          `UPDATE exam_answers
           SET awarded_points = ?, feedback = ?, is_correct = ?
           WHERE submission_id = ? AND question_id = ?`,
          [pts, String(g.feedback || '').trim(), pts >= q.points * 0.5 ? 1 : 0, submissionId, g.questionId]
        );
      }

      const totals = db.queryOne<{ auto_pts: number; manual_pts: number }>(
        `SELECT
           COALESCE(SUM(CASE WHEN q.question_type IN ('mcq', 'numeric') THEN a.awarded_points ELSE 0 END), 0) AS auto_pts,
           COALESCE(SUM(CASE WHEN q.question_type = 'descriptive' THEN a.awarded_points ELSE 0 END), 0) AS manual_pts
         FROM exam_answers a
         JOIN exam_questions q ON q.id = a.question_id
         WHERE a.submission_id = ?`,
        [submissionId]
      );

      db.execute(
        `UPDATE exam_submissions
         SET auto_score = ?, manual_score = ?, teacher_feedback = ?, status = 'graded', graded_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [totals?.auto_pts || 0, totals?.manual_pts || 0, teacherFeedback, submissionId]
      );
    });

    const updated = db.queryOne('SELECT * FROM exam_submissions WHERE id = ?', [submissionId]);
    res.json({ submission: updated });
  });

  return router;
}
