import { Router } from 'express';
import { SYSTEM_BANK_AUTHOR_ID, type DbClient } from '../db/database';
import {
  createAuthMiddleware,
  generateId,
  requireRole,
  type AuthenticatedRequest,
} from '../auth/security';
import { AiServiceError, getActiveLLMProvider } from '../ai/provider';

const VALID_GRADES = new Set(['پایه هفتم', 'پایه هشتم', 'پایه نهم']);
const VALID_TYPES = new Set(['mcq', 'numeric', 'descriptive']);
const VALID_VISIBILITIES = new Set(['public', 'teachers_only']);
const VALID_DIFFICULTIES = new Set(['ساده', 'متوسط', 'سخت']);

interface QuestionBankRow {
  id: string;
  author_id: string;
  author_name: string;
  grade_level: string;
  chapter_topic: string;
  difficulty: string;
  question_type: 'mcq' | 'numeric' | 'descriptive';
  prompt: string;
  options_json: string;
  correct_answer: string;
  solution_explanation: string;
  points: number;
  visibility: 'public' | 'teachers_only';
  source: 'manual' | 'ai';
  created_at: string;
}

function serializeQuestion(row: QuestionBankRow) {
  let options: string[] = [];
  try {
    const parsed = JSON.parse(row.options_json || '[]');
    if (Array.isArray(parsed)) options = parsed.map(String);
  } catch {
    options = [];
  }
  return {
    id: row.id,
    author_id: row.author_id,
    author_name: row.author_name,
    grade_level: row.grade_level,
    chapter_topic: row.chapter_topic,
    difficulty: row.difficulty,
    question_type: row.question_type,
    prompt: row.prompt,
    options,
    correct_answer: row.correct_answer,
    solution_explanation: row.solution_explanation,
    points: row.points,
    visibility: row.visibility,
    source: row.source,
    created_at: row.created_at,
  };
}

export function createQuestionBankRouter(db: DbClient): Router {
  const router = Router();
  const requireAuth = createAuthMiddleware(db);

  // Unified Question Bank — accessible ONLY to teachers and students (strictly blocked for school admins!)
  // Students NEVER receive teachers_only questions (enforced unconditionally in SQL).
  router.get('/', requireAuth, requireRole('teacher', 'student'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const gradeLevel = req.query.gradeLevel ? String(req.query.gradeLevel).trim() : '';
    const topic = req.query.topic ? String(req.query.topic).trim() : '';
    const difficulty = req.query.difficulty ? String(req.query.difficulty).trim() : '';
    const questionType = req.query.questionType ? String(req.query.questionType).trim() : '';
    const visibility = req.query.visibility ? String(req.query.visibility).trim() : '';
    const search = req.query.q
      ? String(req.query.q).trim()
      : req.query.search
      ? String(req.query.search).trim()
      : '';

    const where: string[] = ['1 = 1'];
    const params: unknown[] = [];

    if (user.role === 'student') {
      where.push(`qb.visibility = 'public'`);
    } else if (visibility && VALID_VISIBILITIES.has(visibility)) {
      where.push('qb.visibility = ?');
      params.push(visibility);
    }

    if (gradeLevel && VALID_GRADES.has(gradeLevel)) {
      where.push('qb.grade_level = ?');
      params.push(gradeLevel);
    }
    if (topic) {
      where.push('qb.chapter_topic LIKE ?');
      params.push(`%${topic}%`);
    }
    if (difficulty && difficulty !== 'همه') {
      where.push('qb.difficulty = ?');
      params.push(difficulty);
    }
    if (questionType && VALID_TYPES.has(questionType)) {
      where.push('qb.question_type = ?');
      params.push(questionType);
    }
    if (search) {
      where.push('(qb.prompt LIKE ? OR qb.chapter_topic LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    const rows = db.queryAll<QuestionBankRow>(
      `SELECT qb.*, u.full_name AS author_name
       FROM question_bank qb
       JOIN users u ON u.id = qb.author_id
       WHERE ${where.join(' AND ')}
       ORDER BY qb.created_at DESC
       LIMIT 500`,
      params
    );

    res.json({ questions: rows.map(serializeQuestion) });
  });

  // Student Exam Builder endpoint backed by the SINGLE unified Question Bank.
  // Automatically calls Gemini AI when the bank lacks enough matching questions,
  // and immediately persists newly generated questions into the unified question_bank!
  router.post(
    '/build-student-exam',
    requireAuth,
    requireRole('student', 'teacher'),
    async (req: AuthenticatedRequest, res) => {
      const gradeLevel = String(req.body?.gradeLevel || req.user!.grade_level || 'پایه هشتم').trim();
      const topic = String(req.body?.topic || '').trim();
      const difficulty = String(req.body?.difficulty || 'همه').trim();
      const questionType = String(req.body?.questionType || 'همه').trim();
      const requestedCount = Math.max(1, Math.min(20, Number(req.body?.count) || 10));

      if (!VALID_GRADES.has(gradeLevel)) {
        res.status(400).json({ error: 'پایه تحصیلی باید هفتم، هشتم یا نهم باشد.' });
        return;
      }

      const where: string[] = [`qb.visibility = 'public'`, 'qb.grade_level = ?'];
      const params: unknown[] = [gradeLevel];

      if (topic) {
        where.push('(qb.chapter_topic LIKE ? OR qb.prompt LIKE ?)');
        params.push(`%${topic}%`, `%${topic}%`);
      }
      if (difficulty && difficulty !== 'همه' && VALID_DIFFICULTIES.has(difficulty)) {
        where.push('qb.difficulty = ?');
        params.push(difficulty);
      }
      if (questionType && questionType !== 'همه' && VALID_TYPES.has(questionType)) {
        where.push('qb.question_type = ?');
        params.push(questionType);
      }

      const existingRows = db.queryAll<QuestionBankRow>(
        `SELECT qb.*, u.full_name AS author_name
         FROM question_bank qb
         JOIN users u ON u.id = qb.author_id
         WHERE ${where.join(' AND ')}
         ORDER BY RANDOM()
         LIMIT ?`,
        [...params, requestedCount]
      );

      const pickedExisting = existingRows.map(serializeQuestion);
      const shortfall = requestedCount - pickedExisting.length;

      if (shortfall <= 0) {
        res.json({
          questions: pickedExisting,
          existingCount: pickedExisting.length,
          aiGeneratedCount: 0,
          savedToBankCount: 0,
          aiWarning: null,
        });
        return;
      }

      // Automatically call Gemini AI to generate the missing questions and save them to the unified Question Bank!
      const resolvedTypes: ('mcq' | 'numeric' | 'descriptive')[] =
        questionType === 'mcq' || questionType === 'numeric' || questionType === 'descriptive'
          ? [questionType]
          : ['mcq', 'numeric', 'descriptive'];

      const resolvedDifficulty = VALID_DIFFICULTIES.has(difficulty) ? difficulty : 'متوسط';
      const resolvedTopic = topic || `مرور جامع فصل‌های ریاضی ${gradeLevel}`;

      try {
        const provider = getActiveLLMProvider();
        const generated = await provider.generateExamQuestions({
          topic: resolvedTopic,
          gradeLevel,
          difficulty: resolvedDifficulty,
          count: shortfall,
          questionTypes: resolvedTypes,
          additionalNotes:
            pickedExisting.length > 0
              ? 'سؤالات کاملاً جدید و غیرتکراری طراحی شوند و آماده ثبت در بانک سؤال عمومی برهان باشند.'
              : 'سؤالات استاندارد و دقیق کتاب درسی باشند و آماده ثبت در بانک سؤال عمومی برهان باشند.',
        });

        const existingPrompts = new Set(pickedExisting.map((q) => q.prompt.trim()));
        const insertedIds: string[] = [];

        db.transaction(() => {
          for (const gq of generated.questions) {
            const promptText = String(gq.prompt || '').trim();
            if (promptText.length < 4 || existingPrompts.has(promptText)) continue;
            existingPrompts.add(promptText);

            const qType = VALID_TYPES.has(gq.question_type) ? gq.question_type : resolvedTypes[0];
            const options =
              qType === 'mcq' && Array.isArray(gq.options)
                ? gq.options.map((o) => String(o).trim()).filter(Boolean)
                : [];
            if (qType === 'mcq' && options.length < 2) continue;

            const correctAnswer =
              qType === 'mcq' && !options.includes(gq.correct_answer.trim())
                ? options[0]
                : String(gq.correct_answer || '').trim();

            const id = generateId('qb');
            db.execute(
              `INSERT INTO question_bank
               (id, author_id, grade_level, chapter_topic, difficulty, question_type, prompt, options_json, correct_answer, solution_explanation, points, visibility, source)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'public', 'ai')`,
              [
                id,
                SYSTEM_BANK_AUTHOR_ID,
                gradeLevel,
                resolvedTopic,
                resolvedDifficulty,
                qType,
                promptText,
                JSON.stringify(qType === 'mcq' ? options : []),
                correctAnswer,
                String(gq.solution_explanation || '').trim(),
                Number(gq.points) > 0 ? Number(gq.points) : 2,
              ]
            );
            insertedIds.push(id);
          }
        });

        let savedAiQuestions: ReturnType<typeof serializeQuestion>[] = [];
        if (insertedIds.length > 0) {
          const ph = insertedIds.map(() => '?').join(',');
          const newRows = db.queryAll<QuestionBankRow>(
            `SELECT qb.*, u.full_name AS author_name
             FROM question_bank qb
             JOIN users u ON u.id = qb.author_id
             WHERE qb.id IN (${ph})`,
            insertedIds
          );
          savedAiQuestions = newRows.map(serializeQuestion);
        }

        const combined = [...pickedExisting, ...savedAiQuestions].slice(0, requestedCount);

        res.json({
          questions: combined,
          existingCount: pickedExisting.length,
          aiGeneratedCount: savedAiQuestions.length,
          savedToBankCount: savedAiQuestions.length,
          aiWarning: null,
        });
      } catch (err) {
        const detail =
          err instanceof Error
            ? err.message
            : 'تکمیل خودکار سؤالات کمبود از طریق هوش مصنوعی با خطا مواجه شد.';
        if (pickedExisting.length > 0) {
          res.json({
            questions: pickedExisting,
            existingCount: pickedExisting.length,
            aiGeneratedCount: 0,
            savedToBankCount: 0,
            aiWarning: `در بانک سؤال فعلاً ${pickedExisting.length} سؤال مطابق فیلتر شما موجود بود. تکمیل ${shortfall} سؤال باقی‌مانده با هوش مصنوعی انجام نشد: ${detail}`,
          });
          return;
        }
        const status = err instanceof AiServiceError ? err.statusCode : 503;
        res.status(status).json({
          error: `برای این فیلتر هنوز سؤالی در بانک سؤال ثبت نشده و طراحی خودکار با هوش مصنوعی نیز با خطا مواجه شد: ${detail}`,
        });
      }
    }
  );

  // Teachers add single or multiple questions (from Smart Designer or manual form) to the unified Question Bank
  router.post('/', requireAuth, requireRole('teacher'), (req: AuthenticatedRequest, res) => {
    const rawList = Array.isArray(req.body?.questions) ? req.body.questions : [req.body];
    if (rawList.length === 0 || rawList.length > 30) {
      res.status(400).json({ error: 'تعداد سؤالات برای ثبت در بانک باید بین ۱ تا ۳۰ باشد.' });
      return;
    }

    const insertedIds: string[] = [];

    try {
      db.transaction(() => {
        for (const item of rawList) {
          const gradeLevel = String(item?.gradeLevel || item?.grade_level || 'پایه هشتم').trim();
          const chapterTopic = String(item?.chapterTopic || item?.chapter_topic || item?.topic || '').trim();
          const difficulty = String(item?.difficulty || 'متوسط').trim();
          const qType = String(item?.questionType || item?.question_type || 'mcq').trim();
          const prompt = String(item?.prompt || '').trim();
          const options = Array.isArray(item?.options) ? item.options.map((o: unknown) => String(o).trim()).filter(Boolean) : [];
          const correctAnswer = String(item?.correctAnswer ?? item?.correct_answer ?? '').trim();
          const solutionExplanation = String(item?.solutionExplanation ?? item?.solution_explanation ?? '').trim();
          const points = Number(item?.points) > 0 ? Number(item.points) : 2;
          const visibility = item?.visibility === 'teachers_only' ? 'teachers_only' : 'public';
          const source = item?.source === 'ai' ? 'ai' : 'manual';

          if (!VALID_GRADES.has(gradeLevel)) {
            throw new Error('پایه تحصیلی سؤال باید یکی از پایه‌های هفتم، هشتم یا نهم باشد.');
          }
          if (!chapterTopic || chapterTopic.length < 2) {
            throw new Error('مبحث کتاب درسی سؤال باید مشخص شود.');
          }
          if (!VALID_TYPES.has(qType)) {
            throw new Error('نوع سؤال نامعتبر است.');
          }
          if (prompt.length < 4) {
            throw new Error('متن صورت سؤال باید حداقل ۴ کاراکتر باشد.');
          }
          if (qType === 'mcq' && options.length < 2) {
            throw new Error('سؤال چهارگزینه‌ای باید حداقل ۲ گزینه داشته باشد.');
          }

          const id = generateId('qb');
          db.execute(
            `INSERT INTO question_bank
             (id, author_id, grade_level, chapter_topic, difficulty, question_type, prompt, options_json, correct_answer, solution_explanation, points, visibility, source)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              id,
              req.user!.id,
              gradeLevel,
              chapterTopic,
              difficulty,
              qType,
              prompt,
              JSON.stringify(qType === 'mcq' ? options : []),
              correctAnswer,
              solutionExplanation,
              points,
              visibility,
              source,
            ]
          );
          insertedIds.push(id);
        }
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'ثبت سؤال در بانک ناموفق بود.' });
      return;
    }

    const placeholders = insertedIds.map(() => '?').join(',');
    const rows = db.queryAll<QuestionBankRow>(
      `SELECT qb.*, u.full_name AS author_name
       FROM question_bank qb
       JOIN users u ON u.id = qb.author_id
       WHERE qb.id IN (${placeholders})`,
      insertedIds
    );

    res.status(201).json({ questions: rows.map(serializeQuestion), count: rows.length });
  });

  // Author toggles visibility between public and teachers_only (hide from students to prevent exam leaks)
  router.patch('/:id/visibility', requireAuth, requireRole('teacher'), (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    const visibility = req.body?.visibility === 'teachers_only' ? 'teachers_only' : 'public';

    const result = db.execute(
      `UPDATE question_bank SET visibility = ? WHERE id = ? AND author_id = ?`,
      [visibility, id, req.user!.id]
    );
    if (result.changes === 0) {
      res.status(403).json({ error: 'تنها طراح سؤال می‌تواند وضعیت نمایش آن را تغییر دهد.' });
      return;
    }
    res.json({ updated: true, visibility });
  });

  // Author deletes their own question from the Question Bank
  router.delete('/:id', requireAuth, requireRole('teacher'), (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    const result = db.execute('DELETE FROM question_bank WHERE id = ? AND author_id = ?', [
      id,
      req.user!.id,
    ]);
    if (result.changes === 0) {
      res.status(403).json({ error: 'سؤال یافت نشد یا متعلق به شما نیست.' });
      return;
    }
    res.json({ deleted: true });
  });

  // Teacher imports selected Question Bank items directly into one of their Exams
  router.post('/add-to-exam', requireAuth, requireRole('teacher'), (req: AuthenticatedRequest, res) => {
    const examId = String(req.body?.examId || '').trim();
    const questionIds: string[] = Array.isArray(req.body?.questionIds)
      ? req.body.questionIds.map((x: unknown) => String(x).trim()).filter(Boolean)
      : [];

    if (!examId || questionIds.length === 0) {
      res.status(400).json({ error: 'شناسه آزمون و حداقل یک سؤال از بانک الزامی است.' });
      return;
    }

    const exam = db.queryOne('SELECT id FROM exams WHERE id = ? AND creator_id = ?', [
      examId,
      req.user!.id,
    ]);
    if (!exam) {
      res.status(403).json({ error: 'آزمون یافت نشد یا متعلق به شما نیست.' });
      return;
    }

    const placeholders = questionIds.map(() => '?').join(',');
    const bankRows = db.queryAll<QuestionBankRow>(
      `SELECT qb.*, u.full_name AS author_name
       FROM question_bank qb
       JOIN users u ON u.id = qb.author_id
       WHERE qb.id IN (${placeholders})`,
      questionIds
    );
    if (bankRows.length === 0) {
      res.status(404).json({ error: 'هیچ سؤال معتبری از بانک یافت نشد.' });
      return;
    }

    const lastOrder = db.queryOne<{ max_ord: number | null }>(
      'SELECT MAX(order_index) AS max_ord FROM exam_questions WHERE exam_id = ?',
      [examId]
    );
    let nextOrder = (lastOrder?.max_ord ?? -1) + 1;

    db.transaction(() => {
      for (const q of bankRows) {
        db.execute(
          `INSERT INTO exam_questions (id, exam_id, order_index, question_type, prompt, options_json, correct_answer, points, solution_explanation)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            generateId('eq'),
            examId,
            nextOrder++,
            q.question_type,
            q.prompt,
            q.options_json,
            q.correct_answer,
            q.points,
            q.solution_explanation,
          ]
        );
      }
    });

    res.status(201).json({ addedCount: bankRows.length, examId });
  });

  return router;
}
