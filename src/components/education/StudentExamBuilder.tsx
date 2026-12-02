import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Timer,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import {
  CURRICULUM_LESSONS,
  MIDDLE_SCHOOL_GRADES,
  normalizeMiddleSchoolGrade,
  type MiddleSchoolGrade,
} from '../../math/curriculumData';
import { checkPracticeAnswer, type PracticeDifficulty } from '../../math/practiceGenerator';
import type { QuestionBankItem } from '../../types';
import { PageHeader, ProgressRing } from '../ui/Primitives';

interface BuiltQuestion {
  id: string;
  source: 'manual' | 'ai';
  authorName: string;
  gradeLevel: string;
  topic: string;
  difficulty: 'ساده' | 'متوسط' | 'سخت';
  questionType: 'mcq' | 'numeric' | 'descriptive';
  prompt: string;
  options: string[];
  correctAnswer: string;
  solutionExplanation: string;
}

interface BuildExamApiResponse {
  questions: QuestionBankItem[];
  existingCount: number;
  aiGeneratedCount: number;
  savedToBankCount: number;
  aiWarning: string | null;
}

const DIFF_TO_PRACTICE: Record<'ساده' | 'متوسط' | 'سخت', PracticeDifficulty> = {
  ساده: 'basic',
  متوسط: 'intermediate',
  سخت: 'advanced',
};

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function StudentExamBuilder({
  studentGrade,
  onCompleted,
  onAskAI,
}: {
  studentGrade?: string;
  onCompleted?: () => void;
  onAskAI?: (prompt: string, topic: string) => void;
}) {
  const defaultGrade = normalizeMiddleSchoolGrade(studentGrade) || 'پایه هشتم';
  const [grade, setGrade] = useState<MiddleSchoolGrade>(defaultGrade);
  const [difficulty, setDifficulty] = useState<'همه' | 'ساده' | 'متوسط' | 'سخت'>('همه');
  const [qType, setQType] = useState<'همه' | 'mcq' | 'numeric' | 'descriptive'>('mcq');
  const [count, setCount] = useState<number>(10);
  const [topicFilter, setTopicFilter] = useState<string>('');

  const [phase, setPhase] = useState<'setup' | 'running' | 'result'>('setup');
  const [building, setBuilding] = useState(false);
  const [buildError, setBuildError] = useState('');
  const [aiWarning, setAiWarning] = useState<string | null>(null);
  const [questions, setQuestions] = useState<BuiltQuestion[]>([]);
  const [buildStats, setBuildStats] = useState({
    existingCount: 0,
    aiGeneratedCount: 0,
    savedToBankCount: 0,
  });
  const [bankAvailableCount, setBankAvailableCount] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeLeftSec, setTimeLeftSec] = useState(0);
  const [savingResult, setSavingResult] = useState(false);

  const gradeChapters = useMemo(
    () => CURRICULUM_LESSONS.filter((l) => l.gradeLevel === grade),
    [grade]
  );

  // Live count of matching questions in the SINGLE unified Question Bank
  useEffect(() => {
    if (phase !== 'setup') return;
    let active = true;
    setBankAvailableCount(null);
    const qs = new URLSearchParams();
    qs.set('gradeLevel', grade);
    if (difficulty !== 'همه') qs.set('difficulty', difficulty);
    if (qType !== 'همه') qs.set('questionType', qType);
    if (topicFilter.trim()) qs.set('q', topicFilter.trim());

    apiRequest<{ questions: QuestionBankItem[] }>(`/api/question-bank?${qs.toString()}`)
      .then((res) => {
        if (active) setBankAvailableCount(Array.isArray(res?.questions) ? res.questions.length : 0);
      })
      .catch(() => {
        if (active) setBankAvailableCount(0);
      });

    return () => {
      active = false;
    };
  }, [phase, grade, difficulty, qType, topicFilter]);

  // Countdown timer
  useEffect(() => {
    if (phase !== 'running') return;
    if (timeLeftSec <= 0) {
      finishExam();
      return;
    }
    const id = window.setInterval(() => {
      setTimeLeftSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, timeLeftSec]);

  const handleBuildAndStart = async () => {
    setBuilding(true);
    setBuildError('');
    setAiWarning(null);
    try {
      const res = await apiRequest<BuildExamApiResponse>('/api/question-bank/build-student-exam', {
        method: 'POST',
        body: {
          gradeLevel: grade,
          topic: topicFilter.trim(),
          difficulty,
          questionType: qType,
          count,
        },
      });

      if (!res || !Array.isArray(res.questions) || res.questions.length === 0) {
        throw new Error('هیچ سؤالی برای ساخت آزمون دریافت نشد. لطفاً فیلتر دیگری را امتحان کنید.');
      }

      const built: BuiltQuestion[] = res.questions.map((item) => ({
        id: item.id,
        source: item.source === 'ai' ? 'ai' : 'manual',
        authorName: item.author_name || 'بانک سؤال واحد برهان',
        gradeLevel: item.grade_level,
        topic: item.chapter_topic,
        difficulty:
          item.difficulty === 'ساده' || item.difficulty === 'سخت' ? item.difficulty : 'متوسط',
        questionType: item.question_type,
        prompt: item.prompt,
        options: Array.isArray(item.options) ? item.options : [],
        correctAnswer: item.correct_answer || '',
        solutionExplanation: item.solution_explanation || 'پاسخ تشریحی ثبت نشده است.',
      }));

      setBuildStats({
        existingCount: res.existingCount ?? built.length,
        aiGeneratedCount: res.aiGeneratedCount ?? 0,
        savedToBankCount: res.savedToBankCount ?? 0,
      });
      setAiWarning(res.aiWarning || null);
      setQuestions(built);
      setAnswers({});
      setCurrentIdx(0);
      setTimeLeftSec(Math.max(120, built.length * 90));
      setPhase('running');
    } catch (err) {
      setBuildError(err instanceof Error ? err.message : 'ساخت آزمون شخصی با خطا مواجه شد.');
    } finally {
      setBuilding(false);
    }
  };

  const evaluateQuestion = (q: BuiltQuestion, rawAns: string): boolean => {
    const ans = rawAns.trim();
    if (!ans) return false;
    if (q.questionType === 'mcq') {
      return ans === q.correctAnswer.trim();
    }
    if (q.questionType === 'numeric') {
      return checkPracticeAnswer(ans, q.correctAnswer, 0.02);
    }
    return (
      ans.toLowerCase().includes(q.correctAnswer.trim().toLowerCase()) &&
      q.correctAnswer.trim().length > 0
    );
  };

  const finishExam = async () => {
    setPhase('result');
    if (questions.length === 0) return;
    setSavingResult(true);
    try {
      await Promise.allSettled(
        questions.map((q) => {
          const studentAns = (answers[q.id] || '').trim();
          const isCorrect = evaluateQuestion(q, studentAns);
          return apiRequest('/api/education/practice-attempts', {
            method: 'POST',
            body: {
              topic: q.topic,
              difficulty: DIFF_TO_PRACTICE[q.difficulty],
              questionText: q.prompt,
              expectedAnswer: q.correctAnswer,
              studentAnswer: studentAns || 'بدون پاسخ',
              isCorrect,
            },
          });
        })
      );
      onCompleted?.();
    } finally {
      setSavingResult(false);
    }
  };

  const report = useMemo(() => {
    const total = questions.length;
    if (total === 0) return { correct: 0, total: 0, percent: 0, scoreOutOf20: 0 };
    let correct = 0;
    for (const q of questions) {
      if (evaluateQuestion(q, answers[q.id] || '')) correct += 1;
    }
    const percent = Math.round((correct / total) * 100);
    const scoreOutOf20 = Math.round((correct / total) * 20 * 4) / 4;
    return { correct, total, percent, scoreOutOf20 };
  }, [questions, answers]);

  const currentQuestion = questions[currentIdx];
  const answeredCount = questions.filter((q) => (answers[q.id] || '').trim().length > 0).length;
  const shortfallPreview =
    bankAvailableCount !== null && bankAvailableCount < count ? count - bankAvailableCount : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="آزمون‌ساز هوشمند دانش‌آموز"
        subtitle="از بانک سؤال واحد برهان برای خودتان آزمون بسازید؛ اگر تعداد سؤال درخواستی شما در بانک کم باشد، هوش مصنوعی همان لحظه کمبود را طراحی کرده و برای دفعات بعد در بانک ذخیره می‌کند."
      />

      {buildError && (
        <div className="p-4 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-2xl text-xs sm:text-sm text-red-700 dark:text-red-300 flex items-start gap-2 leading-6">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{buildError}</span>
        </div>
      )}

      {/* ==================== SETUP STEP ==================== */}
      {phase === 'setup' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 surface-card p-5 sm:p-7 space-y-6">
            <div className="flex items-center gap-2.5 text-sm font-extrabold text-slate-900 dark:text-white">
              <SlidersHorizontal className="w-4 h-4 role-text" />
              <span>تنظیمات آزمون دلخواه شما</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Grade Selector */}
              <div className="space-y-2">
                <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  ۱. پایه تحصیلی
                </span>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                  {MIDDLE_SCHOOL_GRADES.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        setGrade(g);
                        setTopicFilter('');
                      }}
                      className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                        grade === g
                          ? 'role-nav-active'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700'
                      }`}
                    >
                      {g.replace('پایه ', '')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Difficulty Selector */}
              <div className="space-y-2">
                <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  ۲. سطح دشواری سؤالات
                </span>
                <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                  {(['ساده', 'متوسط', 'سخت', 'همه'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDifficulty(d)}
                      className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                        difficulty === d
                          ? 'role-nav-active'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700'
                      }`}
                    >
                      {d === 'همه' ? 'ترکیبی' : d}
                    </button>
                  ))}
                </div>
              </div>

              {/* Question Type Selector */}
              <div className="space-y-2">
                <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  ۳. نوع سؤالات
                </span>
                <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                  {(
                    [
                      ['mcq', 'تستی'],
                      ['numeric', 'عددی'],
                      ['descriptive', 'تشریحی'],
                      ['همه', 'ترکیبی'],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setQType(val)}
                      className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                        qType === val
                          ? 'role-nav-active'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Count Selector */}
              <div className="space-y-2">
                <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  ۴. تعداد سؤالات آزمون
                </span>
                <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                  {[5, 10, 15, 20].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setCount(n)}
                      className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer math-ltr ${
                        count === n
                          ? 'role-nav-active'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700'
                      }`}
                    >
                      {n} سؤال
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Optional Chapter Filter */}
            <div className="space-y-1.5">
              <label
                htmlFor="builder-topic"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                ۵. انتخاب فصل خاص (اختیاری)
              </label>
              <select
                id="builder-topic"
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="">همه فصل‌های {grade}</option>
                {gradeChapters.map((ch) => (
                  <option key={ch.id} value={ch.title}>
                    {ch.chapter}: {ch.title}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={building}
              onClick={handleBuildAndStart}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm font-extrabold role-btn-primary rounded-2xl disabled:opacity-50 cursor-pointer"
            >
              {building ? (
                <Sparkles className="w-4 h-4 animate-pulse" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              <span>
                {building
                  ? shortfallPreview > 0
                    ? `در حال طراحی خودکار ${shortfallPreview} سؤال کمبود با هوش مصنوعی...`
                    : 'در حال چیدن سؤالات از بانک سؤال واحد...'
                  : `شروع آزمون (${count} سؤال ${difficulty === 'همه' ? 'ترکیبی' : difficulty} ${grade})`}
              </span>
            </button>
          </div>

          {/* Summary & Single Unified Bank Status */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="role-banner p-6 space-y-4">
              <div className="flex items-center gap-2 text-sm font-extrabold role-text">
                <ClipboardCheck className="w-5 h-5" />
                <span>خلاصه آزمون شما</span>
              </div>
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between py-2 border-b border-blue-200/60 dark:border-blue-800/60">
                  <span className="text-slate-600 dark:text-slate-300">پایه:</span>
                  <strong className="text-slate-900 dark:text-white">{grade}</strong>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-blue-200/60 dark:border-blue-800/60">
                  <span className="text-slate-600 dark:text-slate-300">سطح دشواری:</span>
                  <strong className="text-slate-900 dark:text-white">
                    {difficulty === 'همه' ? 'ترکیبی' : difficulty}
                  </strong>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-blue-200/60 dark:border-blue-800/60">
                  <span className="text-slate-600 dark:text-slate-300">نوع سؤالات:</span>
                  <strong className="text-slate-900 dark:text-white">
                    {qType === 'mcq'
                      ? 'چهارگزینه‌ای (تستی)'
                      : qType === 'numeric'
                      ? 'پاسخ عددی'
                      : qType === 'descriptive'
                      ? 'تشریحی'
                      : 'ترکیبی'}
                  </strong>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-slate-600 dark:text-slate-300">زمان پیشنهادی:</span>
                  <strong className="text-slate-900 dark:text-white tabular-nums">
                    {Math.round((count * 90) / 60)} دقیقه
                  </strong>
                </div>
              </div>
            </div>

            {/* Single Unified Question Bank Card */}
            <div className="surface-card p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-white">
                <Database className="w-4 h-4 role-text" />
                <span>بانک سؤال واحد برهان</span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 text-xs">
                <span className="text-slate-700 dark:text-slate-200 font-semibold">
                  موجودی فعلی مطابق فیلتر
                </span>
                <strong className="role-text tabular-nums text-sm">
                  {bankAvailableCount === null ? '...' : `${bankAvailableCount} سؤال`}
                </strong>
              </div>

              {shortfallPreview > 0 ? (
                <div className="p-3 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-[11px] text-indigo-900 dark:text-indigo-200 leading-6 flex items-start gap-2">
                  <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-indigo-600 dark:text-indigo-400" />
                  <span>
                    <strong>تکمیل هوشمند فعال:</strong> کمبود{' '}
                    <strong>{shortfallPreview} سؤال</strong> به صورت خودکار توسط هوش مصنوعی طراحی شده
                    و بلافاصله به بانک سؤال واحد اضافه می‌شود.
                  </span>
                </div>
              ) : (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-6">
                  تعداد سؤالات آماده در بانک سؤال واحد برای این فیلتر کافی است و آزمون بلافاصله اجرا
                  می‌شود.
                </p>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* ==================== RUNNING EXAM ==================== */}
      {phase === 'running' && currentQuestion && (
        <div className="space-y-4">
          {buildStats.aiGeneratedCount > 0 && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 flex items-center gap-2 font-semibold">
              <Sparkles className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                {buildStats.aiGeneratedCount} سؤال جدید توسط هوش مصنوعی طراحی شد و برای آزمون‌های بعدی
                به بانک سؤال واحد اضافه گردید!
              </span>
            </div>
          )}

          {aiWarning && (
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2 leading-6">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{aiWarning}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Question Navigator Sidebar */}
            <aside className="lg:col-span-4 surface-card p-5 space-y-4 lg:sticky lg:top-20">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                  نقشه آزمون ({answeredCount}/{questions.length})
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold font-mono math-ltr ${
                    timeLeftSec <= 90
                      ? 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
                      : 'role-soft-box'
                  }`}
                >
                  <Timer className="w-3.5 h-3.5" />
                  {formatTimer(timeLeftSec)}
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const answered = (answers[q.id] || '').trim().length > 0;
                  const active = idx === currentIdx;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      aria-label={`سؤال ${idx + 1}`}
                      className={`h-10 rounded-xl text-xs font-bold math-ltr border transition-all cursor-pointer ${
                        active
                          ? 'role-nav-active border-transparent'
                          : answered
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={finishExam}
                className="w-full py-2.5 rounded-xl text-xs sm:text-sm font-extrabold role-btn-primary cursor-pointer"
              >
                پایان آزمون و مشاهده کارنامه از ۲۰
              </button>
            </aside>

            {/* Active Question Stage */}
            <div className="lg:col-span-8 surface-card p-5 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg role-soft-box font-bold">
                    سؤال {currentIdx + 1} از {questions.length}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                    {currentQuestion.topic} · سطح {currentQuestion.difficulty}
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {currentQuestion.source === 'ai'
                    ? 'طراحی‌شده با هوش مصنوعی (ثبت در بانک)'
                    : currentQuestion.authorName}
                </span>
              </div>

              <p className="text-base font-bold text-slate-900 dark:text-white leading-8">
                {currentQuestion.prompt}
              </p>

              {currentQuestion.questionType === 'mcq' ? (
                <div className="space-y-2.5">
                  {currentQuestion.options.map((opt, oi) => {
                    const selected = answers[currentQuestion.id] === opt;
                    return (
                      <button
                        key={`${currentQuestion.id}-${oi}`}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [currentQuestion.id]: opt }))
                        }
                        className={`w-full text-right p-4 rounded-2xl border-2 text-sm font-semibold transition-all flex items-center gap-3 cursor-pointer ${
                          selected
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-100'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-blue-300'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                            selected
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                          }`}
                        >
                          {oi + 1}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              ) : currentQuestion.questionType === 'numeric' ? (
                <input
                  type="text"
                  aria-label="پاسخ عددی یا کسری"
                  value={answers[currentQuestion.id] || ''}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: e.target.value }))
                  }
                  placeholder="پاسخ عددی یا کسری را بنویسید (مثال: 12 یا -3/4)..."
                  className="w-full max-w-md px-4 py-3 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 math-ltr"
                />
              ) : (
                <textarea
                  rows={4}
                  aria-label="پاسخ تشریحی"
                  value={answers[currentQuestion.id] || ''}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: e.target.value }))
                  }
                  placeholder="راه‌حل تشریحی خود را اینجا بنویسید..."
                  className="w-full px-4 py-3 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 resize-none"
                />
              )}

              <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 disabled:opacity-40 rounded-xl cursor-pointer"
                >
                  سؤال قبلی
                </button>
                {currentIdx + 1 < questions.length ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => i + 1)}
                    className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold role-btn-primary rounded-xl cursor-pointer"
                  >
                    <span>سؤال بعدی</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={finishExam}
                    className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold role-btn-primary rounded-xl cursor-pointer"
                  >
                    <span>ثبت و مشاهده کارنامه</span>
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== SCORE REPORT & ANSWER KEY ==================== */}
      {phase === 'result' && (
        <div className="space-y-6">
          <div className="role-banner p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center sm:text-right">
              <div className="text-xs font-bold role-text">
                کارنامه آزمون شخصی · {grade} ({difficulty === 'همه' ? 'ترکیبی' : `سطح ${difficulty}`})
              </div>
              <div className="flex items-baseline justify-center sm:justify-start gap-2.5">
                <span className="text-4xl font-black text-slate-950 dark:text-white math-ltr">
                  {report.scoreOutOf20}
                </span>
                <span className="text-base font-bold text-slate-600 dark:text-slate-300">
                  از ۲۰ نمره
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-6">
                پاسخ صحیح: {report.correct} از {report.total} سؤال ({report.percent}٪) ·{' '}
                {buildStats.existingCount} سؤال از بانک واحد
                {buildStats.aiGeneratedCount > 0
                  ? ` + ${buildStats.aiGeneratedCount} سؤال جدید هوش مصنوعی (ذخیره‌شده در بانک)`
                  : ''}{' '}
                · {savingResult ? 'در حال ثبت در تحلیل عملکرد...' : 'در کارنامه تحلیلی ثبت شد'}
              </p>
            </div>

            <div className="flex items-center gap-4">
              <ProgressRing
                percent={(report.scoreOutOf20 / 20) * 100}
                size={104}
                strokeWidth={9}
                label="نمره از ۲۰"
              />
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-blue-400 rounded-xl cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>ساخت آزمون جدید</span>
              </button>
            </div>
          </div>

          <div className="surface-card divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            {questions.map((q, idx) => {
              const userAns = (answers[q.id] || '').trim();
              const ok = evaluateQuestion(q, userAns);
              return (
                <div key={q.id} className="p-5 sm:p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-600 dark:text-slate-400">
                      سؤال {idx + 1} · {q.topic} · سطح {q.difficulty}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        ok
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {ok ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                      <span>{ok ? 'صحیح' : 'نیاز به مرور'}</span>
                    </span>
                  </div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white leading-7">
                    {q.prompt}
                  </p>
                  <div className="flex flex-wrap gap-4 text-xs">
                    <span className="text-slate-600 dark:text-slate-300">
                      پاسخ شما:{' '}
                      <strong className="text-slate-900 dark:text-white">
                        {userAns || 'بدون پاسخ'}
                      </strong>
                    </span>
                    <span className="text-emerald-700 dark:text-emerald-400">
                      پاسخ صحیح: <strong>{q.correctAnswer}</strong>
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl role-soft-box text-xs leading-6">
                    <strong>پاسخنامه تشریحی: </strong>
                    {q.solutionExplanation}
                  </div>
                  {!ok && onAskAI && (
                    <button
                      type="button"
                      onClick={() =>
                        onAskAI(
                          `در آزمون‌ساز ${grade} روی این سؤال اشکال داشتم: «${q.prompt}». لطفاً قدم‌به‌قدم توضیح بده.`,
                          q.topic
                        )
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-bold role-text hover:underline cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>رفع اشکال با دستیار هوشمند</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
