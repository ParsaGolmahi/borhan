import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CheckSquare,
  ClipboardList,
  FileDown,
  Globe,
  Library,
  Lock,
  PenLine,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { MIDDLE_SCHOOL_GRADES } from '../../math/curriculumData';
import type {
  ClassItem,
  ExamItem,
  ExamQuestion,
  QuestionBankItem,
} from '../../types';
import { EmptyState, PageHeader } from '../ui/Primitives';

const QUICK_TEMPLATES = [
  {
    label: 'نمونه تستی (فیثاغورس هشتم)',
    type: 'mcq' as const,
    prompt: 'در یک مثلث قائم‌الزاویه طول دو ضلع قائمه ۶ و ۸ سانتی‌متر است. طول وتر کدام است؟',
    options: ['10 سانتی‌متر', '12 سانتی‌متر', '14 سانتی‌متر', '9 سانتی‌متر'],
    correct: '10 سانتی‌متر',
    points: 2,
    solution: 'طبق قضیه فیثاغورس: c² = 6² + 8² = 36 + 64 = 100 پس c = 10 سانتی‌متر است.',
  },
  {
    label: 'نمونه عددی (معادله هفتم)',
    type: 'numeric' as const,
    prompt: 'در معادله خطی 4x - 7 = 2x + 9 مقدار مجهول x را به دست آورید.',
    options: [],
    correct: '8',
    points: 2.5,
    solution: '4x - 2x = 9 + 7 ⇒ 2x = 16 ⇒ x = 8.',
  },
  {
    label: 'نمونه تشریحی (اتحاد نهم)',
    type: 'descriptive' as const,
    prompt: 'عبارت (3x - 2)² را با استفاده از اتحاد مربع دوجمله‌ای باز کنید.',
    options: [],
    correct: '9x² - 12x + 4',
    points: 3,
    solution: '(3x)² - 2(3x)(2) + 2² = 9x² - 12x + 4.',
  },
];

interface GeneratedAiQuestion {
  question_type: 'mcq' | 'numeric' | 'descriptive';
  prompt: string;
  options: string[];
  correct_answer: string;
  points: number;
  solution_explanation: string;
}

export function TeacherExamStudio({
  exams,
  classes,
  initialExamId,
  onDataChanged,
  onOpenExamPdf,
  onOpenGrading,
}: {
  exams: ExamItem[];
  classes: ClassItem[];
  initialExamId?: string | null;
  onDataChanged: () => void;
  onOpenExamPdf: (examId: string) => void;
  onOpenGrading: (examId: string) => void;
}) {
  const [view, setView] = useState<'list' | 'wizard'>(initialExamId ? 'wizard' : 'list');
  const [step, setStep] = useState<1 | 2 | 3>(initialExamId ? 2 : 1);
  const [sourceTab, setSourceTab] = useState<'manual' | 'bank' | 'ai'>('manual');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Step 1: Exam metadata
  const [exTitle, setExTitle] = useState('');
  const [exTopic, setExTopic] = useState('عددهای گویا و معادلات');
  const [exGrade, setExGrade] = useState<string>('پایه هشتم');
  const [exDifficulty, setExDifficulty] = useState('متوسط');
  const [exDuration, setExDuration] = useState(30);
  const [exClassId, setExClassId] = useState('');
  const [exPublic, setExPublic] = useState(false);
  const [creatingExam, setCreatingExam] = useState(false);

  // Active exam being edited in Step 2 & 3
  const [activeExam, setActiveExam] = useState<{
    exam: ExamItem;
    questions: ExamQuestion[];
  } | null>(null);

  // Step 2A: Manual Question Form
  const [qType, setQType] = useState<'mcq' | 'numeric' | 'descriptive'>('mcq');
  const [qPrompt, setQPrompt] = useState('');
  const [qOpt1, setQOpt1] = useState('');
  const [qOpt2, setQOpt2] = useState('');
  const [qOpt3, setQOpt3] = useState('');
  const [qOpt4, setQOpt4] = useState('');
  const [qCorrect, setQCorrect] = useState('');
  const [qPoints, setQPoints] = useState(2);
  const [qSolution, setQSolution] = useState('');
  const [alsoSaveToBank, setAlsoSaveToBank] = useState(true);
  const [bankConfidential, setBankConfidential] = useState(false);

  // Step 2B: Question Bank Picker
  const [bankItems, setBankItems] = useState<QuestionBankItem[]>([]);
  const [bankGrade, setBankGrade] = useState<string>('');
  const [bankSearch, setBankSearch] = useState('');
  const [bankLoading, setBankLoading] = useState(false);
  const [addedBankIds, setAddedBankIds] = useState<Record<string, boolean>>({});

  // Step 2C: Inline AI Generator
  const [aiTopic, setAiTopic] = useState('');
  const [aiDiff, setAiDiff] = useState('متوسط');
  const [aiCount, setAiCount] = useState(4);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiDrafts, setAiDrafts] = useState<GeneratedAiQuestion[]>([]);

  const loadExamDetail = async (examId: string) => {
    try {
      const data = await apiRequest<{ exam: ExamItem; questions: ExamQuestion[] }>(
        `/api/exams/${examId}`
      );
      setActiveExam(data);
      setAiTopic(data.exam.topic || '');
      setBankGrade(data.exam.grade_level || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در بارگذاری آزمون.');
    }
  };

  useEffect(() => {
    if (initialExamId) {
      setView('wizard');
      setStep(2);
      loadExamDetail(initialExamId);
    }
  }, [initialExamId]);

  const loadBankQuestions = async (gradeVal: string, searchVal: string) => {
    setBankLoading(true);
    try {
      const qs = new URLSearchParams();
      if (gradeVal) qs.set('gradeLevel', gradeVal);
      if (searchVal.trim()) qs.set('search', searchVal.trim());
      const res = await apiRequest<{ questions: QuestionBankItem[] }>(
        `/api/question-bank?${qs.toString()}`
      );
      setBankItems(res.questions || []);
    } catch {
      setBankItems([]);
    } finally {
      setBankLoading(false);
    }
  };

  useEffect(() => {
    if (view === 'wizard' && step === 2 && sourceTab === 'bank') {
      loadBankQuestions(bankGrade, bankSearch);
    }
  }, [view, step, sourceTab, bankGrade, bankSearch]);

  const startNewExamWizard = () => {
    setError('');
    setNotice('');
    setActiveExam(null);
    setExTitle('');
    setExTopic('فصل اول');
    setExGrade('پایه هشتم');
    setExDuration(30);
    setExClassId(classes[0]?.id || '');
    setExPublic(false);
    setStep(1);
    setView('wizard');
  };

  const openExistingExam = async (examId: string, targetStep: 2 | 3 = 2) => {
    setError('');
    setNotice('');
    await loadExamDetail(examId);
    setStep(targetStep);
    setView('wizard');
  };

  const handleCreateExamStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exTitle.trim()) return;
    setError('');
    setNotice('');
    setCreatingExam(true);
    try {
      const res = await apiRequest<{ exam: ExamItem }>('/api/exams', {
        method: 'POST',
        body: {
          title: exTitle.trim(),
          topic: exTopic.trim() || 'ریاضی متوسطه اول',
          gradeLevel: exGrade,
          difficulty: exDifficulty,
          showSolutions: true,
          durationMinutes: exDuration,
          classId: exClassId || null,
          isPublicPractice: exPublic,
        },
      });
      await loadExamDetail(res.exam.id);
      onDataChanged();
      setStep(2);
      setNotice('عالی! آزمون ساخته شد. حالا سؤالات آزمون را اضافه کنید.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ایجاد آزمون.');
    } finally {
      setCreatingExam(false);
    }
  };

  const applyTemplate = (tpl: (typeof QUICK_TEMPLATES)[number]) => {
    setQType(tpl.type);
    setQPrompt(tpl.prompt);
    setQOpt1(tpl.options[0] || '');
    setQOpt2(tpl.options[1] || '');
    setQOpt3(tpl.options[2] || '');
    setQOpt4(tpl.options[3] || '');
    setQCorrect(tpl.correct);
    setQPoints(tpl.points);
    setQSolution(tpl.solution);
  };

  const handleAddManualQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeExam) return;
    setError('');
    setNotice('');
    const options =
      qType === 'mcq' ? [qOpt1, qOpt2, qOpt3, qOpt4].map((o) => o.trim()).filter(Boolean) : [];
    if (qType === 'mcq' && options.length < 2) {
      setError('برای سؤال تستی حداقل ۲ گزینه وارد کنید.');
      return;
    }
    const resolvedCorrect = qType === 'mcq' && !qCorrect.trim() ? options[0] : qCorrect.trim();

    try {
      await apiRequest(`/api/exams/${activeExam.exam.id}/questions`, {
        method: 'POST',
        body: {
          question_type: qType,
          prompt: qPrompt.trim(),
          options,
          correct_answer: resolvedCorrect,
          points: qPoints,
          solution_explanation: qSolution.trim(),
        },
      });
      if (alsoSaveToBank) {
        await apiRequest('/api/question-bank', {
          method: 'POST',
          body: {
            gradeLevel: activeExam.exam.grade_level || exGrade,
            topic: activeExam.exam.topic || exTopic,
            difficulty: activeExam.exam.difficulty || 'متوسط',
            questionType: qType,
            prompt: qPrompt.trim(),
            options,
            correctAnswer: resolvedCorrect,
            solutionExplanation: qSolution.trim(),
            points: qPoints,
            isConfidential: bankConfidential,
            source: 'manual',
          },
        }).catch(() => {});
      }
      setQPrompt('');
      setQOpt1('');
      setQOpt2('');
      setQOpt3('');
      setQOpt4('');
      setQCorrect('');
      setQSolution('');
      setNotice('سؤال جدید به آزمون اضافه شد.');
      await loadExamDetail(activeExam.exam.id);
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'افزودن سؤال با خطا مواجه شد.');
    }
  };

  const handleAddFromBank = async (item: QuestionBankItem) => {
    if (!activeExam) return;
    setError('');
    try {
      await apiRequest(`/api/question-bank/${item.id}/add-to-exam`, {
        method: 'POST',
        body: { examId: activeExam.exam.id, points: item.points || 2 },
      });
      setAddedBankIds((prev) => ({ ...prev, [item.id]: true }));
      setNotice('سؤال از بانک سؤال به آزمون اضافه شد.');
      await loadExamDetail(activeExam.exam.id);
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'افزودن از بانک سؤال ناموفق بود.');
    }
  };

  const handleGenerateInlineAi = async () => {
    if (!activeExam) return;
    setAiLoading(true);
    setError('');
    setNotice('');
    try {
      const res = await apiRequest<{ questions: GeneratedAiQuestion[] }>(
        '/api/ai/teacher/generate-questions',
        {
          method: 'POST',
          body: {
            topic: aiTopic.trim() || activeExam.exam.topic || 'ریاضی متوسطه اول',
            gradeLevel: activeExam.exam.grade_level || 'پایه هشتم',
            difficulty: aiDiff,
            count: aiCount,
            questionTypes: ['mcq', 'numeric', 'descriptive'],
          },
        }
      );
      setAiDrafts(res.questions || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تولید هوشمند سؤال ناموفق بود.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleImportAiDrafts = async () => {
    if (!activeExam || aiDrafts.length === 0) return;
    setError('');
    try {
      for (const q of aiDrafts) {
        await apiRequest(`/api/exams/${activeExam.exam.id}/questions`, {
          method: 'POST',
          body: q,
        });
      }
      setAiDrafts([]);
      setNotice(`${aiDrafts.length} سؤال هوشمند با موفقیت به آزمون اضافه شدند.`);
      await loadExamDetail(activeExam.exam.id);
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'افزودن سؤالات هوشمند ناموفق بود.');
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    if (!activeExam) return;
    try {
      await apiRequest(`/api/exams/${activeExam.exam.id}/questions/${questionId}`, {
        method: 'DELETE',
      });
      await loadExamDetail(activeExam.exam.id);
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حذف سؤال ناموفق بود.');
    }
  };

  const handleTogglePublish = async (examId: string, nextPublished: boolean) => {
    setError('');
    try {
      await apiRequest(`/api/exams/${examId}/publish`, {
        method: 'PATCH',
        body: { isPublished: nextPublished },
      });
      setNotice(nextPublished ? 'آزمون با موفقیت منتشر شد و برای دانش‌آموزان قابل مشاهده است.' : 'انتشار آزمون متوقف شد.');
      onDataChanged();
      if (activeExam?.exam.id === examId) {
        await loadExamDetail(examId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تغییر وضعیت انتشار ناموفق بود.');
    }
  };

  const totalPoints = useMemo(() => {
    if (!activeExam) return 0;
    return activeExam.questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0);
  }, [activeExam]);

  return (
    <div className="space-y-6">
      {notice && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 font-semibold">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs sm:text-sm text-red-800 dark:text-red-200 font-semibold">
          {error}
        </div>
      )}

      {/* ==================== VIEW 1: CLEAN EXAMS LIST ==================== */}
      {view === 'list' && (
        <>
          <PageHeader
            title="آزمون‌های من (آنلاین و خروجی PDF)"
            subtitle="آزمون‌های خود را در ۳ قدم ساده بسازید، ویرایش کنید، منتشر نمایید یا برگه A4 آماده چاپ PDF بگیرید."
            action={
              <button
                type="button"
                onClick={startNewExamWizard}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-extrabold role-btn-primary rounded-xl cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>ساخت آزمون جدید</span>
              </button>
            }
          />

          {exams.length === 0 ? (
            <EmptyState
              icon={<ClipboardList className="w-6 h-6" />}
              title="هنوز آزمونی نساخته‌اید"
              description="با کلیک روی دکمه زیر، در کمتر از ۲ دقیقه اولین آزمون آنلاین یا PDF خود را در ۳ قدم روشن بسازید."
              action={
                <button
                  type="button"
                  onClick={startNewExamWizard}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-extrabold role-btn-primary rounded-xl cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>شروع ساخت اولین آزمون</span>
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {exams.map((ex) => (
                <div
                  key={ex.id}
                  className="surface-card p-5 flex flex-col justify-between gap-4 hover:border-emerald-400 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="px-2.5 py-1 rounded-lg role-soft-box font-bold">
                        {ex.grade_level || 'متوسطه اول'} · {ex.topic}
                      </span>
                      <span
                        className={`px-2.5 py-1 rounded-lg font-bold ${
                          ex.is_published
                            ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                            : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {ex.is_published ? 'منتشرشده' : 'پیش‌نویس'}
                      </span>
                    </div>

                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      {ex.title}
                    </h3>

                    <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap gap-x-3 gap-y-1">
                      <span>{ex.class_title ? `کلاس: ${ex.class_title}` : 'آزمون عمومی / بدون کلاس'}</span>
                      <span>·</span>
                      <span className="math-ltr font-semibold">{ex.question_count || 0} سؤال</span>
                      <span>·</span>
                      <span className="math-ltr">{ex.duration_minutes} دقیقه</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <button
                      type="button"
                      onClick={() => openExistingExam(ex.id, 2)}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-300 font-bold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
                    >
                      <PenLine className="w-3.5 h-3.5" />
                      <span>سؤالات</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenExamPdf(ex.id)}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 text-blue-700 dark:text-blue-300 font-bold cursor-pointer transition-colors"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      <span>PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(ex.id, !ex.is_published)}
                      className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl font-bold cursor-pointer transition-colors ${
                        ex.is_published
                          ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100'
                          : 'role-btn-primary'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>{ex.is_published ? 'توقف' : 'انتشار'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenGrading(ex.id)}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold cursor-pointer transition-colors"
                    >
                      <CheckSquare className="w-3.5 h-3.5" />
                      <span>تصحیح</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ==================== VIEW 2: GUIDED 3-STEP EXAM WIZARD ==================== */}
      {view === 'wizard' && (
        <div className="space-y-6">
          {/* Top Return Bar & Visual 3-Step Progress */}
          <div className="surface-card p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => {
                setView('list');
                setNotice('');
                setError('');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-emerald-600 self-start md:self-auto cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>بازگشت به فهرست آزمون‌ها</span>
            </button>

            {/* Clear 3-Step Indicator */}
            <div className="flex items-center gap-2 text-xs font-bold overflow-x-auto">
              {[
                { num: 1 as const, label: '۱. مشخصات آزمون' },
                { num: 2 as const, label: '۲. افزودن سؤالات' },
                { num: 3 as const, label: '۳. انتشار یا PDF' },
              ].map((s) => {
                const clickable = s.num === 1 ? !activeExam : Boolean(activeExam);
                const isCurrent = step === s.num;
                const isDone = (s.num === 1 && Boolean(activeExam)) || (s.num === 2 && step === 3);
                return (
                  <button
                    key={s.num}
                    type="button"
                    disabled={!clickable}
                    onClick={() => clickable && setStep(s.num)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl whitespace-nowrap transition-all ${
                      isCurrent
                        ? 'role-nav-active'
                        : isDone
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 cursor-pointer'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {isDone && <Check className="w-3.5 h-3.5" />}
                    <span>{s.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ---------- STEP 1: EXAM BASICS ---------- */}
          {step === 1 && (
            <form
              onSubmit={handleCreateExamStep1}
              className="surface-card p-6 sm:p-8 max-w-2xl mx-auto space-y-5"
            >
              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  قدم ۱: مشخصات آزمون جدید را وارد کنید
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  پس از ثبت عنوان و پایه، بلافاصله وارد صفحه افزودن سؤالات می‌شوید.
                </p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="wiz-ex-title" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  عنوان آزمون *
                </label>
                <input
                  id="wiz-ex-title"
                  type="text"
                  required
                  value={exTitle}
                  onChange={(e) => setExTitle(e.target.value)}
                  placeholder="مثال: آزمون میان‌ترم فصل ۱ و ۲ ریاضی هشتم"
                  className="w-full px-4 py-3 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="wiz-ex-grade" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    پایه تحصیلی
                  </label>
                  <select
                    id="wiz-ex-grade"
                    value={exGrade}
                    onChange={(e) => setExGrade(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    {MIDDLE_SCHOOL_GRADES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="wiz-ex-topic" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    مبحث / فصل
                  </label>
                  <input
                    id="wiz-ex-topic"
                    type="text"
                    value={exTopic}
                    onChange={(e) => setExTopic(e.target.value)}
                    placeholder="مثال: عددهای گویا"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="wiz-ex-class" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    کلاس مقصد (اختیاری)
                  </label>
                  <select
                    id="wiz-ex-class"
                    value={exClassId}
                    onChange={(e) => setExClassId(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="">بدون اتصال به کلاس</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="wiz-ex-diff" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    سطح آزمون
                  </label>
                  <select
                    id="wiz-ex-diff"
                    value={exDifficulty}
                    onChange={(e) => setExDifficulty(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="ساده">ساده</option>
                    <option value="متوسط">متوسط</option>
                    <option value="سخت">سخت</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="wiz-ex-dur" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    زمان (دقیقه)
                  </label>
                  <input
                    id="wiz-ex-dur"
                    type="number"
                    min={5}
                    max={180}
                    value={exDuration}
                    onChange={(e) => setExDuration(Number(e.target.value) || 30)}
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 math-ltr"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={exPublic}
                  onChange={(e) => setExPublic(e.target.checked)}
                  className="w-4 h-4 rounded accent-emerald-600"
                />
                <span>برای همه دانش‌آموزان سامانه به‌عنوان آزمون تمرینی عمومی نمایش داده شود</span>
              </label>

              <button
                type="submit"
                disabled={creatingExam}
                className="w-full py-3.5 rounded-xl text-sm font-extrabold role-btn-primary disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{creatingExam ? 'در حال ایجاد آزمون...' : 'ادامه به قدم ۲: افزودن سؤالات'}</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* ---------- STEP 2: ADD QUESTIONS (3 CRYSTAL-CLEAR SOURCES) ---------- */}
          {step === 2 && activeExam && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left/Main: Add Question Panel */}
              <div className="lg:col-span-7 surface-card p-6 space-y-5">
                <div className="space-y-1">
                  <div className="text-xs font-bold role-text">
                    آزمون: {activeExam.exam.title} ({activeExam.exam.grade_level})
                  </div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    قدم ۲: روش افزودن سؤال را انتخاب کنید
                  </h2>
                </div>

                {/* 3 Clear Source Tabs */}
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setSourceTab('manual')}
                    className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg cursor-pointer transition-all ${
                      sourceTab === 'manual' ? 'role-nav-active' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <PenLine className="w-3.5 h-3.5" />
                    <span>طراحی دستی</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSourceTab('bank')}
                    className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg cursor-pointer transition-all ${
                      sourceTab === 'bank' ? 'role-nav-active' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Library className="w-3.5 h-3.5" />
                    <span>از بانک سؤال</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSourceTab('ai')}
                    className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg cursor-pointer transition-all ${
                      sourceTab === 'ai' ? 'role-nav-active' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>هوش مصنوعی</span>
                  </button>
                </div>

                {/* Source A: Manual */}
                {sourceTab === 'manual' && (
                  <form onSubmit={handleAddManualQuestion} className="space-y-4">
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.label}
                          type="button"
                          onClick={() => applyTemplate(tpl)}
                          className="text-[11px] font-bold px-2.5 py-1 rounded-lg role-soft-box cursor-pointer"
                        >
                          + {tpl.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="wiz-qtype" className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">نوع سؤال</label>
                        <select
                          id="wiz-qtype"
                          value={qType}
                          onChange={(e) => setQType(e.target.value as 'mcq' | 'numeric' | 'descriptive')}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value="mcq">چهارگزینه‌ای (تستی)</option>
                          <option value="numeric">پاسخ عددی</option>
                          <option value="descriptive">تشریحی</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="wiz-qpts" className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">بارم سؤال (نمره)</label>
                        <input
                          id="wiz-qpts"
                          type="number"
                          step="0.25"
                          min={0.25}
                          max={20}
                          value={qPoints}
                          onChange={(e) => setQPoints(Number(e.target.value) || 2)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 math-ltr"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="wiz-qprompt" className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">صورت سؤال *</label>
                      <textarea
                        id="wiz-qprompt"
                        rows={3}
                        required
                        value={qPrompt}
                        onChange={(e) => setQPrompt(e.target.value)}
                        placeholder="متن کامل سؤال را بنویسید..."
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 resize-none"
                      />
                    </div>

                    {qType === 'mcq' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {[
                          ['گزینه ۱', qOpt1, setQOpt1],
                          ['گزینه ۲', qOpt2, setQOpt2],
                          ['گزینه ۳', qOpt3, setQOpt3],
                          ['گزینه ۴', qOpt4, setQOpt4],
                        ].map(([lbl, val, setter]) => (
                          <input
                            key={lbl as string}
                            type="text"
                            aria-label={lbl as string}
                            value={val as string}
                            onChange={(e) => (setter as (v: string) => void)(e.target.value)}
                            placeholder={lbl as string}
                            className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="wiz-qans" className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">پاسخ صحیح</label>
                        <input
                          id="wiz-qans"
                          type="text"
                          value={qCorrect}
                          onChange={(e) => setQCorrect(e.target.value)}
                          placeholder={qType === 'mcq' ? 'متن دقیق گزینه صحیح' : 'مثال: 10'}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div>
                        <label htmlFor="wiz-qsol" className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">پاسخنامه تشریحی (اختیاری)</label>
                        <input
                          id="wiz-qsol"
                          type="text"
                          value={qSolution}
                          onChange={(e) => setQSolution(e.target.value)}
                          placeholder="توضیح کوتاه راه‌حل"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={alsoSaveToBank}
                          onChange={(e) => setAlsoSaveToBank(e.target.checked)}
                          className="accent-emerald-600"
                        />
                        <span>ذخیره همزمان در بانک سؤال</span>
                      </label>
                      {alsoSaveToBank && (
                        <label className="inline-flex items-center gap-1.5 cursor-pointer text-amber-700 dark:text-amber-300 font-semibold">
                          <input
                            type="checkbox"
                            checked={bankConfidential}
                            onChange={(e) => setBankConfidential(e.target.checked)}
                            className="accent-amber-600"
                          />
                          <Lock className="w-3.5 h-3.5" />
                          <span>محرمانه (مخفی از دانش‌آموزان)</span>
                        </label>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl text-sm font-extrabold role-btn-primary cursor-pointer"
                    >
                      + افزودن این سؤال به آزمون
                    </button>
                  </form>
                )}

                {/* Source B: Question Bank Picker */}
                {sourceTab === 'bank' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <select
                        aria-label="فیلتر پایه بانک سؤال"
                        value={bankGrade}
                        onChange={(e) => setBankGrade(e.target.value)}
                        className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value="">همه پایه‌ها</option>
                        {MIDDLE_SCHOOL_GRADES.map((g) => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </select>
                      <input
                        type="search"
                        aria-label="جستجو در بانک سؤال"
                        value={bankSearch}
                        onChange={(e) => setBankSearch(e.target.value)}
                        placeholder="جستجوی مبحث یا متن سؤال..."
                        className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                    </div>

                    {bankLoading ? (
                      <p className="text-xs text-slate-500">در حال بارگذاری بانک سؤال...</p>
                    ) : bankItems.length === 0 ? (
                      <p className="text-xs text-slate-500 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                        هنوز سؤالی با این فیلتر در بانک سؤال ثبت نشده است. می‌توانید از تب «طراحی دستی» یا «هوش مصنوعی» سؤال اضافه کنید.
                      </p>
                    ) : (
                      <div className="space-y-2.5 max-h-96 overflow-y-auto pl-1">
                        {bankItems.map((item) => (
                          <div
                            key={item.id}
                            className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 flex items-start justify-between gap-3"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="text-[11px] font-bold role-text flex items-center gap-1.5">
                                <span>{item.grade_level} · {item.chapter_topic} · {item.difficulty}</span>
                                {item.visibility === 'teachers_only' ? <Lock className="w-3 h-3 text-amber-600" /> : null}
                              </div>
                              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-6">
                                {item.prompt}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleAddFromBank(item)}
                              className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                                addedBankIds[item.id]
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'role-btn-primary'
                              }`}
                            >
                              {addedBankIds[item.id] ? 'اضافه شد' : '+ افزودن'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Source C: Inline AI Generator */}
                {sourceTab === 'ai' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        aria-label="مبحث تولید هوشمند"
                        value={aiTopic}
                        onChange={(e) => setAiTopic(e.target.value)}
                        placeholder="مبحث (مثال: فیثاغورس)"
                        className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <select
                        aria-label="سطح سختی هوش مصنوعی"
                        value={aiDiff}
                        onChange={(e) => setAiDiff(e.target.value)}
                        className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value="ساده">ساده</option>
                        <option value="متوسط">متوسط</option>
                        <option value="سخت">سخت</option>
                      </select>
                      <input
                        type="number"
                        aria-label="تعداد سؤالات هوشمند"
                        min={1}
                        max={10}
                        value={aiCount}
                        onChange={(e) => setAiCount(Number(e.target.value) || 4)}
                        className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 math-ltr"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={aiLoading}
                      onClick={handleGenerateInlineAi}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-extrabold role-btn-primary disabled:opacity-50 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>{aiLoading ? 'در حال تولید سؤالات...' : 'تولید سؤالات هوشمند'}</span>
                    </button>

                    {aiDrafts.length > 0 && (
                      <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            {aiDrafts.length} سؤال پیشنهادی آماده افزودن:
                          </span>
                          <button
                            type="button"
                            onClick={handleImportAiDrafts}
                            className="px-4 py-1.5 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                          >
                            + افزودن همه به آزمون
                          </button>
                        </div>
                        <div className="space-y-2 max-h-64 overflow-y-auto">
                          {aiDrafts.map((d, idx) => (
                            <div key={idx} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
                              <div className="font-bold text-slate-900 dark:text-white">{idx + 1}. {d.prompt}</div>
                              <div className="text-emerald-700 dark:text-emerald-400 mt-1">پاسخ: {d.correct_answer}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right Column: Live Exam Cart / Questions Summary */}
              <aside className="lg:col-span-5 surface-card p-5 space-y-4 lg:sticky lg:top-20">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      سؤالات داخل این آزمون ({activeExam.questions.length})
                    </h3>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      جمع بارم فعلی: <strong className="role-text math-ltr">{totalPoints} نمره</strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-extrabold role-btn-primary cursor-pointer"
                  >
                    <span>قدم بعدی</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                </div>

                {activeExam.questions.length === 0 ? (
                  <div className="p-6 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500 dark:text-slate-400 leading-6">
                    هنوز سؤالی اضافه نشده است. از سمت راست با طراحی دستی، بانک سؤال یا هوش مصنوعی سؤال اضافه کنید.
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[420px] overflow-y-auto pl-1">
                    {activeExam.questions.map((q, idx) => (
                      <div
                        key={q.id}
                        className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold role-text">
                            سؤال {idx + 1} · {q.question_type === 'mcq' ? 'تستی' : q.question_type === 'numeric' ? 'عددی' : 'تشریحی'} · {q.points} نمره
                          </span>
                          <button
                            type="button"
                            aria-label={`حذف سؤال ${idx + 1}`}
                            onClick={() => handleDeleteQuestion(q.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-6">
                          {q.prompt}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </aside>
            </div>
          )}

          {/* ---------- STEP 3: PUBLISH ONLINE OR DOWNLOAD PDF ---------- */}
          {step === 3 && activeExam && (
            <div className="role-banner p-7 sm:p-9 max-w-2xl mx-auto text-center space-y-6">
              <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white mx-auto flex items-center justify-center shadow-lg">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-black text-slate-950 dark:text-white">
                  آزمون «{activeExam.exam.title}» آماده است!
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {activeExam.exam.grade_level} · {activeExam.questions.length} سؤال · جمع بارم {totalPoints} نمره · زمان {activeExam.exam.duration_minutes} دقیقه
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    handleTogglePublish(activeExam.exam.id, !activeExam.exam.is_published)
                  }
                  className="py-3.5 px-5 rounded-2xl text-sm font-extrabold role-btn-primary flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Globe className="w-4 h-4" />
                  <span>
                    {activeExam.exam.is_published
                      ? 'توقف انتشار آنلاین'
                      : 'انتشار آنلاین برای دانش‌آموزان'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenExamPdf(activeExam.exam.id)}
                  className="py-3.5 px-5 rounded-2xl text-sm font-extrabold bg-white dark:bg-slate-900 border-2 border-emerald-500 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <FileDown className="w-4 h-4" />
                  <span>دریافت خروجی PDF استاندارد A4</span>
                </button>
              </div>

              <div className="flex items-center justify-center gap-4 text-xs pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="font-bold text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
                >
                  ویرایش مجدد سؤالات
                </button>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <button
                  type="button"
                  onClick={() => setView('list')}
                  className="font-bold role-text hover:underline cursor-pointer"
                >
                  بازگشت به لیست همه آزمون‌ها
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
