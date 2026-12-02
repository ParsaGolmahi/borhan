import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  Copy,
  FileText,
  History,
  Lightbulb,
  MessageSquare,
  Paperclip,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { normalizeMiddleSchoolGrade } from '../../math/curriculumData';
import type { AIConversation, AIMessage } from '../../types';
import { MathMarkdown } from '../ui/MathMarkdown';
import { PageHeader } from '../ui/Primitives';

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
const MATH_SYMBOLS = ['√', 'π', '²', '³', '×', '÷', '≤', '≥', '≠', '°', '∠', '△', '|x|'];
const QUICK_FOLLOWUPS = [
  'یک مثال ساده‌تر بزن',
  'گام بعدی چیست؟',
  'یک تمرین مشابه با جواب بده',
  'نکته کلیدی را خلاصه کن',
];

const STUDENT_MODES = [
  {
    id: 'socratic',
    label: 'راهنمایی سقراطی',
    shortDesc: 'قدم‌به‌قدم راهنمایی می‌کند و جواب نهایی را فوراً لو نمی‌دهد.',
    icon: Lightbulb,
  },
  {
    id: 'conceptual',
    label: 'توضیح مفهومی',
    shortDesc: 'چرایی فرمول و تصویر ذهنی مبحث را به زبان ساده توضیح می‌دهد.',
    icon: BookOpen,
  },
  {
    id: 'error_analysis',
    label: 'عیب‌یابی راه‌حل',
    shortDesc: 'راه‌حل یا عکس دفتر شما را خط‌به‌خط بررسی و اشکال را مشخص می‌کند.',
    icon: Wrench,
  },
  {
    id: 'worked_example',
    label: 'مثال حل‌شده',
    shortDesc: 'یک مثال استاندارد هم‌سطح کتاب درسی را با مراحل کامل حل می‌کند.',
    icon: Sparkles,
  },
] as const;

const TOPICS_BY_GRADE: Record<string, string[]> = {
  'پایه هفتم': [
    'عددهای صحیح و محور',
    'جبر و معادله خطی',
    'هندسه و زوایای متمم و مکمل',
    'شمارنده‌ها و اعداد اول',
    'سطح و حجم منشور',
    'توان و جذر هفتم',
    'آمار و احتمال هفتم',
  ],
  'پایه هشتم': [
    'عددهای گویا و کسرها',
    'چندضلعی‌ها و زوایا',
    'جبر و معادلات هشتم',
    'بردار و مختصات',
    'مثلث و قضیه فیثاغورس',
    'توان، نماد علمی و جذر',
    'دایره و زاویه محاطی',
  ],
  'پایه نهم': [
    'مجموعه‌ها و زیرمجموعه‌ها',
    'عددهای حقیقی و قدرمطلق',
    'تالس و تشابه مثلث‌ها',
    'توان منفی و گویا کردن',
    'اتحادها و تجزیه چندجمله‌ای',
    'خط، شیب و دستگاه معادلات',
    'عبارت‌های گویا و حجم کره',
  ],
};

const STARTERS_BY_GRADE: Record<string, { title: string; topic: string; prompt: string }[]> = {
  'پایه هفتم': [
    {
      title: 'تفریق عددهای صحیح',
      topic: 'عددهای صحیح و محور',
      prompt: 'چرا حاصل (-8) - (-5) برابر -3 می‌شود؟ با تصویر محور اعداد توضیح بده.',
    },
    {
      title: 'حل معادله دوطرفه',
      topic: 'جبر و معادله خطی',
      prompt: 'قدم‌به‌قدم کمکم کن معادله 4x - 7 = 2x + 9 را خودم حل کنم.',
    },
    {
      title: 'ک.م.م و ب.م.م با تجزیه',
      topic: 'شمارنده‌ها و اعداد اول',
      prompt: 'چطور با درخت عوامل اول ب.م.م و ک.م.م دو عدد ۲۴ و ۳۶ را پیدا کنیم؟',
    },
    {
      title: 'زوایای متمم و مکمل',
      topic: 'هندسه و زوایای متمم و مکمل',
      prompt: 'دو زاویه متمم هستند و یکی ۲۴ درجه از دیگری بزرگ‌تر است. چطور معادله آن را بنویسم؟',
    },
  ],
  'پایه هشتم': [
    {
      title: 'قضیه فیثاغورس در عمل',
      topic: 'مثلث و قضیه فیثاغورس',
      prompt: 'وتر مثلث قائم‌الزاویه‌ای ۱۳ و یک ضلع قائمه ۵ است. ضلع دیگر و مساحت را چطور پیدا کنم؟',
    },
    {
      title: 'نماد علمی اعداد کوچک',
      topic: 'توان، نماد علمی و جذر',
      prompt: 'تبدیل عدد 0.00045 به نماد علمی را با قاعده ساده و دو مثال توضیح بده.',
    },
    {
      title: 'مجموع زوایای چندضلعی',
      topic: 'چندضلعی‌ها و زوایا',
      prompt: 'چرا فرمول مجموع زوایای داخلی n ضلعی برابر (n - 2) × 180 است؟',
    },
    {
      title: 'زاویه مرکزی و محاطی',
      topic: 'دایره و زاویه محاطی',
      prompt: 'چرا هر زاویه محاطی روبه‌رو به قطر دایره دقیقاً ۹۰ درجه می‌شود؟',
    },
  ],
  'پایه نهم': [
    {
      title: 'تجزیه با اتحاد جمله مشترک',
      topic: 'اتحادها و تجزیه چندجمله‌ای',
      prompt: 'چطور عبارت x² - 5x - 14 را به کمک اتحاد جمله مشترک تجزیه کنم؟',
    },
    {
      title: 'قدر مطلق و علامت عبارت',
      topic: 'عددهای حقیقی و قدرمطلق',
      prompt: 'اگر x < 3 باشد، چطور عبارت |x - 3| + |3 - x| را بدون قدرمطلق ساده کنیم؟',
    },
    {
      title: 'حل دستگاه دو معادله',
      topic: 'خط، شیب و دستگاه معادلات',
      prompt: 'دستگاه 2x + y = 9 و x - y = 3 را به روش حذفی گام‌به‌گام آموزش بده.',
    },
    {
      title: 'قضیه تالس و نسبت تشابه',
      topic: 'تالس و تشابه مثلث‌ها',
      prompt: 'تفاوت نسبت اضلاع و نسبت مساحت در دو مثلث متشابه چیست؟ با مثال توضیح بده.',
    },
  ],
};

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
      const base64Data = dataUrl.slice(commaIdx + 1);
      resolve({
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        mimeType,
        base64Data,
        previewUrl: mimeType.startsWith('image/') ? dataUrl : undefined,
      });
    };
    reader.readAsDataURL(file);
  });
}

export function StudentAITutor({
  gradeLevel,
  initialPrompt,
  initialTopic,
  onClearInitial,
}: {
  gradeLevel: string;
  initialPrompt?: string;
  initialTopic?: string;
  onClearInitial?: () => void;
}) {
  const resolvedGrade = normalizeMiddleSchoolGrade(gradeLevel) || 'پایه هشتم';
  const gradeTopics = useMemo(
    () => TOPICS_BY_GRADE[resolvedGrade] || TOPICS_BY_GRADE['پایه هشتم'],
    [resolvedGrade]
  );
  const gradeStarters = useMemo(
    () => STARTERS_BY_GRADE[resolvedGrade] || STARTERS_BY_GRADE['پایه هشتم'],
    [resolvedGrade]
  );

  const [conversations, setConversations] = useState<AIConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [mode, setMode] = useState<string>('socratic');
  const [topic, setTopic] = useState<string>(initialTopic || gradeTopics[0]);
  const [input, setInput] = useState<string>(initialPrompt || '');
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
  const [showMobileHistory, setShowMobileHistory] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialPrompt) {
      setInput(initialPrompt);
      if (initialTopic) setTopic(initialTopic);
      onClearInitial?.();
    }
  }, [initialPrompt, initialTopic, onClearInitial]);

  useEffect(() => {
    apiRequest<{ configured: boolean }>('/api/ai/status')
      .then((res) => setAiConfigured(Boolean(res?.configured)))
      .catch(() => setAiConfigured(null));
  }, []);

  const loadConversations = async () => {
    try {
      const data = await apiRequest<{ conversations: AIConversation[] }>(
        '/api/ai/conversations?type=student_tutor'
      );
      setConversations(Array.isArray(data?.conversations) ? data.conversations : []);
    } catch {
      // silent initial load failure
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, sending]);

  const openConversation = async (id: string) => {
    setError('');
    setActiveConvId(id);
    setShowMobileHistory(false);
    try {
      const data = await apiRequest<{ messages: AIMessage[]; conversation: AIConversation }>(
        `/api/ai/conversations/${id}/messages`
      );
      setMessages(Array.isArray(data?.messages) ? data.messages : []);
      if (data?.conversation?.topic) setTopic(data.conversation.topic);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطا در دریافت تاریخچه گفت‌وگو.');
    }
  };

  const deleteConversation = async (id: string) => {
    try {
      await apiRequest(`/api/ai/conversations/${id}`, { method: 'DELETE' });
      if (activeConvId === id) {
        setActiveConvId(null);
        setMessages([]);
      }
      loadConversations();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'حذف گفت‌وگو با خطا مواجه شد.');
    }
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setError('');
    const remainingSlots = Math.max(0, 2 - attachments.length);
    if (remainingSlots === 0) {
      setError('حداکثر ۲ فایل یا تصویر می‌توانید هم‌زمان پیوست کنید.');
      return;
    }

    const toProcess = files.slice(0, remainingSlots);
    const loaded: PendingAttachment[] = [];
    for (const f of toProcess) {
      try {
        loaded.push(await readFileAsAttachment(f));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'خطا در افزودن فایل.');
      }
    }
    if (loaded.length > 0) {
      setAttachments((prev) => [...prev, ...loaded]);
    }
  };

  const submitPrompt = async (overrideText?: string, overrideTopic?: string) => {
    const rawText = (overrideText ?? input).trim();
    const currentAttachments = overrideText ? [] : attachments;
    const text =
      rawText ||
      (currentAttachments.length > 0
        ? 'لطفاً فایل یا تصویر پیوست‌شده را بررسی کن و گام‌به‌گام توضیح بده.'
        : '');
    const chosenTopic = overrideTopic ?? topic;
    if (!text || sending) return;

    setError('');
    setSending(true);
    if (overrideTopic) setTopic(overrideTopic);
    const attSummary =
      currentAttachments.length > 0
        ? `\n[پیوست: ${currentAttachments.map((a) => a.name).join('، ')}]`
        : '';
    const optimisticUser: AIMessage = {
      id: `tmp-${Date.now()}`,
      role: 'user',
      content: `${text}${attSummary}`,
    };
    setMessages((prev) => [...prev, optimisticUser]);
    setInput('');
    setAttachments([]);

    try {
      const res = await apiRequest<{ conversationId: string; reply: AIMessage }>(
        '/api/ai/student/chat',
        {
          method: 'POST',
          body: {
            conversationId: activeConvId,
            message: text,
            mode,
            topic: chosenTopic,
            gradeLevel: resolvedGrade,
            attachments: currentAttachments.map((a) => ({
              name: a.name,
              mimeType: a.mimeType,
              base64Data: a.base64Data,
            })),
          },
        }
      );

      if (!res || !res.conversationId || !res.reply) {
        throw new Error('پاسخ معتبری از سرور هوش مصنوعی دریافت نشد. لطفاً دوباره تلاش کنید.');
      }

      setActiveConvId(res.conversationId);
      setMessages((prev) => [...prev, res.reply]);
      setAiConfigured(true);
      loadConversations();
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUser.id));
      setInput(rawText);
      setAttachments(currentAttachments);
      setError(err instanceof Error ? err.message : 'خطا در ارتباط با دستیار هوشمند.');
    } finally {
      setSending(false);
    }
  };

  const handleCopy = async (id: string, content: string) => {
    const ok = await safeCopyText(content);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    }
  };

  const activeModeObj = STUDENT_MODES.find((m) => m.id === mode) || STUDENT_MODES[0];
  const lastMsg = messages[messages.length - 1];

  return (
    <div className="space-y-5">
      <PageHeader
        title="دستیار هوشمند ریاضی برهان"
        subtitle={`آموزگار همراه و رفع اشکال گام‌به‌گام ویژه ${resolvedGrade} با قابلیت ارسال عکس دفتر، فایل PDF و فرمول‌های ریاضی.`}
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowMobileHistory((v) => !v)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl cursor-pointer"
            >
              <History className="w-4 h-4" />
              <span>تاریخچه ({conversations.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveConvId(null);
                setMessages([]);
                setAttachments([]);
                setError('');
                setShowMobileHistory(false);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold role-btn-primary rounded-xl whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>گفت‌وگوی جدید</span>
            </button>
          </div>
        }
      />

      {aiConfigured === false && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 flex items-start gap-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <div className="leading-6">
            سرویس هوش مصنوعی آماده دریافت کلید{' '}
            <code className="font-mono font-bold px-1">GEMINI_API_KEY</code> در بخش{' '}
            <strong>Settings &gt; Secrets</strong> است. پس از ثبت کلید، پاسخگویی زنده بلافاصله فعال
            می‌شود.
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Conversation History Sidebar — collapsible on mobile */}
        <aside
          className={`${
            showMobileHistory ? 'block' : 'hidden'
          } lg:block lg:col-span-3 surface-card overflow-hidden`}
        >
          <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <MessageSquare className="w-3.5 h-3.5 role-text" />
              <span>جلسات یادگیری</span>
            </span>
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
              {conversations.length}
            </span>
          </div>

          <div className="p-2.5 max-h-[340px] lg:max-h-[540px] overflow-y-auto">
            {conversations.length === 0 ? (
              <div className="p-4 text-center space-y-1.5">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  هنوز گفت‌وگویی ندارید
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-5">
                  پرسش خود را بنویسید یا عکس مسئله را پیوست کنید.
                </p>
              </div>
            ) : (
              <ul className="space-y-1">
                {conversations.map((c) => {
                  const active = activeConvId === c.id;
                  return (
                    <li key={c.id} className="flex items-center gap-1 group">
                      <button
                        type="button"
                        onClick={() => openConversation(c.id)}
                        className={`flex-1 text-right px-3 py-2.5 rounded-xl text-xs truncate cursor-pointer transition-colors ${
                          active
                            ? 'role-soft-box font-bold'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="truncate">{c.title}</div>
                        {c.topic && (
                          <div className="text-[10px] opacity-75 truncate mt-0.5">{c.topic}</div>
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label={`حذف گفت‌وگوی ${c.title}`}
                        onClick={() => deleteConversation(c.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg cursor-pointer opacity-75 hover:opacity-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>

        {/* Main Studio Chat Canvas */}
        <section className="lg:col-span-9 surface-card flex flex-col overflow-hidden min-h-[540px]">
          {/* Mode & Topic Control Bar */}
          <div className="p-3.5 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5">
                {STUDENT_MODES.map((m) => {
                  const Icon = m.icon;
                  const active = mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMode(m.id)}
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'role-nav-active border-transparent'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <label
                  htmlFor="ai-stu-topic"
                  className="text-xs font-bold text-slate-600 dark:text-slate-400"
                >
                  مبحث:
                </label>
                <select
                  id="ai-stu-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="flex-1 sm:flex-none text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl px-3 py-2 sm:max-w-[200px]"
                >
                  {gradeTopics.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                  {!gradeTopics.includes(topic) && <option value={topic}>{topic}</option>}
                </select>
              </div>
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2">
              <span className="font-bold role-text">{resolvedGrade}:</span>
              <span>{activeModeObj.shortDesc}</span>
            </div>
          </div>

          {/* Messages Scroll Area */}
          <div className="flex-1 p-4 sm:p-6 space-y-5 overflow-y-auto max-h-[460px] bg-white dark:bg-slate-900">
            {messages.length === 0 ? (
              <div className="py-3 space-y-5">
                <div className="text-center max-w-lg mx-auto space-y-2">
                  <div className="w-11 h-11 rounded-2xl role-soft-box mx-auto flex items-center justify-center">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <h2 className="text-base font-black text-slate-950 dark:text-white">
                    سؤال ریاضی {resolvedGrade} خود را بپرسید یا عکس بفرستید
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-6">
                    می‌توانید متن مسئله را بنویسید، از دفترچه یا تمرین کتاب عکس پیوست کنید، یا یکی
                    از نمونه‌های زیر را انتخاب کنید.
                  </p>
                </div>

                {/* Grade-Tailored Starter Prompt Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-3xl mx-auto">
                  {gradeStarters.map((st) => (
                    <button
                      key={st.title}
                      type="button"
                      onClick={() => {
                        setTopic(st.topic);
                        setInput(st.prompt);
                      }}
                      className="text-right p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-white dark:hover:bg-slate-800 transition-all space-y-1.5 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                          {st.title}
                        </span>
                        <span className="text-[10px] font-semibold role-text">{st.topic}</span>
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
                      className={`max-w-[92%] sm:max-w-[88%] rounded-2xl px-4 py-3.5 space-y-2 ${
                        isUser
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4 text-[11px]">
                        <span className={`font-bold ${isUser ? 'text-blue-100' : 'role-text'}`}>
                          {isUser ? 'شما' : 'دستیار ریاضی برهان'}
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
                    </div>
                  </div>
                );
              })
            )}

            {/* Quick follow-up chips under latest assistant reply */}
            {!sending && lastMsg && lastMsg.role === 'assistant' && (
              <div className="flex flex-wrap justify-end gap-1.5 pt-1">
                {QUICK_FOLLOWUPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => submitPrompt(chip)}
                    className="px-3 py-1.5 text-[11px] font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer transition-colors"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}

            {sending && (
              <div className="flex justify-end">
                <div className="px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
                  <span>در حال تحلیل مسئله و نوشتن راهنمایی گام‌به‌گام...</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {error && (
            <div className="mx-4 sm:mx-5 mb-3 p-3.5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-xs font-medium text-red-700 dark:text-red-300 flex items-start gap-2 leading-6">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Multimodal Composer + Math Symbol Quick-Insert Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitPrompt();
            }}
            className="p-3.5 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90 space-y-2.5"
          >
            {/* Math Symbols Quick Toolbar */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              <span className="text-[10px] font-bold text-slate-400 pl-1.5 shrink-0">نمادها:</span>
              {MATH_SYMBOLS.map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => setInput((prev) => `${prev}${sym}`)}
                  className="px-2 py-1 text-xs font-bold math-ltr rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400 cursor-pointer shrink-0"
                >
                  {sym}
                </button>
              ))}
            </div>

            {/* Attachment Preview Chips */}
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
                      <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    )}
                    <span className="max-w-[140px] truncate font-semibold text-slate-700 dark:text-slate-200">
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
                title="افزودن تصویر مسئله یا فایل PDF (حداکثر ۲ فایل)"
                aria-label="افزودن فایل یا تصویر"
                onClick={() => fileInputRef.current?.click()}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer shrink-0"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <label htmlFor="student-ai-input" className="sr-only">
                پرسش ریاضی خود را بنویسید
              </label>
              <textarea
                id="student-ai-input"
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    submitPrompt();
                  }
                }}
                placeholder="مسئله ریاضی را بنویسید یا با دکمه سنجاق عکس تمرین بفرستید..."
                className="flex-1 min-w-0 px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 rounded-xl focus:border-blue-500 resize-none"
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
        </section>
      </div>
    </div>
  );
}
