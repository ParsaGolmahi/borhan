import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookPlus,
  Check,
  Copy,
  FilePlus2,
  FileText,
  History,
  Library,
  MessageSquare,
  Paperclip,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { MIDDLE_SCHOOL_GRADES } from '../../math/curriculumData';
import type {
  AIConversation,
  AIMessage,
  ClassItem,
  ExamItem,
  GeneratedQuestionDraft,
} from '../../types';
import { MathMarkdown } from '../ui/MathMarkdown';
import { EmptyState, PageHeader } from '../ui/Primitives';

interface PendingAttachment {
  id: string;
  name: string;
  mimeType: string;
  base64Data: string;
  previewUrl?: string;
}

const ALLOWED_ATTACHMENT_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
  'text/plain',
  'text/markdown',
]);
const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;

const TEACHER_FOLLOWUPS = [
  'بارم‌بندی دقیق از ۲۰ بنویس',
  'سطح چالشی‌تر اضافه کن',
  '۳ سؤال تستی استخراج کن',
  'خطاهای رایج دانش‌آموزان را بگو',
];

const TEACHER_MODES = [
  { id: 'lesson_plan', label: 'طرح درس و درسنامه' },
  { id: 'remediation', label: 'برنامه جبرانی کلاس' },
  { id: 'rubric', label: 'بارم‌بندی و روبریک' },
  { id: 'general', label: 'ایده و فعالیت کلاسی' },
] as const;

const TEACHER_STARTERS = [
  {
    title: 'طرح درس ۴۵ دقیقه‌ای فیثاغورس',
    topic: 'قضیه فیثاغورس',
    grade: 'پایه هشتم',
    mode: 'lesson_plan',
    prompt:
      'یک طرح درس ۴۵ دقیقه‌ای جذاب برای تدریس مفهومی قضیه فیثاغورس پایه هشتم همراه با مثال پای تخته و خطاهای رایج طراحی کن.',
  },
  {
    title: 'روبریک تصحیح امتحان نوبت اول',
    topic: 'اتحادها و تجزیه',
    grade: 'پایه نهم',
    mode: 'rubric',
    prompt:
      'یک بارم‌بندی تشریحی دقیق از ۲۰ نمره برای آزمون فصل اتحادها و تجزیه پایه نهم با جزئیات ریزنمره هر مرحله بنویس.',
  },
  {
    title: 'تمرین جبرانی عددهای صحیح',
    topic: 'عددهای صحیح',
    grade: 'پایه هفتم',
    mode: 'remediation',
    prompt:
      'بعضی دانش‌آموزان پایه هفتم در جمع و تفریق اعداد منفی اشتباه علامت دارند. یک بسته تمرینی جبرانی ۵ مرحله‌ای پیشنهاد بده.',
  },
  {
    title: 'فعالیت گروهی آمار و نمودار',
    topic: 'آمار و احتمال',
    grade: 'پایه هشتم',
    mode: 'general',
    prompt:
      'یک فعالیت گروهی ۱۵ دقیقه‌ای داخل کلاس برای آموزش عملی نمودار دایره‌ای و دامنه تغییرات طراحی کن.',
  },
];

function safeCopyText(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(
      () => true,
      () => false
    );
  }
  return Promise.resolve(false);
}

function readFileAsAttachment(file: File): Promise<PendingAttachment> {
  return new Promise((resolve, reject) => {
    const mimeType = file.type || (file.name.endsWith('.txt') ? 'text/plain' : '');
    if (!ALLOWED_ATTACHMENT_MIME.has(mimeType)) {
      reject(new Error('فرمت فایل باید تصویر (PNG/JPG/WEBP)، فایل PDF یا متن TXT باشد.'));
      return;
    }
    if (file.size > MAX_ATTACHMENT_BYTES) {
      reject(new Error('حجم هر فایل پیوست حداکثر ۴ مگابایت می‌تواند باشد.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('خواندن فایل انتخاب‌شده ناموفق بود.'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx < 0) {
        reject(new Error('فرمت داده فایل نامعتبر است.'));
        return;
      }
      resolve({
        id: `tatt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        mimeType,
        base64Data: dataUrl.slice(commaIdx + 1),
        previewUrl: mimeType.startsWith('image/') ? dataUrl : undefined,
      });
    };
    reader.readAsDataURL(file);
  });
}

export function TeacherAICopilot({
  classes,
  exams,
  onDataUpdated,
}: {
  classes: ClassItem[];
  exams: ExamItem[];
  onDataUpdated: () => void;
}) {
  const [workspace, setWorkspace] = useState<'copilot' | 'generator'>('copilot');
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);

  // Question generator state
  const [genTopic, setGenTopic] = useState('قضیه فیثاغورس و مثلث قائم‌الزاویه');
  const [genGrade, setGenGrade] = useState<string>('پایه هشتم');
  const [genDifficulty, setGenDifficulty] = useState('متوسط');
  const [genCount, setGenCount] = useState(4);
  const [genNotes, setGenNotes] = useState('');
  const [genTypes, setGenTypes] = useState<('mcq' | 'numeric' | 'descriptive')[]>([
    'mcq',
    'numeric',
    'descriptive',
  ]);
  const [drafts, setDrafts] = useState<GeneratedQuestionDraft[]>([]);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  const [targetExamId, setTargetExamId] = useState<string>(exams[0]?.id || '');
  const [importStatus, setImportStatus] = useState('');

  // Chat copilot state
  const [conversations, setConversations] = useState<AIConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [mode, setMode] = useState<string>('lesson_plan');
  const [topic, setTopic] = useState('اتحادها و تجزیه');
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
  const [showMobileHistory, setShowMobileHistory] = useState(false);
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState('');
  const [savedLessonNotice, setSavedLessonNotice] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!targetExamId && exams.length > 0) {
      setTargetExamId(exams[0].id);
    }
  }, [exams, targetExamId]);

  useEffect(() => {
    apiRequest<{ configured: boolean }>('/api/ai/status')
      .then((res) => setAiConfigured(Boolean(res?.configured)))
      .catch(() => setAiConfigured(null));
  }, []);

  const loadConversations = async () => {
    try {
      const data = await apiRequest<{ conversations: AIConversation[] }>(
        '/api/ai/conversations?type=teacher_copilot'
      );
      setConversations(Array.isArray(data?.conversations) ? data.conversations : []);
    } catch {
      // ignore initial fetch failure
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, sending]);

  const toggleType = (t: 'mcq' | 'numeric' | 'descriptive') => {
    setGenTypes((prev) =>
      prev.includes(t) ? (prev.length > 1 ? prev.filter((x) => x !== t) : prev) : [...prev, t]
    );
  };

  const handleGenerateQuestions = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenError('');
    setImportStatus('');
    setGenerating(true);
    try {
      const res = await apiRequest<{ questions: GeneratedQuestionDraft[] }>(
        '/api/ai/teacher/generate-questions',
        {
          method: 'POST',
          body: {
            topic: genTopic,
            gradeLevel: genGrade,
            difficulty: genDifficulty,
            count: genCount,
            questionTypes: genTypes,
            additionalNotes: genNotes,
          },
        }
      );
      if (!res || !Array.isArray(res.questions)) {
        throw new Error('پاسخ معتبری از سرویس طراحی سؤال دریافت نشد. لطفاً دوباره تلاش کنید.');
      }
      setDrafts(res.questions);
      setAiConfigured(true);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'خطا در تولید سؤالات.');
    } finally {
      setGenerating(false);
    }
  };

  const handleImportToExam = async () => {
    if (!targetExamId || drafts.length === 0) return;
    setGenError('');
    setImportStatus('');
    try {
      const res = await apiRequest<{ addedCount: number }>(`/api/exams/${targetExamId}/questions`, {
        method: 'POST',
        body: { questions: drafts },
      });
      setImportStatus(`${res?.addedCount ?? drafts.length} سؤال با موفقیت به آزمون انتخاب‌شده اضافه شد.`);
      onDataUpdated();
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'خطا در انتقال سؤالات به آزمون.');
    }
  };

  const handleSaveToBank = async (visibility: 'public' | 'teachers_only') => {
    if (drafts.length === 0) return;
    setGenError('');
    setImportStatus('');
    try {
      const payload = drafts.map((q) => ({
        gradeLevel: genGrade,
        chapterTopic: genTopic,
        difficulty: genDifficulty === 'آسان' ? 'ساده' : genDifficulty === 'متوسط' ? 'متوسط' : 'سخت',
        questionType: q.question_type,
        prompt: q.prompt,
        options: q.options,
        correctAnswer: q.correct_answer,
        solutionExplanation: q.solution_explanation,
        points: q.points,
        visibility,
        source: 'ai',
      }));
      const res = await apiRequest<{ count: number }>('/api/question-bank', {
        method: 'POST',
        body: { questions: payload },
      });
      setImportStatus(
        `${res?.count ?? payload.length} سؤال با وضعیت «${
          visibility === 'public' ? 'عمومی' : 'محرمانه (فقط دبیران)'
        }» در بانک سؤال واحد ذخیره شد.`
      );
      onDataUpdated();
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'ذخیره در بانک سؤال ناموفق بود.');
    }
  };

  const openConversation = async (id: string) => {
    setChatError('');
    setActiveConvId(id);
    setShowMobileHistory(false);
    try {
      const data = await apiRequest<{ messages: AIMessage[] }>(`/api/ai/conversations/${id}/messages`);
      setMessages(Array.isArray(data?.messages) ? data.messages : []);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'خطا در دریافت تاریخچه گفت‌وگو.');
    }
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setChatError('');
    const remaining = Math.max(0, 2 - attachments.length);
    if (remaining === 0) {
      setChatError('حداکثر ۲ فایل (تصویر صفحه کتاب، برگه امتحان یا PDF) می‌توانید پیوست کنید.');
      return;
    }

    const loaded: PendingAttachment[] = [];
    for (const f of files.slice(0, remaining)) {
      try {
        loaded.push(await readFileAsAttachment(f));
      } catch (err) {
        setChatError(err instanceof Error ? err.message : 'خطا در افزودن فایل.');
      }
    }
    if (loaded.length > 0) setAttachments((prev) => [...prev, ...loaded]);
  };

  const submitChat = async (overrideText?: string) => {
    const rawText = (overrideText ?? input).trim();
    const currentAttachments = overrideText ? [] : attachments;
    const text =
      rawText ||
      (currentAttachments.length > 0
        ? 'لطفاً فایل پیوست‌شده را تحلیل کن و نکات کلیدی، طرح درس یا سؤالات مرتبط استخراج کن.'
        : '');
    if (!text || sending) return;

    setChatError('');
    setSavedLessonNotice('');
    setSending(true);
    const attSummary =
      currentAttachments.length > 0
        ? `\n[پیوست: ${currentAttachments.map((a) => a.name).join('، ')}]`
        : '';
    const tmp: AIMessage = { id: `tmp-${Date.now()}`, role: 'user', content: `${text}${attSummary}` };
    setMessages((prev) => [...prev, tmp]);
    setInput('');
    setAttachments([]);

    try {
      const res = await apiRequest<{ conversationId: string; reply: AIMessage }>(
        '/api/ai/teacher/chat',
        {
          method: 'POST',
          body: {
            conversationId: activeConvId,
            message: text,
            mode,
            topic,
            gradeLevel: genGrade,
            classId: selectedClassId || null,
            attachments: currentAttachments.map((a) => ({
              name: a.name,
              mimeType: a.mimeType,
              base64Data: a.base64Data,
            })),
          },
        }
      );

      if (!res || !res.conversationId || !res.reply) {
        throw new Error('پاسخ معتبری از دستیار دبیر دریافت نشد. لطفاً دوباره تلاش کنید.');
      }

      setActiveConvId(res.conversationId);
      setMessages((prev) => [...prev, res.reply]);
      setAiConfigured(true);
      loadConversations();
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tmp.id));
      setInput(rawText);
      setAttachments(currentAttachments);
      setChatError(err instanceof Error ? err.message : 'خطا در ارتباط با دستیار دبیر.');
    } finally {
      setSending(false);
    }
  };

  const saveReplyAsLesson = async (content: string) => {
    setSavedLessonNotice('');
    try {
      await apiRequest('/api/education/custom-lessons', {
        method: 'POST',
        body: {
          title: `درسنامه و طرح درس: ${topic}`,
          topic,
          gradeLevel: genGrade,
          classId: selectedClassId || null,
          summary: `تدوین‌شده با کمک دستیار تخصصی دبیر (${genGrade})`,
          content,
        },
      });
      setSavedLessonNotice('محتوای انتخاب‌شده با موفقیت در بخش «تولید درسنامه» ذخیره شد.');
      onDataUpdated();
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'خطا در ذخیره درسنامه.');
    }
  };

  const handleCopy = async (id: string, content: string) => {
    const ok = await safeCopyText(content);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    }
  };

  const lastMsg = messages[messages.length - 1];

  return (
    <div className="space-y-5">
      <PageHeader
        title="دستیار هوشمند تخصصی دبیر"
        subtitle="مشاور تدریس با قابلیت بررسی فایل PDF و تصویر برگه امتحانی، تدوین طرح درس، بارم‌بندی و تولید سؤال برای بانک واحد."
        action={
          <div className="flex flex-wrap items-center gap-2">
            {workspace === 'copilot' && (
              <button
                type="button"
                onClick={() => setShowMobileHistory((v) => !v)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl cursor-pointer"
              >
                <History className="w-4 h-4" />
                <span>تاریخچه ({conversations.length})</span>
              </button>
            )}
            <div className="inline-flex items-center gap-1 p-1 bg-slate-200/80 dark:bg-slate-800 rounded-xl text-xs">
              <button
                type="button"
                onClick={() => setWorkspace('copilot')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  workspace === 'copilot'
                    ? 'role-nav-active'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>مشاور تدریس</span>
              </button>
              <button
                type="button"
                onClick={() => setWorkspace('generator')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  workspace === 'generator'
                    ? 'role-nav-active'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>مولد سریع سؤال</span>
              </button>
            </div>
          </div>
        }
      />

      {aiConfigured === false && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 flex items-start gap-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <div className="leading-6">
            برای فعال شدن پاسخگویی زنده هوش مصنوعی، کلید{' '}
            <code className="font-mono font-bold px-1">GEMINI_API_KEY</code> را در بخش{' '}
            <strong>Settings &gt; Secrets</strong> تنظیم کنید.
          </div>
        </div>
      )}

      {workspace === 'copilot' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Teacher History Sidebar — collapsible on mobile */}
          <aside
            className={`${
              showMobileHistory ? 'block' : 'hidden'
            } lg:block lg:col-span-3 surface-card overflow-hidden`}
          >
            <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <MessageSquare className="w-3.5 h-3.5 role-text" />
                <span>نشست‌های مشاوره</span>
              </span>
              <button
                type="button"
                aria-label="گفت‌وگوی جدید دبیر"
                onClick={() => {
                  setActiveConvId(null);
                  setMessages([]);
                  setAttachments([]);
                  setChatError('');
                  setShowMobileHistory(false);
                }}
                className="p-1.5 role-soft-box rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-2.5 max-h-[340px] lg:max-h-[540px] overflow-y-auto">
              {conversations.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 p-4 text-center leading-5">
                  هنوز گفت‌وگویی ذخیره نشده است. یکی از الگوهای آماده را انتخاب کنید.
                </p>
              ) : (
                <ul className="space-y-1">
                  {conversations.map((c) => (
                    <li key={c.id} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openConversation(c.id)}
                        className={`flex-1 text-right px-3 py-2.5 rounded-xl text-xs truncate cursor-pointer transition-colors ${
                          activeConvId === c.id
                            ? 'role-soft-box font-bold'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {c.title}
                      </button>
                      <button
                        type="button"
                        aria-label={`حذف ${c.title}`}
                        onClick={async () => {
                          try {
                            await apiRequest(`/api/ai/conversations/${c.id}`, { method: 'DELETE' });
                            if (activeConvId === c.id) {
                              setActiveConvId(null);
                              setMessages([]);
                            }
                            loadConversations();
                          } catch {
                            // ignore
                          }
                        }}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>

          {/* Main Teacher Chat Canvas */}
          <div className="lg:col-span-9 surface-card overflow-hidden flex flex-col min-h-[540px]">
            <div className="p-3.5 sm:p-5 bg-slate-50/80 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 space-y-3">
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5">
                {TEACHER_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`px-3 py-2 text-xs font-bold rounded-xl border whitespace-nowrap cursor-pointer transition-colors ${
                      mode === m.id
                        ? 'role-nav-active border-transparent'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <select
                  aria-label="پایه هدف تدریس"
                  value={genGrade}
                  onChange={(e) => setGenGrade(e.target.value)}
                  className="text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl px-3 py-2"
                >
                  {MIDDLE_SCHOOL_GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
                <input
                  aria-label="مبحث تدریس"
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl px-3 py-2"
                  placeholder="مبحث کتاب درسی..."
                />
                <select
                  aria-label="اتصال به داده‌های واقعی کلاس"
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl px-3 py-2"
                >
                  <option value="">بدون اتصال به کلاس خاص</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      کلاس: {c.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {savedLessonNotice && (
              <div className="mx-4 sm:mx-5 mt-4 p-3.5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>{savedLessonNotice}</span>
              </div>
            )}

            <div className="flex-1 p-4 sm:p-6 space-y-5 overflow-y-auto max-h-[450px] bg-white dark:bg-slate-900">
              {messages.length === 0 ? (
                <div className="py-3 space-y-5">
                  <div className="text-center max-w-lg mx-auto space-y-2">
                    <div className="w-11 h-11 rounded-2xl role-soft-box mx-auto flex items-center justify-center">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <h2 className="text-base font-black text-slate-950 dark:text-white">
                      همکار هوشمند تدریس ریاضی متوسطه اول
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-6">
                      طرح درس، بارم‌بندی یا برنامه جبرانی بخواهید، یا تصویر صفحه کتاب و فایل PDF
                      برگه امتحان را پیوست کنید تا تحلیل شود.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-3xl mx-auto">
                    {TEACHER_STARTERS.map((st) => (
                      <button
                        key={st.title}
                        type="button"
                        onClick={() => {
                          setGenGrade(st.grade);
                          setTopic(st.topic);
                          setMode(st.mode);
                          setInput(st.prompt);
                        }}
                        className="text-right p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 hover:border-emerald-400 dark:hover:border-emerald-500 hover:bg-white dark:hover:bg-slate-800 transition-all space-y-1.5 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                            {st.title}
                          </span>
                          <span className="text-[10px] font-bold role-text">{st.grade}</span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-5 line-clamp-2">
                          {st.prompt}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((m) => {
                  const isUser = m.role === 'user';
                  return (
                    <div key={m.id} className={`flex ${isUser ? 'justify-start' : 'justify-end'}`}>
                      <div
                        className={`max-w-[92%] sm:max-w-[90%] rounded-2xl px-4 py-3.5 space-y-2.5 ${
                          isUser
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 text-[11px]">
                          <span className={`font-bold ${isUser ? 'text-emerald-100' : 'role-text'}`}>
                            {isUser ? 'شما (دبیر)' : 'دستیار تخصصی دبیر برهان'}
                          </span>
                          {!isUser && (
                            <button
                              type="button"
                              onClick={() => handleCopy(m.id, m.content)}
                              className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                            >
                              {copiedId === m.id ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span>کپی شد</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>کپی</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>

                        {isUser ? (
                          <p className="text-sm leading-7 whitespace-pre-wrap">{m.content}</p>
                        ) : (
                          <MathMarkdown content={m.content} />
                        )}

                        {!isUser && (
                          <div className="pt-2.5 border-t border-slate-200 dark:border-slate-700 flex justify-end">
                            <button
                              type="button"
                              onClick={() => saveReplyAsLesson(m.content)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold role-soft-box cursor-pointer"
                            >
                              <BookPlus className="w-3.5 h-3.5" />
                              <span>ذخیره به عنوان درسنامه کلاس</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              {!sending && lastMsg && lastMsg.role === 'assistant' && (
                <div className="flex flex-wrap justify-end gap-1.5 pt-1">
                  {TEACHER_FOLLOWUPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => submitChat(chip)}
                      className="px-3 py-1.5 text-[11px] font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-400 cursor-pointer transition-colors"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}

              {sending && (
                <div className="flex justify-end">
                  <div className="px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                    <span>در حال تدوین محتوای تخصصی دبیر...</span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {chatError && (
              <div className="mx-4 sm:mx-5 mb-3 p-3.5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-xs font-medium text-red-700 dark:text-red-300 flex items-start gap-2 leading-6">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{chatError}</span>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitChat();
              }}
              className="p-3.5 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90 space-y-2.5"
            >
              {attachments.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className="inline-flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                    >
                      {att.previewUrl ? (
                        <img
                          src={att.previewUrl}
                          alt={att.name}
                          className="w-7 h-7 rounded-lg object-cover border border-slate-200 dark:border-slate-600"
                        />
                      ) : (
                        <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      )}
                      <span className="max-w-[150px] truncate font-semibold text-slate-700 dark:text-slate-200">
                        {att.name}
                      </span>
                      <button
                        type="button"
                        aria-label={`حذف ${att.name}`}
                        onClick={() => setAttachments((prev) => prev.filter((x) => x.id !== att.id))}
                        className="p-0.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-2 sm:gap-3 items-end">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,application/pdf,text/plain,.txt"
                  multiple
                  onChange={handleFilePick}
                  className="hidden"
                />
                <button
                  type="button"
                  title="افزودن تصویر کتاب، برگه امتحانی یا فایل PDF"
                  aria-label="افزودن فایل یا تصویر دبیر"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer shrink-0"
                >
                  <Paperclip className="w-4 h-4" />
                </button>

                <textarea
                  aria-label="درخواست آموزشی دبیر"
                  rows={2}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      submitChat();
                    }
                  }}
                  placeholder="موضوع تدریس را بنویسید یا فایل PDF / تصویر صفحه کتاب را پیوست کنید..."
                  className="flex-1 min-w-0 px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 rounded-xl resize-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  disabled={sending || (!input.trim() && attachments.length === 0)}
                  className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-3 text-sm font-bold role-btn-primary disabled:opacity-50 rounded-xl whitespace-nowrap cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">ارسال</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : (
        /* ==================== STRUCTURED QUESTION GENERATOR WORKBENCH ==================== */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleGenerateQuestions}
            className="lg:col-span-4 surface-card p-5 space-y-4"
          >
            <h2 className="text-sm font-extrabold text-slate-950 dark:text-white">
              تنظیمات تولید سؤالات
            </h2>

            <div className="space-y-1.5">
              <label
                htmlFor="tgen-topic"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                مبحث دقیق کتاب درسی
              </label>
              <input
                id="tgen-topic"
                type="text"
                required
                value={genTopic}
                onChange={(e) => setGenTopic(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-white rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="tgen-grade"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  پایه تحصیلی
                </label>
                <select
                  id="tgen-grade"
                  value={genGrade}
                  onChange={(e) => setGenGrade(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {MIDDLE_SCHOOL_GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="tgen-diff"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  سطح دشواری
                </label>
                <select
                  id="tgen-diff"
                  value={genDifficulty}
                  onChange={(e) => setGenDifficulty(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="آسان">ساده</option>
                  <option value="متوسط">متوسط</option>
                  <option value="پیشرفته و مفهومی">سخت و مفهومی</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="tgen-count" className="font-bold text-slate-700 dark:text-slate-300">
                  تعداد سؤالات
                </label>
                <span className="font-black role-text math-ltr">{genCount} سؤال</span>
              </div>
              <input
                id="tgen-count"
                type="range"
                min={1}
                max={10}
                value={genCount}
                onChange={(e) => setGenCount(Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                انواع سؤال
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['mcq', 'تستی'],
                    ['numeric', 'عددی'],
                    ['descriptive', 'تشریحی'],
                  ] as const
                ).map(([type, label]) => {
                  const active = genTypes.includes(type);
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => toggleType(type)}
                      className={`py-2 text-xs font-bold rounded-xl border cursor-pointer transition-colors ${
                        active
                          ? 'role-soft-box'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="tgen-notes"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                توضیحات تکمیلی (اختیاری)
              </label>
              <textarea
                id="tgen-notes"
                rows={2}
                value={genNotes}
                onChange={(e) => setGenNotes(e.target.value)}
                placeholder="مثال: متناسب با امتحان نوبت اول، بدون اعداد اعشاری پیچیده"
                className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-white rounded-xl resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={generating}
              className="w-full px-4 py-3 text-sm font-extrabold role-btn-primary disabled:opacity-50 rounded-xl cursor-pointer"
            >
              {generating ? 'در حال طراحی سؤالات...' : 'تولید سؤالات ساختاریافته'}
            </button>
          </form>

          <div className="lg:col-span-8 space-y-4">
            {genError && (
              <div className="p-4 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-2xl text-xs sm:text-sm text-red-700 dark:text-red-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{genError}</span>
              </div>
            )}
            {importStatus && (
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-xs sm:text-sm text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>{importStatus}</span>
              </div>
            )}

            {drafts.length === 0 ? (
              <EmptyState
                icon={<FilePlus2 className="w-5 h-5" />}
                title="سؤالات تولیدشده در اینجا نمایش داده می‌شوند"
                description="مبحث و پایه متوسطه اول را انتخاب کنید تا سؤالات استاندارد با کلید و پاسخ تشریحی تولید و آماده انتقال به آزمون یا بانک سؤال واحد شوند."
              />
            ) : (
              <div className="surface-card p-5 sm:p-6 space-y-5">
                <div className="flex flex-col gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
                      پیش‌نویس سؤالات تولیدشده ({drafts.length} سؤال)
                    </h3>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveToBank('public')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold role-soft-box rounded-xl cursor-pointer"
                      >
                        <Library className="w-3.5 h-3.5" />
                        <span>ذخیره در بانک واحد (عمومی)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveToBank('teachers_only')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl cursor-pointer"
                      >
                        <span>ذخیره محرمانه (فقط دبیران)</span>
                      </button>
                    </div>
                  </div>

                  {exams.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label="انتخاب آزمون مقصد"
                        value={targetExamId}
                        onChange={(e) => setTargetExamId(e.target.value)}
                        className="text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-white min-w-[210px]"
                      >
                        {exams.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            {ex.title}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleImportToExam}
                        className="px-4 py-2 text-xs font-bold role-btn-primary rounded-xl whitespace-nowrap cursor-pointer"
                      >
                        افزودن مستقیم به آزمون
                      </button>
                    </div>
                  )}
                </div>

                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {drafts.map((q, idx) => (
                    <div key={idx} className={idx > 0 ? 'pt-5 space-y-2.5' : 'space-y-2.5'}>
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-bold">
                          سؤال {idx + 1} ·{' '}
                          {q.question_type === 'mcq'
                            ? 'چهارگزینه‌ای'
                            : q.question_type === 'numeric'
                            ? 'پاسخ عددی'
                            : 'تشریحی'}{' '}
                          · بارم: {q.points} نمره
                        </span>
                        <button
                          type="button"
                          onClick={() => setDrafts((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-rose-600 dark:text-rose-400 hover:underline font-semibold cursor-pointer"
                        >
                          حذف از پیش‌نویس
                        </button>
                      </div>
                      <p className="text-sm font-bold text-slate-950 dark:text-white leading-7">
                        {q.prompt}
                      </p>
                      {q.options.length > 0 && (
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                          {q.options.map((opt, oi) => (
                            <li
                              key={oi}
                              className={`p-2.5 rounded-xl border ${
                                opt === q.correct_answer
                                  ? 'border-emerald-400 dark:border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 font-bold text-emerald-900 dark:text-emerald-200'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {opt}
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="text-xs text-slate-700 dark:text-slate-300">
                        <strong className="text-slate-950 dark:text-white">کلید پاسخ: </strong>
                        {q.correct_answer}
                      </div>
                      {q.solution_explanation && (
                        <p className="text-xs text-slate-700 dark:text-slate-300 leading-6 bg-slate-50 dark:bg-slate-800/70 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700">
                          <strong className="text-slate-950 dark:text-white">پاسخ تشریحی: </strong>
                          {q.solution_explanation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
