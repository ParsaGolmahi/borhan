import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpLeft,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Clock,
  Lock,
  RotateCcw,
  Search,
  Sparkles,
  Square,
  Unlock,
  XCircle,
} from 'lucide-react';
import {
  CURRICULUM_LESSONS,
  getAllowedGradesForStudent,
  normalizeMiddleSchoolGrade,
  type CurriculumLesson,
  type CurriculumSection,
  type MiddleSchoolGrade,
} from '../../math/curriculumData';
import { buildComprehensiveLessonNarrative } from '../../math/lessonDepth';
import type { CustomLesson, LessonProgressRecord } from '../../types';
import type { MathLabId } from '../math/MathLabsSuite';
import type { MathToolId } from '../math/MathToolsSuite';
import { EmptyState, PageHeader } from '../ui/Primitives';

interface SectionQuizState {
  selected: Record<string, number>;
  submitted: boolean;
  passed: boolean;
}

export function LessonsModule({
  studentGrade,
  initialLessonId,
  recommendedLessonId,
  progress = [],
  customLessons = [],
  onUpdateSectionProgress,
  onOpenLab,
  onOpenTool,
  onAskAI,
}: {
  studentGrade?: string;
  initialLessonId?: string;
  recommendedLessonId?: string;
  progress?: LessonProgressRecord[];
  customLessons?: CustomLesson[];
  onUpdateSectionProgress?: (
    lessonId: string,
    sectionId: string,
    state: { completed?: boolean; mastered?: boolean },
    totalSections: number
  ) => void;
  onOpenLab?: (lab: MathLabId) => void;
  onOpenTool?: (tool: MathToolId) => void;
  onAskAI?: (prompt: string, topic: string) => void;
}) {
  const registeredGrade = normalizeMiddleSchoolGrade(studentGrade);
  const allowedGrades = useMemo<MiddleSchoolGrade[]>(
    () => getAllowedGradesForStudent(studentGrade),
    [studentGrade]
  );

  const initialLessonObj = useMemo(() => {
    if (!initialLessonId) return undefined;
    const found = CURRICULUM_LESSONS.find((l) => l.id === initialLessonId);
    if (found && allowedGrades.includes(found.gradeLevel)) return found;
    return undefined;
  }, [initialLessonId, allowedGrades]);

  const [gradeFilter, setGradeFilter] = useState<MiddleSchoolGrade>(
    initialLessonObj?.gradeLevel || allowedGrades[0] || 'پایه هشتم'
  );
  const [sourceTab, setSourceTab] = useState<'curriculum' | 'teacher'>('curriculum');
  const [selectedLessonId, setSelectedLessonId] = useState<string>(() => {
    if (initialLessonObj) return initialLessonObj.id;
    const first = CURRICULUM_LESSONS.find((l) => l.gradeLevel === (allowedGrades[0] || 'پایه هشتم'));
    return first?.id || CURRICULUM_LESSONS[0].id;
  });
  const [activePartIdx, setActivePartIdx] = useState<number>(0);
  const [selectedCustom, setSelectedCustom] = useState<CustomLesson | null>(null);

  const [localReadMap, setLocalReadMap] = useState<Record<string, boolean>>({});
  const [localMasteredMap, setLocalMasteredMap] = useState<Record<string, boolean>>({});
  const [quizStates, setQuizStates] = useState<Record<string, SectionQuizState>>({});
  const [justUnlockedNote, setJustUnlockedNote] = useState<string>('');
  const [chapterSearch, setChapterSearch] = useState<string>('');

  useEffect(() => {
    if (initialLessonObj) {
      setGradeFilter(initialLessonObj.gradeLevel);
      setSelectedLessonId(initialLessonObj.id);
      setActivePartIdx(0);
      setSourceTab('curriculum');
    }
  }, [initialLessonObj]);

  useEffect(() => {
    if (!allowedGrades.includes(gradeFilter)) {
      const fallback = allowedGrades[0];
      setGradeFilter(fallback);
      const first = CURRICULUM_LESSONS.find((l) => l.gradeLevel === fallback);
      if (first) setSelectedLessonId(first.id);
      setActivePartIdx(0);
    }
  }, [allowedGrades, gradeFilter]);

  const gradeLessons = useMemo(
    () =>
      CURRICULUM_LESSONS.filter((l) => l.gradeLevel === gradeFilter).sort(
        (a, b) => a.chapterNumber - b.chapterNumber
      ),
    [gradeFilter]
  );

  const filteredGradeLessons = useMemo(() => {
    const q = chapterSearch.trim().toLowerCase();
    if (!q) return gradeLessons;
    return gradeLessons.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.chapter.toLowerCase().includes(q) ||
        l.sections.some((s) => s.heading.toLowerCase().includes(q))
    );
  }, [gradeLessons, chapterSearch]);

  const selectedLesson: CurriculumLesson =
    gradeLessons.find((l) => l.id === selectedLessonId) || gradeLessons[0] || CURRICULUM_LESSONS[0];

  const isSectionRead = (lessonId: string, sectionId: string): boolean => {
    const key = `${lessonId}::${sectionId}`;
    if (key in localReadMap) return localReadMap[key];
    const rec = progress.find((p) => p.lessonId === lessonId);
    return Boolean(rec?.completedSections.includes(sectionId) || rec?.masteredSections?.includes(sectionId));
  };

  const isSectionMastered = (lessonId: string, sectionId: string): boolean => {
    const key = `${lessonId}::${sectionId}`;
    if (key in localMasteredMap) return localMasteredMap[key];
    const rec = progress.find((p) => p.lessonId === lessonId);
    return Boolean(rec?.masteredSections?.includes(sectionId));
  };

  const getMasteredCount = (lesson: CurriculumLesson): number =>
    lesson.sections.filter((s) => isSectionMastered(lesson.id, s.id)).length;

  const isLessonFullyMastered = (lesson: CurriculumLesson): boolean =>
    lesson.sections.length > 0 && getMasteredCount(lesson) === lesson.sections.length;

  const isReviewGrade = Boolean(registeredGrade && gradeFilter !== registeredGrade);

  // Previous grade (review grade) chapters are freely open for review; current grade follows mastery unlocking
  const isChapterUnlocked = (lesson: CurriculumLesson): boolean => {
    if (isReviewGrade) return true;
    const idx = gradeLessons.findIndex((l) => l.id === lesson.id);
    if (idx <= 0) return true;
    if (recommendedLessonId && lesson.id === recommendedLessonId) return true;
    const prevLesson = gradeLessons[idx - 1];
    return isLessonFullyMastered(prevLesson);
  };

  const isSectionUnlocked = (lesson: CurriculumLesson, sectionIdx: number): boolean => {
    if (!isChapterUnlocked(lesson)) return false;
    if (isReviewGrade || sectionIdx === 0) return true;
    const prevSec = lesson.sections[sectionIdx - 1];
    return isSectionMastered(lesson.id, prevSec.id);
  };

  const activeUnlockedLesson = useMemo(() => {
    for (const les of gradeLessons) {
      if (isChapterUnlocked(les) && !isLessonFullyMastered(les)) return les;
    }
    return gradeLessons[gradeLessons.length - 1] || gradeLessons[0];
  }, [gradeLessons, progress, localMasteredMap, recommendedLessonId, isReviewGrade]);

  const handleMarkRead = (lesson: CurriculumLesson, section: CurriculumSection) => {
    const key = `${lesson.id}::${section.id}`;
    const alreadyRead = isSectionRead(lesson.id, section.id);
    const nextRead = isSectionMastered(lesson.id, section.id) ? true : !alreadyRead;
    setLocalReadMap((prev) => ({ ...prev, [key]: nextRead }));
    onUpdateSectionProgress?.(lesson.id, section.id, { completed: nextRead }, lesson.sections.length);
  };

  const handleSelectOption = (sectionId: string, questionId: string, optionIdx: number) => {
    setQuizStates((prev) => {
      const cur = prev[sectionId] || { selected: {}, submitted: false, passed: false };
      return {
        ...prev,
        [sectionId]: {
          ...cur,
          selected: { ...cur.selected, [questionId]: optionIdx },
          submitted: false,
        },
      };
    });
  };

  const handleSubmitCheckpoint = (lesson: CurriculumLesson, section: CurriculumSection, secIdx: number) => {
    const cur = quizStates[section.id] || { selected: {}, submitted: false, passed: false };
    const allCorrect = section.checkpointQuiz.every((q) => cur.selected[q.id] === q.correctIndex);

    setQuizStates((prev) => ({
      ...prev,
      [section.id]: { ...cur, submitted: true, passed: allCorrect },
    }));

    if (allCorrect) {
      const key = `${lesson.id}::${section.id}`;
      setLocalReadMap((prev) => ({ ...prev, [key]: true }));
      setLocalMasteredMap((prev) => ({ ...prev, [key]: true }));
      onUpdateSectionProgress?.(
        lesson.id,
        section.id,
        { completed: true, mastered: true },
        lesson.sections.length
      );

      if (secIdx < lesson.sections.length - 1) {
        setJustUnlockedNote(`آفرین! تسلط شما در «${section.heading}» ثبت شد و قسمت بعدی باز شد.`);
      } else {
        const chapterIdx = gradeLessons.findIndex((l) => l.id === lesson.id);
        const nextChap = gradeLessons[chapterIdx + 1];
        setJustUnlockedNote(
          nextChap
            ? `تبریک! ${lesson.chapter} تکمیل شد و ${nextChap.chapter} (${nextChap.title}) باز شد.`
            : `فوق‌العاده! تمام فصل‌های ${lesson.gradeLevel} را با تسلط کامل به پایان رساندید.`
        );
      }
    }
  };

  const selectedChapterIdx = gradeLessons.findIndex((l) => l.id === selectedLesson.id);
  const nextChapter = selectedChapterIdx >= 0 ? gradeLessons[selectedChapterIdx + 1] : undefined;
  const selectedChapterUnlocked = isChapterUnlocked(selectedLesson);
  const selectedChapterMastered = isLessonFullyMastered(selectedLesson);

  const safePartIdx = Math.min(activePartIdx, selectedLesson.sections.length - 1);
  const activeSection = selectedLesson.sections[safePartIdx];
  const activeSectionUnlocked = isSectionUnlocked(selectedLesson, safePartIdx);
  const activeRead = isSectionRead(selectedLesson.id, activeSection.id);
  const activeMastered = isSectionMastered(selectedLesson.id, activeSection.id);
  const activeQuiz = quizStates[activeSection.id] || {
    selected: {},
    submitted: false,
    passed: activeMastered,
  };
  const allAnswered = activeSection.checkpointQuiz.every(
    (q) => typeof activeQuiz.selected[q.id] === 'number'
  );

  const richContent = useMemo(
    () => buildComprehensiveLessonNarrative(selectedLesson, activeSection, safePartIdx),
    [selectedLesson, activeSection, safePartIdx]
  );

  const totalGradeSections = gradeLessons.reduce((sum, l) => sum + l.sections.length, 0);
  const masteredGradeSections = gradeLessons.reduce((sum, l) => sum + getMasteredCount(l), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="درسنامه‌های جامع کتاب درسی"
        subtitle={
          registeredGrade
            ? allowedGrades.length > 1
              ? `درسنامه‌های کامل ${registeredGrade} به همراه مرور ${allowedGrades[1]} (پایه قبل)`
              : `درسنامه‌های کامل و مرحله‌ای ${registeredGrade}`
            : 'درسنامه‌های فصل‌به‌فصل ریاضی متوسطه اول'
        }
        action={
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs">
            <button
              type="button"
              onClick={() => setSourceTab('curriculum')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                sourceTab === 'curriculum'
                  ? 'bg-white dark:bg-slate-900 role-text shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              کتاب درسی
            </button>
            <button
              type="button"
              onClick={() => setSourceTab('teacher')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                sourceTab === 'teacher'
                  ? 'bg-white dark:bg-slate-900 role-text shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              جزوات معلمان ({customLessons.length})
            </button>
          </div>
        }
      />

      {sourceTab === 'curriculum' ? (
        <>
          {/* Clean Grade Bar (strictly current grade + previous grade only!) */}
          <div className="surface-card px-4 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              {allowedGrades.map((g, idx) => {
                const active = gradeFilter === g;
                const label =
                  registeredGrade && idx === 1 ? `مرور پایه قبل (${g})` : g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setGradeFilter(g);
                      setActivePartIdx(0);
                      setJustUnlockedNote('');
                      const first = CURRICULUM_LESSONS.find((l) => l.gradeLevel === g);
                      if (first) setSelectedLessonId(first.id);
                    }}
                    className={`px-4 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? 'bg-white dark:bg-slate-900 role-text shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
              <span>
                پیشرفت: <strong className="text-slate-900 dark:text-white">{masteredGradeSections}</strong> از{' '}
                {totalGradeSections} قسمت
              </span>
              <div className="w-24 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    backgroundColor: 'var(--role-accent)',
                    width: `${
                      totalGradeSections > 0
                        ? Math.round((masteredGradeSections / totalGradeSections) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>

          {justUnlockedNote && (
            <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-sm text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-medium">
                <Unlock className="w-4 h-4 shrink-0" />
                <span>{justUnlockedNote}</span>
              </div>
              <button
                type="button"
                onClick={() => setJustUnlockedNote('')}
                className="text-xs font-bold cursor-pointer"
              >
                بستن
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Redesigned Chapter Navigation Menu */}
            <aside className="lg:col-span-4 xl:col-span-3 surface-card overflow-hidden lg:sticky lg:top-20">
              <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                      فصل‌های {gradeFilter}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {gradeLessons.length} فصل · {totalGradeSections} بخش آموزشی
                    </div>
                  </div>
                  {activeUnlockedLesson && activeUnlockedLesson.id !== selectedLesson.id && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedLessonId(activeUnlockedLesson.id);
                        setActivePartIdx(0);
                        setJustUnlockedNote('');
                      }}
                      className="px-2.5 py-1 text-[11px] font-bold role-soft-box rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      فصل فعال
                    </button>
                  )}
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    aria-label="جستجوی فصل یا مبحث"
                    value={chapterSearch}
                    onChange={(e) => setChapterSearch(e.target.value)}
                    placeholder="جستجوی فصل یا مبحث..."
                    className="w-full pr-8 pl-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900"
                  />
                </div>
              </div>

              <div className="max-h-[68vh] overflow-y-auto p-2.5 space-y-1.5">
                {filteredGradeLessons.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-500 dark:text-slate-400">
                    فصلی با این عنوان یافت نشد.
                  </div>
                ) : (
                  filteredGradeLessons.map((lesson) => {
                    const unlocked = isChapterUnlocked(lesson);
                    const masteredCount = getMasteredCount(lesson);
                    const full = isLessonFullyMastered(lesson);
                    const active = selectedLesson.id === lesson.id;
                    const pct =
                      lesson.sections.length > 0
                        ? Math.round((masteredCount / lesson.sections.length) * 100)
                        : 0;
                    const chapNum = String(lesson.chapterNumber).padStart(2, '0');

                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => {
                          setSelectedLessonId(lesson.id);
                          setActivePartIdx(0);
                          setJustUnlockedNote('');
                        }}
                        className={`w-full text-right p-3 rounded-xl border transition-all cursor-pointer space-y-2 ${
                          active
                            ? 'role-soft-box shadow-xs'
                            : unlocked
                            ? 'border-transparent hover:border-slate-200 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                            : 'border-transparent opacity-60 hover:opacity-90 hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            className={`w-7 h-7 rounded-lg text-[11px] font-extrabold math-ltr flex items-center justify-center shrink-0 mt-0.5 ${
                              full
                                ? 'bg-emerald-600 text-white'
                                : active
                                ? 'role-btn-primary'
                                : unlocked
                                ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                            }`}
                          >
                            {full ? <CheckCircle2 className="w-3.5 h-3.5" /> : !unlocked ? <Lock className="w-3 h-3" /> : chapNum}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                              <span>{lesson.chapter}</span>
                              <span className="math-ltr font-bold">
                                {masteredCount}/{lesson.sections.length}
                              </span>
                            </div>
                            <div
                              className={`text-xs sm:text-[13px] font-bold leading-snug mt-0.5 ${
                                active ? 'role-text' : 'text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              {lesson.title}
                            </div>
                          </div>
                        </div>

                        <div className="h-1 bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              full ? 'bg-emerald-500' : ''
                            }`}
                            style={{
                              width: `${pct}%`,
                              backgroundColor: full ? undefined : 'var(--role-accent)',
                            }}
                          />
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>

            {/* Serene Single-Part Focused Reader */}
            <article className="lg:col-span-8 xl:col-span-9 space-y-5">
              {/* Chapter Header + Clean Horizontal Part Tabs */}
              <div className="surface-card p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-semibold role-text">
                      {selectedLesson.gradeLevel} · {selectedLesson.chapter}
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                      {selectedLesson.title}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {selectedLesson.linkedLab && onOpenLab && (
                      <button
                        type="button"
                        onClick={() => onOpenLab(selectedLesson.linkedLab!)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold role-soft-box rounded-xl cursor-pointer"
                      >
                        <span>آزمایشگاه فصل</span>
                        <ArrowUpLeft className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {selectedLesson.linkedTool && onOpenTool && (
                      <button
                        type="button"
                        onClick={() => onOpenTool(selectedLesson.linkedTool!)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-xl cursor-pointer"
                      >
                        <span>ابزار محاسباتی</span>
                        <ArrowUpLeft className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {onAskAI && (
                      <button
                        type="button"
                        onClick={() =>
                          onAskAI(
                            `در «${selectedLesson.chapter}: ${selectedLesson.title}» (${selectedLesson.gradeLevel})، مبحث «${activeSection.heading}» را با یک مثال اضافی توضیح بده.`,
                            selectedLesson.title
                          )
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 role-text" />
                        <span>پرسش از دستیار</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Part Switcher Tabs (Uncluttered — displays 1 part at a time!) */}
                {selectedChapterUnlocked && (
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {selectedLesson.sections.map((sec, idx) => {
                      const unlocked = isSectionUnlocked(selectedLesson, idx);
                      const mastered = isSectionMastered(selectedLesson.id, sec.id);
                      const active = idx === safePartIdx;
                      return (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => setActivePartIdx(idx)}
                          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer border ${
                            active
                              ? 'role-btn-primary border-transparent'
                              : unlocked
                              ? 'bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                              : 'bg-slate-50/50 dark:bg-slate-900 text-slate-400 border-dashed border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          {mastered ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : !unlocked ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : null}
                          <span>
                            {sec.heading.startsWith('قسمت') ? sec.heading : `قسمت ${idx + 1}: ${sec.heading}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Body of Selected Part */}
              {!selectedChapterUnlocked ? (
                <div className="surface-card p-10 text-center space-y-4">
                  <Lock className="w-8 h-8 mx-auto text-slate-400" />
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    این فصل هنوز باز نشده است
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-7">
                    ابتدا قسمت‌های {gradeLessons[selectedChapterIdx - 1]?.chapter} را مطالعه کنید و تمرین‌های پایان آن را با موفقیت حل نمایید.
                  </p>
                  {activeUnlockedLesson && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedLessonId(activeUnlockedLesson.id);
                        setActivePartIdx(0);
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold role-btn-primary rounded-xl cursor-pointer"
                    >
                      <span>ادامه {activeUnlockedLesson.chapter}</span>
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ) : !activeSectionUnlocked ? (
                <div className="surface-card p-10 text-center space-y-4">
                  <Lock className="w-8 h-8 mx-auto text-slate-400" />
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    قسمت {safePartIdx + 1} قفل است
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-7">
                    برای باز شدن «{activeSection.heading}»، ابتدا در قسمت {safePartIdx} تیک «خوندم» را بزنید و به تمرین‌های تستی پایان آن پاسخ صحیح بدهید.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActivePartIdx(Math.max(0, safePartIdx - 1))}
                    className="px-5 py-2.5 text-sm font-semibold role-btn-primary rounded-xl cursor-pointer"
                  >
                    بازگشت به قسمت {safePartIdx}
                  </button>
                </div>
              ) : (
                <div className="surface-card p-6 sm:p-10 space-y-8">
                  <div className="max-w-3xl mx-auto space-y-7">
                    {/* Part Heading */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
                          <span>
                            قسمت {safePartIdx + 1} از {selectedLesson.sections.length}
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            <span>حدود {richContent.estimatedMinutes} دقیقه مطالعه عمیق</span>
                          </span>
                        </div>
                        <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                          {activeSection.heading}
                        </h3>
                      </div>
                      {activeMastered && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800 px-3 py-1.5 rounded-xl">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>تسلط کامل ثبت شد</span>
                        </span>
                      )}
                    </div>

                    {/* 1. Flowing Intuition & Framing */}
                    <div className="space-y-4 text-[15px] text-slate-700 dark:text-slate-300 leading-9">
                      {richContent.intuitionParagraphs.map((p, i) => (
                        <p key={i}>{p}</p>
                      ))}
                    </div>

                    {/* Official Textbook Definition & Analysis (Clean Editorial Card — no thick side stripe) */}
                    <div className="p-5 sm:p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                      <div className="text-xs font-extrabold role-text">
                        تعریف رسمی کتاب درسی و تحلیل واژه‌به‌واژه
                      </div>
                      <p className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white leading-8">
                        «{activeSection.textbookQuote}»
                      </p>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-8 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                        {richContent.definitionAnalysis}
                      </p>
                    </div>

                    {/* 2. Deep Comprehensive Explanation */}
                    <div className="space-y-4">
                      <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                        شرح کامل، مفهومی و نکته‌به‌نکته درس
                      </h4>
                      <div className="space-y-4 text-[15px] text-slate-700 dark:text-slate-300 leading-9">
                        {richContent.deepExplanationParagraphs.map((p, i) => (
                          <p key={i}>{p}</p>
                        ))}
                      </div>
                    </div>

                    {activeSection.keyFormula && (
                      <div className="p-5 rounded-2xl bg-slate-900 dark:bg-slate-950 text-white text-center math-ltr text-base font-mono border border-slate-800">
                        {activeSection.keyFormula}
                      </div>
                    )}

                    {/* 3. Step-by-Step Problem-Solving Roadmap */}
                    <div className="space-y-3">
                      <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                        نقشه راه ۵ مرحله‌ای برای حل مسائل این مبحث
                      </h4>
                      <ol className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300 leading-8">
                        {richContent.stepByStepStrategy.map((step, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <span className="font-mono text-xs font-extrabold role-text mt-1 shrink-0">
                              ۰{i + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>

                    {/* 4. Two Comprehensive Worked Examples (Textbook + Exam-Level) */}
                    <div className="space-y-4">
                      <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                        مثال‌های حل‌شده خط‌به‌خط (از سطح کتاب تا سطح امتحانی)
                      </h4>
                      {richContent.workedExamples.map((ex, exIdx) => (
                        <div
                          key={exIdx}
                          className="p-5 sm:p-6 rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 space-y-3.5"
                        >
                          <div className="text-xs font-extrabold role-text">{ex.label}</div>
                          <p className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white leading-8">
                            {ex.problem}
                          </p>
                          <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-300 list-decimal list-inside leading-8">
                            {ex.steps.map((st, idx) => (
                              <li key={idx}>{st}</li>
                            ))}
                          </ol>
                          <div className="pt-3 border-t border-slate-200/70 dark:border-slate-700 text-sm font-bold text-emerald-700 dark:text-emerald-400">
                            پاسخ نهایی:{' '}
                            <span dir="auto" className="inline-block">{ex.answer}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* 5. Common Pitfalls & Exam Tips */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-5 rounded-2xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200/80 dark:border-rose-900/60 space-y-2.5 text-xs sm:text-sm text-rose-950 dark:text-rose-200 leading-7">
                        <div className="font-extrabold flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>اشتباهات رایج و دام‌های امتحانی</span>
                        </div>
                        <ul className="space-y-1.5 list-disc list-inside">
                          {richContent.commonPitfalls.map((pit, i) => (
                            <li key={i}>{pit}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="p-5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-900/60 space-y-2.5 text-xs sm:text-sm text-amber-950 dark:text-amber-200 leading-7">
                        <div className="font-extrabold">نکات طلایی برای نمره ۲۰ از ۲۰</div>
                        <ul className="space-y-1.5 list-disc list-inside">
                          {richContent.examTips.map((tip, i) => (
                            <li key={i}>{tip}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* 6. Mastery Checklist */}
                    <div className="p-5 rounded-2xl role-soft-box space-y-2.5 text-xs sm:text-sm leading-7">
                      <div className="font-extrabold text-slate-900 dark:text-white">
                        چک‌لیست خودارزیابی تسلط پیش از آزمونک
                      </div>
                      <ul className="space-y-1.5 text-slate-700 dark:text-slate-200">
                        {richContent.masteryChecklist.map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 shrink-0 mt-1 role-text" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="text-xs text-slate-600 dark:text-slate-300 pt-1">
                        {richContent.selfCheckSummary}
                      </p>
                    </div>

                    {/* Step 1: «خوندم» Button */}
                    <div className="pt-5 border-t border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          پایان مطالعه قسمت {safePartIdx + 1}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          تیک «خوندم» را بزنید تا تمرین‌های تستی پایان مبحث باز شوند.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleMarkRead(selectedLesson, activeSection)}
                        className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          activeRead
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : 'role-btn-primary'
                        }`}
                      >
                        {activeRead ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                        <span>{activeRead ? 'خوندم ✓' : 'خوندم'}</span>
                      </button>
                    </div>

                    {/* Step 2: Checkpoint MCQ Quiz */}
                    {activeRead && (
                      <div className="p-6 rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-5">
                        <div>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                            تمرین تستی تسلط ({activeSection.checkpointQuiz.length} سؤال)
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            با پاسخ صحیح به تمام سؤالات زیر، قسمت یا فصل بعدی باز می‌شود.
                          </p>
                        </div>

                        <div className="space-y-4">
                          {activeSection.checkpointQuiz.map((q, qIdx) => {
                            const chosen = activeQuiz.selected[q.id];
                            const showFeedback = activeQuiz.submitted;
                            const isRight = chosen === q.correctIndex;
                            return (
                              <div
                                key={q.id}
                                className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 rounded-2xl p-4 space-y-3"
                              >
                                <p className="text-sm font-semibold text-slate-900 dark:text-white leading-7">
                                  {qIdx + 1}. {q.prompt}
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {q.options.map((opt, optIdx) => {
                                    const picked = chosen === optIdx;
                                    let tone =
                                      'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800';
                                    if (showFeedback) {
                                      if (optIdx === q.correctIndex) {
                                        tone =
                                          'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-semibold';
                                      } else if (picked && !isRight) {
                                        tone =
                                          'border-red-400 bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-200';
                                      }
                                    } else if (picked) {
                                      tone = 'role-soft-box font-semibold';
                                    }
                                    return (
                                      <button
                                        key={optIdx}
                                        type="button"
                                        disabled={activeMastered}
                                        onClick={() => handleSelectOption(activeSection.id, q.id, optIdx)}
                                        className={`text-right px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-colors cursor-pointer disabled:cursor-default ${tone}`}
                                      >
                                        {opt}
                                      </button>
                                    );
                                  })}
                                </div>

                                {showFeedback && (
                                  <div
                                    className={`p-3 rounded-xl text-xs leading-6 flex items-start gap-2 ${
                                      isRight
                                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                                        : 'bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200'
                                    }`}
                                  >
                                    {isRight ? (
                                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                                    ) : (
                                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                    )}
                                    <span>{q.explanation}</span>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {!activeMastered ? (
                          <div className="flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              disabled={!allAnswered}
                              onClick={() =>
                                handleSubmitCheckpoint(selectedLesson, activeSection, safePartIdx)
                              }
                              className="px-5 py-2.5 text-xs sm:text-sm font-semibold role-btn-primary disabled:opacity-45 rounded-xl cursor-pointer"
                            >
                              بررسی پاسخ‌ها و باز کردن بخش بعدی
                            </button>
                            {activeQuiz.submitted && !activeQuiz.passed && (
                              <button
                                type="button"
                                onClick={() =>
                                  setQuizStates((prev) => ({
                                    ...prev,
                                    [activeSection.id]: { selected: {}, submitted: false, passed: false },
                                  }))
                                }
                                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>تلاش مجدد</span>
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                              تسلط شما در این قسمت تأیید شده است.
                            </span>
                            {safePartIdx < selectedLesson.sections.length - 1 ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setActivePartIdx(safePartIdx + 1);
                                  setJustUnlockedNote('');
                                }}
                                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl cursor-pointer"
                              >
                                <span>رفتن به قسمت {safePartIdx + 2}</span>
                                <ArrowLeft className="w-4 h-4" />
                              </button>
                            ) : (
                              selectedChapterMastered &&
                              nextChapter && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedLessonId(nextChapter.id);
                                    setActivePartIdx(0);
                                    setJustUnlockedNote('');
                                  }}
                                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl cursor-pointer"
                                >
                                  <span>شروع {nextChapter.chapter}</span>
                                  <ArrowLeft className="w-4 h-4" />
                                </button>
                              )
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </article>
          </div>
        </>
      ) : customLessons.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-5 h-5" />}
          title="جزوه اختصاصی ثبت نشده است"
          description="پس از انتشار جزوه‌ها توسط دبیران کلاس شما، این بخش نمایش داده می‌شود."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 surface-card overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
            {customLessons.map((les) => (
              <button
                key={les.id}
                type="button"
                onClick={() => setSelectedCustom(les)}
                className={`w-full text-right p-4 cursor-pointer transition-colors ${
                  (selectedCustom?.id || customLessons[0].id) === les.id
                    ? 'role-soft-box border-0'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {les.topic} {les.class_title ? `· ${les.class_title}` : ''}
                </div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">{les.title}</div>
              </button>
            ))}
          </div>
          <article className="lg:col-span-8 surface-card p-6 sm:p-8 space-y-4">
            {(() => {
              const current = selectedCustom || customLessons[0];
              return (
                <>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {current.topic} · {current.grade_level || 'متوسطه اول'}
                    {current.teacher_name ? ` · دبیر: ${current.teacher_name}` : ''}
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">{current.title}</h2>
                  {current.summary && (
                    <p className="text-sm text-slate-600 dark:text-slate-400">{current.summary}</p>
                  )}
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-8">
                    {current.content}
                  </div>
                </>
              );
            })()}
          </article>
        </div>
      )}
    </div>
  );
}
