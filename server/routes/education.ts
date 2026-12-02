import { Router } from 'express';
import type { DbClient } from '../db/database';
import {
  createAuthMiddleware,
  generateId,
  requireRole,
  type AuthenticatedRequest,
} from '../auth/security';

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function createEducationRouter(db: DbClient): Router {
  const router = Router();
  const requireAuth = createAuthMiddleware(db);

  // Get teacher custom lessons (for teacher or enrolled students)
  router.get('/custom-lessons', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    if (user.role === 'teacher') {
      const lessons = db.queryAll(
        `SELECT l.*, c.title AS class_title
         FROM custom_lessons l
         LEFT JOIN classes c ON c.id = l.class_id
         WHERE l.teacher_id = ?
         ORDER BY l.created_at DESC`,
        [user.id]
      );
      res.json({ lessons });
      return;
    }

    if (user.role === 'student') {
      const lessons = db.queryAll(
        `SELECT l.*, c.title AS class_title, u.full_name AS teacher_name
         FROM custom_lessons l
         JOIN users u ON u.id = l.teacher_id
         LEFT JOIN classes c ON c.id = l.class_id
         WHERE l.class_id IS NULL
            OR l.class_id IN (SELECT class_id FROM class_enrollments WHERE student_id = ?)
         ORDER BY l.created_at DESC`,
        [user.id]
      );
      res.json({ lessons });
      return;
    }

    res.json({ lessons: [] });
  });

  // Teacher creates custom lesson / study guide
  router.post('/custom-lessons', requireAuth, requireRole('teacher'), (req: AuthenticatedRequest, res) => {
    const title = String(req.body?.title || '').trim();
    const summary = String(req.body?.summary || '').trim();
    const content = String(req.body?.content || '').trim();
    const topic = String(req.body?.topic || 'ریاضیات').trim();
    const gradeLevel = String(req.body?.gradeLevel || '').trim();
    const classId = req.body?.classId ? String(req.body.classId).trim() : null;

    if (title.length < 2 || content.length < 10) {
      res.status(400).json({ error: 'عنوان و متن علمی درسنامه الزامی است.' });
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

    const id = generateId('les');
    db.execute(
      `INSERT INTO custom_lessons (id, teacher_id, class_id, grade_level, topic, title, summary, content)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, req.user!.id, classId, gradeLevel, topic, title, summary, content]
    );
    res.status(201).json({ lesson: db.queryOne('SELECT * FROM custom_lessons WHERE id = ?', [id]) });
  });

  router.delete('/custom-lessons/:lessonId', requireAuth, requireRole('teacher'), (req: AuthenticatedRequest, res) => {
    const lessonId = String(req.params.lessonId);
    const result = db.execute('DELETE FROM custom_lessons WHERE id = ? AND teacher_id = ?', [
      lessonId,
      req.user!.id,
    ]);
    if (result.changes === 0) {
      res.status(404).json({ error: 'درسنامه یافت نشد یا متعلق به شما نیست.' });
      return;
    }
    res.json({ deleted: true });
  });

  // Student lesson progress (both "read" and "mastered" after passing checkpoint quiz)
  router.get('/lesson-progress', requireAuth, requireRole('student'), (req: AuthenticatedRequest, res) => {
    const rows = db.queryAll<{
      lesson_id: string;
      completed_sections_json: string;
      mastered_sections_json: string;
      total_sections: number;
      updated_at: string;
    }>(
      `SELECT lesson_id, completed_sections_json, mastered_sections_json, total_sections, updated_at
       FROM lesson_progress WHERE student_id = ?`,
      [req.user!.id]
    );

    const progress = rows.map((r) => ({
      lessonId: r.lesson_id,
      completedSections: safeJsonParse<string[]>(r.completed_sections_json, []),
      masteredSections: safeJsonParse<string[]>(r.mastered_sections_json, []),
      totalSections: r.total_sections,
      updatedAt: r.updated_at,
    }));
    res.json({ progress });
  });

  router.post('/lesson-progress', requireAuth, requireRole('student'), (req: AuthenticatedRequest, res) => {
    const lessonId = String(req.body?.lessonId || '').trim();
    const sectionId = String(req.body?.sectionId || '').trim();
    const completed = req.body?.completed !== undefined ? Boolean(req.body.completed) : undefined;
    const mastered = req.body?.mastered !== undefined ? Boolean(req.body.mastered) : undefined;
    const totalSections = Math.max(1, Number(req.body?.totalSections) || 1);

    if (!lessonId || !sectionId) {
      res.status(400).json({ error: 'شناسه درس و بخش الزامی است.' });
      return;
    }

    const existing = db.queryOne<{
      id: string;
      completed_sections_json: string;
      mastered_sections_json: string;
    }>(
      'SELECT id, completed_sections_json, mastered_sections_json FROM lesson_progress WHERE student_id = ? AND lesson_id = ?',
      [req.user!.id, lessonId]
    );

    const readSet = new Set<string>(
      existing ? safeJsonParse<string[]>(existing.completed_sections_json, []) : []
    );
    const masteredSet = new Set<string>(
      existing ? safeJsonParse<string[]>(existing.mastered_sections_json, []) : []
    );

    if (completed !== undefined) {
      if (completed) {
        readSet.add(sectionId);
      } else {
        readSet.delete(sectionId);
      }
    }

    if (mastered !== undefined) {
      if (mastered) {
        readSet.add(sectionId);
        masteredSet.add(sectionId);
      } else {
        masteredSet.delete(sectionId);
      }
    }

    const nextRead = Array.from(readSet);
    const nextMastered = Array.from(masteredSet);

    if (existing) {
      db.execute(
        `UPDATE lesson_progress
         SET completed_sections_json = ?, mastered_sections_json = ?, total_sections = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [JSON.stringify(nextRead), JSON.stringify(nextMastered), totalSections, existing.id]
      );
    } else {
      db.execute(
        `INSERT INTO lesson_progress (id, student_id, lesson_id, completed_sections_json, mastered_sections_json, total_sections)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          generateId('prg'),
          req.user!.id,
          lessonId,
          JSON.stringify(nextRead),
          JSON.stringify(nextMastered),
          totalSections,
        ]
      );
    }

    res.json({
      lessonId,
      completedSections: nextRead,
      masteredSections: nextMastered,
      totalSections,
    });
  });

  // Record real practice attempt
  router.post('/practice-attempts', requireAuth, requireRole('student'), (req: AuthenticatedRequest, res) => {
    const topic = String(req.body?.topic || '').trim();
    const difficulty = String(req.body?.difficulty || 'medium').trim();
    const questionText = String(req.body?.questionText || '').trim();
    const expectedAnswer = String(req.body?.expectedAnswer || '').trim();
    const studentAnswer = String(req.body?.studentAnswer || '').trim();
    const isCorrect = Boolean(req.body?.isCorrect);

    if (!topic || !questionText) {
      res.status(400).json({ error: 'اطلاعات تمرین ناقص است.' });
      return;
    }

    const id = generateId('prc');
    db.execute(
      `INSERT INTO practice_attempts (id, student_id, topic, difficulty, question_text, expected_answer, student_answer, is_correct)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, req.user!.id, topic, difficulty, questionText, expectedAnswer, studentAnswer, isCorrect ? 1 : 0]
    );
    res.status(201).json({ id, recorded: true });
  });

  // Save adaptive placement exam attempt (from previous grade -> mapped to current grade)
  router.post('/placement-attempts', requireAuth, requireRole('student'), (req: AuthenticatedRequest, res) => {
    const targetGrade = String(req.body?.targetGrade || req.user!.grade_level || '').trim();
    const sourceGrade = String(req.body?.sourceGrade || '').trim();
    const scoreOutOf20 = Math.max(0, Math.min(20, Number(req.body?.scoreOutOf20) || 0));
    const percent = Math.max(0, Math.min(100, Math.round(Number(req.body?.percent) || 0)));
    const abilityTheta = Number(req.body?.abilityTheta) || 0;
    const difficultyBreakdown = req.body?.difficultyBreakdown ?? {};
    const prerequisiteMap = Array.isArray(req.body?.prerequisiteMap) ? req.body.prerequisiteMap : [];
    const diagnostics = Array.isArray(req.body?.diagnostics) ? req.body.diagnostics : [];
    const answers = Array.isArray(req.body?.answers) ? req.body.answers : [];

    if (!targetGrade || !sourceGrade) {
      res.status(400).json({ error: 'پایه هدف و پایه مبدأ آزمون تعیین سطح الزامی است.' });
      return;
    }

    const id = generateId('plc');
    db.execute(
      `INSERT INTO placement_attempts (
        id, student_id, target_grade, source_grade, score_out_of_20, percent,
        ability_theta, difficulty_breakdown_json, prerequisite_map_json, diagnostics_json, answers_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        req.user!.id,
        targetGrade,
        sourceGrade,
        scoreOutOf20,
        percent,
        abilityTheta,
        JSON.stringify(difficultyBreakdown),
        JSON.stringify(prerequisiteMap),
        JSON.stringify(diagnostics),
        JSON.stringify(answers),
      ]
    );

    res.status(201).json({ id, saved: true });
  });

  router.get('/placement-attempts', requireAuth, requireRole('student'), (req: AuthenticatedRequest, res) => {
    const rows = db.queryAll<{
      id: string;
      target_grade: string;
      source_grade: string;
      score_out_of_20: number;
      percent: number;
      ability_theta: number;
      difficulty_breakdown_json: string;
      prerequisite_map_json: string;
      diagnostics_json: string;
      answers_json: string;
      created_at: string;
    }>(
      `SELECT id, target_grade, source_grade, score_out_of_20, percent, ability_theta,
              difficulty_breakdown_json, prerequisite_map_json, diagnostics_json, answers_json, created_at
       FROM placement_attempts
       WHERE student_id = ?
       ORDER BY created_at DESC
       LIMIT 10`,
      [req.user!.id]
    );

    const attempts = rows.map((r) => ({
      id: r.id,
      targetGrade: r.target_grade,
      sourceGrade: r.source_grade,
      scoreOutOf20: r.score_out_of_20,
      percent: r.percent,
      abilityTheta: r.ability_theta,
      difficultyBreakdown: safeJsonParse(r.difficulty_breakdown_json, {}),
      prerequisiteMap: safeJsonParse(r.prerequisite_map_json, []),
      diagnostics: safeJsonParse(r.diagnostics_json, []),
      answers: safeJsonParse(r.answers_json, []),
      createdAt: r.created_at,
    }));

    res.json({ attempts });
  });

  // Student real analytics & adaptive diagnostic summary (ZERO fake data!)
  router.get('/student-analytics', requireAuth, requireRole('student'), (req: AuthenticatedRequest, res) => {
    const studentId = req.user!.id;

    const classCountRow = db.queryOne<{ cnt: number }>(
      'SELECT COUNT(*) AS cnt FROM class_enrollments WHERE student_id = ?',
      [studentId]
    );

    const practiceTotals = db.queryOne<{ total: number; correct: number }>(
      `SELECT COUNT(*) AS total, COALESCE(SUM(is_correct), 0) AS correct
       FROM practice_attempts WHERE student_id = ?`,
      [studentId]
    );

    const practiceByTopic = db.queryAll<{ topic: string; total: number; correct: number }>(
      `SELECT topic, COUNT(*) AS total, COALESCE(SUM(is_correct), 0) AS correct
       FROM practice_attempts
       WHERE student_id = ?
       GROUP BY topic
       ORDER BY total DESC`,
      [studentId]
    );

    const practiceByDifficulty = db.queryAll<{ difficulty: string; total: number; correct: number }>(
      `SELECT difficulty, COUNT(*) AS total, COALESCE(SUM(is_correct), 0) AS correct
       FROM practice_attempts
       WHERE student_id = ?
       GROUP BY difficulty`,
      [studentId]
    );

    const examHistory = db.queryAll<{
      submission_id: string;
      exam_id: string;
      exam_title: string;
      topic: string;
      status: string;
      score: number;
      total_points: number;
      submitted_at: string;
    }>(
      `SELECT s.id AS submission_id, e.id AS exam_id, e.title AS exam_title, e.topic, s.status,
              (s.auto_score + s.manual_score) AS score, s.total_points, s.submitted_at
       FROM exam_submissions s
       JOIN exams e ON e.id = s.exam_id
       WHERE s.student_id = ?
       ORDER BY s.submitted_at DESC`,
      [studentId]
    );

    const placementRows = db.queryAll<{
      id: string;
      target_grade: string;
      source_grade: string;
      score_out_of_20: number;
      percent: number;
      ability_theta: number;
      difficulty_breakdown_json: string;
      prerequisite_map_json: string;
      diagnostics_json: string;
      created_at: string;
    }>(
      `SELECT id, target_grade, source_grade, score_out_of_20, percent, ability_theta,
              difficulty_breakdown_json, prerequisite_map_json, diagnostics_json, created_at
       FROM placement_attempts
       WHERE student_id = ?
       ORDER BY created_at DESC
       LIMIT 5`,
      [studentId]
    );

    const placementHistory = placementRows.map((r) => ({
      id: r.id,
      targetGrade: r.target_grade,
      sourceGrade: r.source_grade,
      scoreOutOf20: r.score_out_of_20,
      percent: r.percent,
      abilityTheta: r.ability_theta,
      difficultyBreakdown: safeJsonParse(r.difficulty_breakdown_json, {}),
      prerequisiteMap: safeJsonParse(r.prerequisite_map_json, []),
      diagnostics: safeJsonParse(r.diagnostics_json, []),
      createdAt: r.created_at,
    }));

    const lessonRows = db.queryAll<{
      completed_sections_json: string;
      mastered_sections_json: string;
      total_sections: number;
    }>(
      'SELECT completed_sections_json, mastered_sections_json, total_sections FROM lesson_progress WHERE student_id = ?',
      [studentId]
    );

    let completedSectionsCount = 0;
    let masteredSectionsCount = 0;
    let fullyCompletedLessons = 0;
    for (const row of lessonRows) {
      const done = safeJsonParse<string[]>(row.completed_sections_json, []).length;
      const mastered = safeJsonParse<string[]>(row.mastered_sections_json, []).length;
      completedSectionsCount += done;
      masteredSectionsCount += mastered;
      if (mastered >= row.total_sections && row.total_sections > 0) {
        fullyCompletedLessons++;
      }
    }

    const recentAnnouncements = db.queryAll(
      `SELECT an.id, an.title, an.body, an.created_at, u.full_name AS author_name,
              c.title AS class_title, sc.name AS school_name
       FROM announcements an
       JOIN users u ON u.id = an.author_id
       LEFT JOIN classes c ON c.id = an.class_id
       LEFT JOIN schools sc ON sc.id = an.school_id
       WHERE an.class_id IN (SELECT class_id FROM class_enrollments WHERE student_id = ?)
          OR (an.school_id IN (SELECT school_id FROM school_members WHERE user_id = ?)
              AND an.target_role IN ('all', 'student'))
       ORDER BY an.created_at DESC
       LIMIT 10`,
      [studentId, studentId]
    );

    res.json({
      enrolledClassesCount: classCountRow?.cnt || 0,
      practiceTotal: practiceTotals?.total || 0,
      practiceCorrect: practiceTotals?.correct || 0,
      practiceByTopic,
      practiceByDifficulty,
      examHistory,
      placementHistory,
      completedSectionsCount,
      masteredSectionsCount,
      fullyCompletedLessons,
      recentAnnouncements,
    });
  });

  // Teacher real analytics & dashboard summary (ZERO fake data!)
  router.get('/teacher-analytics', requireAuth, requireRole('teacher'), (req: AuthenticatedRequest, res) => {
    const teacherId = req.user!.id;

    const counts = db.queryOne<{
      class_count: number;
      unique_students: number;
      exam_count: number;
      published_exams: number;
      pending_grading: number;
      custom_lessons_count: number;
    }>(
      `SELECT
        (SELECT COUNT(*) FROM classes WHERE teacher_id = ?) AS class_count,
        (SELECT COUNT(DISTINCT ce.student_id)
         FROM class_enrollments ce
         JOIN classes c ON c.id = ce.class_id
         WHERE c.teacher_id = ?) AS unique_students,
        (SELECT COUNT(*) FROM exams WHERE creator_id = ?) AS exam_count,
        (SELECT COUNT(*) FROM exams WHERE creator_id = ? AND is_published = 1) AS published_exams,
        (SELECT COUNT(*)
         FROM exam_submissions s
         JOIN exams e ON e.id = s.exam_id
         WHERE e.creator_id = ? AND s.status = 'submitted') AS pending_grading,
        (SELECT COUNT(*) FROM custom_lessons WHERE teacher_id = ?) AS custom_lessons_count`,
      [teacherId, teacherId, teacherId, teacherId, teacherId, teacherId]
    );

    const examPerformance = db.queryAll<{
      exam_id: string;
      title: string;
      topic: string;
      class_title: string | null;
      submissions: number;
      avg_percentage: number | null;
    }>(
      `SELECT e.id AS exam_id, e.title, e.topic, c.title AS class_title,
              COUNT(s.id) AS submissions,
              AVG(CASE WHEN s.total_points > 0 THEN ((s.auto_score + s.manual_score) * 100.0 / s.total_points) ELSE NULL END) AS avg_percentage
       FROM exams e
       LEFT JOIN classes c ON c.id = e.class_id
       LEFT JOIN exam_submissions s ON s.exam_id = e.id
       WHERE e.creator_id = ?
       GROUP BY e.id
       ORDER BY e.created_at DESC`,
      [teacherId]
    );

    res.json({
      summary: counts,
      examPerformance,
    });
  });

  return router;
}
