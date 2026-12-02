import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpLeft,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Compass,
  FileText,
  Gamepad2,
  GraduationCap,
  LayoutDashboard,
  Library,
  LogOut as LeaveIcon,
  Megaphone,
  MessageSquare,
  Paperclip,
  Send,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingUp,
  Upload,
  Users,
  Video,
} from 'lucide-react';
import { apiRequest, downloadAuthenticatedFile, formatJalaliOrDate } from '../../lib/api';
import {
  CURRICULUM_LESSONS,
  getAllowedGradesForStudent,
  normalizeMiddleSchoolGrade,
} from '../../math/curriculumData';
import { MATH_LABS_CATALOG } from '../../math/labsCatalog';
import { buildDifficultyInsights } from '../../math/adaptiveEngine';
import { PLACEMENT_SOURCE_LABEL } from '../../math/placementBank';
import type {
  AnnouncementItem,
  AssignmentItem,
  AssignmentSubmission,
  ClassItem,
  ClassMessage,
  ClassVideo,
  CustomLesson,
  ExamItem,
  LessonProgressRecord,
  SchoolItem,
  StudentAnalytics,
  User,
} from '../../types';
import { AppShell, type NavItem, type QuickSearchItem } from '../AppShell';
import { EmptyState, MetricStrip, PageHeader, ProgressRing } from '../ui/Primitives';
import { LessonsModule } from '../education/LessonsModule';
import { PlacementExamModule } from '../education/PlacementExamModule';
import { StudentExamBuilder } from '../education/StudentExamBuilder';
import { StudentExamCenter } from '../education/StudentExamCenter';
import { QuestionBankModule } from '../education/QuestionBankModule';
import { MathGamesSuite } from '../math/MathGamesSuite';
import { MathLabsSuite, type MathLabId } from '../math/MathLabsSuite';
import { StudentAITutor } from '../ai/StudentAITutor';

type StudentClassTab = 'assignments' | 'messages' | 'videos' | 'exams' | 'announcements';

interface PendingFile {
  fileName: string;
  mimeType: string;
  base64Data: string;
  sizeKB: number;
}

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_UPLOAD_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
]);

export function StudentPanel({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [section, setSection] = useState('dashboard');
  const [activeLessonId, setActiveLessonId] = useState<string | undefined>(undefined);
  const [recommendedLessonId, setRecommendedLessonId] = useState<string | undefined>(undefined);
  const [activeLab, setActiveLab] = useState<MathLabId>('g8-pythagoras');
  const [examInitialTab, setExamInitialTab] = useState<'self-quiz' | 'official'>('official');
  const [aiDraftPrompt, setAiDraftPrompt] = useState<string>('');
  const [aiDraftTopic, setAiDraftTopic] = useState<string>('');
  const [globalError, setGlobalError] = useState<string>('');

  const [analytics, setAnalytics] = useState<StudentAnalytics | null>(null);
  const [progress, setProgress] = useState<LessonProgressRecord[]>([]);
  const [customLessons, setCustomLessons] = useState<CustomLesson[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);

  // Join Class / School forms
  const [inviteCode, setInviteCode] = useState('');
  const [schoolCode, setSchoolCode] = useState('');
  const [joinMsg, setJoinMsg] = useState('');
  const [joinErr, setJoinErr] = useState('');

  // Selected class detail
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [classTab, setClassTab] = useState<StudentClassTab>('assignments');
  const [classDetail, setClassDetail] = useState<{
    class: ClassItem;
    assignments: AssignmentItem[];
    mySubmissions: AssignmentSubmission[];
    announcements: AnnouncementItem[];
    messages: ClassMessage[];
    videos: ClassVideo[];
    classExams: ExamItem[];
  } | null>(null);
  const [assignmentInputs, setAssignmentInputs] = useState<Record<string, string>>({});
  const [assignmentFiles, setAssignmentFiles] = useState<Record<string, PendingFile | null>>({});
  const [classMessageBody, setClassMessageBody] = useState('');

  const loadAll = useCallback(async () => {
    try {
      setGlobalError('');
      const [anRes, prRes, lesRes, clsRes, schRes, exRes] = await Promise.all([
        apiRequest<StudentAnalytics>('/api/education/student-analytics'),
        apiRequest<{ progress: LessonProgressRecord[] }>('/api/education/lesson-progress'),
        apiRequest<{ lessons: CustomLesson[] }>('/api/education/custom-lessons'),
        apiRequest<{ classes: ClassItem[] }>('/api/classes'),
        apiRequest<{ schools: SchoolItem[] }>('/api/schools'),
        apiRequest<{ exams: ExamItem[] }>('/api/exams'),
      ]);
      setAnalytics(anRes);
      setProgress(prRes.progress);
      setCustomLessons(lesRes.lessons);
      setClasses(clsRes.classes);
      setSchools(schRes.schools);
      setExams(exRes.exams);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'خطا در دریافت اطلاعات پنل دانش‌آموز.');
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openClassDetail = async (classId: string) => {
    setSelectedClassId(classId);
    try {
      const data = await apiRequest<{
        class: ClassItem;
        assignments: AssignmentItem[];
        mySubmissions: AssignmentSubmission[];
        announcements: AnnouncementItem[];
        messages: ClassMessage[];
        videos: ClassVideo[];
        classExams: ExamItem[];
      }>(`/api/classes/${classId}`);
      setClassDetail(data);
    } catch (err) {
      setJoinErr(err instanceof Error ? err.message : 'خطا در بارگذاری جزئیات کلاس.');
    }
  };

  const handleUpdateSectionProgress = async (
    lessonId: string,
    sectionId: string,
    state: { completed?: boolean; mastered?: boolean },
    totalSections: number
  ) => {
    try {
      await apiRequest('/api/education/lesson-progress', {
        method: 'POST',
        body: { lessonId, sectionId, ...state, totalSections },
      });
      loadAll();
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'ثبت پیشرفت مطالعه ناموفق بود.');
    }
  };

  const handleJoinClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinErr('');
    setJoinMsg('');
    try {
      const res = await apiRequest<{ title: string }>('/api/classes/join', {
        method: 'POST',
        body: { inviteCode },
      });
      setInviteCode('');
      setJoinMsg(`با موفقیت عضو کلاس «${res.title}» شدید.`);
      loadAll();
    } catch (err) {
      setJoinErr(err instanceof Error ? err.message : 'خطا در عضویت در کلاس.');
    }
  };

  const handleJoinSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinErr('');
    setJoinMsg('');
    try {
      const res = await apiRequest<{ school: { name: string } }>('/api/schools/join', {
        method: 'POST',
        body: { code: schoolCode },
      });
      setSchoolCode('');
      setJoinMsg(`عضویت شما در «${res.school.name}» ثبت شد.`);
      loadAll();
    } catch (err) {
      setJoinErr(err instanceof Error ? err.message : 'خطا در عضویت در مدرسه.');
    }
  };

  const handleLeaveClass = async (classId: string) => {
    try {
      await apiRequest(`/api/classes/${classId}/members/${user.id}`, { method: 'DELETE' });
      if (selectedClassId === classId) {
        setSelectedClassId(null);
        setClassDetail(null);
      }
      loadAll();
    } catch (err) {
      setJoinErr(err instanceof Error ? err.message : 'خطا در خروج از کلاس.');
    }
  };

  const handlePickHomeworkFile = (assignmentId: string, file: File | null) => {
    setJoinErr('');
    if (!file) {
      setAssignmentFiles((prev) => ({ ...prev, [assignmentId]: null }));
      return;
    }
    if (!ALLOWED_UPLOAD_TYPES.has(file.type)) {
      setJoinErr('فرمت فایل مجاز نیست. تنها فایل‌های PDF، PNG، JPG، WEBP و TXT قابل ارسال هستند.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setJoinErr('حجم فایل تکلیف باید کمتر از ۵ مگابایت باشد.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      setAssignmentFiles((prev) => ({
        ...prev,
        [assignmentId]: {
          fileName: file.name,
          mimeType: file.type,
          base64Data: result,
          sizeKB: Math.max(1, Math.round(file.size / 1024)),
        },
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitAssignment = async (assignmentId: string) => {
    const content = (assignmentInputs[assignmentId] || '').trim();
    const pendingFile = assignmentFiles[assignmentId];
    if (!content && !pendingFile) return;
    setJoinErr('');
    try {
      await apiRequest(`/api/classes/assignments/${assignmentId}/submit`, {
        method: 'POST',
        body: {
          content,
          attachment: pendingFile
            ? {
                fileName: pendingFile.fileName,
                mimeType: pendingFile.mimeType,
                base64Data: pendingFile.base64Data,
              }
            : undefined,
        },
      });
      setAssignmentInputs((prev) => ({ ...prev, [assignmentId]: '' }));
      setAssignmentFiles((prev) => ({ ...prev, [assignmentId]: null }));
      setJoinMsg('پاسخ تکلیف با موفقیت برای دبیر ارسال شد.');
      if (selectedClassId) openClassDetail(selectedClassId);
    } catch (err) {
      setJoinErr(err instanceof Error ? err.message : 'ارسال تکلیف با خطا مواجه شد.');
    }
  };

  const handleSendClassMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId || !classMessageBody.trim()) return;
    setJoinErr('');
    try {
      await apiRequest(`/api/classes/${selectedClassId}/messages`, {
        method: 'POST',
        body: { body: classMessageBody.trim() },
      });
      setClassMessageBody('');
      openClassDetail(selectedClassId);
    } catch (err) {
      setJoinErr(err instanceof Error ? err.message : 'ارسال پیام ناموفق بود.');
    }
  };

  const routeToAI = (prompt: string, topic: string) => {
    setAiDraftPrompt(prompt);
    setAiDraftTopic(topic);
    setSection('ai');
  };

  const openLessonDirect = (lessonId: string, asRecommended = false) => {
    setActiveLessonId(lessonId);
    if (asRecommended) setRecommendedLessonId(lessonId);
    setSection('lessons');
  };

  const openLabDirect = (labId: string) => {
    setActiveLab(labId);
    setSection('labs');
  };

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'میز کار من', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'lessons', label: 'درسنامه‌ها', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'classes', label: 'کلاس‌ها', icon: <Users className="w-4 h-4" /> },
    { id: 'exams', label: 'آزمون‌ها', icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'exam-builder', label: 'آزمون‌ساز', icon: <SlidersHorizontal className="w-4 h-4" /> },
    { id: 'games', label: 'بازی‌های ریاضی', icon: <Gamepad2 className="w-4 h-4" /> },
    { id: 'placement', label: 'تعیین سطح پایه قبل', icon: <Target className="w-4 h-4" /> },
    { id: 'question-bank', label: 'بانک سؤال واحد', icon: <Library className="w-4 h-4" /> },
    { id: 'labs', label: '۸۵ آزمایشگاه تعاملی', icon: <Compass className="w-4 h-4" /> },
    { id: 'analytics', label: 'تحلیل عملکرد', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'ai', label: 'دستیار ریاضی', icon: <Sparkles className="w-4 h-4" /> },
  ];

  const allowedGrades = useMemo(
    () => getAllowedGradesForStudent(user.grade_level),
    [user.grade_level]
  );

  const searchItems = useMemo<QuickSearchItem[]>(() => {
    const lessonItems: QuickSearchItem[] = CURRICULUM_LESSONS.filter((l) =>
      allowedGrades.includes(l.gradeLevel)
    ).map((l) => ({
      id: `lesson-${l.id}`,
      label: `${l.chapter}: ${l.title} (${l.gradeLevel})`,
      category: 'درسنامه',
      onSelect: () => openLessonDirect(l.id, false),
    }));
    const labItems: QuickSearchItem[] = MATH_LABS_CATALOG.map((lab) => ({
      id: `lab-${lab.id}`,
      label: `${lab.title} (${lab.grade})`,
      category: 'آزمایشگاه',
      onSelect: () => openLabDirect(lab.id),
    }));
    const toolItems: QuickSearchItem[] = [
      { id: 'tool-games', label: 'باشگاه ۲۴ بازی تعاملی ریاضی (هفتم تا نهم)', category: 'بازی', onSelect: () => setSection('games') },
      { id: 'tool-builder', label: 'آزمون‌ساز شخصی با بانک سؤال واحد و AI', category: 'آزمون', onSelect: () => setSection('exam-builder') },
    ];
    return [...lessonItems, ...labItems, ...toolItems];
  }, [allowedGrades]);

  const normGrade = normalizeMiddleSchoolGrade(user.grade_level) || 'پایه هشتم';
  const gradeLessons = useMemo(() => {
    return CURRICULUM_LESSONS.filter((l) => l.gradeLevel === normGrade).sort(
      (a, b) => a.chapterNumber - b.chapterNumber
    );
  }, [normGrade]);

  const gradeProgressPct = useMemo(() => {
    const totalSec = gradeLessons.reduce((acc, l) => acc + l.sections.length, 0);
    if (totalSec === 0) return 0;
    const masteredSec = gradeLessons.reduce((acc, l) => {
      const rec = progress.find((p) => p.lessonId === l.id);
      return acc + (rec?.masteredSections?.length || 0);
    }, 0);
    return Math.round((masteredSec / totalSec) * 100);
  }, [gradeLessons, progress]);

  const practiceAccuracy =
    analytics && analytics.practiceTotal > 0
      ? Math.round((analytics.practiceCorrect / analytics.practiceTotal) * 100)
      : null;

  const latestPlacement = analytics?.placementHistory?.[0] || null;

  const adaptivePracticeInsights = useMemo(() => {
    if (!analytics?.practiceByDifficulty) return [];
    return buildDifficultyInsights(analytics.practiceByDifficulty);
  }, [analytics]);

  return (
    <AppShell
      user={user}
      navItems={navItems}
      activeSection={section}
      onSelectSection={(id) => {
        setSection(id);
        setGlobalError('');
      }}
      onLogout={onLogout}
      searchItems={searchItems}
    >
      {globalError && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-2xl text-xs text-red-800 dark:text-red-200 flex items-center justify-between gap-3">
          <span>{globalError}</span>
          <button type="button" onClick={() => setGlobalError('')} className="font-bold cursor-pointer">
            بستن
          </button>
        </div>
      )}

      {section === 'dashboard' && (
        <div className="space-y-6">
          {/* Vibrant, Clean Student Welcome Banner */}
          <section className="role-banner p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xs">
            <div className="space-y-3 max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-white/80 dark:bg-slate-900/70 text-xs font-bold role-text shadow-2xs">
                <GraduationCap className="w-4 h-4" />
                <span>ریاضی {normGrade}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-950 dark:text-white tracking-tight">
                سلام، {user.full_name}
              </h1>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setSection('lessons')}
                  className="px-5 py-2.5 text-xs sm:text-sm font-bold role-btn-primary rounded-xl cursor-pointer"
                >
                  ادامه درسنامه‌های {normGrade}
                </button>
                <button
                  type="button"
                  onClick={() => setSection('exam-builder')}
                  className="px-4 py-2.5 text-xs sm:text-sm font-bold bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:border-blue-400 rounded-xl cursor-pointer transition-colors"
                >
                  ساخت آزمون شخصی
                </button>
                <button
                  type="button"
                  onClick={() => setSection('placement')}
                  className="px-4 py-2.5 text-xs sm:text-sm font-bold bg-white/75 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-blue-400 rounded-xl cursor-pointer transition-colors"
                >
                  {latestPlacement
                    ? `تعیین سطح (${latestPlacement.scoreOutOf20}/20)`
                    : `تعیین سطح ${PLACEMENT_SOURCE_LABEL[normGrade]}`}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-blue-200/80 dark:border-blue-900/80 shadow-sm shrink-0 self-start md:self-center">
              <ProgressRing percent={gradeProgressPct} size={84} strokeWidth={8} label="تسلط" />
              <div className="space-y-1 text-xs">
                <div className="font-extrabold text-slate-900 dark:text-white">پیشرفت {normGrade}</div>
                <div className="text-blue-700 dark:text-blue-300 font-semibold">
                  {analytics?.masteredSectionsCount ?? 0} بخش تسلط‌یافته
                </div>
                <div className="text-slate-500 dark:text-slate-400">
                  {analytics?.completedSectionsCount ?? 0} بخش مطالعه‌شده
                </div>
              </div>
            </div>
          </section>

          <MetricStrip
            items={[
              {
                label: 'تعیین سطح',
                value: latestPlacement ? `${latestPlacement.scoreOutOf20} / 20` : 'انجام نشده',
                helper: latestPlacement ? `${latestPlacement.percent}٪` : PLACEMENT_SOURCE_LABEL[normGrade],
                icon: <Target className="w-4 h-4 role-text" />,
              },
              {
                label: 'بخش‌های تسلط‌یافته',
                value: analytics?.masteredSectionsCount ?? 0,
                helper: `${analytics?.fullyCompletedLessons ?? 0} فصل کامل`,
                icon: <BookOpen className="w-4 h-4 role-text" />,
              },
              {
                label: 'دقت آزمون‌ساز',
                value: practiceAccuracy !== null ? `${practiceAccuracy}%` : '—',
                helper: `${analytics?.practiceTotal ?? 0} پاسخ`,
                icon: <SlidersHorizontal className="w-4 h-4 role-text" />,
              },
              {
                label: 'کلاس‌های من',
                value: analytics?.enrolledClassesCount ?? 0,
                helper: `${exams.length} آزمون`,
                icon: <Users className="w-4 h-4 role-text" />,
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Grade-Specific Colorful Chapter Grid */}
            <section className="lg:col-span-8 surface-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  فصل‌های کتاب {normGrade}
                </h2>
                <button
                  type="button"
                  onClick={() => setSection('lessons')}
                  className="text-xs font-bold role-text hover:underline cursor-pointer"
                >
                  مشاهده همه درسنامه‌ها
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {gradeLessons.map((les) => {
                  const rec = progress.find((p) => p.lessonId === les.id);
                  const mastered = rec?.masteredSections?.length || 0;
                  const pct = les.sections.length > 0 ? Math.round((mastered / les.sections.length) * 100) : 0;
                  return (
                    <button
                      key={les.id}
                      type="button"
                      onClick={() => openLessonDirect(les.id, false)}
                      className="text-right p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-gradient-to-br from-slate-50 to-white dark:from-slate-800/60 dark:to-slate-900 hover:border-blue-500 hover:shadow-md transition-all flex flex-col justify-between gap-3 cursor-pointer"
                    >
                      <div className="space-y-1">
                        <div className="text-[11px] font-bold role-text">{les.chapter}</div>
                        <div className="text-xs font-extrabold text-slate-900 dark:text-white leading-snug">{les.title}</div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-l from-blue-600 to-sky-500 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 math-ltr">
                          {mastered}/{les.sections.length} بخش
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Right Column: Vibrant Quick Shortcuts */}
            <section className="lg:col-span-4 space-y-4">
              <div className="surface-card p-5 space-y-2.5">
                <h2 className="text-xs font-extrabold text-slate-900 dark:text-white">ابزارهای پرکاربرد</h2>
                <button
                  type="button"
                  onClick={() => setSection('exam-builder')}
                  className="w-full text-right p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 hover:border-blue-500 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-extrabold text-blue-900 dark:text-blue-200">آزمون‌ساز شخصی از بانک سؤال</div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">انتخاب پایه، سطح سختی و تعداد سؤال دلخواه</div>
                </button>
                <button
                  type="button"
                  onClick={() => setSection('games')}
                  className="w-full text-right p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 hover:border-emerald-500 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-extrabold text-emerald-900 dark:text-emerald-200">باشگاه ۲۴ بازی ریاضی</div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">۶ سبک تعاملی ویژه پایه‌های هفتم، هشتم و نهم</div>
                </button>
                <button
                  type="button"
                  onClick={() => setSection('labs')}
                  className="w-full text-right p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 hover:border-indigo-500 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-extrabold text-indigo-900 dark:text-indigo-200">۸۵ آزمایشگاه تعاملی ریاضی</div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">تجربه بصری تمام مباحث هفتم تا نهم</div>
                </button>
              </div>

              {analytics && analytics.recentAnnouncements.length > 0 && (
                <div className="surface-card p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-bold text-slate-900 dark:text-white">آخرین اطلاعیه‌ها</h2>
                    <button
                      type="button"
                      onClick={() => setSection('classes')}
                      className="text-[11px] font-semibold role-text cursor-pointer"
                    >
                      کلاس‌ها
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {analytics.recentAnnouncements.slice(0, 3).map((ann) => (
                      <div key={ann.id} className="py-2 first:pt-0 space-y-0.5">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white">{ann.title}</div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">{ann.body}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {section === 'placement' && (
        <PlacementExamModule
          studentGrade={user.grade_level}
          isAuthenticated
          savedAttempts={analytics?.placementHistory || []}
          onSaved={loadAll}
          onOpenLesson={(lessonId) => openLessonDirect(lessonId, true)}
          onOpenLab={openLabDirect}
          onAskAI={routeToAI}
        />
      )}

      {section === 'lessons' && (
        <LessonsModule
          studentGrade={user.grade_level}
          initialLessonId={activeLessonId}
          recommendedLessonId={recommendedLessonId}
          progress={progress}
          customLessons={customLessons}
          onUpdateSectionProgress={handleUpdateSectionProgress}
          onOpenLab={openLabDirect}
          onAskAI={routeToAI}
        />
      )}

      {section === 'question-bank' && (
        <QuestionBankModule
          role="student"
          currentUserId={user.id}
          defaultGrade={normGrade}
        />
      )}

      {section === 'exam-builder' && (
        <StudentExamBuilder
          studentGrade={user.grade_level}
          onCompleted={loadAll}
          onAskAI={routeToAI}
        />
      )}

      {section === 'exams' && (
        <StudentExamCenter
          studentGrade={user.grade_level}
          initialTab={examInitialTab}
          exams={exams}
          onDataUpdated={loadAll}
          onAskAI={routeToAI}
        />
      )}

      {section === 'games' && <MathGamesSuite studentGrade={user.grade_level} />}

      {section === 'labs' && <MathLabsSuite initialLab={activeLab} />}

      {section === 'classes' && (
        <div className="space-y-6">
          <PageHeader
            title="کلاس‌ها، ویدیوها و تکالیف"
            subtitle="ارسال فایل تکلیف، مشاهده ویدیوهای آپارات و یوتیوب دبیر، گفت‌وگوی کلاسی و دسترسی به آزمون‌های کلاس."
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <form
              onSubmit={handleJoinClass}
              className="surface-card p-5 flex flex-col sm:flex-row gap-3 items-end"
            >
              <div className="flex-1 w-full space-y-1">
                <label htmlFor="stu-join-cls" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  عضویت در کلاس با کد دعوت دبیر
                </label>
                <input
                  id="stu-join-cls"
                  type="text"
                  required
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="مثال: CLS-7K4M92"
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-900 rounded-xl math-ltr uppercase"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-semibold role-btn-primary rounded-xl whitespace-nowrap cursor-pointer"
              >
                عضویت در کلاس
              </button>
            </form>

            <form
              onSubmit={handleJoinSchool}
              className="surface-card p-5 flex flex-col sm:flex-row gap-3 items-end"
            >
              <div className="flex-1 w-full space-y-1">
                <label htmlFor="stu-join-sch" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  اتصال به مدرسه (اختیاری)
                </label>
                <input
                  id="stu-join-sch"
                  type="text"
                  required
                  value={schoolCode}
                  onChange={(e) => setSchoolCode(e.target.value)}
                  placeholder="مثال: SCH-4P8X21"
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-900 rounded-xl math-ltr uppercase"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-semibold text-white bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 rounded-xl whitespace-nowrap cursor-pointer"
              >
                اتصال به مدرسه
              </button>
            </form>
          </div>

          {schools.length > 0 && (
            <div className="text-xs text-slate-600 dark:text-slate-400">
              مدارس عضو‌شده: {schools.map((s) => `${s.name} (${s.code})`).join(' · ')}
            </div>
          )}

          {joinMsg && (
            <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-sm text-emerald-900 dark:text-emerald-200">
              {joinMsg}
            </div>
          )}
          {joinErr && (
            <div className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-2xl text-sm text-red-800 dark:text-red-200">
              {joinErr}
            </div>
          )}

          {classes.length === 0 ? (
            <EmptyState
              icon={<Users className="w-5 h-5" />}
              title="هنوز عضو هیچ کلاسی نشده‌اید"
              description="کد دعوت دریافتی از دبیر خود را در کادر بالا وارد کنید تا به تکالیف، ویدیوها و آزمون‌های کلاس دسترسی یابید."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-4 space-y-3">
                {classes.map((cls) => (
                  <div
                    key={cls.id}
                    className={`surface-card p-4 space-y-2 transition-colors ${
                      selectedClassId === cls.id ? 'ring-2 ring-blue-500/45' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openClassDetail(cls.id)}
                        className="text-right flex-1 cursor-pointer"
                      >
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {cls.subject} · دبیر: {cls.teacher_name}
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{cls.title}</h3>
                      </button>
                      <button
                        type="button"
                        aria-label={`خروج از کلاس ${cls.title}`}
                        onClick={() => handleLeaveClass(cls.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <LeaveIcon className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {cls.exam_count || 0} آزمون · {cls.assignment_count || 0} تکلیف
                    </div>
                  </div>
                ))}
              </div>

              <div className="lg:col-span-8">
                {!classDetail ? (
                  <EmptyState
                    title="یک کلاس را انتخاب کنید"
                    description="روی یکی از کلاس‌های فهرست کلیک کنید تا به تکالیف، ویدیوهای آموزشی، پیام‌ها و آزمون‌های آن دسترسی داشته باشید."
                  />
                ) : (
                  <div className="surface-card p-6 space-y-5">
                    <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        دبیر: {classDetail.class.teacher_name} · {classDetail.class.subject}
                      </div>
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-1">{classDetail.class.title}</h2>
                      {classDetail.class.description && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{classDetail.class.description}</p>
                      )}
                    </div>

                    {/* Clean Class Sub-Tabs */}
                    <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-3 text-xs">
                      {(
                        [
                          ['assignments', `تکالیف (${classDetail.assignments.length})`, <FileText key="i" className="w-3.5 h-3.5" />],
                          ['messages', `پیام‌های کلاس (${classDetail.messages.length})`, <MessageSquare key="i" className="w-3.5 h-3.5" />],
                          ['videos', `ویدیوهای آموزشی (${classDetail.videos.length})`, <Video key="i" className="w-3.5 h-3.5" />],
                          ['exams', `آزمون‌های کلاس (${classDetail.classExams.length})`, <ClipboardCheck key="i" className="w-3.5 h-3.5" />],
                          ['announcements', `اطلاعیه‌ها (${classDetail.announcements.length})`, <Megaphone key="i" className="w-3.5 h-3.5" />],
                        ] as const
                      ).map(([tabId, label, icon]) => (
                        <button
                          key={tabId}
                          type="button"
                          onClick={() => setClassTab(tabId)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold cursor-pointer transition-colors ${
                            classTab === tabId
                              ? 'role-btn-primary'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {icon}
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>

                    {/* Tab 1: Assignments with File Upload */}
                    {classTab === 'assignments' && (
                      <div className="space-y-4">
                        {classDetail.assignments.length === 0 ? (
                          <p className="text-xs text-slate-500 dark:text-slate-400">هنوز تکلیفی در این کلاس تعریف نشده است.</p>
                        ) : (
                          classDetail.assignments.map((asg) => {
                            const mySub = classDetail.mySubmissions.find((s) => s.assignment_id === asg.id);
                            const pendingFile = assignmentFiles[asg.id];
                            return (
                              <div key={asg.id} className="p-4 border border-slate-200/80 dark:border-slate-700 rounded-2xl space-y-3">
                                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                                  <span>حداکثر نمره: {asg.max_points}</span>
                                  <span>مهلت: {asg.due_date || 'بدون محدودیت'}</span>
                                </div>
                                <h4 className="text-sm font-semibold text-slate-900 dark:text-white">{asg.title}</h4>
                                {asg.instructions && (
                                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{asg.instructions}</p>
                                )}
                                {mySub ? (
                                  <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 rounded-xl text-xs space-y-1.5">
                                    <div className="font-semibold text-emerald-700 dark:text-emerald-400">
                                      پاسخ شما ثبت شده است
                                      {mySub.grade !== null
                                        ? ` · نمره دبیر: ${mySub.grade} از ${asg.max_points}`
                                        : ' · در انتظار بررسی دبیر'}
                                    </div>
                                    <p className="text-slate-700 dark:text-slate-300">{mySub.content}</p>
                                    {mySub.attachment_name && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          downloadAuthenticatedFile(
                                            `/api/classes/assignment-submissions/${mySub.id}/attachment`,
                                            mySub.attachment_name || 'homework'
                                          )
                                        }
                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg role-soft-box font-semibold cursor-pointer"
                                      >
                                        <Paperclip className="w-3.5 h-3.5" />
                                        <span>فایل پیوست شما: {mySub.attachment_name}</span>
                                      </button>
                                    )}
                                    {mySub.feedback && (
                                      <p className="role-text">بازخورد دبیر: {mySub.feedback}</p>
                                    )}
                                  </div>
                                ) : (
                                  <div className="space-y-2.5">
                                    <input
                                      aria-label={`پاسخ تکلیف ${asg.title}`}
                                      type="text"
                                      value={assignmentInputs[asg.id] || ''}
                                      onChange={(e) =>
                                        setAssignmentInputs((prev) => ({ ...prev, [asg.id]: e.target.value }))
                                      }
                                      placeholder="توضیح یا پاسخ خود را بنویسید..."
                                      className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
                                    />
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 text-xs text-slate-600 dark:text-slate-300 hover:border-blue-400 cursor-pointer">
                                        <Upload className="w-3.5 h-3.5" />
                                        <span>
                                          {pendingFile
                                            ? `${pendingFile.fileName} (${pendingFile.sizeKB} KB)`
                                            : 'پیوست فایل (PDF یا تصویر، حداکثر ۵ مگابایت)'}
                                        </span>
                                        <input
                                          type="file"
                                          accept=".pdf,.png,.jpg,.jpeg,.webp,.txt"
                                          className="hidden"
                                          onChange={(e) =>
                                            handlePickHomeworkFile(asg.id, e.target.files?.[0] || null)
                                          }
                                        />
                                      </label>
                                      <button
                                        type="button"
                                        onClick={() => handleSubmitAssignment(asg.id)}
                                        className="px-4 py-1.5 text-xs font-semibold role-btn-primary rounded-xl whitespace-nowrap cursor-pointer"
                                      >
                                        ارسال تکلیف
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}

                    {/* Tab 2: Class Messages */}
                    {classTab === 'messages' && (
                      <div className="space-y-4">
                        <div className="space-y-2.5 max-h-80 overflow-y-auto pl-1">
                          {classDetail.messages.length === 0 ? (
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              هنوز پیامی در کلاس ثبت نشده است.
                            </p>
                          ) : (
                            classDetail.messages.map((m) => (
                              <div
                                key={m.id}
                                className={`p-3.5 rounded-2xl text-xs space-y-1 ${
                                  m.author_role === 'teacher'
                                    ? 'role-soft-box'
                                    : 'bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700'
                                }`}
                              >
                                <div className="flex items-center justify-between text-[11px] opacity-80">
                                  <span className="font-bold">
                                    {m.author_name} ({m.author_role === 'teacher' ? 'دبیر' : 'دانش‌آموز'})
                                  </span>
                                  <span>{formatJalaliOrDate(m.created_at)}</span>
                                </div>
                                <p className="text-slate-800 dark:text-slate-200 leading-6 whitespace-pre-wrap">
                                  {m.body}
                                </p>
                              </div>
                            ))
                          )}
                        </div>
                        <form onSubmit={handleSendClassMessage} className="flex gap-2">
                          <input
                            aria-label="ارسال پیام در کلاس"
                            type="text"
                            required
                            value={classMessageBody}
                            onChange={(e) => setClassMessageBody(e.target.value)}
                            placeholder="سؤال یا پیام خود را در کلاس بنویسید..."
                            className="flex-1 px-3.5 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
                          />
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold role-btn-primary rounded-xl cursor-pointer whitespace-nowrap"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>ارسال</span>
                          </button>
                        </form>
                      </div>
                    )}

                    {/* Tab 3: Educational Videos */}
                    {classTab === 'videos' && (
                      <div className="space-y-4">
                        {classDetail.videos.length === 0 ? (
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            دبیر هنوز ویدیوی آموزشی در این کلاس ثبت نکرده است.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {classDetail.videos.map((v) => (
                              <div key={v.id} className="border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden bg-white dark:bg-slate-900">
                                <div className="aspect-video bg-slate-950">
                                  <iframe
                                    src={v.embed_url}
                                    title={v.title}
                                    className="w-full h-full"
                                    allowFullScreen
                                    referrerPolicy="no-referrer"
                                  />
                                </div>
                                <div className="p-3.5 space-y-1">
                                  <span className="text-[11px] font-semibold role-text">
                                    {v.platform === 'aparat' ? 'آپارات' : 'یوتیوب'}
                                  </span>
                                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">{v.title}</h4>
                                  {v.description && (
                                    <p className="text-xs text-slate-600 dark:text-slate-400">{v.description}</p>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Tab 4: Class Exams */}
                    {classTab === 'exams' && (
                      <div className="space-y-3">
                        {classDetail.classExams.length === 0 ? (
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            هنوز آزمون فعالی برای این کلاس منتشر نشده است.
                          </p>
                        ) : (
                          classDetail.classExams.map((ex) => (
                            <div
                              key={ex.id}
                              className="p-4 border border-slate-200/80 dark:border-slate-700 rounded-2xl flex flex-wrap items-center justify-between gap-3"
                            >
                              <div>
                                <div className="text-sm font-bold text-slate-900 dark:text-white">{ex.title}</div>
                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                  {ex.question_count || 0} سؤال · {ex.duration_minutes} دقیقه
                                  {ex.submission_id
                                    ? ` · نمره ثبت‌شده: ${(ex.auto_score || 0) + (ex.manual_score || 0)} از ${ex.submission_total_points || ex.total_points || 0}`
                                    : ''}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setExamInitialTab('official');
                                  setSection('exams');
                                }}
                                className="px-4 py-1.5 text-xs font-semibold role-btn-primary rounded-xl cursor-pointer"
                              >
                                {ex.submission_id ? 'مشاهده کارنامه' : 'شروع آزمون'}
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {/* Tab 5: Announcements */}
                    {classTab === 'announcements' && (
                      <div className="space-y-3">
                        {classDetail.announcements.length === 0 ? (
                          <p className="text-xs text-slate-500 dark:text-slate-400">اطلاعیه‌ای در این کلاس ثبت نشده است.</p>
                        ) : (
                          classDetail.announcements.map((a) => (
                            <div key={a.id} className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 rounded-xl space-y-1">
                              <div className="text-xs font-semibold text-slate-900 dark:text-white">{a.title}</div>
                              <p className="text-xs text-slate-700 dark:text-slate-300">{a.body}</p>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {section === 'analytics' && (
        <div className="space-y-6">
          <PageHeader
            title="تحلیل عملکرد تطبیقی"
            subtitle="تفکیک سطوح سختی (ساده، متوسط، سخت)، نتایج آزمون تعیین سطح و سوابق واقعی آزمون‌ها."
          />

          {!analytics ||
          (analytics.practiceTotal === 0 &&
            analytics.examHistory.length === 0 &&
            analytics.placementHistory.length === 0) ? (
            <EmptyState
              icon={<BarChart3 className="w-5 h-5" />}
              title="هنوز داده تحلیلی ثبت نشده است"
              description="با انجام آزمون تعیین سطح پایه قبل یا یک آزمونک تطبیقی، تحلیل دقیق عملکرد شما در اینجا نمایش داده می‌شود."
              action={
                <button
                  type="button"
                  onClick={() => setSection('placement')}
                  className="px-5 py-2.5 text-sm font-semibold role-btn-primary rounded-xl cursor-pointer"
                >
                  شروع آزمون تعیین سطح تطبیقی
                </button>
              }
            />
          ) : (
            <div className="space-y-6">
              {latestPlacement && (
                <section className="surface-card p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-xs font-bold role-text">
                        آخرین آزمون تعیین سطح ({latestPlacement.sourceGrade} ← {latestPlacement.targetGrade})
                      </div>
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        نمره آمادگی:{' '}
                        <span className="math-ltr role-text">{latestPlacement.scoreOutOf20} / 20</span>{' '}
                        ({latestPlacement.percent}٪)
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSection('placement')}
                      className="px-4 py-2 text-xs font-semibold role-soft-box rounded-xl cursor-pointer"
                    >
                      آزمون تعیین سطح مجدد
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {(
                      [
                        ['easy', 'ساده', latestPlacement.difficultyBreakdown.easy],
                        ['medium', 'متوسط', latestPlacement.difficultyBreakdown.medium],
                        ['hard', 'سخت', latestPlacement.difficultyBreakdown.hard],
                      ] as const
                    ).map(([k, label, st]) => (
                      <div key={k} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/75 dark:border-slate-700 space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-slate-800 dark:text-slate-200">سطح {label}</span>
                          <span className="math-ltr role-text">{st.percent}%</span>
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400">
                          {st.correct} صحیح از {st.total} ({st.total - st.correct} غلط)
                        </div>
                      </div>
                    ))}
                  </div>

                  {latestPlacement.diagnostics.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {latestPlacement.diagnostics.map((d) => (
                        <div
                          key={d.id}
                          className={`p-4 rounded-xl border text-xs space-y-1.5 ${
                            d.severity === 'critical'
                              ? 'bg-red-50/75 dark:bg-red-950/35 border-red-200 dark:border-red-800 text-red-950 dark:text-red-200'
                              : d.severity === 'warning'
                              ? 'bg-amber-50/75 dark:bg-amber-950/35 border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-200'
                              : 'bg-emerald-50/75 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200'
                          }`}
                        >
                          <div className="font-bold flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>{d.title}</span>
                          </div>
                          <p className="leading-6 opacity-90">{d.description}</p>
                          {d.linkedLessonId && (
                            <button
                              type="button"
                              onClick={() => openLessonDirect(d.linkedLessonId!, true)}
                              className="inline-flex items-center gap-1 font-bold underline cursor-pointer"
                            >
                              <span>{d.actionLabel || 'مطالعه درسنامه مرتبط'}</span>
                              <ArrowUpLeft className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {analytics.practiceByDifficulty.length > 0 && (
                <section className="surface-card p-6 space-y-4">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 role-text" />
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      تحلیل تمرین‌ها به تفکیک سطح سختی
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {analytics.practiceByDifficulty.map((row) => {
                      const pct = row.total > 0 ? Math.round((row.correct / row.total) * 100) : 0;
                      const label =
                        row.difficulty === 'basic'
                          ? 'ساده (پایه)'
                          : row.difficulty === 'intermediate'
                          ? 'متوسط (استاندارد)'
                          : row.difficulty === 'advanced'
                          ? 'سخت (چالشی)'
                          : row.difficulty;
                      return (
                        <div key={row.difficulty} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/75 dark:border-slate-700 space-y-2">
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="text-slate-900 dark:text-white">{label}</span>
                            <span className="math-ltr role-text">{pct}%</span>
                          </div>
                          <div className="h-2 bg-slate-200/70 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-600 rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                          <div className="text-xs text-slate-600 dark:text-slate-400">
                            {row.correct} صحیح از {row.total} ({row.total - row.correct} غلط)
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {adaptivePracticeInsights.map((ins) => (
                    <div
                      key={ins.id}
                      className="p-4 rounded-xl bg-amber-50/75 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800 text-xs text-amber-950 dark:text-amber-200 space-y-1"
                    >
                      <div className="font-bold">{ins.title}</div>
                      <p className="leading-6">{ins.description}</p>
                    </div>
                  ))}
                </section>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="surface-card p-6 space-y-4">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">تسلط در مباحث تمرین و آزمونک‌ها</h2>
                  {analytics.practiceByTopic.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">هنوز تمرینی حل نکرده‌اید.</p>
                  ) : (
                    <div className="space-y-4">
                      {analytics.practiceByTopic.map((item) => {
                        const pct = Math.round((item.correct / item.total) * 100);
                        return (
                          <div key={item.topic} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-800 dark:text-slate-200">{item.topic}</span>
                              <span className="math-ltr text-slate-600 dark:text-slate-400">
                                {item.correct}/{item.total} ({pct}%)
                              </span>
                            </div>
                            <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-blue-600 rounded-full transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                <section className="surface-card p-6 space-y-4">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">سوابق واقعی آزمون‌های کلاسی</h2>
                  {analytics.examHistory.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">هنوز در آزمون کلاسی شرکت نکرده‌اید.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-right">
                        <thead>
                          <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                            <th className="py-2 font-medium">عنوان آزمون</th>
                            <th className="py-2 font-medium">وضعیت</th>
                            <th className="py-2 font-medium">نمره</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {analytics.examHistory.map((ex) => (
                            <tr key={ex.submission_id}>
                              <td className="py-2.5 font-semibold text-slate-900 dark:text-white">{ex.exam_title}</td>
                              <td className="py-2.5 text-slate-600 dark:text-slate-400">
                                {ex.status === 'graded' ? 'تصحیح کامل' : 'در انتظار تشریحی'}
                              </td>
                              <td className="py-2.5 math-ltr font-bold role-text">
                                {ex.score} / {ex.total_points}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}
        </div>
      )}

      {section === 'ai' && (
        <StudentAITutor
          gradeLevel={user.grade_level}
          initialPrompt={aiDraftPrompt}
          initialTopic={aiDraftTopic}
          onClearInitial={() => {
            setAiDraftPrompt('');
            setAiDraftTopic('');
          }}
        />
      )}
    </AppShell>
  );
}
