import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Flag,
  LayoutList,
  Maximize2,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import {
  checkPracticeAnswer,
  generatePracticeProblem,
  getTopicsForGrade,
  type PracticeDifficulty,
  type PracticeGradeKey,
  type PracticeProblem,
} from '../../math/practiceGenerator';
import { buildDifficultyInsights } from '../../math/adaptiveEngine';
import { MIDDLE_SCHOOL_GRADES } from '../../math/curriculumData';
import type {
  ExamAnswerRecord,
  ExamItem,
  ExamQuestion,
  ExamSubmissionRecord,
} from '../../types';
import { EmptyState, PageHeader, ProgressRing } from '../ui/Primitives';

function normalizeGradeKey(grade?: string): PracticeGradeKey {
  if (grade?.includes('هفتم') || grade === '7') return 'پایه هفتم';
  if (grade?.includes('نهم') || grade === '9') return 'پایه نهم';
  return 'پایه هشتم';
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const PRACTICE_DIFF_LABELS: Record<PracticeDifficulty, string> = {
  basic: 'ساده',
  intermediate: 'متوسط',
  advanced: 'سخت',
};

const PRACTICE_DIFF_WEIGHT: Record<PracticeDifficulty, number> = {
  basic: 1,
  intermediate: 1.35,
  advanced: 1.75,
};

function stepPracticeDifficulty(current: PracticeDifficulty, isCorrect: boolean): PracticeDifficulty {
  if (isCorrect) {
    return current === 'basic' ? 'intermediate' : 'advanced';
  }
  return current === 'advanced' ? 'intermediate' : 'basic';
}

interface AdaptiveQuizResponse {
  problem: PracticeProblem;
  answer: string;
  isCorrect: boolean;
}

export function StudentExamCenter({
  studentGrade,
  initialTab = 'official',
  exams,
  onDataUpdated,
  onAskAI,
}: {
  studentGrade?: string;
  initialTab?: 'self-quiz' | 'official';
  exams: ExamItem[];
  onDataUpdated: () => void;
  onAskAI?: (prompt: string, topic: string) => void;
}) {
  const [centerTab, setCenterTab] = useState<'self-quiz' | 'official'>(initialTab);

  useEffect(() => {
    setCenterTab(initialTab);
  }, [initialTab]);

  // --- Official / Class Exam Runner State ---
  const [activeExamId, setActiveExamId] = useState<string | null>(null);
  const [examDetail, setExamDetail] = useState<{
    exam: ExamItem;
    questions: ExamQuestion[];
    submission: ExamSubmissionRecord | null;
    answers: ExamAnswerRecord[];
  } | null>(null);
  const [examAnswers, setExamAnswers] = useState<Record<string, string>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [viewMode, setViewMode] = useState<'focus' | 'full'>('focus');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeLeftSec, setTimeLeftSec] = useState<number | null>(null);
  const [submittingExam, setSubmittingExam] = useState(false);
  const [examMsg, setExamMsg] = useState('');
  const [examErr, setExamErr] = useState('');
  const autoSubmittedRef = useRef(false);

  // --- Adaptive Self-Assessment Chapter Quiz State ---
  const [quizGrade, setQuizGrade] = useState<PracticeGradeKey>(() => normalizeGradeKey(studentGrade));
  const [quizTargetCount, setQuizTargetCount] = useState<6 | 9>(6);
  const [quizPhase, setQuizPhase] = useState<'setup' | 'running' | 'result'>('setup');
  const [quizCurrentDifficulty, setQuizCurrentDifficulty] = useState<PracticeDifficulty>('intermediate');
  const [quizCurrentProblem, setQuizCurrentProblem] = useState<PracticeProblem | null>(null);
  const [quizCurrentAnswer, setQuizCurrentAnswer] = useState('');
  const [quizResponses, setQuizResponses] = useState<AdaptiveQuizResponse[]>([]);
  const [quizTimeLeft, setQuizTimeLeft] = useState<number>(0);
  const [quizSaving, setQuizSaving] = useState(false);

  useEffect(() => {
    setQuizGrade(normalizeGradeKey(studentGrade));
  }, [studentGrade]);

  const openExam = async (examId: string) => {
    setExamErr('');
    setExamMsg('');
    setActiveExamId(examId);
    autoSubmittedRef.current = false;
    try {
      const data = await apiRequest<{
        exam: ExamItem;
        questions: ExamQuestion[];
        submission: ExamSubmissionRecord | null;
        answers: ExamAnswerRecord[];
      }>(`/api/exams/${examId}`);
      setExamDetail(data);
      setExamAnswers({});
      setFlaggedIds({});
      setCurrentIdx(0);
      setTimeLeftSec(data.submission ? null : Math.max(60, (data.exam.duration_minutes || 20) * 60));
    } catch (err) {
      setExamErr(err instanceof Error ? err.message : 'خطا در بارگذاری آزمون.');
      setActiveExamId(null);
    }
  };

  const submitOfficialExam = async () => {
    if (!activeExamId || submittingExam) return;
    setSubmittingExam(true);
    setExamErr('');
    try {
      await apiRequest(`/api/exams/${activeExamId}/submit`, {
        method: 'POST',
        body: { answers: examAnswers },
      });
      setTimeLeftSec(null);
      setExamMsg('پاسخنامه شما با موفقیت ثبت و سؤالات تستی/عددی به‌صورت خودکار تصحیح شدند.');
      await openExam(activeExamId);
      onDataUpdated();
    } catch (err) {
      setExamErr(err instanceof Error ? err.message : 'خطا در ثبت پاسخنامه.');
    } finally {
      setSubmittingExam(false);
    }
  };

  // Countdown timer for Official Exam
  useEffect(() => {
    if (!activeExamId || !examDetail || examDetail.submission || timeLeftSec === null) return;
    if (timeLeftSec <= 0) {
      if (!autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        submitOfficialExam();
      }
      return;
    }
    const id = window.setInterval(() => {
      setTimeLeftSec((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeExamId, examDetail, timeLeftSec]);

  // --- Adaptive Self-Quiz Engine ---
  const startAdaptiveSelfQuiz = () => {
    const topics = getTopicsForGrade(quizGrade);
    const first = generatePracticeProblem(topics[0].id, 'intermediate');
    setQuizResponses([]);
    setQuizCurrentDifficulty('intermediate');
    setQuizCurrentProblem(first);
    setQuizCurrentAnswer('');
    setQuizTimeLeft(quizTargetCount === 6 ? 9 * 60 : 14 * 60);
    setQuizPhase('running');
  };

  const finalizeAdaptiveQuiz = async (finalResponses: AdaptiveQuizResponse[]) => {
    setQuizPhase('result');
    setQuizCurrentProblem(null);
    if (finalResponses.length === 0) return;
    setQuizSaving(true);
    try {
      await Promise.allSettled(
        finalResponses.map((r) =>
          apiRequest('/api/education/practice-attempts', {
            method: 'POST',
            body: {
              topic: r.problem.topicLabel,
              difficulty: r.problem.difficulty,
              questionText: `${r.problem.prompt} ${r.problem.mathExpr || ''}`.trim(),
              expectedAnswer: r.problem.expectedAnswer,
              studentAnswer: r.answer || 'بدون پاسخ',
              isCorrect: r.isCorrect,
            },
          })
        )
      );
      onDataUpdated();
    } finally {
      setQuizSaving(false);
    }
  };

  const handleSubmitAdaptiveStep = () => {
    if (!quizCurrentProblem) return;
    const ans = quizCurrentAnswer.trim();
    const isCorrect = checkPracticeAnswer(ans, quizCurrentProblem.expectedAnswer, quizCurrentProblem.tolerance);
    const nextResponses: AdaptiveQuizResponse[] = [
      ...quizResponses,
      { problem: quizCurrentProblem, answer: ans, isCorrect },
    ];
    setQuizResponses(nextResponses);
    setQuizCurrentAnswer('');

    if (nextResponses.length >= quizTargetCount) {
      finalizeAdaptiveQuiz(nextResponses);
      return;
    }

    const nextDiff = stepPracticeDifficulty(quizCurrentProblem.difficulty, isCorrect);
    setQuizCurrentDifficulty(nextDiff);
    const topics = getTopicsForGrade(quizGrade);
    const nextTopic = topics[nextResponses.length % topics.length];
    setQuizCurrentProblem(generatePracticeProblem(nextTopic.id, nextDiff));
  };

  // Countdown timer for Adaptive Self-Quiz
  useEffect(() => {
    if (quizPhase !== 'running') return;
    if (quizTimeLeft <= 0) {
      finalizeAdaptiveQuiz(quizResponses);
      return;
    }
    const id = window.setInterval(() => {
      setQuizTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [quizPhase, quizTimeLeft]);

  const adaptiveQuizReport = useMemo(() => {
    const total = quizResponses.length;
    if (total === 0) {
      return {
        correct: 0,
        total: 0,
        percent: 0,
        scoreOutOf20: 0,
        byDiff: [] as { difficulty: PracticeDifficulty; label: string; correct: number; total: number; pct: number }[],
        insights: [] as ReturnType<typeof buildDifficultyInsights>,
      };
    }

    let earnedW = 0;
    let totalW = 0;
    let correct = 0;
    const diffMap: Record<PracticeDifficulty, { correct: number; total: number }> = {
      basic: { correct: 0, total: 0 },
      intermediate: { correct: 0, total: 0 },
      advanced: { correct: 0, total: 0 },
    };

    for (const r of quizResponses) {
      const w = PRACTICE_DIFF_WEIGHT[r.problem.difficulty];
      totalW += w;
      diffMap[r.problem.difficulty].total += 1;
      if (r.isCorrect) {
        earnedW += w;
        correct += 1;
        diffMap[r.problem.difficulty].correct += 1;
      }
    }

    const scoreOutOf20 = totalW > 0 ? Math.round((earnedW / totalW) * 20 * 4) / 4 : 0;
    const percent = Math.round((correct / total) * 100);
    const byDiff = (['basic', 'intermediate', 'advanced'] as PracticeDifficulty[]).map((d) => ({
      difficulty: d,
      label: PRACTICE_DIFF_LABELS[d],
      correct: diffMap[d].correct,
      total: diffMap[d].total,
      pct: diffMap[d].total > 0 ? Math.round((diffMap[d].correct / diffMap[d].total) * 100) : 0,
    }));
    const insights = buildDifficultyInsights(
      byDiff.map((b) => ({ difficulty: b.difficulty, total: b.total, correct: b.correct }))
    );

    return { correct, total, percent, scoreOutOf20, byDiff, insights };
  }, [quizResponses]);

  const officialAnsweredCount = useMemo(() => {
    if (!examDetail) return 0;
    return examDetail.questions.filter((q) => (examAnswers[q.id] || '').trim().length > 0).length;
  }, [examDetail, examAnswers]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="آزمون‌ها"
        subtitle="شرکت در آزمون‌های کلاسی دبیر و آزمونک‌های فصلی زمان‌دار با تصحیح فوری و پاسخنامه تشریحی."
        action={
          activeExamId ? (
            <button
              type="button"
              onClick={() => {
                setActiveExamId(null);
                setExamDetail(null);
                setTimeLeftSec(null);
              }}
              className="px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
            >
              بازگشت به فهرست آزمون‌ها
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/80 dark:bg-slate-800 rounded-xl text-xs">
              <button
                type="button"
                onClick={() => setCenterTab('official')}
                className={`px-4 py-2 rounded-lg font-bold whitespace-nowrap cursor-pointer transition-all ${
                  centerTab === 'official'
                    ? 'role-nav-active'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700'
                }`}
              >
                آزمون‌های کلاسی و دبیر ({exams.length})
              </button>
              <button
                type="button"
                onClick={() => setCenterTab('self-quiz')}
                className={`px-4 py-2 rounded-lg font-bold whitespace-nowrap cursor-pointer transition-all ${
                  centerTab === 'self-quiz'
                    ? 'role-nav-active'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700'
                }`}
              >
                آزمونک فصلی زمان‌دار
              </button>
            </div>
          )
        }
      />

      {examErr && (
        <div className="p-4 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-2xl text-sm text-red-800 dark:text-red-300">{examErr}</div>
      )}

      {/* ==================== TAB 1: ADAPTIVE SELF-ASSESSMENT QUIZ ==================== */}
      {centerTab === 'self-quiz' && (
        <div className="space-y-6">
          {quizPhase === 'setup' && (
            <div className="surface-card p-6 sm:p-8 max-w-2xl space-y-6">
              <div className="space-y-1.5">
                <h2 className="text-lg font-bold text-slate-900">آزمونک تطبیقی فصلی زمان‌دار</h2>
                <p className="text-sm text-slate-600 leading-7">
                  سطح دشواری هر سؤال به‌صورت لحظه‌ای بر اساس پاسخ قبلی شما (ساده ↔ متوسط ↔ سخت) تنظیم می‌شود. در پایان کارنامه از ۲۰، تفکیک سطوح سختی و پاسخنامه تشریحی ارائه شده و در تحلیل عملکرد شما ثبت می‌گردد.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-700">پایه تحصیلی آزمونک</span>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
                    {MIDDLE_SCHOOL_GRADES.map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setQuizGrade(g)}
                        className={`py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                          quizGrade === g ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        {g.replace('پایه ', '')}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-700">تعداد سؤالات تطبیقی</span>
                  <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setQuizTargetCount(6)}
                      className={`py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                        quizTargetCount === 6 ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      ۶ سؤال (۹ دقیقه)
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuizTargetCount(9)}
                      className={`py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                        quizTargetCount === 9 ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      ۹ سؤال (۱۴ دقیقه)
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={startAdaptiveSelfQuiz}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl cursor-pointer shadow-xs"
              >
                <Play className="w-4 h-4" />
                <span>شروع آزمونک تطبیقی {quizGrade}</span>
              </button>
            </div>
          )}

          {quizPhase === 'running' && quizCurrentProblem && (
            <div className="max-w-3xl mx-auto space-y-5">
              <div className="surface-card p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-slate-500">
                    سؤال {quizResponses.length + 1} از {quizTargetCount} · {quizCurrentProblem.topicLabel}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">ارزیابی تطبیقی {quizGrade}</span>
                    <span className="px-2.5 py-0.5 text-xs font-bold rounded-lg bg-blue-50 text-blue-700 border border-blue-200">
                      سطح فعلی: {PRACTICE_DIFF_LABELS[quizCurrentDifficulty]}
                    </span>
                  </div>
                </div>

                <div
                  className={`px-4 py-2 rounded-2xl border flex items-center gap-2 ${
                    quizTimeLeft <= 90
                      ? 'bg-red-50 border-red-200 text-red-700'
                      : 'bg-blue-50/70 border-blue-100 text-blue-700'
                  }`}
                >
                  <Timer className="w-4 h-4" />
                  <span className="font-mono font-bold text-base math-ltr">
                    {formatTimer(quizTimeLeft)}
                  </span>
                </div>
              </div>

              <div className="surface-card p-6 sm:p-8 space-y-5">
                <p className="text-base font-bold text-slate-900 leading-8">
                  {quizCurrentProblem.prompt}
                </p>
                {quizCurrentProblem.mathExpr && (
                  <div className="p-4 bg-slate-900 text-slate-50 rounded-2xl text-center text-lg font-mono font-bold math-ltr">
                    {quizCurrentProblem.mathExpr}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSubmitAdaptiveStep();
                  }}
                  className="space-y-4"
                >
                  <input
                    aria-label="پاسخ عددی یا کسری سؤال تطبیقی"
                    type="text"
                    value={quizCurrentAnswer}
                    onChange={(e) => setQuizCurrentAnswer(e.target.value)}
                    placeholder="پاسخ عددی یا کسری را بنویسید (مثال: 12 یا -3/4)..."
                    className="w-full max-w-md px-4 py-3 text-sm border border-slate-200 bg-slate-50/70 focus:bg-white rounded-xl math-ltr focus:border-blue-500"
                    autoFocus
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => finalizeAdaptiveQuiz(quizResponses)}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      پایان زودهنگام و مشاهده کارنامه
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl cursor-pointer"
                    >
                      <span>
                        {quizResponses.length + 1 >= quizTargetCount
                          ? 'ثبت و صدور کارنامه تطبیقی'
                          : 'ثبت پاسخ و سؤال تطبیقی بعدی'}
                      </span>
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {quizPhase === 'result' && (
            <div className="space-y-6">
              <div className="surface-card p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
                <div className="space-y-2 text-center sm:text-right">
                  <div className="text-xs font-bold text-blue-700">
                    کارنامه آزمونک تطبیقی {quizGrade}
                  </div>
                  <div className="flex items-baseline justify-center sm:justify-start gap-2.5">
                    <span className="text-4xl font-extrabold text-slate-900 math-ltr">
                      {adaptiveQuizReport.scoreOutOf20}
                    </span>
                    <span className="text-base font-bold text-slate-500">از ۲۰ نمره</span>
                  </div>
                  <p className="text-xs text-slate-600">
                    پاسخ صحیح: {adaptiveQuizReport.correct} از {adaptiveQuizReport.total} سؤال (
                    {adaptiveQuizReport.percent}٪) ·{' '}
                    {quizSaving ? 'در حال ثبت در نمودار تحلیلی...' : 'در تحلیل عملکرد شما ثبت شد'}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <ProgressRing
                    percent={(adaptiveQuizReport.scoreOutOf20 / 20) * 100}
                    size={104}
                    strokeWidth={9}
                    label="نمره از ۲۰"
                  />
                  <button
                    type="button"
                    onClick={() => setQuizPhase('setup')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-xl cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>آزمونک جدید</span>
                  </button>
                </div>
              </div>

              {/* Difficulty Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {adaptiveQuizReport.byDiff.map((b) => (
                  <div key={b.difficulty} className="surface-card p-5 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900">سطح {b.label}</span>
                      <span className="math-ltr font-bold text-slate-700">{b.pct}%</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-600 rounded-full" style={{ width: `${b.pct}%` }} />
                    </div>
                    <div className="text-xs text-slate-600">
                      {b.correct} صحیح از {b.total} سؤال ({b.total - b.correct} غلط)
                    </div>
                  </div>
                ))}
              </div>

              {adaptiveQuizReport.insights.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {adaptiveQuizReport.insights.map((ins) => (
                    <div
                      key={ins.id}
                      className="p-4 rounded-2xl border border-amber-200 bg-amber-50/75 text-amber-950 space-y-1.5"
                    >
                      <div className="flex items-center gap-2 text-xs font-bold">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{ins.title}</span>
                      </div>
                      <p className="text-xs leading-6">{ins.description}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Descriptive Answer Key */}
              <div className="surface-card divide-y divide-slate-100 overflow-hidden">
                {quizResponses.map((r, i) => (
                  <div key={r.problem.id} className="p-6 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600">
                        سؤال {i + 1} · {r.problem.topicLabel} · سطح {PRACTICE_DIFF_LABELS[r.problem.difficulty]}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          r.isCorrect ? 'text-teal-700' : 'text-red-700'
                        }`}
                      >
                        {r.isCorrect ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                        <span>{r.isCorrect ? 'صحیح' : 'اشتباه'}</span>
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-900">
                      {r.problem.prompt}{' '}
                      {r.problem.mathExpr && <span className="math-ltr font-mono">{r.problem.mathExpr}</span>}
                    </p>
                    <div className="flex flex-wrap gap-4 text-xs">
                      <span>
                        پاسخ شما: <strong className="math-ltr">{r.answer || 'بدون پاسخ'}</strong>
                      </span>
                      <span className="text-teal-700">
                        پاسخ صحیح: <strong className="math-ltr">{r.problem.expectedAnswer}</strong>
                      </span>
                    </div>
                    <div className="p-3.5 bg-blue-50/45 border border-blue-100 rounded-xl text-xs text-slate-700 space-y-1">
                      <div className="font-bold text-blue-900">پاسخنامه تشریحی:</div>
                      {r.problem.solutionSteps.map((s, si) => (
                        <div key={si}>• {s}</div>
                      ))}
                    </div>
                    {!r.isCorrect && onAskAI && (
                      <button
                        type="button"
                        onClick={() =>
                          onAskAI(
                            `در آزمونک تطبیقی ${quizGrade} روی سؤال «${r.problem.prompt} ${r.problem.mathExpr || ''}» خطا داشتم. لطفاً مرحله‌به‌مرحله توضیح بده.`,
                            r.problem.topicLabel
                          )
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>رفع اشکال با دستیار هوشمند</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: OFFICIAL / CLASS EXAMS ==================== */}
      {centerTab === 'official' && (
        <>
          {activeExamId && examDetail ? (
            <div className="space-y-6">
              <div className="surface-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-slate-500">
                    {examDetail.exam.grade_level || 'متوسطه اول'} · {examDetail.exam.topic} ·{' '}
                    {examDetail.exam.class_title || 'آزمون تمرینی عمومی'}
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">{examDetail.exam.title}</h2>
                  {examDetail.exam.description && (
                    <p className="text-sm text-slate-600">{examDetail.exam.description}</p>
                  )}
                </div>

                {!examDetail.submission && timeLeftSec !== null && (
                  <div className="flex items-center gap-3 shrink-0">
                    <div
                      className={`px-4 py-2.5 rounded-2xl border flex items-center gap-2.5 ${
                        timeLeftSec <= 120
                          ? 'bg-red-50 border-red-200 text-red-700'
                          : 'bg-blue-50/70 border-blue-100 text-blue-700'
                      }`}
                    >
                      <Timer className="w-4 h-4 shrink-0" />
                      <div>
                        <span className="text-[10px] block opacity-80">زمان باقی‌مانده</span>
                        <span className="text-base font-bold font-mono math-ltr">
                          {formatTimer(timeLeftSec)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl text-xs">
                      <button
                        type="button"
                        onClick={() => setViewMode('focus')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg cursor-pointer ${
                          viewMode === 'focus' ? 'bg-white text-slate-900 font-semibold shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span>تک‌سؤالی</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('full')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg cursor-pointer ${
                          viewMode === 'full' ? 'bg-white text-slate-900 font-semibold shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        <LayoutList className="w-3.5 h-3.5" />
                        <span>تمام‌برگه</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {examMsg && (
                <div className="p-4 bg-teal-50 border border-teal-200 rounded-2xl text-sm text-teal-900">
                  {examMsg}
                </div>
              )}

              {examDetail.submission ? (
                <div className="space-y-6">
                  <div className="surface-card p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
                    <div className="space-y-2 text-center sm:text-right">
                      <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700">
                        {examDetail.submission.status === 'graded' ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-teal-600" />
                            <span>کارنامه نهایی — تصحیح کامل شد</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-4 h-4 text-amber-600" />
                            <span>تصحیح خودکار انجام شد — در انتظار بررسی تشریحی دبیر</span>
                          </>
                        )}
                      </div>
                      <div className="text-2xl font-bold text-slate-900 math-ltr">
                        {(examDetail.submission.auto_score + examDetail.submission.manual_score).toFixed(2)} /{' '}
                        {examDetail.submission.total_points} نمره
                        {examDetail.submission.total_points > 0 && (
                          <span className="text-sm text-blue-700 mr-2">
                            (معادل{' '}
                            {(
                              ((examDetail.submission.auto_score + examDetail.submission.manual_score) /
                                examDetail.submission.total_points) *
                              20
                            ).toFixed(2)}{' '}
                            از ۲۰)
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        نمره خودکار: {examDetail.submission.auto_score} · نمره تشریحی دبیر: {examDetail.submission.manual_score}
                      </p>
                      {examDetail.submission.teacher_feedback && (
                        <div className="mt-3 p-3.5 bg-blue-50/70 border border-blue-100 rounded-xl text-xs text-slate-800">
                          <strong className="text-blue-900">بازخورد کلی دبیر: </strong>
                          {examDetail.submission.teacher_feedback}
                        </div>
                      )}
                    </div>

                    <ProgressRing
                      percent={
                        examDetail.submission.total_points > 0
                          ? ((examDetail.submission.auto_score + examDetail.submission.manual_score) /
                              examDetail.submission.total_points) *
                            100
                          : 0
                      }
                      size={112}
                      strokeWidth={10}
                      label="درصد نمره"
                    />
                  </div>

                  <div className="surface-card divide-y divide-slate-100 overflow-hidden">
                    {examDetail.questions.map((q, idx) => {
                      const ans = examDetail.answers.find((a) => a.question_id === q.id);
                      const fullCredit = (ans?.awarded_points ?? 0) >= q.points && q.points > 0;
                      return (
                        <div key={q.id} className="p-6 space-y-3">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-slate-500">سؤال {idx + 1}</span>
                            <span
                              className={`math-ltr font-bold px-2.5 py-1 rounded-lg ${
                                fullCredit ? 'bg-teal-50 text-teal-700' : 'bg-slate-100 text-slate-800'
                              }`}
                            >
                              {ans?.awarded_points ?? 0} / {q.points} نمره
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-slate-900 leading-relaxed">{q.prompt}</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                              <span className="text-slate-500 block mb-0.5">پاسخ شما</span>
                              <span className="font-semibold text-slate-900">{ans?.answer_text || 'بدون پاسخ'}</span>
                            </div>
                            <div className="p-3 rounded-xl bg-teal-50/60 border border-teal-100">
                              <span className="text-teal-700 block mb-0.5">کلید پاسخ صحیح</span>
                              <span className="font-semibold text-teal-900">{q.correct_answer || 'در دسترس دبیر'}</span>
                            </div>
                          </div>
                          {q.solution_explanation && (
                            <div className="p-3.5 bg-blue-50/40 border border-blue-100 rounded-xl text-xs text-slate-700 leading-relaxed">
                              <strong className="text-blue-900">پاسخ تشریحی: </strong>
                              {q.solution_explanation}
                            </div>
                          )}
                          {ans?.feedback && (
                            <p className="text-xs text-blue-700 font-medium">توضیح دبیر: {ans.feedback}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <aside className="lg:col-span-4 surface-card p-5 space-y-4 lg:sticky lg:top-20">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900">نقشه سؤالات آزمون</span>
                      <span className="text-slate-500 math-ltr">
                        {officialAnsweredCount} / {examDetail.questions.length} پاسخ‌داده
                      </span>
                    </div>

                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full transition-all"
                        style={{
                          width: `${
                            examDetail.questions.length > 0
                              ? Math.round((officialAnsweredCount / examDetail.questions.length) * 100)
                              : 0
                          }%`,
                        }}
                      />
                    </div>

                    <div className="grid grid-cols-5 gap-2">
                      {examDetail.questions.map((q, i) => {
                        const answered = (examAnswers[q.id] || '').trim().length > 0;
                        const flagged = Boolean(flaggedIds[q.id]);
                        const active = viewMode === 'focus' && currentIdx === i;
                        return (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => {
                              setCurrentIdx(i);
                              setViewMode('focus');
                            }}
                            aria-label={`رفتن به سؤال ${i + 1}`}
                            className={`relative h-10 rounded-xl text-xs font-bold math-ltr border transition-colors cursor-pointer ${
                              active
                                ? 'bg-blue-600 text-white border-blue-600'
                                : flagged
                                ? 'bg-amber-50 text-amber-800 border-amber-300'
                                : answered
                                ? 'bg-teal-50 text-teal-800 border-teal-200'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {i + 1}
                            {flagged && (
                              <span
                                className="w-2 h-2 rounded-full bg-amber-500 absolute top-1 left-1"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      disabled={submittingExam}
                      onClick={submitOfficialExam}
                      className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl cursor-pointer transition-colors"
                    >
                      {submittingExam ? 'در حال ثبت پاسخنامه...' : 'ثبت نهایی پاسخنامه آزمون'}
                    </button>
                  </aside>

                  <div className="lg:col-span-8 space-y-5">
                    {(viewMode === 'focus'
                      ? [examDetail.questions[currentIdx]].filter(Boolean)
                      : examDetail.questions
                    ).map((q) => {
                      const qIdx = examDetail.questions.findIndex((item) => item.id === q.id);
                      const isFlagged = Boolean(flaggedIds[q.id]);
                      return (
                        <div key={q.id} className="surface-card p-6 space-y-4">
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-xs font-semibold text-slate-500">
                              سؤال {qIdx + 1} از {examDetail.questions.length} ·{' '}
                              {q.question_type === 'mcq'
                                ? 'چهارگزینه‌ای'
                                : q.question_type === 'numeric'
                                ? 'پاسخ عددی'
                                : 'تشریحی'}{' '}
                              · <span className="math-ltr">{q.points} نمره</span>
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setFlaggedIds((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                              }
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                                isFlagged
                                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                  : 'text-slate-500 hover:bg-slate-100'
                              }`}
                            >
                              <Flag className="w-3.5 h-3.5" />
                              <span>{isFlagged ? 'نشان‌دار شد' : 'نشان‌دار برای مرور'}</span>
                            </button>
                          </div>

                          <p className="text-base font-semibold text-slate-900 leading-8">{q.prompt}</p>

                          {q.question_type === 'mcq' && (
                            <div className="space-y-2.5 pt-1">
                              {q.options.map((opt, oi) => (
                                <label
                                  key={oi}
                                  className={`flex items-center gap-3 p-3.5 rounded-xl border text-sm cursor-pointer transition-colors ${
                                    examAnswers[q.id] === opt
                                      ? 'border-blue-500 bg-blue-50/70 text-blue-900 font-semibold'
                                      : 'border-slate-200 hover:bg-slate-50'
                                  }`}
                                >
                                  <input
                                    type="radio"
                                    name={`q-${q.id}`}
                                    value={opt}
                                    checked={examAnswers[q.id] === opt}
                                    onChange={() =>
                                      setExamAnswers((prev) => ({ ...prev, [q.id]: opt }))
                                    }
                                    className="accent-blue-600"
                                  />
                                  <span>{opt}</span>
                                </label>
                              ))}
                            </div>
                          )}

                          {q.question_type === 'numeric' && (
                            <input
                              aria-label={`پاسخ عددی سؤال ${qIdx + 1}`}
                              type="text"
                              value={examAnswers[q.id] || ''}
                              onChange={(e) =>
                                setExamAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                              }
                              placeholder="عدد یا کسر (مثال: 4 یا -3/2)"
                              className="w-full max-w-xs px-4 py-2.5 text-sm border border-slate-200 bg-slate-50/70 focus:bg-white rounded-xl math-ltr focus:border-blue-500"
                            />
                          )}

                          {q.question_type === 'descriptive' && (
                            <textarea
                              aria-label={`پاسخ تشریحی سؤال ${qIdx + 1}`}
                              rows={4}
                              value={examAnswers[q.id] || ''}
                              onChange={(e) =>
                                setExamAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                              }
                              placeholder="مراحل حل و استدلال ریاضی خود را بنویسید..."
                              className="w-full px-4 py-3 text-sm border border-slate-200 bg-slate-50/70 focus:bg-white rounded-xl resize-y focus:border-blue-500"
                            />
                          )}

                          {viewMode === 'focus' && (
                            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                              <button
                                type="button"
                                disabled={currentIdx === 0}
                                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                                className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/70 disabled:opacity-40 rounded-xl cursor-pointer"
                              >
                                <ChevronRight className="w-4 h-4" />
                                <span>سؤال قبلی</span>
                              </button>
                              <button
                                type="button"
                                disabled={currentIdx >= examDetail.questions.length - 1}
                                onClick={() =>
                                  setCurrentIdx((i) => Math.min(examDetail.questions.length - 1, i + 1))
                                }
                                className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-40 rounded-xl cursor-pointer"
                              >
                                <span>سؤال بعدی</span>
                                <ChevronLeft className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : exams.length === 0 ? (
            <EmptyState
              icon={<ClipboardCheck className="w-6 h-6" />}
              title="هنوز آزمون کلاسی فعالی منتشر نشده است"
              description="پس از انتشار آزمون توسط دبیر کلاس‌های شما، آزمون‌ها اینجا نمایش داده می‌شوند. همچنین می‌توانید همین حالا یک آزمونک فصلی زمان‌دار حل کنید."
              action={
                <div className="flex flex-wrap justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setCenterTab('self-quiz')}
                    className="role-btn-primary px-5 py-2.5 text-sm font-bold rounded-xl cursor-pointer"
                  >
                    شروع آزمونک فصلی زمان‌دار
                  </button>
                </div>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {exams.map((ex) => {
                const submitted = Boolean(ex.submission_id);
                const score = (ex.auto_score || 0) + (ex.manual_score || 0);
                return (
                  <div key={ex.id} className="surface-card p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span>{ex.grade_level || 'متوسطه اول'} · {ex.difficulty || 'متوسط'}</span>
                        <span>{ex.class_title || 'تمرینی عمومی'}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">{ex.title}</h3>
                      <div className="text-xs text-slate-600 tabular-nums">
                        {ex.question_count} سؤال · {ex.total_points} نمره · {ex.duration_minutes} دقیقه
                      </div>
                    </div>
                    <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
                      <span className="text-xs font-medium text-slate-600">
                        {submitted
                          ? ex.submission_status === 'graded'
                            ? `کارنامه: ${score} از ${ex.submission_total_points}`
                            : `ثبت‌شده (خودکار: ${ex.auto_score})`
                          : 'آماده شرکت'}
                      </span>
                      <button
                        type="button"
                        onClick={() => openExam(ex.id)}
                        className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl whitespace-nowrap cursor-pointer"
                      >
                        {submitted ? 'مشاهده کارنامه' : 'شروع آزمون'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
