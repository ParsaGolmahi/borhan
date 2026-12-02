import { Router } from 'express';
import type { DbClient } from '../db/database';
import {
  createAuthMiddleware,
  generateId,
  requireRole,
  type AuthenticatedRequest,
} from '../auth/security';
import {
  AiServiceError,
  buildStudentSystemPrompt,
  buildTeacherSystemPrompt,
  getActiveLLMProvider,
  type AiAttachment,
  type LLMMessage,
} from '../ai/provider';

const ALLOWED_AI_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
  'text/plain',
  'text/markdown',
]);
const MAX_AI_ATTACHMENT_BYTES = 4 * 1024 * 1024;
const MAX_AI_ATTACHMENTS = 2;

function getErrorStatus(err: unknown): number {
  if (err instanceof AiServiceError) return err.statusCode;
  return 502;
}

function parseAttachments(raw: unknown): { attachments: AiAttachment[]; error?: string } {
  if (!raw) return { attachments: [] };
  if (!Array.isArray(raw)) {
    return { attachments: [], error: 'فرمت فایل‌های پیوست معتبر نیست.' };
  }
  if (raw.length > MAX_AI_ATTACHMENTS) {
    return { attachments: [], error: `حداکثر ${MAX_AI_ATTACHMENTS} فایل می‌توانید هم‌زمان پیوست کنید.` };
  }

  const clean: AiAttachment[] = [];
  for (const item of raw) {
    const fileName = String((item as { fileName?: unknown })?.fileName || 'attachment').trim().slice(0, 120);
    const mimeType = String((item as { mimeType?: unknown })?.mimeType || '').trim().toLowerCase();
    const base64Data = String((item as { base64Data?: unknown })?.base64Data || '').trim();

    if (!ALLOWED_AI_MIMES.has(mimeType)) {
      return {
        attachments: [],
        error: 'فرمت فایل پیوست مجاز نیست. تنها تصویر (PNG, JPG, WEBP)، فایل PDF و فایل متنی TXT پشتیبانی می‌شود.',
      };
    }

    const commaIdx = base64Data.indexOf(',');
    const pureB64 = commaIdx >= 0 ? base64Data.slice(commaIdx + 1) : base64Data;
    const approxBytes = Math.floor((pureB64.length * 3) / 4);
    if (!pureB64 || approxBytes > MAX_AI_ATTACHMENT_BYTES) {
      return {
        attachments: [],
        error: 'حجم هر فایل پیوست باید کمتر از ۴ مگابایت باشد.',
      };
    }

    clean.push({ fileName, mimeType, base64Data: pureB64 });
  }

  return { attachments: clean };
}

export function createAiRouter(db: DbClient): Router {
  const router = Router();
  const requireAuth = createAuthMiddleware(db);

  // Check whether the server-side Gemini API key is configured
  router.get('/status', requireAuth, (_req: AuthenticatedRequest, res) => {
    try {
      const provider = getActiveLLMProvider();
      res.json({
        configured: provider.isConfigured(),
        provider: provider.name,
        model: provider.defaultModel,
      });
    } catch {
      res.json({ configured: false, provider: 'gemini', model: 'gemini-4-hydrogen' });
    }
  });

  // List current user's saved AI conversations
  router.get('/conversations', requireAuth, (req: AuthenticatedRequest, res) => {
    const typeFilter = req.query.type ? String(req.query.type) : null;
    const conversations = typeFilter
      ? db.queryAll(
          `SELECT c.*, (SELECT COUNT(*) FROM ai_messages m WHERE m.conversation_id = c.id) AS message_count
           FROM ai_conversations c
           WHERE c.user_id = ? AND c.assistant_type = ?
           ORDER BY c.created_at DESC`,
          [req.user!.id, typeFilter]
        )
      : db.queryAll(
          `SELECT c.*, (SELECT COUNT(*) FROM ai_messages m WHERE m.conversation_id = c.id) AS message_count
           FROM ai_conversations c
           WHERE c.user_id = ?
           ORDER BY c.created_at DESC`,
          [req.user!.id]
        );
    res.json({ conversations });
  });

  // Get messages inside a conversation (strict ownership check)
  router.get('/conversations/:conversationId/messages', requireAuth, (req: AuthenticatedRequest, res) => {
    const conversationId = String(req.params.conversationId);
    const conv = db.queryOne(
      'SELECT * FROM ai_conversations WHERE id = ? AND user_id = ?',
      [conversationId, req.user!.id]
    );
    if (!conv) {
      res.status(404).json({ error: 'گفت‌وگو یافت نشد.' });
      return;
    }
    const messages = db.queryAll(
      'SELECT id, role, content, provider, model, created_at FROM ai_messages WHERE conversation_id = ? ORDER BY created_at ASC',
      [conversationId]
    );
    res.json({ conversation: conv, messages });
  });

  // Delete conversation
  router.delete('/conversations/:conversationId', requireAuth, (req: AuthenticatedRequest, res) => {
    const conversationId = String(req.params.conversationId);
    db.execute('DELETE FROM ai_conversations WHERE id = ? AND user_id = ?', [
      conversationId,
      req.user!.id,
    ]);
    res.json({ deleted: true });
  });

  // Student Socratic & Conceptual Math Tutor (now supports image/PDF/text attachments!)
  router.post('/student/chat', requireAuth, requireRole('student'), async (req: AuthenticatedRequest, res) => {
    const rawMessage = String(req.body?.message || '').trim();
    const mode = String(req.body?.mode || 'conceptual');
    const topic = String(req.body?.topic || 'ریاضیات').trim();
    const gradeLevel = String(req.body?.gradeLevel || req.user!.grade_level || 'پایه هفتم').trim();
    let conversationId = req.body?.conversationId ? String(req.body.conversationId) : null;

    const { attachments, error: attErr } = parseAttachments(req.body?.attachments);
    if (attErr) {
      res.status(400).json({ error: attErr });
      return;
    }

    const message =
      rawMessage || (attachments.length > 0 ? 'لطفاً فایل پیوست‌شده را تحلیل کن و قدم‌به‌قدم راهنمایی‌ام کن.' : '');

    if (!message) {
      res.status(400).json({ error: 'لطفاً پرسش ریاضی خود را بنویسید یا تصویر/فایل تمرین را پیوست کنید.' });
      return;
    }

    if (conversationId) {
      const owned = db.queryOne(
        'SELECT id FROM ai_conversations WHERE id = ? AND user_id = ?',
        [conversationId, req.user!.id]
      );
      if (!owned) {
        res.status(403).json({ error: 'دسترسی به این گفت‌وگو مجاز نیست.' });
        return;
      }
    }

    const history = conversationId
      ? db.queryAll<LLMMessage>(
          'SELECT role, content FROM ai_messages WHERE conversation_id = ? ORDER BY created_at ASC',
          [conversationId]
        )
      : [];

    try {
      const provider = getActiveLLMProvider();
      const systemInstruction = buildStudentSystemPrompt(mode, topic, gradeLevel);
      const reply = await provider.generateChat({
        systemInstruction,
        history,
        userMessage: message,
        attachments,
      });

      const storedUserContent =
        attachments.length > 0
          ? `${message}\n\n[فایل پیوست: ${attachments.map((a) => a.fileName).join('، ')}]`
          : message;

      if (!conversationId) {
        conversationId = generateId('cnv');
        const title = message.length > 52 ? `${message.slice(0, 52)}...` : message;
        db.execute(
          `INSERT INTO ai_conversations (id, user_id, assistant_type, topic, title)
           VALUES (?, ?, 'student_tutor', ?, ?)`,
          [conversationId, req.user!.id, topic, title]
        );
      }

      const userMsgId = generateId('msg');
      const aiMsgId = generateId('msg');

      db.transaction(() => {
        db.execute(
          `INSERT INTO ai_messages (id, conversation_id, role, content, provider, model)
           VALUES (?, ?, 'user', ?, ?, ?)`,
          [userMsgId, conversationId, storedUserContent, reply.provider, reply.model]
        );
        db.execute(
          `INSERT INTO ai_messages (id, conversation_id, role, content, provider, model)
           VALUES (?, ?, 'assistant', ?, ?, ?)`,
          [aiMsgId, conversationId, reply.text, reply.provider, reply.model]
        );
      });

      res.json({
        conversationId,
        reply: {
          id: aiMsgId,
          role: 'assistant',
          content: reply.text,
          provider: reply.provider,
          model: reply.model,
        },
      });
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'خطا در ارتباط با سرویس هوش مصنوعی.';
      res.status(getErrorStatus(err)).json({ error: detail, conversationId });
    }
  });

  // Teacher Pedagogical Copilot (now supports image/PDF/text attachments!)
  router.post('/teacher/chat', requireAuth, requireRole('teacher'), async (req: AuthenticatedRequest, res) => {
    const rawMessage = String(req.body?.message || '').trim();
    const mode = String(req.body?.mode || 'lesson_plan');
    const topic = String(req.body?.topic || 'ریاضیات').trim();
    const gradeLevel = String(req.body?.gradeLevel || 'پایه هشتم').trim();
    const classId = req.body?.classId ? String(req.body.classId) : null;
    let conversationId = req.body?.conversationId ? String(req.body.conversationId) : null;

    const { attachments, error: attErr } = parseAttachments(req.body?.attachments);
    if (attErr) {
      res.status(400).json({ error: attErr });
      return;
    }

    const message =
      rawMessage || (attachments.length > 0 ? 'لطفاً فایل پیوست‌شده را تحلیل کرده و خروجی آموزشی مناسب دبیر تهیه کن.' : '');

    if (!message) {
      res.status(400).json({ error: 'لطفاً درخواست آموزشی خود را وارد کنید یا فایل پیوست نمایید.' });
      return;
    }

    let classAnalyticsSummary: string | undefined;
    if (classId) {
      const cls = db.queryOne<{ id: string; title: string; grade_level: string }>(
        'SELECT id, title, grade_level FROM classes WHERE id = ? AND teacher_id = ?',
        [classId, req.user!.id]
      );
      if (cls) {
        const stats = db.queryOne<{ student_count: number; exam_count: number; avg_pct: number | null }>(
          `SELECT
            (SELECT COUNT(*) FROM class_enrollments WHERE class_id = ?) AS student_count,
            (SELECT COUNT(*) FROM exams WHERE class_id = ?) AS exam_count,
            (SELECT AVG(CASE WHEN s.total_points > 0 THEN ((s.auto_score + s.manual_score) * 100.0 / s.total_points) ELSE NULL END)
             FROM exam_submissions s
             JOIN exams e ON e.id = s.exam_id
             WHERE e.class_id = ?) AS avg_pct`,
          [cls.id, cls.id, cls.id]
        );
        classAnalyticsSummary = `کلاس «${cls.title}» (${cls.grade_level || 'نامشخص'}): ${stats?.student_count || 0} دانش‌آموز، ${stats?.exam_count || 0} آزمون، میانگین واقعی نمرات: ${
          stats?.avg_pct !== null && stats?.avg_pct !== undefined ? `${stats.avg_pct.toFixed(1)}٪` : 'هنوز نمره‌ای ثبت نشده'
        }.`;
      }
    }

    if (conversationId) {
      const owned = db.queryOne(
        'SELECT id FROM ai_conversations WHERE id = ? AND user_id = ?',
        [conversationId, req.user!.id]
      );
      if (!owned) {
        res.status(403).json({ error: 'دسترسی به این گفت‌وگو مجاز نیست.' });
        return;
      }
    }

    const history = conversationId
      ? db.queryAll<LLMMessage>(
          'SELECT role, content FROM ai_messages WHERE conversation_id = ? ORDER BY created_at ASC',
          [conversationId]
        )
      : [];

    try {
      const provider = getActiveLLMProvider();
      const systemInstruction = buildTeacherSystemPrompt(mode, topic, gradeLevel, classAnalyticsSummary);
      const reply = await provider.generateChat({
        systemInstruction,
        history,
        userMessage: message,
        attachments,
      });

      const storedUserContent =
        attachments.length > 0
          ? `${message}\n\n[فایل پیوست: ${attachments.map((a) => a.fileName).join('، ')}]`
          : message;

      if (!conversationId) {
        conversationId = generateId('cnv');
        const title = message.length > 52 ? `${message.slice(0, 52)}...` : message;
        db.execute(
          `INSERT INTO ai_conversations (id, user_id, assistant_type, topic, title)
           VALUES (?, ?, 'teacher_copilot', ?, ?)`,
          [conversationId, req.user!.id, topic, title]
        );
      }

      const userMsgId = generateId('msg');
      const aiMsgId = generateId('msg');

      db.transaction(() => {
        db.execute(
          `INSERT INTO ai_messages (id, conversation_id, role, content, provider, model)
           VALUES (?, ?, 'user', ?, ?, ?)`,
          [userMsgId, conversationId, storedUserContent, reply.provider, reply.model]
        );
        db.execute(
          `INSERT INTO ai_messages (id, conversation_id, role, content, provider, model)
           VALUES (?, ?, 'assistant', ?, ?, ?)`,
          [aiMsgId, conversationId, reply.text, reply.provider, reply.model]
        );
      });

      res.json({
        conversationId,
        reply: {
          id: aiMsgId,
          role: 'assistant',
          content: reply.text,
          provider: reply.provider,
          model: reply.model,
        },
      });
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'خطا در ارتباط با سرویس هوش مصنوعی.';
      res.status(getErrorStatus(err)).json({ error: detail, conversationId });
    }
  });

  // Teacher Structured Exam Question Generator
  router.post('/teacher/generate-questions', requireAuth, requireRole('teacher'), async (req: AuthenticatedRequest, res) => {
    const topic = String(req.body?.topic || '').trim();
    const gradeLevel = String(req.body?.gradeLevel || 'پایه هشتم').trim();
    const difficulty = String(req.body?.difficulty || 'متوسط').trim();
    const count = Math.max(1, Math.min(15, Number(req.body?.count) || 5));
    const additionalNotes = String(req.body?.additionalNotes || '').trim();
    const requestedTypes = Array.isArray(req.body?.questionTypes)
      ? (req.body.questionTypes.filter((t: unknown) =>
          t === 'mcq' || t === 'numeric' || t === 'descriptive'
        ) as ('mcq' | 'numeric' | 'descriptive')[])
      : (['mcq', 'numeric', 'descriptive'] as ('mcq' | 'numeric' | 'descriptive')[]);

    if (!topic) {
      res.status(400).json({ error: 'موضوع سؤالات را مشخص کنید.' });
      return;
    }

    try {
      const provider = getActiveLLMProvider();
      const result = await provider.generateExamQuestions({
        topic,
        gradeLevel,
        difficulty,
        count,
        questionTypes: requestedTypes.length > 0 ? requestedTypes : ['mcq', 'numeric'],
        additionalNotes,
      });
      res.json(result);
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'خطا در تولید سؤالات آزمون با هوش مصنوعی.';
      res.status(getErrorStatus(err)).json({ error: detail });
    }
  });

  // Teacher AI Lesson Plan / Custom Lesson Generator
  router.post('/teacher/generate-lesson', requireAuth, requireRole('teacher'), async (req: AuthenticatedRequest, res) => {
    const topic = String(req.body?.topic || '').trim();
    const gradeLevel = String(req.body?.gradeLevel || 'پایه هشتم').trim();
    const focusNotes = String(req.body?.focusNotes || '').trim();

    if (!topic || topic.length < 2) {
      res.status(400).json({ error: 'مبحث کتاب درسی را برای تولید درسنامه وارد کنید.' });
      return;
    }

    try {
      const provider = getActiveLLMProvider();
      const result = await provider.generateLessonPlan({
        topic,
        gradeLevel,
        focusNotes,
      });
      res.json(result);
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'تولید درسنامه هوشمند با خطا مواجه شد.';
      res.status(getErrorStatus(err)).json({ error: detail });
    }
  });

  // Public Landing Page Smart Support Widget (rate-limited, no auth required, safe Borhan-only scope)
  const supportRateMap = new Map<string, { count: number; resetAt: number }>();

  function buildLocalBorhanSupportReply(q: string): string {
    const text = q.toLowerCase();
    if (text.includes('ثبت') || text.includes('ورود') || text.includes('حساب') || text.includes('رایگان')) {
      return 'برای شروع کافی است روی دکمه «شروع یادگیری» یا «ورود / ثبت‌نام» در بالای صفحه بزنید، نقش خود را (دانش‌آموز، دبیر یا مدیر مدرسه) انتخاب کنید و اگر دانش‌آموز هستید پایه هفتم، هشتم یا نهم را مشخص نمایید تا تمام درسنامه‌ها، بازی‌های ریاضی، آزمون‌ساز و آزمایشگاه‌ها برایتان باز شود.';
    }
    if (text.includes('بازی') || text.includes('سرگرم') || text.includes('چالش')) {
      return 'در پنل دانش‌آموز تب اختصاصی «بازی‌های ریاضی» شامل ۲۴ بازی تعاملی و فکری (نبرد معادله، شکارچی اعداد اول، رادار مختصات، زاویه‌سنج لیزری، کارت‌های کسر هم‌ارز و ...) دقیقاً مطابق کتاب درسی پایه‌های هفتم، هشتم و نهم قرار دارد.';
    }
    if (text.includes('تعیین سطح') || text.includes('پایه قبل') || text.includes('کارنامه')) {
      return 'آزمون تعیین سطح تطبیقی برهان برای هر پایه، دقیقاً کل کتاب سال قبل را می‌سنجد (هفتمی‌ها از ششم، هشتمی‌ها از هفتم، و نهمی‌ها از هشتم). در پایان نمره از ۲۰، نقشه ارتباط پیش‌نیازها با فصل‌های سال جدید و پاسخنامه تشریحی کامل دریافت می‌کنید.';
    }
    if (text.includes('آزمون‌ساز') || text.includes('آزمون ساز')) {
      return 'در «آزمون‌ساز شخصی» دانش‌آموز پایه، فصل، سطح دشواری و تعداد سؤال را انتخاب می‌کند؛ سؤالات از بانک سؤال واحد برهان انتخاب می‌شوند و اگر تعداد کافی در بانک نباشد، هوش مصنوعی همان لحظه سؤالات کمبود را طراحی کرده و برای دفعات بعد در بانک سؤال واحد ذخیره می‌کند.';
    }
    if (text.includes('بانک') || text.includes('سؤال') || text.includes('سوال') || text.includes('محرمانه')) {
      return 'برهان دارای یک بانک سؤال واحد و یکپارچه برای ریاضی هفتم، هشتم و نهم است که به‌طور مداوم با سؤالات استاندارد کتاب درسی، سؤالات دبیران و سؤالات طراحی‌شده با هوش مصنوعی کامل‌تر می‌شود. دبیران می‌توانند هر سؤال را عمومی یا محرمانه ثبت کنند.';
    }
    if (text.includes('آزمون') || text.includes('pdf') || text.includes('چاپ') || text.includes('دبیر')) {
      return 'دبیران در برهان در ۳ قدم ساده آزمون می‌سازند: ۱) عنوان و پایه، ۲) افزودن سؤال دستی، از بانک سؤال واحد یا با هوش مصنوعی، و ۳) انتشار آنلاین برای کلاس یا دریافت خروجی PDF استاندارد A4 همراه با پاسخنامه تشریحی.';
    }
    if (text.includes('آزمایشگاه') || text.includes('شبیه') || text.includes('هندسه')) {
      return 'برهان دارای ۸۵ آزمایشگاه تعاملی SVG ویژه متوسطه اول است (از فیثاغورس، کسرها و زاویه عقربه‌های ساعت تا دستگاه معادلات، نمودار خط، احجام و مثلثات قائم‌الزاویه) تا مفاهیم ریاضی را به‌صورت دیداری لمس کنید.';
    }
    if (text.includes('کلاس') || text.includes('ویدیو') || text.includes('آپارات') || text.includes('تکلیف')) {
      return 'دبیر پس از ساخت کلاس، یک کد دعوت اختصاصی می‌گیرد. دانش‌آموزان با وارد کردن آن کد عضو کلاس می‌شوند و در هاب کلاس به تکالیف (با امکان آپلود فایل PDF یا عکس تا ۵ مگابایت)، ویدیوهای آپارات و یوتیوب، پیام‌های کلاسی و آزمون‌ها دسترسی دارند.';
    }
    return 'سلام! من پشتیبان هوشمند «برهان» هستم (ویژه ریاضی پایه‌های هفتم، هشتم و نهم). می‌توانید درباره «درسنامه‌های فصلی»، «۲۴ بازی ریاضی»، «آزمون‌ساز و بانک سؤال واحد»، «آزمون تعیین سطح از پایه قبل»، «طراحی آزمون و PDF برای دبیران» یا «۸۵ آزمایشگاه تعاملی» از من بپرسید.';
  }

  router.post('/public-support', async (req, res) => {
    const ip = String(req.ip || req.socket?.remoteAddress || 'unknown');
    const now = Date.now();
    const bucket = supportRateMap.get(ip);
    if (bucket && now < bucket.resetAt) {
      if (bucket.count >= 25) {
        res.status(429).json({ error: 'تعداد پیام‌ها بیش از حد مجاز است. لطفاً یک دقیقه دیگر دوباره تلاش کنید.' });
        return;
      }
      bucket.count += 1;
    } else {
      supportRateMap.set(ip, { count: 1, resetAt: now + 60_000 });
    }

    const message = String(req.body?.message || '').trim();
    if (!message || message.length < 2) {
      res.status(400).json({ error: 'لطفاً پرسش خود را بنویسید.' });
      return;
    }
    if (message.length > 400) {
      res.status(400).json({ error: 'متن پرسش نباید بیشتر از ۴۰۰ کاراکتر باشد.' });
      return;
    }

    try {
      const provider = getActiveLLMProvider();
      const systemInstruction = `شما پشتیبان هوشمند و خوش‌برخورد سامانه آموزشی ریاضی «برهان» ویژه مقطع متوسطه اول (پایه‌های هفتم، هشتم و نهم) هستید.
پاسخ‌های کوتاه، روشن، فارسی روان (حداکثر ۳ تا ۴ جمله) و دقیق درباره امکانات سامانه بدهید:
- درسنامه‌های جامع کتاب درسی پایه‌های ۷، ۸ و ۹ با تمرین تستی قفل‌گشایی هر قسمت
- ۲۴ بازی تعاملی ریاضی متناسب با کتاب درسی متوسطه اول برای دانش‌آموزان
- آزمون تعیین سطح تطبیقی از پایه قبل با کارنامه از ۲۰ و نقشه پیش‌نیازها
- آزمون‌ساز شخصی متصل به بانک سؤال واحد (با تکمیل خودکار از طریق هوش مصنوعی و ذخیره مستقیم در بانک) و ۸۵ آزمایشگاه تعاملی
- دستیار هوشمند دانش‌آموز و دبیر با قابلیت ارسال تصویر و فایل PDF
- پنل دبیر با ساخت آزمون ۳ مرحله‌ای، طراحی سؤال و درسنامه هوشمند، بانک سؤال واحد (عمومی و محرمانه)، خروجی PDF استاندارد و کلاس
- پنل مدیر مدرسه (بدون دسترسی به بانک سؤال) برای مدیریت دبیران، کلاس‌ها و گزارش‌ها.
اگر سؤال خارج از ریاضی متوسطه اول یا برهان بود، محترمانه کاربر را به امکانات سامانه راهنمایی کنید.`;

      const reply = await provider.generateChat({
        systemInstruction,
        history: [],
        userMessage: message,
      });
      res.json({ reply: reply.text, source: 'ai' });
    } catch {
      res.json({ reply: buildLocalBorhanSupportReply(message), source: 'smart_guide' });
    }
  });

  return router;
}
