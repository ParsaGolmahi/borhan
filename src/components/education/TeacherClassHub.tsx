import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  ClipboardList,
  Copy,
  FileDown,
  FileText,
  Megaphone,
  MessageSquare,
  Paperclip,
  Plus,
  Send,
  Trash2,
  Users,
  Video,
  X,
} from 'lucide-react';
import { apiRequest, downloadAuthenticatedFile, formatJalaliOrDate } from '../../lib/api';
import { MIDDLE_SCHOOL_GRADES } from '../../math/curriculumData';
import type {
  AnnouncementItem,
  AssignmentItem,
  AssignmentSubmission,
  ClassItem,
  ClassMember,
  ClassMessage,
  ClassVideo,
  ExamItem,
  SchoolItem,
} from '../../types';
import { EmptyState, PageHeader } from '../ui/Primitives';

type ClassTab = 'assignments' | 'videos' | 'messages' | 'exams';

export function TeacherClassHub({
  classes,
  schools,
  initialClassId,
  onDataChanged,
  onOpenExamPdf,
}: {
  classes: ClassItem[];
  schools: SchoolItem[];
  initialClassId?: string | null;
  onDataChanged: () => void;
  onOpenExamPdf: (examId: string) => void;
}) {
  const [selectedClassId, setSelectedClassId] = useState<string | null>(initialClassId || null);
  const [classTab, setClassTab] = useState<ClassTab>('assignments');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Clean collapsible drawers on list view
  const [showCreateClass, setShowCreateClass] = useState(false);
  const [showJoinSchool, setShowJoinSchool] = useState(false);

  // Create class form
  const [clsTitle, setClsTitle] = useState('');
  const [clsSubject, setClsSubject] = useState('ریاضی متوسطه اول');
  const [clsGrade, setClsGrade] = useState<string>('پایه هشتم');
  const [clsDesc, setClsDesc] = useState('');
  const [clsSchoolId, setClsSchoolId] = useState('');
  const [joinSchoolCode, setJoinSchoolCode] = useState('');

  // Inside class detail
  const [classDetail, setClassDetail] = useState<{
    class: ClassItem;
    members: ClassMember[];
    assignments: AssignmentItem[];
    announcements: AnnouncementItem[];
    messages: ClassMessage[];
    videos: ClassVideo[];
    classExams: ExamItem[];
  } | null>(null);

  // Collapsible forms inside class tabs
  const [showNewAssignment, setShowNewAssignment] = useState(false);
  const [showNewVideo, setShowNewVideo] = useState(false);
  const [showNewAnnouncement, setShowNewAnnouncement] = useState(false);

  const [asgTitle, setAsgTitle] = useState('');
  const [asgInstructions, setAsgInstructions] = useState('');
  const [asgDue, setAsgDue] = useState('');
  const [asgMaxPts, setAsgMaxPts] = useState(20);
  const [vidTitle, setVidTitle] = useState('');
  const [vidUrl, setVidUrl] = useState('');
  const [vidDesc, setVidDesc] = useState('');
  const [clsAnnTitle, setClsAnnTitle] = useState('');
  const [clsAnnBody, setClsAnnBody] = useState('');
  const [clsMsgBody, setClsMsgBody] = useState('');

  const [activeAssignSubs, setActiveAssignSubs] = useState<{
    assignment: AssignmentItem;
    submissions: AssignmentSubmission[];
  } | null>(null);
  const [assignGrades, setAssignGrades] = useState<Record<string, { grade: string; feedback: string }>>({});

  const loadClassDetail = async (classId: string) => {
    setSelectedClassId(classId);
    setActiveAssignSubs(null);
    setError('');
    try {
      const data = await apiRequest<{
        class: ClassItem;
        members: ClassMember[];
        assignments: AssignmentItem[];
        announcements: AnnouncementItem[];
        messages: ClassMessage[];
        videos: ClassVideo[];
        classExams: ExamItem[];
      }>(`/api/classes/${classId}`);
      setClassDetail(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در دریافت اطلاعات کلاس.');
    }
  };

  useEffect(() => {
    if (initialClassId) {
      loadClassDetail(initialClassId);
    }
  }, [initialClassId]);

  const copyCode = (id: string, code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      const res = await apiRequest<{ class: ClassItem }>('/api/classes', {
        method: 'POST',
        body: {
          title: clsTitle.trim(),
          subject: clsSubject.trim(),
          gradeLevel: clsGrade,
          description: clsDesc.trim(),
          schoolId: clsSchoolId || null,
        },
      });
      setClsTitle('');
      setClsDesc('');
      setShowCreateClass(false);
      setNotice(`کلاس «${res.class.title}» با کد دعوت ${res.class.invite_code} ساخته شد.`);
      onDataChanged();
      loadClassDetail(res.class.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ایجاد کلاس با خطا مواجه شد.');
    }
  };

  const handleJoinSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      const res = await apiRequest<{ school: { name: string } }>('/api/schools/join', {
        method: 'POST',
        body: { code: joinSchoolCode.trim() },
      });
      setJoinSchoolCode('');
      setShowJoinSchool(false);
      setNotice(`عضویت شما در مدرسه «${res.school.name}» ثبت شد.`);
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'اتصال به مدرسه ناموفق بود.');
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId) return;
    setError('');
    try {
      await apiRequest(`/api/classes/${selectedClassId}/assignments`, {
        method: 'POST',
        body: { title: asgTitle.trim(), instructions: asgInstructions.trim(), dueDate: asgDue.trim(), maxPoints: asgMaxPts },
      });
      setAsgTitle('');
      setAsgInstructions('');
      setAsgDue('');
      setShowNewAssignment(false);
      setNotice('تکلیف جدید ثبت شد.');
      loadClassDetail(selectedClassId);
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت تکلیف ناموفق بود.');
    }
  };

  const handleAddVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId) return;
    setError('');
    try {
      await apiRequest(`/api/classes/${selectedClassId}/videos`, {
        method: 'POST',
        body: { title: vidTitle.trim(), videoUrl: vidUrl.trim(), description: vidDesc.trim() },
      });
      setVidTitle('');
      setVidUrl('');
      setVidDesc('');
      setShowNewVideo(false);
      setNotice('ویدیو آموزشی به کلاس اضافه شد.');
      loadClassDetail(selectedClassId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت ویدیو ناموفق بود.');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId || !clsMsgBody.trim()) return;
    setError('');
    try {
      await apiRequest(`/api/classes/${selectedClassId}/messages`, {
        method: 'POST',
        body: { body: clsMsgBody.trim() },
      });
      setClsMsgBody('');
      loadClassDetail(selectedClassId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ارسال پیام ناموفق بود.');
    }
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId) return;
    setError('');
    try {
      await apiRequest(`/api/classes/${selectedClassId}/announcements`, {
        method: 'POST',
        body: { title: clsAnnTitle.trim(), body: clsAnnBody.trim() },
      });
      setClsAnnTitle('');
      setClsAnnBody('');
      setShowNewAnnouncement(false);
      setNotice('اطلاعیه کلاسی منتشر شد.');
      loadClassDetail(selectedClassId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'انتشار اطلاعیه ناموفق بود.');
    }
  };

  const openAssignmentSubs = async (assignmentId: string) => {
    try {
      const data = await apiRequest<{
        assignment: AssignmentItem;
        submissions: AssignmentSubmission[];
      }>(`/api/classes/assignments/${assignmentId}/submissions`);
      setActiveAssignSubs(data);
      const map: Record<string, { grade: string; feedback: string }> = {};
      for (const s of data.submissions) {
        map[s.id] = { grade: s.grade !== null ? String(s.grade) : '', feedback: s.feedback || '' };
      }
      setAssignGrades(map);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'دریافت پاسخ‌های تکلیف ناموفق بود.');
    }
  };

  const saveAssignGrade = async (submissionId: string) => {
    const entry = assignGrades[submissionId];
    if (!entry || entry.grade === '') return;
    try {
      await apiRequest(`/api/classes/assignment-submissions/${submissionId}/grade`, {
        method: 'PATCH',
        body: { grade: Number(entry.grade), feedback: entry.feedback },
      });
      setNotice('نمره تکلیف ثبت شد.');
      if (activeAssignSubs) openAssignmentSubs(activeAssignSubs.assignment.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت نمره تکلیف ناموفق بود.');
    }
  };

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

      {/* ==================== LEVEL 1: CLASSES LIST ==================== */}
      {!selectedClassId || !classDetail ? (
        <>
          <PageHeader
            title="کلاس‌های من"
            subtitle="کلاس بسازید، کد دعوت را به دانش‌آموزان بدهید و وارد فضای هر کلاس شوید."
            action={
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowJoinSchool((v) => !v);
                    setShowCreateClass(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-400 rounded-xl cursor-pointer"
                >
                  <Building2 className="w-4 h-4" />
                  <span>اتصال به مدرسه</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateClass((v) => !v);
                    setShowJoinSchool(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs sm:text-sm font-extrabold role-btn-primary rounded-xl cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>ساخت کلاس جدید</span>
                </button>
              </div>
            }
          />

          {/* Clean Toggle Form: Create Class */}
          {showCreateClass && (
            <form onSubmit={handleCreateClass} className="surface-card p-6 max-w-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">ایجاد کلاس جدید</h2>
                <button type="button" onClick={() => setShowCreateClass(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer" aria-label="بستن فرم">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="hub-cls-title" className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">عنوان کلاس *</label>
                  <input
                    id="hub-cls-title"
                    type="text"
                    required
                    value={clsTitle}
                    onChange={(e) => setClsTitle(e.target.value)}
                    placeholder="مثال: ریاضی نهم — کلاس ۹۰۱"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="hub-cls-grade" className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">پایه تحصیلی</label>
                  <select
                    id="hub-cls-grade"
                    value={clsGrade}
                    onChange={(e) => setClsGrade(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    {MIDDLE_SCHOOL_GRADES.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="hub-cls-sub" className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">موضوع درس</label>
                  <input
                    id="hub-cls-sub"
                    type="text"
                    value={clsSubject}
                    onChange={(e) => setClsSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                {schools.length > 0 && (
                  <div>
                    <label htmlFor="hub-cls-sch" className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">اتصال به مدرسه (اختیاری)</label>
                    <select
                      id="hub-cls-sch"
                      value={clsSchoolId}
                      onChange={(e) => setClsSchoolId(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="">کلاس مستقل</option>
                      {schools.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <button type="submit" className="px-6 py-2.5 text-sm font-extrabold role-btn-primary rounded-xl cursor-pointer">
                ساخت کلاس و تولید کد دعوت
              </button>
            </form>
          )}

          {/* Clean Toggle Form: Join School */}
          {showJoinSchool && (
            <form onSubmit={handleJoinSchool} className="surface-card p-5 max-w-md space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-extrabold text-slate-900 dark:text-white">اتصال به مدرسه با کد سازمانی</h2>
                <button type="button" onClick={() => setShowJoinSchool(false)} className="p-1 text-slate-400 cursor-pointer" aria-label="بستن">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  aria-label="کد سازمانی مدرسه"
                  value={joinSchoolCode}
                  onChange={(e) => setJoinSchoolCode(e.target.value)}
                  placeholder="SCH-XXXXXX"
                  className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 math-ltr uppercase"
                />
                <button type="submit" className="px-4 py-2 text-xs font-bold role-btn-primary rounded-xl cursor-pointer">
                  عضویت
                </button>
              </div>
              {schools.length > 0 && (
                <p className="text-xs text-slate-500">مدارس شما: {schools.map((s) => s.name).join(' · ')}</p>
              )}
            </form>
          )}

          {classes.length === 0 ? (
            <EmptyState
              icon={<Users className="w-6 h-6" />}
              title="هنوز کلاسی ایجاد نکرده‌اید"
              description="روی «ساخت کلاس جدید» بزنید تا کد دعوت اختصاصی برای دانش‌آموزانتان تولید شود."
              action={
                <button
                  type="button"
                  onClick={() => setShowCreateClass(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-extrabold role-btn-primary rounded-xl cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>ساخت اولین کلاس</span>
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {classes.map((cls) => (
                <div
                  key={cls.id}
                  className="surface-card p-5 flex flex-col justify-between gap-4 hover:border-emerald-400 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg role-soft-box">
                        {cls.grade_level}
                      </span>
                      <button
                        type="button"
                        aria-label={`حذف کلاس ${cls.title}`}
                        onClick={async () => {
                          try {
                            await apiRequest(`/api/classes/${cls.id}`, { method: 'DELETE' });
                            onDataChanged();
                          } catch (err) {
                            setError(err instanceof Error ? err.message : 'حذف کلاس ناموفق بود.');
                          }
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{cls.title}</h3>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>کد دعوت:</span>
                      <strong className="role-text math-ltr">{cls.invite_code}</strong>
                      <button
                        type="button"
                        aria-label={`کپی کد دعوت ${cls.title}`}
                        onClick={() => copyCode(cls.id, cls.invite_code)}
                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {copiedId === cls.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {cls.student_count || 0} دانش‌آموز · {cls.assignment_count || 0} تکلیف
                    </span>
                    <button
                      type="button"
                      onClick={() => loadClassDetail(cls.id)}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-extrabold role-btn-primary cursor-pointer"
                    >
                      <span>ورود به کلاس</span>
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        /* ==================== LEVEL 2: INSIDE SELECTED CLASS ==================== */
        <div className="space-y-5">
          <div className="role-banner p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedClassId(null);
                  setClassDetail(null);
                  setActiveAssignSubs(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-bold role-text hover:underline cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>بازگشت به همه کلاس‌ها</span>
              </button>
              <h2 className="text-xl font-black text-slate-950 dark:text-white">
                {classDetail.class.title}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {classDetail.class.grade_level} · {classDetail.members.length} دانش‌آموز عضو
              </p>
            </div>

            <div className="flex items-center gap-2.5 bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 rounded-2xl px-4 py-2.5 self-start sm:self-center">
              <div>
                <div className="text-[10px] text-slate-500">کد دعوت دانش‌آموزان</div>
                <div className="text-sm font-black role-text math-ltr">{classDetail.class.invite_code}</div>
              </div>
              <button
                type="button"
                aria-label="کپی کد دعوت کلاس"
                onClick={() => copyCode(classDetail.class.id, classDetail.class.invite_code)}
                className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 role-text cursor-pointer"
              >
                {copiedId === classDetail.class.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* 4 Spacious Class Tabs */}
          <div className="flex flex-wrap gap-1.5 p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs font-bold">
            {(
              [
                ['assignments', `تکالیف (${classDetail.assignments.length})`, FileText],
                ['videos', `ویدیوها (${classDetail.videos.length})`, Video],
                ['messages', `پیام‌ها و اطلاعیه‌ها (${classDetail.messages.length})`, MessageSquare],
                ['exams', `آزمون‌ها و اعضا (${classDetail.members.length})`, ClipboardList],
              ] as const
            ).map(([tId, lbl, Icon]) => (
              <button
                key={tId}
                type="button"
                onClick={() => setClassTab(tId)}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl transition-all cursor-pointer ${
                  classTab === tId
                    ? 'role-nav-active'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{lbl}</span>
              </button>
            ))}
          </div>

          {/* TAB 1: ASSIGNMENTS */}
          {classTab === 'assignments' && (
            <div className="surface-card p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">تکالیف کلاس</h3>
                <button
                  type="button"
                  onClick={() => setShowNewAssignment((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold role-btn-primary cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showNewAssignment ? 'بستن فرم' : 'تکلیف جدید'}</span>
                </button>
              </div>

              {showNewAssignment && (
                <form onSubmit={handleCreateAssignment} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={asgTitle}
                      onChange={(e) => setAsgTitle(e.target.value)}
                      placeholder="عنوان تکلیف (مثال: تمرین صفحه ۲۴)"
                      className="sm:col-span-2 px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={asgMaxPts}
                      onChange={(e) => setAsgMaxPts(Number(e.target.value) || 20)}
                      placeholder="نمره کل"
                      className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 math-ltr"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={asgInstructions}
                    onChange={(e) => setAsgInstructions(e.target.value)}
                    placeholder="توضیحات تکلیف برای دانش‌آموزان..."
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 resize-none"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      type="text"
                      value={asgDue}
                      onChange={(e) => setAsgDue(e.target.value)}
                      placeholder="مهلت ارسال (اختیاری)"
                      className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <button type="submit" className="px-5 py-2 text-xs font-extrabold role-btn-primary rounded-xl cursor-pointer">
                      ثبت تکلیف
                    </button>
                  </div>
                </form>
              )}

              {classDetail.assignments.length === 0 ? (
                <p className="text-xs text-slate-500">هنوز تکلیفی ثبت نشده است.</p>
              ) : (
                <div className="space-y-3">
                  {classDetail.assignments.map((asg) => (
                    <div key={asg.id} className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="text-sm font-bold text-slate-900 dark:text-white">{asg.title}</div>
                        <div className="text-xs text-slate-500">
                          حداکثر نمره: {asg.max_points} · مهلت: {asg.due_date || 'آزاد'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openAssignmentSubs(asg.id)}
                        className="px-4 py-2 rounded-xl text-xs font-bold role-soft-box cursor-pointer"
                      >
                        بررسی و نمره‌دهی پاسخ‌ها
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {activeAssignSubs && (
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
                      پاسخ‌های ارسالی برای «{activeAssignSubs.assignment.title}» ({activeAssignSubs.submissions.length})
                    </h4>
                    <button type="button" onClick={() => setActiveAssignSubs(null)} className="text-xs text-slate-500 cursor-pointer">بستن</button>
                  </div>
                  {activeAssignSubs.submissions.length === 0 ? (
                    <p className="text-xs text-slate-500">هنوز دانش‌آموزی پاسخ ارسال نکرده است.</p>
                  ) : (
                    activeAssignSubs.submissions.map((s) => (
                      <div key={s.id} className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5 text-xs">
                        <div className="font-bold text-slate-900 dark:text-white">{s.student_name}</div>
                        {s.content && <p className="text-slate-700 dark:text-slate-300">{s.content}</p>}
                        {s.attachment_name && (
                          <button
                            type="button"
                            onClick={() =>
                              downloadAuthenticatedFile(
                                `/api/classes/assignment-submissions/${s.id}/attachment`,
                                s.attachment_name || 'homework'
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg role-soft-box font-bold cursor-pointer"
                          >
                            <Paperclip className="w-3.5 h-3.5" />
                            <span>دانلود فایل: {s.attachment_name}</span>
                          </button>
                        )}
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <input
                            type="number"
                            placeholder="نمره"
                            value={assignGrades[s.id]?.grade || ''}
                            onChange={(e) =>
                              setAssignGrades((prev) => ({
                                ...prev,
                                [s.id]: { grade: e.target.value, feedback: prev[s.id]?.feedback || '' },
                              }))
                            }
                            className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 math-ltr"
                          />
                          <input
                            type="text"
                            placeholder="بازخورد کوتاه برای دانش‌آموز"
                            value={assignGrades[s.id]?.feedback || ''}
                            onChange={(e) =>
                              setAssignGrades((prev) => ({
                                ...prev,
                                [s.id]: { grade: prev[s.id]?.grade || '', feedback: e.target.value },
                              }))
                            }
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                          <button
                            type="button"
                            onClick={() => saveAssignGrade(s.id)}
                            className="px-4 py-1.5 rounded-lg font-bold role-btn-primary cursor-pointer"
                          >
                            ثبت نمره
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: VIDEOS */}
          {classTab === 'videos' && (
            <div className="surface-card p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">ویدیوهای آموزشی (آپارات و یوتیوب)</h3>
                <button
                  type="button"
                  onClick={() => setShowNewVideo((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold role-btn-primary cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showNewVideo ? 'بستن فرم' : 'افزودن ویدیو'}</span>
                </button>
              </div>

              {showNewVideo && (
                <form onSubmit={handleAddVideo} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={vidTitle}
                      onChange={(e) => setVidTitle(e.target.value)}
                      placeholder="عنوان ویدیو (مثال: تدریس قضیه فیثاغورس)"
                      className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <input
                      type="url"
                      required
                      value={vidUrl}
                      onChange={(e) => setVidUrl(e.target.value)}
                      placeholder="لینک آپارات یا یوتیوب (https://www.aparat.com/v/...)"
                      className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 math-ltr"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={vidDesc}
                      onChange={(e) => setVidDesc(e.target.value)}
                      placeholder="توضیح کوتاه (اختیاری)"
                      className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <button type="submit" className="px-5 py-2 text-xs font-extrabold role-btn-primary rounded-xl cursor-pointer">
                      ثبت ویدیو
                    </button>
                  </div>
                </form>
              )}

              {classDetail.videos.length === 0 ? (
                <p className="text-xs text-slate-500">هنوز ویدیویی در این کلاس ثبت نشده است.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {classDetail.videos.map((v) => (
                    <div key={v.id} className="rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-900">
                      <div className="aspect-video bg-slate-950">
                        <iframe src={v.embed_url} title={v.title} className="w-full h-full" allowFullScreen referrerPolicy="no-referrer" />
                      </div>
                      <div className="p-3.5 flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-bold role-text">{v.platform === 'aparat' ? 'آپارات' : 'یوتیوب'}</div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">{v.title}</div>
                        </div>
                        <button
                          type="button"
                          aria-label={`حذف ویدیو ${v.title}`}
                          onClick={async () => {
                            await apiRequest(`/api/classes/${selectedClassId}/videos/${v.id}`, { method: 'DELETE' });
                            loadClassDetail(selectedClassId);
                          }}
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: MESSAGES & ANNOUNCEMENTS */}
          {classTab === 'messages' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 surface-card p-5 space-y-4">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">گفت‌وگوی کلاسی</h3>
                <div className="space-y-2.5 max-h-80 overflow-y-auto pl-1">
                  {classDetail.messages.length === 0 ? (
                    <p className="text-xs text-slate-500">هنوز پیامی رد و بدل نشده است.</p>
                  ) : (
                    classDetail.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`p-3 rounded-2xl text-xs space-y-1 ${
                          m.author_role === 'teacher'
                            ? 'role-soft-box'
                            : 'bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <div className="flex justify-between text-[11px] opacity-80 font-bold">
                          <span>{m.author_name}</span>
                          <span>{formatJalaliOrDate(m.created_at)}</span>
                        </div>
                        <p className="text-slate-800 dark:text-slate-200 leading-6">{m.body}</p>
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={handleSendMessage} className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={clsMsgBody}
                    onChange={(e) => setClsMsgBody(e.target.value)}
                    placeholder="پیام خود را برای دانش‌آموزان بنویسید..."
                    className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold role-btn-primary rounded-xl cursor-pointer">
                    <Send className="w-3.5 h-3.5" />
                    <span>ارسال</span>
                  </button>
                </form>
              </div>

              <div className="lg:col-span-5 surface-card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Megaphone className="w-4 h-4 role-text" />
                    <span>اطلاعیه‌های کلاس</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowNewAnnouncement((v) => !v)}
                    className="text-xs font-bold role-text hover:underline cursor-pointer"
                  >
                    {showNewAnnouncement ? 'بستن' : '+ اطلاعیه جدید'}
                  </button>
                </div>

                {showNewAnnouncement && (
                  <form onSubmit={handlePostAnnouncement} className="space-y-2.5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <input
                      type="text"
                      required
                      value={clsAnnTitle}
                      onChange={(e) => setClsAnnTitle(e.target.value)}
                      placeholder="عنوان اطلاعیه"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <textarea
                      rows={2}
                      required
                      value={clsAnnBody}
                      onChange={(e) => setClsAnnBody(e.target.value)}
                      placeholder="متن اطلاعیه..."
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 resize-none"
                    />
                    <button type="submit" className="w-full py-2 text-xs font-extrabold role-btn-primary rounded-xl cursor-pointer">
                      انتشار اطلاعیه
                    </button>
                  </form>
                )}

                <div className="space-y-2.5">
                  {classDetail.announcements.length === 0 ? (
                    <p className="text-xs text-slate-500">اطلاعیه‌ای منتشر نشده است.</p>
                  ) : (
                    classDetail.announcements.map((a) => (
                      <div key={a.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1 text-xs">
                        <div className="font-bold text-slate-900 dark:text-white">{a.title}</div>
                        <p className="text-slate-600 dark:text-slate-300 leading-6">{a.body}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: CLASS EXAMS & MEMBERS */}
          {classTab === 'exams' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="surface-card p-5 space-y-3">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">آزمون‌های این کلاس</h3>
                {classDetail.classExams.length === 0 ? (
                  <p className="text-xs text-slate-500">هنوز آزمونی به این کلاس متصل نشده است.</p>
                ) : (
                  classDetail.classExams.map((ex) => (
                    <div key={ex.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">{ex.title}</div>
                        <div className="text-slate-500">{ex.question_count || 0} سؤال · {ex.is_published ? 'منتشرشده' : 'پیش‌نویس'}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenExamPdf(ex.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-bold cursor-pointer"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div className="surface-card p-5 space-y-3">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  دانش‌آموزان عضو ({classDetail.members.length})
                </h3>
                {classDetail.members.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    هنوز دانش‌آموزی عضو نشده است. کد <strong className="math-ltr role-text">{classDetail.class.invite_code}</strong> را به دانش‌آموزان بدهید.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {classDetail.members.map((m) => (
                      <div key={m.id} className="py-2.5 flex items-center justify-between">
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">{m.full_name}</div>
                          <div className="text-slate-500 math-ltr">{m.email}</div>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {m.grade_level || 'دانش‌آموز'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
