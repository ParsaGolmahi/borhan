import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpenCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  Library,
  Lock,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
  Unlock,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { CURRICULUM_LESSONS, MIDDLE_SCHOOL_GRADES } from '../../math/curriculumData';
import type { ExamItem, QuestionBankItem } from '../../types';
import { EmptyState, PageHeader } from '../ui/Primitives';

export function QuestionBankModule({
  role,
  currentUserId,
  defaultGrade,
  exams = [],
  onExamUpdated,
}: {
  role: 'teacher' | 'student';
  currentUserId: string;
  defaultGrade?: string;
  exams?: ExamItem[];
  onExamUpdated?: () => void;
}) {
  const [questions, setQuestions] = useState<QuestionBankItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Unified filters
  const [gradeFilter, setGradeFilter] = useState(defaultGrade || 'همه');
  const [difficultyFilter, setDifficultyFilter] = useState('همه');
  const [typeFilter, setTypeFilter] = useState('همه');
  const [visibilityFilter, setVisibilityFilter] = useState('همه');
  const [search, setSearch] = useState('');

  // Teacher selection for adding to exam
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [targetExamId, setTargetExamId] = useState<string>('');
  const [showManualForm, setShowManualForm] = useState(false);

  // Manual question creation form (Teacher)
  const [mGrade, setMGrade] = useState<string>('پایه هشتم');
  const [mTopic, setMTopic] = useState<string>('');
  const [mDifficulty, setMDifficulty] = useState<string>('متوسط');
  const [mType, setMType] = useState<'mcq' | 'numeric' | 'descriptive'>('mcq');
  const [mPrompt, setMPrompt] = useState('');
  const [mOpts, setMOpts] = useState(['', '', '', '']);
  const [mCorrect, setMCorrect] = useState('');
  const [mSolution, setMSolution] = useState('');
  const [mPoints, setMPoints] = useState(2);
  const [mVisibility, setMVisibility] = useState<'public' | 'teachers_only'>('public');

  // Student self-practice state
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [pickedOption, setPickedOption] = useState<Record<string, string>>({});

  const gradeChapters = useMemo(
    () =>
      CURRICULUM_LESSONS.filter((l) => l.gradeLevel === mGrade).map(
        (l) => `${l.chapter}: ${l.title}`
      ),
    [mGrade]
  );

  useEffect(() => {
    if (gradeChapters.length > 0 && !gradeChapters.includes(mTopic)) {
      setMTopic(gradeChapters[0]);
    }
  }, [gradeChapters, mTopic]);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (gradeFilter !== 'همه') qs.set('gradeLevel', gradeFilter);
      if (difficultyFilter !== 'همه') qs.set('difficulty', difficultyFilter);
      if (typeFilter !== 'همه') qs.set('questionType', typeFilter);
      if (role === 'teacher' && visibilityFilter !== 'همه') qs.set('visibility', visibilityFilter);
      if (search.trim()) qs.set('q', search.trim());

      const data = await apiRequest<{ questions: QuestionBankItem[] }>(
        `/api/question-bank?${qs.toString()}`
      );
      setQuestions(Array.isArray(data?.questions) ? data.questions : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در دریافت بانک سؤال واحد.');
    } finally {
      setLoading(false);
    }
  }, [gradeFilter, difficultyFilter, typeFilter, visibilityFilter, search, role]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  useEffect(() => {
    if (exams.length > 0 && !targetExamId) {
      setTargetExamId(exams[0].id);
    }
  }, [exams, targetExamId]);

  const handleManualCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    const options = mType === 'mcq' ? mOpts.map((o) => o.trim()).filter(Boolean) : [];
    if (mType === 'mcq' && options.length < 2) {
      setError('برای سؤال تستی حداقل ۲ گزینه وارد کنید.');
      return;
    }
    try {
      await apiRequest('/api/question-bank', {
        method: 'POST',
        body: {
          gradeLevel: mGrade,
          chapterTopic: mTopic || 'ریاضی متوسطه اول',
          difficulty: mDifficulty,
          questionType: mType,
          prompt: mPrompt,
          options,
          correctAnswer: mType === 'mcq' && !mCorrect.trim() ? options[0] : mCorrect.trim(),
          solutionExplanation: mSolution,
          points: mPoints,
          visibility: mVisibility,
          source: 'manual',
        },
      });
      setMPrompt('');
      setMOpts(['', '', '', '']);
      setMCorrect('');
      setMSolution('');
      setShowManualForm(false);
      setNotice(
        mVisibility === 'teachers_only'
          ? 'سؤال با وضعیت «فقط معلمان (مخفی از دانش‌آموزان)» در بانک سؤال واحد ثبت شد.'
          : 'سؤال جدید با موفقیت در بانک سؤال واحد برهان ثبت شد.'
      );
      loadQuestions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ثبت سؤال.');
    }
  };

  const handleToggleVisibility = async (q: QuestionBankItem) => {
    const next = q.visibility === 'public' ? 'teachers_only' : 'public';
    try {
      await apiRequest(`/api/question-bank/${q.id}/visibility`, {
        method: 'PATCH',
        body: { visibility: next },
      });
      setNotice(
        next === 'teachers_only'
          ? 'این سؤال اکنون فقط برای معلمان قابل مشاهده است (مخفی از دانش‌آموزان).'
          : 'این سؤال اکنون برای دانش‌آموزان نیز قابل مشاهده است.'
      );
      loadQuestions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تغییر وضعیت نمایش ناموفق بود.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/question-bank/${id}`, { method: 'DELETE' });
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      loadQuestions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حذف سؤال ناموفق بود.');
    }
  };

  const handleAddSelectedToExam = async () => {
    if (!targetExamId || selectedIds.length === 0) return;
    setError('');
    setNotice('');
    try {
      const res = await apiRequest<{ addedCount: number }>('/api/question-bank/add-to-exam', {
        method: 'POST',
        body: { examId: targetExamId, questionIds: selectedIds },
      });
      setSelectedIds([]);
      setNotice(`${res?.addedCount ?? selectedIds.length} سؤال انتخاب‌شده با موفقیت به آزمون اضافه شد.`);
      onExamUpdated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'افزودن سؤالات به آزمون ناموفق بود.');
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="بانک سؤال واحد ریاضی متوسطه اول"
        subtitle={
          role === 'teacher'
            ? `همه سؤالات استاندارد کتاب درسی، طراحی‌های دبیران و سؤالات هوش مصنوعی در یک بانک یکپارچه (${questions.length} سؤال مطابق فیلتر). می‌توانید هر سؤال را انتخاب کرده و مستقیم به آزمون اضافه کنید.`
            : `بانک سؤال یکپارچه برهان ویژه هفتم، هشتم و نهم با پاسخنامه تشریحی (${questions.length} سؤال مطابق فیلتر).`
        }
        action={
          role === 'teacher' && (
            <button
              type="button"
              onClick={() => setShowManualForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold role-btn-primary rounded-xl cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{showManualForm ? 'بستن فرم افزودن' : 'افزودن سؤال جدید به بانک'}</span>
            </button>
          )
        }
      />

      {notice && (
        <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 font-semibold">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-2xl text-xs sm:text-sm text-red-800 dark:text-red-200 font-semibold">
          {error}
        </div>
      )}

      {/* Teacher Manual Question Form */}
      {role === 'teacher' && showManualForm && (
        <form onSubmit={handleManualCreate} className="surface-card p-5 sm:p-6 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            ثبت سؤال دستی در بانک سؤال واحد
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">پایه</label>
              <select
                value={mGrade}
                onChange={(e) => setMGrade(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
              >
                {MIDDLE_SCHOOL_GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                فصل و مبحث
              </label>
              <select
                value={mTopic}
                onChange={(e) => setMTopic(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
              >
                {gradeChapters.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">دشواری</label>
              <select
                value={mDifficulty}
                onChange={(e) => setMDifficulty(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
              >
                <option value="ساده">ساده</option>
                <option value="متوسط">متوسط</option>
                <option value="سخت">سخت</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">نوع سؤال</label>
              <select
                value={mType}
                onChange={(e) => setMType(e.target.value as 'mcq' | 'numeric' | 'descriptive')}
                className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
              >
                <option value="mcq">چهارگزینه‌ای (تستی)</option>
                <option value="numeric">عددی</option>
                <option value="descriptive">تشریحی</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                بارم پیشنهادی
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="10"
                value={mPoints}
                onChange={(e) => setMPoints(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl math-ltr"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                سطح نمایش (محرمانگی)
              </label>
              <select
                value={mVisibility}
                onChange={(e) => setMVisibility(e.target.value as 'public' | 'teachers_only')}
                className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
              >
                <option value="public">عمومی (معلمان و دانش‌آموزان)</option>
                <option value="teachers_only">فقط معلمان (مخفی از دانش‌آموزان)</option>
              </select>
            </div>
          </div>

          <textarea
            rows={2}
            required
            value={mPrompt}
            onChange={(e) => setMPrompt(e.target.value)}
            placeholder="صورت کامل سؤال ریاضی را بنویسید..."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 rounded-xl"
          />

          {mType === 'mcq' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {mOpts.map((opt, idx) => (
                <input
                  key={idx}
                  type="text"
                  value={opt}
                  onChange={(e) =>
                    setMOpts((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                  }
                  placeholder={`گزینه ${idx + 1}`}
                  className="px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
                />
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={mCorrect}
              onChange={(e) => setMCorrect(e.target.value)}
              placeholder={mType === 'mcq' ? 'متن دقیق گزینه صحیح' : 'پاسخ صحیح'}
              className="px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
            />
            <input
              type="text"
              value={mSolution}
              onChange={(e) => setMSolution(e.target.value)}
              placeholder="پاسخنامه تشریحی و مراحل حل"
              className="px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
            />
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 text-xs font-semibold role-btn-primary rounded-xl cursor-pointer"
          >
            ذخیره سؤال در بانک واحد
          </button>
        </form>
      )}

      {/* Responsive Unified Filter Bar */}
      <div className="surface-card p-4 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
        <div className="relative col-span-2 sm:flex-1 sm:min-w-[210px]">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در متن سؤال یا مبحث..."
            className="w-full pr-9 pl-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 rounded-xl"
          />
        </div>

        <select
          aria-label="فیلتر پایه"
          value={gradeFilter}
          onChange={(e) => setGradeFilter(e.target.value)}
          className="px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
        >
          <option value="همه">همه پایه‌ها</option>
          {MIDDLE_SCHOOL_GRADES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>

        <select
          aria-label="فیلتر دشواری"
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          className="px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
        >
          <option value="همه">همه سطوح</option>
          <option value="ساده">ساده</option>
          <option value="متوسط">متوسط</option>
          <option value="سخت">سخت</option>
        </select>

        <select
          aria-label="فیلتر نوع سؤال"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
        >
          <option value="همه">همه انواع</option>
          <option value="mcq">تستی</option>
          <option value="numeric">عددی</option>
          <option value="descriptive">تشریحی</option>
        </select>

        {role === 'teacher' && (
          <select
            aria-label="فیلتر سطح دسترسی"
            value={visibilityFilter}
            onChange={(e) => setVisibilityFilter(e.target.value)}
            className="col-span-2 sm:col-span-1 px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
          >
            <option value="همه">همه (عمومی + محرمانه)</option>
            <option value="public">عمومی (دانش‌آموز و دبیر)</option>
            <option value="teachers_only">فقط معلمان</option>
          </select>
        )}
      </div>

      {/* Teacher Selection Action Bar: Add Selected to Exam */}
      {role === 'teacher' && selectedIds.length > 0 && (
        <div className="surface-card p-4 role-soft-box flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-bold">{selectedIds.length} سؤال از بانک واحد انتخاب شده است</div>
          <div className="flex flex-wrap items-center gap-2">
            {exams.length === 0 ? (
              <span className="text-xs">ابتدا در بخش «آزمون‌ها و PDF» یک آزمون بسازید.</span>
            ) : (
              <>
                <select
                  aria-label="آزمون مقصد"
                  value={targetExamId}
                  onChange={(e) => setTargetExamId(e.target.value)}
                  className="px-3 py-1.5 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl"
                >
                  {exams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.title} ({ex.grade_level || 'متوسطه اول'})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddSelectedToExam}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold role-btn-primary rounded-xl cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>افزودن به آزمون انتخاب‌شده</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Unified Question List */}
      {loading ? (
        <div className="text-xs text-slate-500 dark:text-slate-400">
          در حال بارگذاری بانک سؤال واحد...
        </div>
      ) : questions.length === 0 ? (
        <EmptyState
          icon={<Library className="w-5 h-5" />}
          title="سؤالی با این فیلتر یافت نشد"
          description="فیلترهای پایه، دشواری یا عبارت جستجو را تغییر دهید؛ یا در بخش «طراحی سؤال هوشمند» سؤال جدید بسازید تا به همین بانک اضافه شود."
        />
      ) : (
        <div className="space-y-4">
          {questions.map((q) => {
            const isSystemSeed = q.author_id === 'system-borhan-bank';
            const isOwner = q.author_id === currentUserId;
            const isSelected = selectedIds.includes(q.id);
            const revealed = Boolean(revealedIds[q.id]);
            const studentChoice = pickedOption[q.id];
            const options = Array.isArray(q.options) ? q.options : [];

            return (
              <div
                key={q.id}
                className={`surface-card p-4 sm:p-5 space-y-3.5 transition-colors ${
                  isSelected ? 'ring-2 ring-emerald-500/60' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex flex-wrap items-center gap-2">
                    {role === 'teacher' && (
                      <input
                        type="checkbox"
                        aria-label={`انتخاب سؤال ${q.prompt.slice(0, 20)}`}
                        checked={isSelected}
                        onChange={() => toggleSelect(q.id)}
                        className="rounded cursor-pointer"
                      />
                    )}
                    <span className="font-bold role-text">{q.grade_level}</span>
                    <span>·</span>
                    <span>{q.chapter_topic}</span>
                    <span>·</span>
                    <span>سطح {q.difficulty}</span>
                    <span>·</span>
                    <span>
                      {q.question_type === 'mcq'
                        ? 'تستی'
                        : q.question_type === 'numeric'
                        ? 'عددی'
                        : 'تشریحی'}
                    </span>
                    <span>·</span>
                    {q.source === 'ai' ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>طراحی هوشمند برهان</span>
                      </span>
                    ) : isSystemSeed ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                        <BookOpenCheck className="w-3.5 h-3.5" />
                        <span>بانک رسمی برهان</span>
                      </span>
                    ) : (
                      <span>طراح: {q.author_name}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {role === 'teacher' && (
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-semibold ${
                          q.visibility === 'teachers_only'
                            ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                            : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {q.visibility === 'teachers_only' ? (
                          <>
                            <Lock className="w-3 h-3" />
                            <span>فقط معلمان</span>
                          </>
                        ) : (
                          <>
                            <Unlock className="w-3 h-3" />
                            <span>عمومی</span>
                          </>
                        )}
                      </span>
                    )}
                    {role === 'teacher' && isOwner && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleToggleVisibility(q)}
                          className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
                        >
                          {q.visibility === 'public' ? 'مخفی از دانش‌آموزان' : 'عمومی کردن'}
                        </button>
                        <button
                          type="button"
                          aria-label="حذف سؤال"
                          onClick={() => handleDelete(q.id)}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <p className="text-sm font-semibold text-slate-900 dark:text-white leading-7">
                  {q.prompt}
                </p>

                {q.question_type === 'mcq' && options.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {options.map((opt, idx) => {
                      const picked = studentChoice === opt;
                      const isCorrectOpt = opt.trim() === q.correct_answer.trim();
                      let cls =
                        'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 text-slate-800 dark:text-slate-200';
                      if (role === 'student' && (picked || revealed)) {
                        if (isCorrectOpt) {
                          cls =
                            'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-semibold';
                        } else if (picked) {
                          cls =
                            'border-red-400 bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-200';
                        }
                      } else if (role === 'teacher' && isCorrectOpt) {
                        cls =
                          'border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold';
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={role === 'teacher'}
                          onClick={() => {
                            if (role === 'student') {
                              setPickedOption((prev) => ({ ...prev, [q.id]: opt }));
                              setRevealedIds((prev) => ({ ...prev, [q.id]: true }));
                            }
                          }}
                          className={`text-right px-3.5 py-2.5 rounded-xl border text-xs transition-colors ${
                            role === 'student'
                              ? 'cursor-pointer hover:border-blue-400'
                              : 'cursor-default'
                          } ${cls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                )}

                {role === 'student' ? (
                  <div className="pt-1 space-y-2">
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedIds((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-semibold role-text cursor-pointer"
                    >
                      {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{revealed ? 'پنهان کردن پاسخ' : 'مشاهده پاسخ و راه‌حل تشریحی'}</span>
                    </button>
                    {revealed && (
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
                        {studentChoice && q.question_type === 'mcq' && (
                          <div className="flex items-center gap-1.5 font-bold">
                            {studentChoice.trim() === q.correct_answer.trim() ? (
                              <>
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                <span className="text-emerald-700 dark:text-emerald-400">
                                  پاسخ شما صحیح بود!
                                </span>
                              </>
                            ) : (
                              <>
                                <XCircle className="w-4 h-4 text-red-600" />
                                <span className="text-red-700 dark:text-red-400">
                                  پاسخ صحیح: {q.correct_answer}
                                </span>
                              </>
                            )}
                          </div>
                        )}
                        <div className="font-semibold text-slate-900 dark:text-white">
                          کلید پاسخ: {q.correct_answer || 'تشریحی'}
                        </div>
                        {q.solution_explanation && (
                          <p className="text-slate-600 dark:text-slate-300 leading-6">
                            {q.solution_explanation}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  q.solution_explanation && (
                    <div className="text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl leading-6">
                      <strong className="text-slate-800 dark:text-slate-200">
                        پاسخ ({q.correct_answer}):{' '}
                      </strong>
                      {q.solution_explanation}
                    </div>
                  )
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
