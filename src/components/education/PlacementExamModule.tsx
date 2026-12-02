import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpLeft,
  BookOpen,
  CheckCircle2,
  Compass,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { apiRequest, formatJalaliOrDate } from '../../lib/api';
import {
  MIDDLE_SCHOOL_GRADES,
  normalizeMiddleSchoolGrade,
  type MiddleSchoolGrade,
} from '../../math/curriculumData';
import {
  computePlacementReport,
  createAdaptivePlacementSession,
  submitAdaptiveAnswer,
  type AdaptiveSessionState,
  type PlacementReport,
} from '../../math/adaptiveEngine';
import {
  DIFFICULTY_LABEL_FA,
  PLACEMENT_QUESTION_BANK,
  PLACEMENT_SOURCE_LABEL,
  type AdaptiveDifficulty,
} from '../../math/placementBank';
import type { PlacementAttemptRecord } from '../../types';
import { PageHeader, ProgressRing } from '../ui/Primitives';

const DIFF_STYLE: Record<AdaptiveDifficulty, string> = {
  easy: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  medium: 'bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800',
  hard: 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
};

const PREREQ_STATUS_META = {
  strong: {
    label: 'تسلط قوی',
    cls: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  },
  review: {
    label: 'نیازمند مرور',
    cls: 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  },
  critical: {
    label: 'پیش‌نیاز بحرانی',
    cls: 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800',
  },
};

export function PlacementExamModule({
  studentGrade,
  isAuthenticated = false,
  savedAttempts = [],
  onSaved,
  onOpenLesson,
  onOpenLab,
  onAskAI,
}: {
  studentGrade?: string;
  isAuthenticated?: boolean;
  savedAttempts?: PlacementAttemptRecord[];
  onSaved?: () => void;
  onOpenLesson?: (lessonId: string) => void;
  onOpenLab?: (labId: string) => void;
  onAskAI?: (prompt: string, topic: string) => void;
}) {
  const lockedStudentGrade = normalizeMiddleSchoolGrade(studentGrade);
  const [selectedGrade, setSelectedGrade] = useState<MiddleSchoolGrade>(
    lockedStudentGrade || 'پایه نهم'
  );
  const [phase, setPhase] = useState<'intro' | 'running' | 'report'>('intro');
  const [session, setSession] = useState<AdaptiveSessionState | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [report, setReport] = useState<PlacementReport | null>(null);
  const [answerFilter, setAnswerFilter] = useState<'all' | 'wrong'>('all');
  const [saving, setSaving] = useState(false);
  const [saveNote, setSaveNote] = useState('');

  // Strictly lock to the student's registered grade whenever available
  useEffect(() => {
    if (lockedStudentGrade) {
      setSelectedGrade(lockedStudentGrade);
    }
  }, [lockedStudentGrade]);

  const effectiveGrade: MiddleSchoolGrade = lockedStudentGrade || selectedGrade;
  const sourceGradeLabel = PLACEMENT_SOURCE_LABEL[effectiveGrade];

  const coveredPrevChapters = useMemo(() => {
    const seen = new Map<string, string>();
    for (const q of PLACEMENT_QUESTION_BANK) {
      if (q.targetGrade !== effectiveGrade) continue;
      if (!seen.has(q.sourceChapter)) {
        seen.set(q.sourceChapter, q.sourceTitle);
      }
    }
    return Array.from(seen.entries()).map(([chapter, title]) => ({ chapter, title }));
  }, [effectiveGrade]);

  const startPlacement = () => {
    const fresh = createAdaptivePlacementSession(effectiveGrade, 12);
    setSession(fresh);
    setSelectedChoice(null);
    setReport(null);
    setSaveNote('');
    setAnswerFilter('all');
    setPhase('running');
  };

  const handleConfirmAnswer = async () => {
    if (!session || session.finished || selectedChoice === null) return;
    const next = submitAdaptiveAnswer(session, selectedChoice);
    setSession(next);
    setSelectedChoice(null);

    if (next.finished) {
      const computed = computePlacementReport(next.targetGrade, next.responses, next.abilityTheta);
      setReport(computed);
      setPhase('report');

      if (isAuthenticated) {
        setSaving(true);
        try {
          await apiRequest('/api/education/placement-attempts', {
            method: 'POST',
            body: {
              targetGrade: computed.targetGrade,
              sourceGrade: computed.sourceGrade,
              scoreOutOf20: computed.scoreOutOf20,
              percent: computed.percent,
              abilityTheta: computed.abilityTheta,
              difficultyBreakdown: computed.difficultyBreakdown,
              prerequisiteMap: computed.prerequisiteMap,
              diagnostics: computed.diagnostics,
            },
          });
          setSaveNote('کارنامه تعیین سطح شما با موفقیت در پرونده تحلیلی ثبت شد.');
          onSaved?.();
        } catch {
          setSaveNote('کارنامه آماده است (ذخیره ابری انجام نشد).');
        } finally {
          setSaving(false);
        }
      }
    }
  };

  const filteredResponses = useMemo(() => {
    if (!report) return [];
    if (answerFilter === 'wrong') return report.responses.filter((r) => !r.isCorrect);
    return report.responses;
  }, [report, answerFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`آزمون تعیین سطح ورود به ${effectiveGrade}`}
        subtitle={`سنجش تطبیقی و کامل پیش‌نیازهای «${sourceGradeLabel}» با کارنامه نمره از ۲۰، تحلیل تفکیک‌شده ساده/متوسط/سخت و نقشه پیوند فصل‌ها به کتاب امسال.`}
        action={
          phase !== 'intro' ? (
            <button
              type="button"
              onClick={() => {
                setPhase('intro');
                setSession(null);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>بازگشت به شروع تعیین سطح</span>
            </button>
          ) : undefined
        }
      />

      {/* ==================== PHASE 1: INTRO ==================== */}
      {phase === 'intro' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-8 surface-card p-6 sm:p-7 space-y-6">
            {lockedStudentGrade ? (
              <div className="p-5 rounded-2xl role-soft-box space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold role-text">
                    <Lock className="w-3.5 h-3.5" />
                    <span>تنظیم‌شده اختصاصی برای پایه ثبت‌نامی شما ({lockedStudentGrade})</span>
                  </span>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    منبع سؤالات: {sourceGradeLabel}
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-snug">
                  تعیین سطح ورود به {lockedStudentGrade} (سنجش کامل {sourceGradeLabel})
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-7">
                  چون پایه تحصیلی شما <strong>{lockedStudentGrade}</strong> است، تمام ۱۲ سؤال این آزمون به‌صورت دقیق از کل فصل‌های <strong>{sourceGradeLabel}</strong> انتخاب می‌شوند تا پیش‌نیازهای کتاب امسال شما ارزیابی شود.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-extrabold role-text">انتخاب پایه فعلی دانش‌آموز</div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                    برای ورود به کدام پایه می‌خواهید تعیین سطح بدهید؟
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-7">
                    سؤالات هر پایه به‌طور کامل از کتاب درسی <strong>سال قبل</strong> همان دانش‌آموز طرح می‌شوند.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {MIDDLE_SCHOOL_GRADES.map((g) => {
                    const active = effectiveGrade === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setSelectedGrade(g)}
                        className={`text-right p-4 rounded-2xl border transition-colors cursor-pointer space-y-1.5 ${
                          active
                            ? 'role-soft-box'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="text-sm font-extrabold text-slate-900 dark:text-white">{g}</div>
                        <div className="text-xs text-slate-600 dark:text-slate-300 leading-5">
                          سنجش از کل مباحث <strong className="role-text">{PLACEMENT_SOURCE_LABEL[g]}</strong>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Exact Chapters of Previous Grade Covered */}
            <div className="space-y-2.5">
              <div className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                فصل‌های {sourceGradeLabel} تحت پوشش این آزمون ({coveredPrevChapters.length} سرفصل اصلی):
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {coveredPrevChapters.map((item) => (
                  <div
                    key={item.chapter}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 text-xs flex items-center justify-between gap-2"
                  >
                    <span className="font-bold text-slate-900 dark:text-slate-100">{item.chapter}</span>
                    <span className="text-slate-600 dark:text-slate-300 truncate">{item.title}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 rounded-2xl p-4">
              <div className="space-y-1">
                <div className="font-extrabold text-slate-900 dark:text-white">
                  ۱. موتور هوشمند تطبیقی (CAT)
                </div>
                <p className="leading-6">
                  پاسخ صحیح سطح سؤال بعدی را بالاتر می‌برد (ساده ← متوسط ← سخت) و پاسخ اشتباه، ریشه خطا را در سطح پایه بررسی می‌کند.
                </p>
              </div>
              <div className="space-y-1">
                <div className="font-extrabold text-slate-900 dark:text-white">
                  ۲. کارنامه نمره از ۲۰ و نقشه پیش‌نیازها
                </div>
                <p className="leading-6">
                  نمره دقیق از ۲۰، تفکیک عملکرد در سؤالات ساده/متوسط/سخت و اتصال مستقیم هر فصل {sourceGradeLabel} به کتاب {effectiveGrade}.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={startPlacement}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-extrabold role-btn-primary rounded-2xl cursor-pointer transition-colors"
            >
              <Play className="w-4 h-4" />
              <span>
                شروع آزمون تعیین سطح {effectiveGrade} (۱۲ سؤال از {sourceGradeLabel})
              </span>
            </button>
          </section>

          <aside className="lg:col-span-4 surface-card p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
              <Target className="w-4 h-4 role-text" />
              <span>سوابق آزمون تعیین سطح شما</span>
            </div>

            {savedAttempts.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-7">
                هنوز آزمون تعیین سطح ثبت نکرده‌اید. پس از تکمیل آزمون، نمره از ۲۰ و نقشه پیش‌نیازهای هر نوبت اینجا و در بخش «تحلیل عملکرد» ذخیره می‌شود.
              </p>
            ) : (
              <div className="space-y-3">
                {savedAttempts.slice(0, 4).map((att) => (
                  <div
                    key={att.id}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {att.targetGrade} (از {att.sourceGrade})
                      </span>
                      <span className="font-extrabold role-text math-ltr">
                        {att.scoreOutOf20} / 20
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                      <span>دقت کل: {att.percent}٪</span>
                      <span>{formatJalaliOrDate(att.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* ==================== PHASE 2: LIVE ADAPTIVE RUNNER ==================== */}
      {phase === 'running' && session && session.currentQuestion && (
        <div className="max-w-3xl mx-auto space-y-5">
          {/* Adaptive Progress Strip */}
          <div className="surface-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="font-extrabold text-slate-900 dark:text-white">
                سؤال {session.responses.length + 1} از {session.targetQuestionCount} · ارزیابی{' '}
                {session.sourceGrade} برای ورود به {session.targetGrade}
              </div>
              <span
                className={`px-3 py-1 rounded-lg border font-bold ${
                  DIFF_STYLE[session.currentQuestion.difficulty]
                }`}
              >
                سطح تطبیقی: {DIFFICULTY_LABEL_FA[session.currentQuestion.difficulty]}
              </span>
            </div>

            <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  backgroundColor: 'var(--role-accent)',
                  width: `${Math.round(
                    ((session.responses.length + 1) / session.targetQuestionCount) * 100
                  )}%`,
                }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>
                مبحث سال قبل:{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {session.currentQuestion.sourceChapter} — {session.currentQuestion.sourceTitle}
                </strong>
              </span>
              <span>پیش‌نیاز: {session.currentQuestion.targetGradeChapters[0]}</span>
            </div>
          </div>

          {/* Question Card */}
          <div className="surface-card p-6 sm:p-8 space-y-5">
            <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-8">
              {session.currentQuestion.prompt}
            </p>

            {session.currentQuestion.mathExpr && (
              <div className="p-4 bg-slate-900 dark:bg-slate-950 text-slate-50 rounded-2xl border border-slate-800 text-center text-base sm:text-lg font-mono font-bold math-ltr">
                {session.currentQuestion.mathExpr}
              </div>
            )}

            <div className="space-y-2.5">
              {session.currentQuestion.options.map((opt, idx) => {
                const picked = selectedChoice === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedChoice(idx)}
                    className={`w-full text-right px-4 py-3.5 rounded-xl border text-sm transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                      picked
                        ? 'role-soft-box font-bold'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <span>{opt}</span>
                    <span
                      className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                        picked
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {picked && <span className="w-2 h-2 rounded-full bg-white" />}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                سؤال بعدی به‌طور خودکار متناسب با پاسخ شما انتخاب می‌شود.
              </span>
              <button
                type="button"
                disabled={selectedChoice === null}
                onClick={handleConfirmAnswer}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold role-btn-primary disabled:opacity-45 rounded-xl cursor-pointer transition-colors"
              >
                <span>
                  {session.responses.length + 1 >= session.targetQuestionCount
                    ? 'پایان آزمون و صدور کارنامه تحلیلی'
                    : 'ثبت پاسخ و سؤال بعدی'}
                </span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== PHASE 3: COMPREHENSIVE REPORT CARD ==================== */}
      {phase === 'report' && report && (
        <div className="space-y-6">
          {saveNote && (
            <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-xs sm:text-sm font-medium text-emerald-900 dark:text-emerald-200">
              {saving ? 'در حال ثبت کارنامه...' : saveNote}
            </div>
          )}

          {/* 1. Score out of 20 Hero Card */}
          <section className="role-banner p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-right">
              <div className="text-xs font-extrabold role-text">
                کارنامه رسمی تعیین سطح تطبیقی · سنجش {report.sourceGrade} برای ورود به{' '}
                {report.targetGrade}
              </div>
              <div className="flex flex-wrap items-baseline justify-center md:justify-start gap-2.5">
                <span className="text-4xl sm:text-5xl font-black text-slate-950 dark:text-white math-ltr">
                  {report.scoreOutOf20}
                </span>
                <span className="text-base sm:text-lg font-bold text-slate-600 dark:text-slate-300">
                  از ۲۰ نمره
                </span>
              </div>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                {report.readinessLabel}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                شاخص توانمندی تطبیقی (Theta):{' '}
                <span className="math-ltr font-bold text-slate-900 dark:text-white">
                  {report.abilityTheta}
                </span>{' '}
                · پاسخ صحیح:{' '}
                <strong className="text-slate-900 dark:text-white">
                  {report.responses.filter((r) => r.isCorrect).length} از {report.responses.length}
                </strong>
              </p>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <ProgressRing
                percent={(report.scoreOutOf20 / 20) * 100}
                size={108}
                strokeWidth={9}
                label="نمره از ۲۰"
              />
              <button
                type="button"
                onClick={startPlacement}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>آزمون مجدد</span>
              </button>
            </div>
          </section>

          {/* 2. Difficulty Breakdown Matrix (ساده / متوسط / سخت) */}
          <section className="space-y-3">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              تفکیک عملکرد بر اساس سطح سختی سؤالات
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(
                [
                  ['easy', 'سؤالات ساده (پایه‌ای)', 'bg-emerald-600'],
                  ['medium', 'سؤالات متوسط (استاندارد)', 'bg-blue-600'],
                  ['hard', 'سؤالات سخت (چالشی)', 'bg-amber-500'],
                ] as const
              ).map(([key, title, barColor]) => {
                const stat = report.difficultyBreakdown[key];
                const wrong = stat.total - stat.correct;
                return (
                  <div key={key} className="surface-card p-5 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900 dark:text-white">{title}</span>
                      <span className="math-ltr font-extrabold text-slate-700 dark:text-slate-200">
                        {stat.percent}%
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${stat.percent}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                      <span>
                        <strong className="text-emerald-700 dark:text-emerald-400">{stat.correct}</strong>{' '}
                        صحیح از {stat.total}
                      </span>
                      <span>
                        <strong
                          className={
                            wrong > 0 ? 'text-rose-700 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'
                          }
                        >
                          {wrong}
                        </strong>{' '}
                        غلط
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 3. Adaptive Diagnostic Insights */}
          {report.diagnostics.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 role-text" />
                <span>تحلیل تطبیقی و کشف دقیق نقطه ضعف دانش‌آموز</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {report.diagnostics.map((d) => {
                  const tone =
                    d.severity === 'critical'
                      ? 'bg-rose-50/75 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-950 dark:text-rose-200'
                      : d.severity === 'warning'
                      ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-200'
                      : d.severity === 'positive'
                      ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200'
                      : 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 text-blue-950 dark:text-blue-200';
                  return (
                    <div key={d.id} className={`rounded-2xl border p-5 space-y-2.5 ${tone}`}>
                      <div className="flex items-start gap-2.5">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <div className="font-extrabold text-sm">{d.title}</div>
                      </div>
                      <p className="text-xs leading-6 opacity-90">{d.description}</p>
                      {d.linkedLessonId && onOpenLesson && (
                        <button
                          type="button"
                          onClick={() => onOpenLesson(d.linkedLessonId!)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold underline cursor-pointer pt-1"
                        >
                          <span>{d.actionLabel || 'مطالعه درسنامه مرتبط'}</span>
                          <ArrowUpLeft className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 4. Prerequisite Mapping Table (Previous Grade -> Current Grade) */}
          <section className="surface-card overflow-hidden">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 space-y-1">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                نقشه پیوند فصل‌های {report.sourceGrade} با مباحث {report.targetGrade}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                جدول زیر نشان می‌دهد عملکرد شما در هر فصل سال قبل دقیقاً پیش‌نیاز کدام فصل‌های کتاب درسی امسال است.
              </p>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {report.prerequisiteMap.map((row) => {
                const st = PREREQ_STATUS_META[row.status];
                return (
                  <div
                    key={row.sourceChapter}
                    className="p-5 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center"
                  >
                    <div className="lg:col-span-4 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-bold ${st.cls}`}>
                          {st.label}
                        </span>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 math-ltr">
                          {row.correct}/{row.total} ({row.percent}%)
                        </span>
                      </div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {row.sourceChapter}: {row.sourceTitle}
                      </div>
                    </div>

                    <div className="lg:col-span-5 space-y-1">
                      <div className="text-xs font-bold role-text">
                        پیش‌نیاز مستقیم: {row.targetGradeChapters.join(' · ')}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-6">
                        {row.connectionReason}
                      </p>
                    </div>

                    <div className="lg:col-span-3 flex flex-wrap lg:justify-end gap-2">
                      {row.linkedLessonId && onOpenLesson && (
                        <button
                          type="button"
                          onClick={() => onOpenLesson(row.linkedLessonId!)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold role-soft-box rounded-xl cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>درسنامه مرتبط</span>
                        </button>
                      )}
                      {row.linkedLabId && onOpenLab && (
                        <button
                          type="button"
                          onClick={() => onOpenLab(row.linkedLabId!)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 rounded-xl cursor-pointer"
                        >
                          <Compass className="w-3.5 h-3.5" />
                          <span>آزمایشگاه</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 5. Full Step-by-Step Descriptive Answer Key */}
          <section className="surface-card overflow-hidden">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  پاسخنامه کاملاً تشریحی سؤالات
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  راه‌حل گام‌به‌گام، سطح سختی و ارتباط هر سؤال با فصل‌های کتاب درسی امسال
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs">
                <button
                  type="button"
                  onClick={() => setAnswerFilter('all')}
                  className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                    answerFilter === 'all'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  همه ({report.responses.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAnswerFilter('wrong')}
                  className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                    answerFilter === 'wrong'
                      ? 'bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  فقط اشتباهات ({report.responses.filter((r) => !r.isCorrect).length})
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredResponses.map((r, idx) => (
                <div key={r.question.id} className="p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-slate-800 dark:text-slate-200">
                        سؤال {idx + 1}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md border font-semibold ${
                          DIFF_STYLE[r.question.difficulty]
                        }`}
                      >
                        سطح {DIFFICULTY_LABEL_FA[r.question.difficulty]}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {r.question.sourceChapter} ← {r.question.targetGradeChapters[0]}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        r.isCorrect
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {r.isCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>پاسخ صحیح</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4" />
                          <span>پاسخ اشتباه</span>
                        </>
                      )}
                    </span>
                  </div>

                  <p className="text-sm font-bold text-slate-900 dark:text-white leading-7">
                    {r.question.prompt}
                  </p>
                  {r.question.mathExpr && (
                    <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-mono font-bold text-slate-900 dark:text-slate-100 math-ltr">
                      {r.question.mathExpr}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                      <span className="text-slate-500 dark:text-slate-400 block mb-0.5">پاسخ شما</span>
                      <span dir="auto" className="font-bold text-slate-900 dark:text-white inline-block">
                        {r.selectedIndex !== null ? r.question.options[r.selectedIndex] : 'بدون پاسخ'}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800">
                      <span className="text-emerald-800 dark:text-emerald-300 block mb-0.5">
                        گزینه صحیح
                      </span>
                      <span dir="auto" className="font-bold text-emerald-950 dark:text-emerald-100 inline-block">
                        {r.question.options[r.question.correctIndex]}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 role-soft-box rounded-2xl space-y-1.5 text-xs">
                    <div className="font-extrabold text-slate-900 dark:text-white">
                      پاسخنامه تشریحی گام‌به‌گام:
                    </div>
                    <ol className="list-decimal list-inside space-y-1 leading-6 text-slate-700 dark:text-slate-200">
                      {r.question.solutionSteps.map((step, sIdx) => (
                        <li key={sIdx}>{step}</li>
                      ))}
                    </ol>
                  </div>

                  {!r.isCorrect && onAskAI && (
                    <button
                      type="button"
                      onClick={() =>
                        onAskAI(
                          `در آزمون تعیین سطح، در سؤال «${r.question.prompt}» (${r.question.sourceChapter}) اشتباه کردم. این مبحث پیش‌نیاز ${r.question.targetGradeChapters[0]} است؛ لطفاً با یک مثال ساده‌تر مفهومی توضیح بده.`,
                          r.question.sourceTitle
                        )
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-bold role-text hover:underline cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>رفع اشکال مفهومی این سؤال با دستیار هوشمند</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
