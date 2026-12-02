import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  CheckSquare,
  BookOpen,
  Compass,
  Sparkles,
  Plus,
  Wand2,
  Library,
  Loader2,
  Video,
} from 'lucide-react';
import { apiRequest, formatJalaliOrDate } from '../../lib/api';
import { MIDDLE_SCHOOL_GRADES } from '../../math/curriculumData';
import type {
  ClassItem,
  CustomLesson,
  ExamItem,
  ExamQuestion,
  ExamSubmissionRecord,
  SchoolItem,
  TeacherAnalytics,
  User,
} from '../../types';
import { AppShell, type NavItem, type QuickSearchItem } from '../AppShell';
import { EmptyState, MetricStrip, PageHeader } from '../ui/Primitives';
import { MathLabsSuite } from '../math/MathLabsSuite';
import { TeacherAICopilot } from '../ai/TeacherAICopilot';
import { SmartQuestionDesigner } from '../education/SmartQuestionDesigner';
import { QuestionBankModule } from '../education/QuestionBankModule';
import { ExamPdfSheet } from '../education/ExamPdfSheet';
import { TeacherExamStudio } from '../education/TeacherExamStudio';
import { TeacherClassHub } from '../education/TeacherClassHub';

export function TeacherPanel({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [section, setSection] = useState('dashboard');
  const [analytics, setAnalytics] = useState<TeacherAnalytics | null>(null);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [customLessons, setCustomLessons] = useState<CustomLesson[]>([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [jumpExamId, setJumpExamId] = useState<string | null>(null);
  const [jumpClassId, setJumpClassId] = useState<string | null>(null);

  // PDF Exam Export Modal
  const [pdfExamData, setPdfExamData] = useState<{
    exam: ExamItem;
    questions: ExamQuestion[];
  } | null>(null);

  // Grading Workbench
  const [gradingExamId, setGradingExamId] = useState<string>('');
  const [gradingData, setGradingData] = useState<{
    exam: ExamItem;
    questions: ExamQuestion[];
    submissions: ExamSubmissionRecord[];
  } | null>(null);
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [gradeInputs, setGradeInputs] = useState<Record<string, { points: string; feedback: string }>>({});
  const [overallFeedback, setOverallFeedback] = useState('');

  // Lesson Authoring
  const [lesTitle, setLesTitle] = useState('');
  const [lesTopic, setLesTopic] = useState('قضیه فیثاغورس');
  const [lesGrade, setLesGrade] = useState<string>('پایه هشتم');
  const [lesClassId, setLesClassId] = useState('');
  const [lesSummary, setLesSummary] = useState('');
  const [lesContent, setLesContent] = useState('');
  const [generatingLesson, setGeneratingLesson] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [anRes, clsRes, schRes, exRes, lesRes] = await Promise.all([
        apiRequest<TeacherAnalytics>('/api/education/teacher-analytics'),
        apiRequest<{ classes: ClassItem[] }>('/api/classes'),
        apiRequest<{ schools: SchoolItem[] }>('/api/schools'),
        apiRequest<{ exams: ExamItem[] }>('/api/exams'),
        apiRequest<{ lessons: CustomLesson[] }>('/api/education/custom-lessons'),
      ]);
      setAnalytics(anRes);
      setClasses(clsRes.classes);
      setSchools(schRes.schools);
      setExams(exRes.exams);
      setCustomLessons(lesRes.lessons);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در بارگذاری اطلاعات پنل دبیر.');
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openExamPdf = async (examId: string) => {
    setError('');
    try {
      const data = await apiRequest<{ exam: ExamItem; questions: ExamQuestion[] }>(
        `/api/exams/${examId}`
      );
      setPdfExamData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در آماده‌سازی خروجی PDF آزمون.');
    }
  };

  const selectSubmissionForGrading = (sub: ExamSubmissionRecord, questions: ExamQuestion[]) => {
    setSelectedSubId(sub.id);
    setOverallFeedback(sub.teacher_feedback || '');
    const map: Record<string, { points: string; feedback: string }> = {};
    for (const q of questions) {
      const ans = sub.answers?.find((a) => a.question_id === q.id);
      map[q.id] = {
        points: String(ans?.awarded_points ?? 0),
        feedback: ans?.feedback || '',
      };
    }
    setGradeInputs(map);
  };

  const loadGradingSubmissions = async (examId: string) => {
    setGradingExamId(examId);
    setSelectedSubId(null);
    if (!examId) {
      setGradingData(null);
      return;
    }
    try {
      const data = await apiRequest<{
        exam: ExamItem;
        questions: ExamQuestion[];
        submissions: ExamSubmissionRecord[];
      }>(`/api/exams/${examId}/submissions`);
      setGradingData(data);
      if (data.submissions.length > 0) {
        selectSubmissionForGrading(data.submissions[0], data.questions);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در بارگذاری برگه‌های آزمون.');
    }
  };

  const saveExamGrading = async () => {
    if (!selectedSubId || !gradingData) return;
    setError('');
    setNotice('');
    try {
      const questionGrades = gradingData.questions.map((q) => ({
        questionId: q.id,
        awardedPoints: Number(gradeInputs[q.id]?.points) || 0,
        feedback: gradeInputs[q.id]?.feedback || '',
      }));
      await apiRequest(`/api/exams/submissions/${selectedSubId}/grade`, {
        method: 'PATCH',
        body: { teacherFeedback: overallFeedback, questionGrades },
      });
      setNotice('نمره و بازخورد برگه دانش‌آموز با موفقیت ثبت شد.');
      await loadGradingSubmissions(gradingExamId);
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ثبت نمره برگه.');
    }
  };

  const handleCreateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiRequest('/api/education/custom-lessons', {
        method: 'POST',
        body: {
          title: lesTitle,
          topic: lesTopic,
          gradeLevel: lesGrade,
          classId: lesClassId || null,
          summary: lesSummary,
          content: lesContent,
        },
      });
      setLesTitle('');
      setLesSummary('');
      setLesContent('');
      setNotice('درسنامه آموزشی شما با موفقیت منتشر شد.');
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ذخیره درسنامه.');
    }
  };

  const handleGenerateAILesson = async () => {
    setError('');
    setNotice('');
    setGeneratingLesson(true);
    try {
      const data = await apiRequest<{
        lesson: { title: string; summary: string; content: string };
      }>('/api/ai/teacher/generate-lesson', {
        method: 'POST',
        body: {
          topic: lesTopic.trim() || 'قضیه فیثاغورس',
          gradeLevel: lesGrade,
          focusNotes: lesSummary.trim(),
        },
      });
      setLesTitle(data.lesson.title);
      setLesSummary(data.lesson.summary);
      setLesContent(data.lesson.content);
      setNotice('پیش‌نویس درسنامه با هوش مصنوعی تولید شد. می‌توانید متن را بررسی، ویرایش و منتشر کنید.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تولید خودکار درسنامه با هوش مصنوعی ناموفق بود.');
    } finally {
      setGeneratingLesson(false);
    }
  };

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'میز کار دبیر', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'classes', label: 'کلاس‌ها', icon: <Users className="w-4 h-4" /> },
    { id: 'exams', label: 'آزمون‌ها و PDF', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'smart-designer', label: 'طراحی سؤال هوشمند', icon: <Wand2 className="w-4 h-4" /> },
    { id: 'question-bank', label: 'بانک سؤال واحد', icon: <Library className="w-4 h-4" /> },
    { id: 'grading', label: 'تصحیح برگه‌ها', icon: <CheckSquare className="w-4 h-4" /> },
    { id: 'lessons', label: 'تولید درسنامه', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'labs', label: '۸۵ آزمایشگاه تعاملی', icon: <Compass className="w-4 h-4" /> },
    { id: 'ai', label: 'دستیار دبیر', icon: <Sparkles className="w-4 h-4" /> },
  ];

  const searchItems = useMemo<QuickSearchItem[]>(() => {
    const cItems = classes.map((c) => ({
      id: `cls-${c.id}`,
      label: c.title,
      category: 'کلاس',
      onSelect: () => {
        setJumpClassId(c.id);
        setSection('classes');
      },
    }));
    const eItems = exams.map((ex) => ({
      id: `ex-${ex.id}`,
      label: ex.title,
      category: 'آزمون',
      onSelect: () => {
        setJumpExamId(ex.id);
        setSection('exams');
      },
    }));
    return [...cItems, ...eItems];
  }, [classes, exams]);

  const gradingStats = useMemo(() => {
    if (!gradingData || gradingData.submissions.length === 0) return null;
    const scores = gradingData.submissions.map((s) => s.auto_score + s.manual_score);
    const maxPts = gradingData.submissions[0]?.total_points || 0;
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    const gradedCount = gradingData.submissions.filter((s) => s.status === 'graded').length;
    return {
      highest: Math.max(...scores),
      lowest: Math.min(...scores),
      avg,
      maxPts,
      gradedCount,
      pendingCount: gradingData.submissions.length - gradedCount,
    };
  }, [gradingData]);

  const activeSub = gradingData?.submissions.find((s) => s.id === selectedSubId) || null;

  return (
    <AppShell
      user={user}
      navItems={navItems}
      activeSection={section}
      onSelectSection={(id) => {
        setSection(id);
        setNotice('');
        setError('');
        if (id !== 'exams') setJumpExamId(null);
        if (id !== 'classes') setJumpClassId(null);
      }}
      onLogout={onLogout}
      searchItems={searchItems}
    >
      <div className="space-y-6">
        {notice && (
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 font-semibold">
            {notice}
          </div>
        )}
        {error && (
          <div className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-2xl text-xs sm:text-sm text-red-800 dark:text-red-200 font-semibold">
            {error}
          </div>
        )}

        {section === 'dashboard' && (
          <div className="space-y-6">
            {/* Vibrant Emerald Teacher Banner */}
            <section className="role-banner p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xs">
              <div className="space-y-3 max-w-xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-white/80 dark:bg-slate-900/70 text-xs font-bold role-text shadow-2xs">
                  <Wand2 className="w-4 h-4" />
                  <span>میز کار تخصصی دبیر ریاضی متوسطه اول</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-950 dark:text-white tracking-tight">
                  خوش آمدید، {user.full_name.trim().startsWith('استاد') ? user.full_name : `استاد ${user.full_name}`}
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-7">
                  از همین‌جا در ۳ قدم ساده آزمون آنلاین یا PDF بسازید، کلاس‌های خود را مدیریت کنید یا با هوش مصنوعی سؤال طرح کنید.
                </p>
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setJumpExamId(null);
                      setSection('exams');
                    }}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs sm:text-sm font-extrabold role-btn-primary rounded-xl cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>ساخت و مدیریت آزمون‌ها</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setJumpClassId(null);
                      setSection('classes');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-bold bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:border-emerald-400 rounded-xl cursor-pointer transition-colors"
                  >
                    <Users className="w-4 h-4" />
                    <span>ورود به کلاس‌ها</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSection('smart-designer')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-bold bg-white/75 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 rounded-xl cursor-pointer transition-colors"
                  >
                    <Wand2 className="w-4 h-4" />
                    <span>طراحی سؤال هوشمند</span>
                  </button>
                </div>
              </div>
            </section>

            <MetricStrip
              items={[
                { label: 'کلاس‌های فعال', value: analytics?.summary.class_count ?? 0, helper: 'هفتم تا نهم', icon: <Users className="w-4 h-4 role-text" /> },
                { label: 'دانش‌آموزان یکتا', value: analytics?.summary.unique_students ?? 0, helper: 'عضو در کلاس‌ها', icon: <Users className="w-4 h-4 role-text" /> },
                {
                  label: 'آزمون‌های طراحی‌شده',
                  value: analytics?.summary.exam_count ?? 0,
                  helper: `${analytics?.summary.published_exams ?? 0} منتشرشده`,
                  icon: <ClipboardList className="w-4 h-4 role-text" />,
                },
                {
                  label: 'در صف تصحیح',
                  value: analytics?.summary.pending_grading ?? 0,
                  helper: 'برگه تشریحی',
                  icon: <CheckSquare className="w-4 h-4 role-text" />,
                },
              ]}
            />

            {/* 3 Clear Action Shortcuts */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => setSection('exams')}
                className="surface-card p-5 text-right hover:border-emerald-500 hover:shadow-md transition-all space-y-2 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center role-text">
                  <ClipboardList className="w-5 h-5" />
                </div>
                <div className="text-sm font-extrabold text-slate-900 dark:text-white">ساخت آزمون در ۳ قدم + PDF</div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-6">
                  عنوان و پایه را بزنید، سؤالات را دستی یا از بانک سؤال و AI بچینید و آنلاین منتشر کنید یا PDF بگیرید.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setSection('classes')}
                className="surface-card p-5 text-right hover:border-emerald-500 hover:shadow-md transition-all space-y-2 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 flex items-center justify-center text-teal-600 dark:text-teal-400">
                  <Video className="w-5 h-5" />
                </div>
                <div className="text-sm font-extrabold text-slate-900 dark:text-white">فضای اختصاصی هر کلاس</div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-6">
                  مدیریت تکالیف با فایل پیوست، ویدیوهای آپارات/یوتیوب و گفت‌وگوی مستقیم با دانش‌آموزان.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setSection('question-bank')}
                className="surface-card p-5 text-right hover:border-emerald-500 hover:shadow-md transition-all space-y-2 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center text-blue-600 dark:text-blue-400">
                  <Library className="w-5 h-5" />
                </div>
                <div className="text-sm font-extrabold text-slate-900 dark:text-white">بانک سؤال واحد (عمومی و محرمانه)</div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-6">
                  همه سؤالات رسمی، دبیران و هوش مصنوعی در یک بانک واحد با امکان مخفی‌سازی سؤالات امتحانی از دانش‌آموزان.
                </p>
              </button>
            </div>

            <section className="surface-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">عملکرد واقعی آزمون‌های برگزارشده</h2>
                <button
                  type="button"
                  onClick={() => setSection('exams')}
                  className="text-xs font-bold role-text hover:underline cursor-pointer"
                >
                  مشاهده همه آزمون‌ها
                </button>
              </div>
              {!analytics || analytics.examPerformance.length === 0 ? (
                <EmptyState
                  icon={<ClipboardList className="w-5 h-5" />}
                  title="هنوز آزمونی طراحی نکرده‌اید"
                  description="با کلیک روی دکمه زیر وارد راهنمای ۳ مرحله‌ای ساخت آزمون شوید."
                  action={
                    <button
                      type="button"
                      onClick={() => setSection('exams')}
                      className="px-5 py-2.5 text-sm font-extrabold role-btn-primary rounded-xl cursor-pointer"
                    >
                      ساخت اولین آزمون
                    </button>
                  }
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-right">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                        <th className="py-2.5 font-medium">عنوان آزمون</th>
                        <th className="py-2.5 font-medium">کلاس</th>
                        <th className="py-2.5 font-medium">شرکت‌کنندگان</th>
                        <th className="py-2.5 font-medium">میانگین</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {analytics.examPerformance.map((ep) => (
                        <tr key={ep.exam_id}>
                          <td className="py-3 font-semibold text-slate-900 dark:text-white">{ep.title}</td>
                          <td className="py-3 text-slate-600 dark:text-slate-300">{ep.class_title || 'تمرینی عمومی'}</td>
                          <td className="py-3 math-ltr text-slate-800 dark:text-slate-200">{ep.submissions}</td>
                          <td className="py-3 math-ltr font-bold role-text">
                            {ep.avg_percentage !== null ? `${ep.avg_percentage.toFixed(1)}%` : 'بدون پاسخنامه'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}

        {section === 'classes' && (
          <TeacherClassHub
            classes={classes}
            schools={schools}
            initialClassId={jumpClassId}
            onDataChanged={loadAll}
            onOpenExamPdf={openExamPdf}
          />
        )}

        {section === 'exams' && (
          <TeacherExamStudio
            exams={exams}
            classes={classes}
            initialExamId={jumpExamId}
            onDataChanged={loadAll}
            onOpenExamPdf={openExamPdf}
            onOpenGrading={(examId) => {
              setSection('grading');
              loadGradingSubmissions(examId);
            }}
          />
        )}

        {section === 'smart-designer' && (
          <SmartQuestionDesigner
            exams={exams}
            classes={classes}
            onCreatedOrUpdated={loadAll}
            onOpenExamPdf={openExamPdf}
          />
        )}

        {section === 'question-bank' && (
          <QuestionBankModule
            role="teacher"
            currentUserId={user.id}
            exams={exams}
            onExamUpdated={loadAll}
          />
        )}

        {section === 'grading' && (
          <div className="space-y-6">
            <PageHeader
              title="میز کار تصحیح برگه‌های آزمون"
              subtitle="مشاهده آمار واقعی آزمون، تصحیح سؤالات تشریحی و ثبت بازخورد آموزشی برای هر دانش‌آموز."
            />

            <div className="surface-card p-4 flex flex-wrap items-center gap-3">
              <label htmlFor="grade-exam-select" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                انتخاب آزمون برای تصحیح:
              </label>
              <select
                id="grade-exam-select"
                value={gradingExamId}
                onChange={(e) => loadGradingSubmissions(e.target.value)}
                className="w-full sm:w-auto sm:min-w-[260px] text-sm border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 bg-white dark:bg-slate-900"
              >
                <option value="">یک آزمون انتخاب کنید...</option>
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.title} ({ex.submission_count || 0} پاسخنامه)
                  </option>
                ))}
              </select>
            </div>

            {gradingStats && (
              <MetricStrip
                items={[
                  { label: 'میانگین واقعی آزمون', value: `${gradingStats.avg.toFixed(1)} / ${gradingStats.maxPts}` },
                  { label: 'بیشترین نمره', value: gradingStats.highest.toFixed(1) },
                  { label: 'کمترین نمره', value: gradingStats.lowest.toFixed(1) },
                  {
                    label: 'وضعیت تصحیح برگه‌ها',
                    value: `${gradingStats.gradedCount} / ${gradingStats.gradedCount + gradingStats.pendingCount}`,
                    helper: `${gradingStats.pendingCount} در انتظار بررسی`,
                  },
                ]}
              />
            )}

            {!gradingData ? (
              <EmptyState
                icon={<CheckSquare className="w-5 h-5" />}
                title="آزمونی برای بررسی انتخاب نشده است"
                description="آزمون مورد نظر خود را از منوی بالا انتخاب کنید تا برگه‌های ارسالی دانش‌آموزان نمایش داده شود."
              />
            ) : gradingData.submissions.length === 0 ? (
              <EmptyState
                icon={<CheckSquare className="w-5 h-5" />}
                title="هنوز پاسخنامه‌ای برای این آزمون ثبت نشده است"
                description="پس از شرکت دانش‌آموزان در این آزمون، برگه‌های آن‌ها بلافاصله اینجا قرار می‌گیرد."
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-4 surface-card overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                  {gradingData.submissions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => selectSubmissionForGrading(s, gradingData.questions)}
                      className={`w-full text-right p-4 cursor-pointer transition-colors ${
                        selectedSubId === s.id ? 'role-soft-box' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span>{s.status === 'graded' ? 'تصحیح‌شده' : 'نیازمند بررسی'}</span>
                        <span className="math-ltr font-bold role-text">
                          {s.auto_score + s.manual_score} / {s.total_points}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white mt-1">{s.student_name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{formatJalaliOrDate(s.submitted_at)}</div>
                    </button>
                  ))}
                </div>

                {activeSub && (
                  <div className="lg:col-span-8 surface-card p-6 space-y-5">
                    <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">برگه دانش‌آموز: {activeSub.student_name}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 math-ltr text-right">{activeSub.student_email}</p>
                    </div>

                    <div className="space-y-4">
                      {gradingData.questions.map((q, idx) => {
                        const ans = activeSub.answers?.find((a) => a.question_id === q.id);
                        return (
                          <div key={q.id} className="p-4 border border-slate-200/80 dark:border-slate-700 rounded-2xl space-y-2.5 text-sm">
                            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                              <span>
                                سؤال {idx + 1} (
                                {q.question_type === 'mcq'
                                  ? 'چهارگزینه‌ای'
                                  : q.question_type === 'numeric'
                                  ? 'عددی'
                                  : 'تشریحی'}
                                )
                              </span>
                              <span className="math-ltr">حداکثر {q.points} نمره</span>
                            </div>
                            <p className="font-semibold text-slate-900 dark:text-white">{q.prompt}</p>
                            <div className="p-3 bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                              <strong>پاسخ دانش‌آموز: </strong>
                              {ans?.answer_text || 'پاسخی ثبت نشده'}
                            </div>
                            <div className="text-xs role-text">
                              <strong>کلید دبیر: </strong>
                              {q.correct_answer}
                            </div>
                            <div className="flex flex-wrap gap-2 items-center pt-1">
                              <label className="text-xs text-slate-600 dark:text-slate-400">
                                نمره:
                                <input
                                  type="number"
                                  step="0.25"
                                  min={0}
                                  max={q.points}
                                  value={gradeInputs[q.id]?.points ?? '0'}
                                  onChange={(e) =>
                                    setGradeInputs((prev) => ({
                                      ...prev,
                                      [q.id]: { ...prev[q.id], points: e.target.value },
                                    }))
                                  }
                                  className="mr-2 w-20 px-2 py-1 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg math-ltr"
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  setGradeInputs((prev) => ({
                                    ...prev,
                                    [q.id]: { ...prev[q.id], points: String(q.points) },
                                  }))
                                }
                                className="px-2.5 py-1 text-[11px] font-semibold role-soft-box rounded-lg cursor-pointer"
                              >
                                نمره کامل
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setGradeInputs((prev) => ({
                                    ...prev,
                                    [q.id]: { ...prev[q.id], points: '0' },
                                  }))
                                }
                                className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg cursor-pointer"
                              >
                                صفر
                              </button>
                              <input
                                aria-label={`بازخورد سؤال ${idx + 1}`}
                                type="text"
                                value={gradeInputs[q.id]?.feedback ?? ''}
                                onChange={(e) =>
                                  setGradeInputs((prev) => ({
                                    ...prev,
                                    [q.id]: { ...prev[q.id], feedback: e.target.value },
                                  }))
                                }
                                placeholder="توضیح اختصاصی این سؤال..."
                                className="flex-1 min-w-[160px] px-2.5 py-1 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <label htmlFor="overall-fb" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        بازخورد کلی دبیر برای دانش‌آموز
                      </label>
                      <textarea
                        id="overall-fb"
                        rows={2}
                        value={overallFeedback}
                        onChange={(e) => setOverallFeedback(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl resize-none"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={saveExamGrading}
                      className="px-6 py-2.5 text-sm font-extrabold role-btn-primary rounded-xl cursor-pointer"
                    >
                      ثبت نهایی تصحیح برگه
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {section === 'lessons' && (
          <div className="space-y-6">
            <PageHeader
              title="تولید و مدیریت درسنامه‌های دبیر"
              subtitle="تألیف جزوه و درسنامه‌های اختصاصی برای کلاس‌های هفتم، هشتم و نهم یا انتشار عمومی."
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form onSubmit={handleCreateLesson} className="lg:col-span-5 surface-card p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">تألیف درسنامه جدید</h2>
                  <button
                    type="button"
                    disabled={generatingLesson}
                    onClick={handleGenerateAILesson}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold role-soft-box rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    {generatingLesson ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>{generatingLesson ? 'در حال نگارش...' : 'تولید با هوش مصنوعی'}</span>
                  </button>
                </div>
                <input aria-label="عنوان درسنامه" type="text" required value={lesTitle} onChange={(e) => setLesTitle(e.target.value)} placeholder="عنوان درسنامه" className="w-full px-3.5 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl" />
                <div className="grid grid-cols-2 gap-2">
                  <input aria-label="مبحث درسنامه" type="text" value={lesTopic} onChange={(e) => setLesTopic(e.target.value)} placeholder="مبحث" className="px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl" />
                  <select aria-label="پایه درسنامه" value={lesGrade} onChange={(e) => setLesGrade(e.target.value)} className="px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900">
                    {MIDDLE_SCHOOL_GRADES.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <select aria-label="کلاس مقصد درسنامه" value={lesClassId} onChange={(e) => setLesClassId(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900">
                  <option value="">عمومی (برای همه دانش‌آموزان)</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>مخصوص کلاس: {c.title}</option>
                  ))}
                </select>
                <input aria-label="خلاصه درسنامه" type="text" value={lesSummary} onChange={(e) => setLesSummary(e.target.value)} placeholder="خلاصه یک‌خطی هدف آموزشی" className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl" />
                <textarea aria-label="متن کامل درسنامه" rows={7} required value={lesContent} onChange={(e) => setLesContent(e.target.value)} placeholder="متن کامل درسنامه، نکات و مثال‌ها..." className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl resize-y" />
                <button type="submit" className="w-full py-2.5 text-sm font-extrabold role-btn-primary rounded-xl cursor-pointer">
                  انتشار درسنامه
                </button>
              </form>

              <div className="lg:col-span-7 space-y-3">
                {customLessons.length === 0 ? (
                  <EmptyState
                    icon={<BookOpen className="w-5 h-5" />}
                    title="هنوز درسنامه‌ای منتشر نکرده‌اید"
                    description="درسنامه‌های خود را مستقیماً در فرم کناری بنویسید یا در دستیار دبیر طرح درس تولید کنید."
                  />
                ) : (
                  customLessons.map((les) => (
                    <article key={les.id} className="surface-card p-5 space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span>
                          {les.grade_level} · {les.topic} · {les.class_title || 'عمومی'} · {formatJalaliOrDate(les.created_at)}
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await apiRequest(`/api/education/custom-lessons/${les.id}`, { method: 'DELETE' });
                              loadAll();
                            } catch (err) {
                              setError(err instanceof Error ? err.message : 'حذف درسنامه ناموفق بود.');
                            }
                          }}
                          className="text-red-600 hover:underline cursor-pointer"
                        >
                          حذف
                        </button>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{les.title}</h3>
                      <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-6">{les.content}</p>
                    </article>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {section === 'ai' && (
          <TeacherAICopilot classes={classes} exams={exams} onDataUpdated={loadAll} />
        )}

        {section === 'labs' && <MathLabsSuite />}
      </div>

      {/* Printable A4 PDF Exam Sheet Modal */}
      {pdfExamData && (
        <ExamPdfSheet
          exam={pdfExamData.exam}
          questions={pdfExamData.questions}
          teacherName={user.full_name}
          onClose={() => setPdfExamData(null)}
        />
      )}
    </AppShell>
  );
}
