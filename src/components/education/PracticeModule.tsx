import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, XCircle, RefreshCw, Lightbulb } from 'lucide-react';
import {
  PRACTICE_TOPICS,
  getTopicsForGrade,
  checkPracticeAnswer,
  generatePracticeProblem,
  type PracticeDifficulty,
  type PracticeProblem,
  type PracticeTopic,
} from '../../math/practiceGenerator';
import { apiRequest } from '../../lib/api';
import { PageHeader } from '../ui/Primitives';

export function PracticeModule({
  studentGrade,
  isAuthenticated,
  onAttemptRecorded,
  onAskAI,
}: {
  studentGrade?: string;
  isAuthenticated: boolean;
  onAttemptRecorded?: () => void;
  onAskAI?: (prompt: string, topic: string) => void;
}) {
  const [showAllGrades, setShowAllGrades] = useState(false);

  const availableTopics = useMemo(() => {
    if (showAllGrades) return PRACTICE_TOPICS;
    return getTopicsForGrade(studentGrade);
  }, [studentGrade, showAllGrades]);

  const [topic, setTopic] = useState<PracticeTopic>(() => availableTopics[0]?.id || 'g7_integers');
  const [difficulty, setDifficulty] = useState<PracticeDifficulty>('basic');
  const [problem, setProblem] = useState<PracticeProblem>(() =>
    generatePracticeProblem(availableTopics[0]?.id || 'g7_integers', 'basic')
  );
  const [answer, setAnswer] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [checked, setChecked] = useState<{ isCorrect: boolean } | null>(null);
  const [sessionStats, setSessionStats] = useState({ total: 0, correct: 0 });
  const [savingError, setSavingError] = useState('');

  useEffect(() => {
    if (!availableTopics.some((t) => t.id === topic) && availableTopics[0]) {
      const next = availableTopics[0].id;
      setTopic(next);
      setProblem(generatePracticeProblem(next, difficulty));
      setAnswer('');
      setShowHint(false);
      setChecked(null);
    }
  }, [availableTopics, topic, difficulty]);

  const nextProblem = (nextTopic = topic, nextDiff = difficulty) => {
    setProblem(generatePracticeProblem(nextTopic, nextDiff));
    setAnswer('');
    setShowHint(false);
    setChecked(null);
    setSavingError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answer.trim() || checked) return;

    const isCorrect = checkPracticeAnswer(answer, problem.expectedAnswer, problem.tolerance);
    setChecked({ isCorrect });
    setSessionStats((prev) => ({
      total: prev.total + 1,
      correct: prev.correct + (isCorrect ? 1 : 0),
    }));

    if (isAuthenticated) {
      try {
        await apiRequest('/api/education/practice-attempts', {
          method: 'POST',
          body: {
            topic: problem.topicLabel,
            difficulty,
            questionText: `${problem.prompt} ${problem.mathExpr || ''}`.trim(),
            expectedAnswer: problem.expectedAnswer,
            studentAnswer: answer.trim(),
            isCorrect,
          },
        });
        onAttemptRecorded?.();
      } catch (err) {
        setSavingError(err instanceof Error ? err.message : 'ثبت نتیجه تمرین با خطا مواجه شد.');
      }
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="تمرین‌های تعاملی ریاضی متوسطه اول"
        subtitle={
          studentGrade
            ? `بانک تمرین نامحدود با تصحیح فوری و راهنمای گام‌به‌گام ویژه ${studentGrade}.`
            : 'تولید نامحدود مسائل پایه‌های هفتم، هشتم و نهم با تصحیح فوری و ثبت دقیق در نمودار پیشرفت.'
        }
        action={
          <div className="flex items-center gap-3">
            {studentGrade && (
              <button
                type="button"
                onClick={() => setShowAllGrades((v) => !v)}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl cursor-pointer whitespace-nowrap"
              >
                {showAllGrades ? `فقط مباحث ${studentGrade}` : 'نمایش همه پایه‌ها (۷ تا ۹)'}
              </button>
            )}
            <div className="px-3.5 py-2 rounded-xl bg-white border border-slate-200/80 text-xs text-slate-600 math-ltr">
              جلسه فعلی: <strong className="text-blue-700">{sessionStats.correct}</strong> / {sessionStats.total}
            </div>
          </div>
        }
      />

      <div className="surface-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
          {availableTopics.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTopic(t.id);
                nextProblem(t.id, difficulty);
              }}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                topic === t.id ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start shrink-0">
          {(
            [
              ['basic', 'آسان'],
              ['intermediate', 'متوسط'],
              ['advanced', 'پیشرفته'],
            ] as const
          ).map(([d, label]) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setDifficulty(d);
                nextProblem(topic, d);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                difficulty === d ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <section className="surface-card p-6 sm:p-8 max-w-3xl space-y-6">
        <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            {problem.gradeLevel} · مبحث: <strong className="text-slate-800">{problem.topicLabel}</strong> · سطح:{' '}
            {difficulty === 'basic' ? 'آسان' : difficulty === 'intermediate' ? 'متوسط' : 'پیشرفته'}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className="inline-flex items-center gap-1 text-amber-700 hover:text-amber-800 font-medium cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>{showHint ? 'بستن راهنما' : 'راهنمایی'}</span>
            </button>
            <button
              type="button"
              onClick={() => nextProblem()}
              className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>تمرین جدید</span>
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900 leading-relaxed">{problem.prompt}</h2>
          {problem.mathExpr && (
            <div className="p-5 bg-slate-50/90 border border-slate-200/80 rounded-2xl text-lg font-semibold text-slate-900 text-center math-ltr font-mono">
              {problem.mathExpr}
            </div>
          )}
          {showHint && !checked && (
            <div className="p-3.5 bg-amber-50/75 border border-amber-200/80 rounded-xl text-xs text-amber-950 leading-relaxed">
              <strong>نکته راهنما: </strong>
              {problem.hint}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <label htmlFor="practice-answer" className="sr-only">
            پاسخ شما
          </label>
          <input
            id="practice-answer"
            type="text"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            disabled={Boolean(checked)}
            placeholder="پاسخ عددی یا کسری (مثال: -4 یا 3/4)"
            className="flex-1 px-4 py-2.5 text-sm border border-slate-200 bg-slate-50/60 focus:bg-white rounded-xl math-ltr focus:border-blue-500 disabled:bg-slate-100/70"
          />
          {!checked ? (
            <button
              type="submit"
              className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl whitespace-nowrap cursor-pointer transition-colors"
            >
              بررسی پاسخ
            </button>
          ) : (
            <button
              type="button"
              onClick={() => nextProblem()}
              className="px-6 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl whitespace-nowrap cursor-pointer transition-colors"
            >
              سؤال بعدی
            </button>
          )}
        </form>

        {savingError && <p className="text-xs text-red-700">{savingError}</p>}

        {checked && (
          <div
            className={`p-5 rounded-2xl border space-y-3 ${
              checked.isCorrect
                ? 'bg-teal-50/65 border-teal-200/80'
                : 'bg-red-50/65 border-red-200/80'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {checked.isCorrect ? (
                  <CheckCircle2 className="w-5 h-5 text-teal-700 shrink-0" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-700 shrink-0" />
                )}
                <span className={`text-sm font-bold ${checked.isCorrect ? 'text-teal-900' : 'text-red-900'}`}>
                  {checked.isCorrect
                    ? 'آفرین! پاسخ شما کاملاً صحیح است.'
                    : `پاسخ نادرست بود. جواب صحیح: ${problem.expectedAnswer}`}
                </span>
              </div>
              {onAskAI && (
                <button
                  type="button"
                  onClick={() =>
                    onAskAI(
                      `در این تمرین (${problem.gradeLevel} - ${problem.topicLabel}) به مشکل خوردم:\n${problem.prompt}\n${problem.mathExpr || ''}\nپاسخ من: ${answer}\nلطفاً علت خطا و روش درست حل را گام‌به‌گام توضیح بده.`,
                      problem.topicLabel
                    )
                  }
                  className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
                >
                  توضیح بیشتر از دستیار هوشمند
                </button>
              )}
            </div>

            <ol className="space-y-1.5 text-sm text-slate-800 list-decimal list-inside pt-2.5 border-t border-slate-200/70">
              {problem.solutionSteps.map((step, i) => (
                <li key={i} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>
    </div>
  );
}
