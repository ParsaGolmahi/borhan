import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileDown,
  Library,
  Lock,
  Plus,
  Sparkles,
  Unlock,
  Wand2,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { CURRICULUM_LESSONS, MIDDLE_SCHOOL_GRADES } from '../../math/curriculumData';
import type { ClassItem, ExamItem, GeneratedQuestionDraft } from '../../types';
import { PageHeader } from '../ui/Primitives';

export function SmartQuestionDesigner({
  exams,
  classes,
  onCreatedOrUpdated,
  onOpenExamPdf,
}: {
  exams: ExamItem[];
  classes: ClassItem[];
  onCreatedOrUpdated: () => void;
  onOpenExamPdf: (examId: string) => void;
}) {
  const [gradeLevel, setGradeLevel] = useState<string>('پایه هشتم');
  const [chapterTopic, setChapterTopic] = useState<string>('');
  const [difficulty, setDifficulty] = useState<string>('متوسط');
  const [typeMode, setTypeMode] = useState<'mixed' | 'mcq' | 'numeric' | 'descriptive'>('mixed');
  const [count, setCount] = useState<number>(5);
  const [visibility, setVisibility] = useState<'public' | 'teachers_only'>('public');
  const [additionalNotes, setAdditionalNotes] = useState('');

  const [generating, setGenerating] = useState(false);
  const [drafts, setDrafts] = useState<GeneratedQuestionDraft[]>([]);
  const [selectedIdx, setSelectedIdx] = useState<number[]>([]);
  const [targetExamId, setTargetExamId] = useState<string>('');
  const [newExamTitle, setNewExamTitle] = useState('');
  const [newExamClassId, setNewExamClassId] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [lastCreatedExamId, setLastCreatedExamId] = useState<string | null>(null);

  const chapterOptions = useMemo(
    () =>
      CURRICULUM_LESSONS.filter((l) => l.gradeLevel === gradeLevel).map(
        (l) => `${l.chapter}: ${l.title}`
      ),
    [gradeLevel]
  );

  useEffect(() => {
    if (chapterOptions.length > 0 && !chapterOptions.includes(chapterTopic)) {
      setChapterTopic(chapterOptions[0]);
    }
  }, [chapterOptions, chapterTopic]);

  useEffect(() => {
    if (exams.length > 0 && !targetExamId) {
      setTargetExamId(exams[0].id);
    }
  }, [exams, targetExamId]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setGenerating(true);
    setLastCreatedExamId(null);
    try {
      const questionTypes =
        typeMode === 'mixed'
          ? (['mcq', 'numeric', 'descriptive'] as const)
          : ([typeMode] as const);

      const res = await apiRequest<{ questions: GeneratedQuestionDraft[] }>(
        '/api/ai/teacher/generate-questions',
        {
          method: 'POST',
          body: {
            gradeLevel,
            topic: chapterTopic || 'ریاضی متوسطه اول',
            difficulty,
            count,
            questionTypes: [...questionTypes],
            additionalNotes,
          },
        }
      );
      if (!res || !Array.isArray(res.questions) || res.questions.length === 0) {
        throw new Error('پاسخ معتبری از سرویس طراحی سؤال دریافت نشد. لطفاً دوباره تلاش کنید.');
      }
      setDrafts(res.questions);
      setSelectedIdx(res.questions.map((_, i) => i));
      setNotice(
        `${res.questions.length} سؤال استاندارد طراحی شد. می‌توانید آن‌ها را به بانک سؤال واحد یا آزمون اضافه کنید.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در طراحی سؤال هوشمند.');
    } finally {
      setGenerating(false);
    }
  };

  const selectedDrafts = selectedIdx.map((i) => drafts[i]).filter(Boolean);

  const saveToQuestionBank = async () => {
    if (selectedDrafts.length === 0) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await apiRequest<{ count: number }>('/api/question-bank', {
        method: 'POST',
        body: {
          questions: selectedDrafts.map((q) => ({
            gradeLevel,
            chapterTopic: chapterTopic || 'ریاضی متوسطه اول',
            difficulty,
            questionType: q.question_type,
            prompt: q.prompt,
            options: q.options,
            correctAnswer: q.correct_answer,
            solutionExplanation: q.solution_explanation,
            points: q.points,
            visibility,
            source: 'ai',
          })),
        },
      });
      setNotice(
        visibility === 'teachers_only'
          ? `${res.count} سؤال با برچسب «فقط معلمان (مخفی از دانش‌آموزان)» به بانک سؤال اضافه شد.`
          : `${res.count} سؤال با موفقیت به بانک سؤال همگانی اضافه شد.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ذخیره در بانک سؤال ناموفق بود.');
    } finally {
      setSaving(false);
    }
  };

  const pushToExistingExam = async () => {
    if (!targetExamId || selectedDrafts.length === 0) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      // Also archive into shared Question Bank automatically so teachers can reuse them!
      await apiRequest('/api/question-bank', {
        method: 'POST',
        body: {
          questions: selectedDrafts.map((q) => ({
            gradeLevel,
            chapterTopic: chapterTopic || 'ریاضی متوسطه اول',
            difficulty,
            questionType: q.question_type,
            prompt: q.prompt,
            options: q.options,
            correctAnswer: q.correct_answer,
            solutionExplanation: q.solution_explanation,
            points: q.points,
            visibility,
            source: 'ai',
          })),
        },
      });

      for (const q of selectedDrafts) {
        await apiRequest(`/api/exams/${targetExamId}/questions`, {
          method: 'POST',
          body: q,
        });
      }
      setLastCreatedExamId(targetExamId);
      setNotice(`${selectedDrafts.length} سؤال به آزمون و بانک سؤال اضافه شد.`);
      onCreatedOrUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'افزودن به آزمون ناموفق بود.');
    } finally {
      setSaving(false);
    }
  };

  const createNewExamFromDrafts = async () => {
    if (selectedDrafts.length === 0) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const title =
        newExamTitle.trim() || `آزمون ${chapterTopic || gradeLevel} (${difficulty})`;
      const examRes = await apiRequest<{ exam: ExamItem }>('/api/exams', {
        method: 'POST',
        body: {
          title,
          topic: chapterTopic || 'ریاضی متوسطه اول',
          gradeLevel,
          difficulty,
          durationMinutes: Math.max(15, selectedDrafts.length * 5),
          classId: newExamClassId || null,
          showSolutions: true,
        },
      });

      // Save to shared Question Bank with chosen visibility
      await apiRequest('/api/question-bank', {
        method: 'POST',
        body: {
          questions: selectedDrafts.map((q) => ({
            gradeLevel,
            chapterTopic: chapterTopic || 'ریاضی متوسطه اول',
            difficulty,
            questionType: q.question_type,
            prompt: q.prompt,
            options: q.options,
            correctAnswer: q.correct_answer,
            solutionExplanation: q.solution_explanation,
            points: q.points,
            visibility,
            source: 'ai',
          })),
        },
      });

      for (const q of selectedDrafts) {
        await apiRequest(`/api/exams/${examRes.exam.id}/questions`, {
          method: 'POST',
          body: q,
        });
      }
      setNewExamTitle('');
      setLastCreatedExamId(examRes.exam.id);
      setNotice(`آزمون «${examRes.exam.title}» با ${selectedDrafts.length} سؤال ساخته شد و در بانک سؤال هم ثبت گردید.`);
      onCreatedOrUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ساخت آزمون جدید ناموفق بود.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="طراحی سؤال هوشمند ریاضی"
        subtitle="پایه، فصل کتاب درسی و تعداد دلخواه را انتخاب کنید؛ سؤالات طراحی‌شده هم به بانک سؤال همگانی منتقل می‌شوند و هم آماده برگزاری آنلاین یا خروجی PDF هستند."
      />

      {notice && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 flex flex-wrap items-center justify-between gap-3">
          <span>{notice}</span>
          {lastCreatedExamId && (
            <button
              type="button"
              onClick={() => onOpenExamPdf(lastCreatedExamId)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold role-btn-primary rounded-xl cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>مشاهده و خروجی PDF آزمون</span>
            </button>
          )}
        </div>
      )}
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-2xl text-xs sm:text-sm text-red-800 dark:text-red-200">
          {error}
        </div>
      )}

      {/* Smart Generator Form */}
      <form onSubmit={handleGenerate} className="surface-card p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1">
            <label htmlFor="sqd-grade" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              پایه تحصیلی
            </label>
            <select
              id="sqd-grade"
              value={gradeLevel}
              onChange={(e) => setGradeLevel(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
            >
              {MIDDLE_SCHOOL_GRADES.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 space-y-1">
            <label htmlFor="sqd-topic" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              فصل و مبحث کتاب درسی
            </label>
            <select
              id="sqd-topic"
              value={chapterTopic}
              onChange={(e) => setChapterTopic(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
            >
              {chapterOptions.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="sqd-count" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              تعداد سؤال (۱ تا ۱۵)
            </label>
            <input
              id="sqd-count"
              type="number"
              min={1}
              max={15}
              value={count}
              onChange={(e) => setCount(Math.max(1, Math.min(15, Number(e.target.value) || 1)))}
              className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl math-ltr"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label htmlFor="sqd-diff" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              سطح دشواری
            </label>
            <select
              id="sqd-diff"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
            >
              <option value="ساده">ساده (مفهومی پایه)</option>
              <option value="متوسط">متوسط (استاندارد امتحانی)</option>
              <option value="سخت">سخت (چالشی و تیزهوشان)</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="sqd-type" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              نوع سؤالات
            </label>
            <select
              id="sqd-type"
              value={typeMode}
              onChange={(e) => setTypeMode(e.target.value as typeof typeMode)}
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
            >
              <option value="mixed">ترکیبی (تستی، عددی و تشریحی)</option>
              <option value="mcq">فقط چهارگزینه‌ای (تستی)</option>
              <option value="numeric">فقط عددی</option>
              <option value="descriptive">فقط تشریحی</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              دسترسی در بانک سؤال
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setVisibility('public')}
                className={`py-2 px-2 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1 cursor-pointer ${
                  visibility === 'public'
                    ? 'role-soft-box'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>عمومی</span>
              </button>
              <button
                type="button"
                onClick={() => setVisibility('teachers_only')}
                className={`py-2 px-2 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1 cursor-pointer ${
                  visibility === 'teachers_only'
                    ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 text-amber-800 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>فقط معلمان</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <input
            type="text"
            value={additionalNotes}
            onChange={(e) => setAdditionalNotes(e.target.value)}
            placeholder="توضیح دلخواه برای طراح هوشمند (مثلاً: شامل مسئله کاربردی روزمره یا بدون اعداد اعشاری)..."
            className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 rounded-xl"
          />
          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold role-btn-primary disabled:opacity-50 rounded-xl cursor-pointer whitespace-nowrap"
          >
            <Wand2 className="w-4 h-4" />
            <span>{generating ? 'در حال طراحی سؤالات...' : 'طراحی سؤالات هوشمند'}</span>
          </button>
        </div>
      </form>

      {/* Generated Drafts & Distribution Workbench */}
      {drafts.length > 0 && (
        <div className="space-y-5">
          {/* Distribution Action Panel */}
          <div className="surface-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Sparkles className="w-4 h-4 role-text" />
                <span>
                  {selectedDrafts.length} سؤال از {drafts.length} سؤال انتخاب شده است
                </span>
              </div>
              <button
                type="button"
                disabled={saving || selectedDrafts.length === 0}
                onClick={saveToQuestionBank}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold role-soft-box rounded-xl cursor-pointer disabled:opacity-45"
              >
                <Library className="w-3.5 h-3.5" />
                <span>
                  ذخیره در بانک سؤال ({visibility === 'teachers_only' ? 'فقط معلمان' : 'عمومی'})
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
              {/* Quick Create New Exam */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-2.5">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  ساخت آزمون جدید (آماده برگزاری آنلاین یا خروجی PDF)
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newExamTitle}
                    onChange={(e) => setNewExamTitle(e.target.value)}
                    placeholder={`عنوان آزمون (پیش‌فرض: آزمون ${gradeLevel})`}
                    className="flex-1 px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
                  />
                  {classes.length > 0 && (
                    <select
                      value={newExamClassId}
                      onChange={(e) => setNewExamClassId(e.target.value)}
                      className="px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
                    >
                      <option value="">بدون کلاس خاص</option>
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>{c.title}</option>
                      ))}
                    </select>
                  )}
                </div>
                <button
                  type="button"
                  disabled={saving || selectedDrafts.length === 0}
                  onClick={createNewExamFromDrafts}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold role-btn-primary rounded-xl cursor-pointer disabled:opacity-45"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>ساخت آزمون + ثبت در بانک سؤال</span>
                </button>
              </div>

              {/* Append to Existing Exam */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-2.5">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  افزودن به یکی از آزمون‌های فعلی شما
                </div>
                {exams.length === 0 ? (
                  <p className="text-xs text-slate-500">هنوز آزمونی ندارید؛ از کادر کناری آزمون جدید بسازید.</p>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={targetExamId}
                      onChange={(e) => setTargetExamId(e.target.value)}
                      className="flex-1 px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
                    >
                      {exams.map((ex) => (
                        <option key={ex.id} value={ex.id}>{ex.title}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={saving || selectedDrafts.length === 0}
                      onClick={pushToExistingExam}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-900 dark:bg-slate-700 text-white rounded-xl cursor-pointer whitespace-nowrap disabled:opacity-45"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>افزودن به آزمون</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Generated Questions Preview List */}
          <div className="space-y-3">
            {drafts.map((q, idx) => {
              const checked = selectedIdx.includes(idx);
              return (
                <div
                  key={idx}
                  className={`surface-card p-5 space-y-2.5 ${
                    checked ? 'ring-1 ring-emerald-500/40' : 'opacity-65'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-800 dark:text-slate-200">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedIdx((prev) =>
                            prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
                          )
                        }
                        className="rounded"
                      />
                      <span>سؤال {idx + 1}</span>
                    </label>
                    <span className="math-ltr">
                      {q.question_type} · {q.points} نمره
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white leading-7">
                    {q.prompt}
                  </p>
                  {q.options.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {q.options.map((opt, oi) => (
                        <div
                          key={oi}
                          className={`px-3 py-1.5 rounded-lg border ${
                            opt.trim() === q.correct_answer.trim()
                              ? 'border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/40 font-semibold'
                              : 'border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {opt}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl leading-6">
                    <strong>پاسخ ({q.correct_answer}): </strong>
                    {q.solution_explanation}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
