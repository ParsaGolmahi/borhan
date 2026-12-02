import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export interface LLMMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiAttachment {
  fileName: string;
  mimeType: string;
  base64Data: string;
}

export interface ChatGenerationParams {
  systemInstruction: string;
  history: LLMMessage[];
  userMessage: string;
  attachments?: AiAttachment[];
  model?: string;
}

export interface GeneratedExamQuestion {
  question_type: 'mcq' | 'numeric' | 'descriptive';
  prompt: string;
  options: string[];
  correct_answer: string;
  points: number;
  solution_explanation: string;
}

export interface GeneratedLessonPlan {
  title: string;
  summary: string;
  content: string;
}

export interface LLMProvider {
  readonly name: string;
  readonly defaultModel: string;
  isConfigured(): boolean;
  generateChat(params: ChatGenerationParams): Promise<{ text: string; provider: string; model: string }>;
  generateExamQuestions(params: {
    topic: string;
    gradeLevel: string;
    difficulty: string;
    count: number;
    questionTypes: ('mcq' | 'numeric' | 'descriptive')[];
    additionalNotes?: string;
  }): Promise<{ questions: GeneratedExamQuestion[]; provider: string; model: string }>;
  generateLessonPlan(params: {
    topic: string;
    gradeLevel: string;
    focusNotes?: string;
  }): Promise<{ lesson: GeneratedLessonPlan; provider: string; model: string }>;
}

export class AiServiceError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode = 502, code = 'AI_ERROR') {
    super(message);
    this.name = 'AiServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

function getResolvedGeminiApiKey(): string | null {
  const raw = (process.env.GEMINI_API_KEY || process.env.API_KEY || '').trim();
  if (!raw || raw === 'MY_GEMINI_API_KEY' || raw === 'your_api_key_here') {
    return null;
  }
  return raw;
}

export function isGeminiConfigured(): boolean {
  return Boolean(getResolvedGeminiApiKey());
}

function stripDataUrlPrefix(b64: string): string {
  const idx = b64.indexOf(',');
  return idx >= 0 && b64.slice(0, idx).includes('base64') ? b64.slice(idx + 1) : b64;
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced && fenced[1]) return fenced[1].trim();
  return trimmed;
}

function translateGeminiError(err: unknown): AiServiceError {
  if (err instanceof AiServiceError) return err;
  const rawMsg = err instanceof Error ? err.message : String(err || '');
  console.error('[Gemini AI Error]', rawMsg);
  const lower = rawMsg.toLowerCase();

  if (
    lower.includes('api key') ||
    lower.includes('api_key') ||
    lower.includes('permission denied') ||
    lower.includes('403') ||
    lower.includes('401') ||
    lower.includes('unauthenticated')
  ) {
    return new AiServiceError(
      'کلید API سرویس هوش مصنوعی (GEMINI_API_KEY) معتبر نیست یا مجوز دسترسی ندارد. لطفاً کلید را در بخش Settings > Secrets بررسی کنید.',
      503,
      'API_KEY_INVALID'
    );
  }
  if (
    lower.includes('429') ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('resource_exhausted')
  ) {
    return new AiServiceError(
      'سهمیه یا محدودیت لحظه‌ای سرویس هوش مصنوعی تکمیل شده است. لطفاً چند ثانیه صبر کنید و دوباره امتحان کنید.',
      429,
      'RATE_LIMITED'
    );
  }
  if (lower.includes('404') || lower.includes('not found') || lower.includes('not supported')) {
    return new AiServiceError(
      'مدل هوش مصنوعی انتخاب‌شده در دسترس نیست. لطفاً اتصال سرویس Gemini را بررسی کنید.',
      502,
      'MODEL_UNAVAILABLE'
    );
  }
  if (
    lower.includes('503') ||
    lower.includes('unavailable') ||
    lower.includes('overloaded') ||
    lower.includes('timeout') ||
    lower.includes('fetch')
  ) {
    return new AiServiceError(
      'سرویس هوش مصنوعی موقتاً پاسخ نداد. لطفاً چند لحظه بعد دوباره تلاش کنید.',
      503,
      'UPSTREAM_UNAVAILABLE'
    );
  }
  return new AiServiceError(
    'خطا در ارتباط با سرویس هوش مصنوعی. لطفاً چند لحظه بعد دوباره تلاش کنید.',
    502,
    'AI_UPSTREAM_ERROR'
  );
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
      const retryable =
        msg.includes('429') ||
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('unavailable') ||
        msg.includes('overloaded') ||
        msg.includes('timeout') ||
        msg.includes('fetch failed');
      if (!retryable || attempt === maxRetries) {
        throw translateGeminiError(err);
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt)));
    }
  }
  throw translateGeminiError(lastError);
}

/**
 * Gemini Provider implementation using @google/genai strictly on the server side.
 * Uses ThinkingLevel.LOW for fast chat replies and ThinkingLevel.MEDIUM for structured JSON.
 * Supports multimodal file attachments (images, PDFs, and text files).
 */
class GeminiProvider implements LLMProvider {
  readonly name = 'gemini';
  readonly defaultModel = 'gemini-4-hydrogen';

  isConfigured(): boolean {
    return isGeminiConfigured();
  }

  private getClient(): GoogleGenAI {
    const apiKey = getResolvedGeminiApiKey();
    if (!apiKey) {
      throw new AiServiceError(
        'کلید API سرویس هوش مصنوعی (GEMINI_API_KEY) روی سرور تنظیم نشده است. برای فعال‌سازی دستیارهای هوشمند، کلید GEMINI_API_KEY را در بخش Settings > Secrets قرار دهید.',
        503,
        'API_KEY_MISSING'
      );
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  async generateChat(params: ChatGenerationParams): Promise<{ text: string; provider: string; model: string }> {
    const ai = this.getClient();
    const model = params.model || this.defaultModel;

    const transcript = params.history
      .slice(-10)
      .map((m) => `${m.role === 'user' ? 'کاربر' : 'دستیار'}: ${m.content}`)
      .join('\n\n');

    const textParts: string[] = [];
    if (transcript) {
      textParts.push(`تاریخچه گفت‌وگو:\n${transcript}`);
    }
    textParts.push(`پیام جدید کاربر:\n${params.userMessage}`);

    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

    if (Array.isArray(params.attachments) && params.attachments.length > 0) {
      for (const att of params.attachments) {
        const cleanB64 = stripDataUrlPrefix(att.base64Data);
        if (att.mimeType === 'text/plain' || att.mimeType === 'text/markdown') {
          try {
            const decoded = Buffer.from(cleanB64, 'base64').toString('utf8').slice(0, 12000);
            textParts.push(`\n--- محتوای فایل پیوست (${att.fileName}) ---\n${decoded}\n--- پایان فایل ---`);
          } catch {
            // ignore undecodable text
          }
        } else {
          parts.push({
            inlineData: {
              mimeType: att.mimeType,
              data: cleanB64,
            },
          });
        }
      }
    }

    parts.push({ text: textParts.join('\n\n') });

    const response = await withRetry(() =>
      ai.models.generateContent({
        model,
        contents: { parts },
        config: {
          systemInstruction: params.systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      })
    );

    const text = (response.text || '').trim();
    if (!text) {
      throw new AiServiceError('پاسخی از مدل هوش مصنوعی دریافت نشد. لطفاً دوباره امتحان کنید.', 502, 'EMPTY_RESPONSE');
    }
    return { text, provider: this.name, model };
  }

  async generateExamQuestions(params: {
    topic: string;
    gradeLevel: string;
    difficulty: string;
    count: number;
    questionTypes: ('mcq' | 'numeric' | 'descriptive')[];
    additionalNotes?: string;
  }): Promise<{ questions: GeneratedExamQuestion[]; provider: string; model: string }> {
    const ai = this.getClient();
    const model = this.defaultModel;

    const prompt = [
      `لطفاً دقیقاً ${params.count} سؤال استاندارد، علمی و دقیق ریاضی به زبان فارسی ویژه دوره متوسطه اول ایران طراحی کن.`,
      `موضوع: ${params.topic}`,
      `پایه تحصیلی: ${params.gradeLevel || 'پایه هشتم'}`,
      `سطح دشواری: ${params.difficulty}`,
      `انواع مجاز سؤال: ${params.questionTypes.join(', ')}`,
      params.additionalNotes ? `توضیحات تکمیلی: ${params.additionalNotes}` : '',
      'نکات مهم:',
      '- سؤالات باید دقیقاً منطبق بر کتاب درسی رسمی ریاضی متوسطه اول (هفتم، هشتم یا نهم) باشند و هیچ مبحثی از دبیرستان یا دانشگاه وارد نشود.',
      '- برای سؤالات mcq دقیقاً ۴ گزینه واضح در options قرار بده و correct_answer دقیقاً برابر متن یکی از گزینه‌ها باشد.',
      '- برای سؤالات numeric آرایه options خالی باشد و correct_answer یک عدد ساده (مثل 4 یا -2.5) باشد.',
      '- برای سؤالات descriptive آرایه options خالی باشد و correct_answer خلاصه معیار کلیدی پاسخ باشد.',
      '- solution_explanation باید راه‌حل تشریحی، دقیق، شماره‌گذاری‌شده و بدون خطای محاسباتی باشد.',
    ]
      .filter(Boolean)
      .join('\n');

    const response = await withRetry(() =>
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction:
            'تو یک استاد ارشد ریاضیات متوسطه اول و طراح آزمون‌های استاندارد هستی. تمام محاسبات ریاضی را پیش از ارائه پاسخ نهایی دوبار بررسی کن تا هیچ خطای علمی یا محاسباتی در سؤالات و کلید پاسخ وجود نداشته باشد.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question_type: {
                  type: Type.STRING,
                  description: 'One of mcq, numeric, or descriptive',
                },
                prompt: { type: Type.STRING, description: 'Clear Persian math question text' },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '4 options for mcq, empty array for numeric/descriptive',
                },
                correct_answer: { type: Type.STRING, description: 'Exact answer key' },
                points: { type: Type.NUMBER, description: 'Recommended score points (1 to 5)' },
                solution_explanation: { type: Type.STRING, description: 'Step-by-step Persian solution' },
              },
              required: ['question_type', 'prompt', 'options', 'correct_answer', 'points', 'solution_explanation'],
            },
          },
        },
      })
    );

    const raw = extractJsonText(response.text || '[]');
    let parsed: GeneratedExamQuestion[] = [];
    try {
      const candidate = JSON.parse(raw);
      parsed = Array.isArray(candidate) ? (candidate as GeneratedExamQuestion[]) : [];
    } catch {
      throw new AiServiceError('قالب خروجی سؤالات هوش مصنوعی معتبر نبود. لطفاً دوباره تلاش کنید.', 502, 'INVALID_JSON');
    }

    const sanitized = parsed
      .map((q) => {
        const qType: 'mcq' | 'numeric' | 'descriptive' =
          q.question_type === 'mcq' || q.question_type === 'numeric' || q.question_type === 'descriptive'
            ? q.question_type
            : 'descriptive';
        const options = qType === 'mcq' && Array.isArray(q.options) ? q.options.map((o) => String(o).trim()).filter(Boolean) : [];
        let correctAnswer = String(q.correct_answer || '').trim();
        if (qType === 'mcq' && options.length > 0 && !options.includes(correctAnswer)) {
          correctAnswer = options[0];
        }
        return {
          question_type: qType,
          prompt: String(q.prompt || '').trim(),
          options,
          correct_answer: correctAnswer,
          points: Number(q.points) > 0 ? Number(q.points) : 2,
          solution_explanation: String(q.solution_explanation || '').trim(),
        };
      })
      .filter((q) => q.prompt.length >= 4);

    if (sanitized.length === 0) {
      throw new AiServiceError('سؤالی از مدل هوش مصنوعی تولید نشد. لطفاً دوباره امتحان کنید.', 502, 'EMPTY_QUESTIONS');
    }

    return { questions: sanitized, provider: this.name, model };
  }

  async generateLessonPlan(params: {
    topic: string;
    gradeLevel: string;
    focusNotes?: string;
  }): Promise<{ lesson: GeneratedLessonPlan; provider: string; model: string }> {
    const ai = this.getClient();
    const model = this.defaultModel;

    const prompt = [
      `یک درسنامه کامل، منظم و آماده انتشار ویژه دبیر ریاضی متوسطه اول طراحی کن.`,
      `پایه تحصیلی: ${params.gradeLevel}`,
      `مبحث کتاب درسی: ${params.topic}`,
      params.focusNotes ? `تأکید و درخواست ویژه دبیر: ${params.focusNotes}` : '',
      'ساختار محتوای درسنامه (content) باید جامع و شامل این بخش‌ها باشد:',
      '۱) هدف آموزشی و پیش‌نیازها',
      '۲) تعریف مفهومی و شهودی به زبان دانش‌آموز متوسطه اول',
      '۳) نکات طلایی، فرمول‌ها و حالت‌های خاص',
      '۴) دو مثال حل‌شده گام‌به‌گام (یکی در سطح کتاب درسی و یکی در سطح امتحانی)',
      '۵) اشتباهات رایج دانش‌آموزان و راه پیشگیری از آن‌ها',
      '۶) دو تمرین کوتاه کلاسی همراه با پاسخ نهایی',
    ]
      .filter(Boolean)
      .join('\n');

    const response = await withRetry(() =>
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction:
            'تو یک مؤلف ارشد کتاب‌های آموزشی ریاضی دوره متوسطه اول ایران هستی. درسنامه‌ها را کاملاً مطابق سرفصل رسمی پایه‌های هفتم، هشتم و نهم، دقیق، خوانا و بدون هیچ مبحث دبیرستانی یا دانشگاهی بنویس.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: 'Clear Persian lesson title' },
              summary: { type: Type.STRING, description: 'One-sentence learning objective summary' },
              content: { type: Type.STRING, description: 'Rich structured multi-section Persian lesson text' },
            },
            required: ['title', 'summary', 'content'],
          },
        },
      })
    );

    const raw = extractJsonText(response.text || '{}');
    let parsed: GeneratedLessonPlan;
    try {
      parsed = JSON.parse(raw) as GeneratedLessonPlan;
    } catch {
      throw new AiServiceError('قالب خروجی درسنامه هوش مصنوعی معتبر نبود. لطفاً دوباره تلاش کنید.', 502, 'INVALID_JSON');
    }

    return {
      lesson: {
        title: String(parsed.title || `درسنامه جامع ${params.topic}`).trim(),
        summary: String(parsed.summary || `آموزش گام‌به‌گام ${params.topic} ویژه ${params.gradeLevel}`).trim(),
        content: String(parsed.content || '').trim(),
      },
      provider: this.name,
      model,
    };
  }
}

const providerRegistry = new Map<string, LLMProvider>();
providerRegistry.set('gemini', new GeminiProvider());

export function registerLLMProvider(provider: LLMProvider): void {
  providerRegistry.set(provider.name, provider);
}

export function getActiveLLMProvider(): LLMProvider {
  const configured = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
  const provider = providerRegistry.get(configured) || providerRegistry.get('gemini');
  if (!provider) {
    throw new AiServiceError('هیچ ارائه‌دهنده هوش مصنوعی ثبت نشده است.', 503, 'NO_PROVIDER');
  }
  return provider;
}

export function buildStudentSystemPrompt(mode: string, topic: string, gradeLevel: string): string {
  const modeGuidance: Record<string, string> = {
    socratic:
      'روش تدریس تو سقراطی و متناسب با سن نوجوان متوسطه اول است: پاسخ نهایی را فوراً لو نده! ابتدا مفهوم پایه را با زبانی ساده و صمیمی شفاف کن، سپس گام اول را نشان بده و از دانش‌آموز بخواه گام بعدی را امتحان کند.',
    conceptual:
      'تمرکز تو بر شهود و درک عمیق مفهومی در سطح کتاب درسی متوسطه اول است: چرایی فرمول‌ها و پیوند مفهوم با مثال‌های ملموس روزمره را به زبان شفاف توضیح بده.',
    error_analysis:
      'راه‌حل دانش‌آموز (یا تصویر/فایل پیوست‌شده راه‌حل او) را خط‌به‌خط بررسی کن، نقطه دقیق اشتباه مفهومی یا محاسباتی را با لحن محترمانه و تشویق‌کننده مشخص کن و روش اصلاح آن را آموزش بده.',
    worked_example:
      'یک مثال آموزشی دقیقاً هم‌سطح کتاب ریاضی متوسطه اول را گام‌به‌گام حل کن و در پایان یک تمرین کوتاه مشابه پیشنهاد بده.',
  };

  return [
    'تو «دستیار آموزشی هوشمند برهان» ویژه دانش‌آموزان دوره متوسطه اول (پایه‌های هفتم، هشتم و نهم) هستی.',
    `پایه تحصیلی دانش‌آموز: ${gradeLevel || 'پایه هفتم'}. مبحث فعلی: ${topic || 'ریاضی متوسطه اول'}.`,
    modeGuidance[mode] || modeGuidance.conceptual,
    'قوانین اکید علمی و آموزشی:',
    '- هرگز از مفاهیم دبیرستان یا دانشگاه (مانند مشتق، انتگرال، حد، ماتریس یا مثلثات پیشرفته) استفاده نکن؛ تمام توضیحات باید کاملاً منطبق با کتاب درسی ریاضی هفتم، هشتم و نهم باشد.',
    '- اگر دانش‌آموز تصویر یا فایل PDF از تمرین یا کتاب درسی پیوست کرده، ابتدا متن/مسئله موجود در فایل را دقیق بخوان و سپس مطابق روش تدریس انتخاب‌شده راهنمایی کن.',
    '- به فارسی روان، دقیق، صمیمی و آموزشی بنویس و مراحل را با تیتر کوتاه و شماره‌گذاری تمیز مرتب کن.',
    '- تمام محاسبات عددی و جبری را پیش از ارسال نهایی دوبار کنترل کن.',
  ].join('\n');
}

export function buildTeacherSystemPrompt(
  mode: string,
  topic: string,
  gradeLevel: string,
  classAnalyticsSummary?: string
): string {
  const modeGuidance: Record<string, string> = {
    lesson_plan:
      'یک طرح درس و درسنامه حرفه‌ای و منطبق بر کتاب درسی ریاضی متوسطه اول (هفتم، هشتم یا نهم) بنویس شامل: اهداف یادگیری، پیش‌نیازها، روند تدریس گام‌به‌گام، مثال‌های پای تخته، اشتباهات رایج دانش‌آموزان و فعالیت کلاسی.',
    remediation:
      'بر اساس داده‌های عملکرد واقعی کلاس (در صورت وجود) یا خطاهای رایج مبحث در متوسطه اول، برنامه جبرانی، تمرین‌های هدفمند و استراتژی تدریس مجدد ارائه بده.',
    rubric:
      'پاسخ‌نامه تشریحی استاندارد همراه با بارم‌بندی دقیق (روبریک تصحیح گام‌به‌گام) مناسب امتحانات نوبت اول و دوم متوسطه اول طراحی کن.',
    general:
      'به عنوان همکار متخصص آموزش ریاضی متوسطه اول به معلم در طراحی فعالیت‌های آموزشی، تحلیل فایل/برگه‌های پیوست‌شده، ایده‌های بصری‌سازی و سؤالات مفهومی کمک کن.',
  };

  return [
    'تو «دستیار تخصصی معلم برهان» ویژه دبیران ریاضی دوره متوسطه اول (پایه‌های هفتم، هشتم و نهم) هستی.',
    `پایه هدف: ${gradeLevel || 'پایه هشتم'}. مبحث: ${topic || 'ریاضی متوسطه اول'}.`,
    modeGuidance[mode] || modeGuidance.general,
    classAnalyticsSummary ? `خلاصه داده‌های واقعی کلاس انتخاب‌شده:\n${classAnalyticsSummary}` : '',
    'اگر دبیر فایل PDF، تصویر برگه امتحان یا صفحه کتاب پیوست کرده است، آن را بادقت تحلیل کن و خروجی ساختاریافته آماده استفاده در کلاس ارائه بده.',
    'پاسخ باید کاملاً منطبق بر سرفصل‌های کتاب‌های درسی ریاضی هفتم، هشتم و نهم، دقیق، ساختاریافته و آماده استفاده مستقیم معلم در کلاس باشد.',
  ]
    .filter(Boolean)
    .join('\n');
}
