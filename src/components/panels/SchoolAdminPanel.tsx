import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Users,
  BookOpen,
  BarChart3,
  Megaphone,
  Plus,
  Trash2,
  Copy,
  Check,
  Pencil,
  Search,
  X,
} from 'lucide-react';
import { apiRequest, formatJalaliOrDate } from '../../lib/api';
import type { AnnouncementItem, ClassItem, SchoolItem, SchoolMember, User } from '../../types';
import { AppShell, type NavItem } from '../AppShell';
import { EmptyState, MetricStrip, PageHeader } from '../ui/Primitives';

interface EnrichedSchoolClass extends ClassItem {
  assignment_count?: number;
  submission_count?: number;
  avg_percentage?: number | null;
}

interface SchoolOverviewData {
  school: SchoolItem;
  members: SchoolMember[];
  classes: EnrichedSchoolClass[];
  announcements: AnnouncementItem[];
  reports: {
    total_exams: number;
    total_submissions: number;
    avg_exam_percentage: number | null;
    total_assignments: number;
  };
}

export function SchoolAdminPanel({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [section, setSection] = useState('overview');
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [activeSchoolId, setActiveSchoolId] = useState<string>('');
  const [overview, setOverview] = useState<SchoolOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Create School form (auto-collapsed once a school exists)
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [schoolName, setSchoolName] = useState('');
  const [city, setCity] = useState('');
  const [eduLevel, setEduLevel] = useState('متوسطه اول (هفتم، هشتم و نهم)');
  const [schoolDesc, setSchoolDesc] = useState('');

  // Edit active school profile
  const [editingSchool, setEditingSchool] = useState(false);
  const [editName, setEditName] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editEduLevel, setEditEduLevel] = useState('متوسطه اول (هفتم، هشتم و نهم)');
  const [editDesc, setEditDesc] = useState('');

  // Feedback banners
  const [formMsg, setFormMsg] = useState('');
  const [formErr, setFormErr] = useState('');

  // Add & filter Members
  const [memberEmail, setMemberEmail] = useState('');
  const [memberDept, setMemberDept] = useState('');
  const [memberRoleFilter, setMemberRoleFilter] = useState<'all' | 'teacher' | 'student'>('all');
  const [memberSearch, setMemberSearch] = useState('');

  // Announcement form
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annTarget, setAnnTarget] = useState('all');

  const loadSchools = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const res = await apiRequest<{ schools: SchoolItem[] }>('/api/schools');
      setSchools(res.schools);
      if (res.schools.length > 0) {
        setActiveSchoolId((prev) =>
          prev && res.schools.some((s) => s.id === prev) ? prev : res.schools[0].id
        );
      } else {
        setActiveSchoolId('');
        setOverview(null);
      }
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'خطا در دریافت فهرست مدارس.');
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, []);

  const loadOverview = useCallback(async (schoolId: string, clearBefore = false) => {
    if (!schoolId) return;
    if (clearBefore) setOverview(null);
    setOverviewLoading(true);
    try {
      const data = await apiRequest<SchoolOverviewData>(`/api/schools/${schoolId}/overview`);
      setOverview(data);
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'خطا در دریافت گزارش مدرسه.');
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSchools(true);
  }, [loadSchools]);

  useEffect(() => {
    if (activeSchoolId) {
      setEditingSchool(false);
      loadOverview(activeSchoolId, true);
    }
  }, [activeSchoolId, loadOverview]);

  const startEditSchool = () => {
    if (!overview) return;
    setEditName(overview.school.name || '');
    setEditCity(overview.school.city || '');
    setEditEduLevel(overview.school.education_level || 'متوسطه اول (هفتم، هشتم و نهم)');
    setEditDesc(overview.school.description || '');
    setEditingSchool(true);
    setFormErr('');
    setFormMsg('');
  };

  const handleUpdateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSchoolId) return;
    setFormErr('');
    setFormMsg('');
    try {
      await apiRequest(`/api/schools/${activeSchoolId}`, {
        method: 'PATCH',
        body: {
          name: editName,
          city: editCity,
          educationLevel: editEduLevel,
          description: editDesc,
        },
      });
      setEditingSchool(false);
      setFormMsg('مشخصات واحد آموزشی با موفقیت بروزرسانی شد.');
      await Promise.all([loadSchools(false), loadOverview(activeSchoolId, false)]);
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'خطا در ویرایش مشخصات مدرسه.');
    }
  };

  const handleCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr('');
    setFormMsg('');
    try {
      const res = await apiRequest<{ school: SchoolItem }>('/api/schools', {
        method: 'POST',
        body: { name: schoolName, city, educationLevel: eduLevel, description: schoolDesc },
      });
      setSchoolName('');
      setCity('');
      setSchoolDesc('');
      setShowCreateForm(false);
      setFormMsg(`مدرسه «${res.school.name}» با کد سازمانی ${res.school.code} ثبت شد.`);
      await loadSchools(false);
      setActiveSchoolId(res.school.id);
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'خطا در ثبت مدرسه.');
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSchoolId) return;
    setFormErr('');
    setFormMsg('');
    try {
      const res = await apiRequest<{ memberName: string }>(
        `/api/schools/${activeSchoolId}/members`,
        {
          method: 'POST',
          body: { email: memberEmail, department: memberDept },
        }
      );
      setMemberEmail('');
      setMemberDept('');
      setFormMsg(`کاربر «${res.memberName}» به اعضای مدرسه اضافه شد.`);
      await Promise.all([loadOverview(activeSchoolId, false), loadSchools(false)]);
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'خطا در افزودن عضو.');
    }
  };

  const handleRemoveMember = async (member: SchoolMember) => {
    if (!activeSchoolId) return;
    setFormErr('');
    setFormMsg('');
    try {
      await apiRequest(`/api/schools/${activeSchoolId}/members/${member.id}`, {
        method: 'DELETE',
      });
      setFormMsg(`عضویت «${member.full_name}» از این مدرسه لغو شد.`);
      await Promise.all([loadOverview(activeSchoolId, false), loadSchools(false)]);
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'خطا در حذف عضو از مدرسه.');
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSchoolId) return;
    setFormErr('');
    setFormMsg('');
    try {
      await apiRequest(`/api/schools/${activeSchoolId}/announcements`, {
        method: 'POST',
        body: { title: annTitle, body: annBody, targetRole: annTarget },
      });
      setAnnTitle('');
      setAnnBody('');
      setFormMsg('اطلاعیه مدرسه با موفقیت منتشر شد.');
      loadOverview(activeSchoolId, false);
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'خطا در انتشار اطلاعیه.');
    }
  };

  const handleDeleteAnnouncement = async (announcementId: string) => {
    if (!activeSchoolId) return;
    setFormErr('');
    setFormMsg('');
    try {
      await apiRequest(`/api/schools/${activeSchoolId}/announcements/${announcementId}`, {
        method: 'DELETE',
      });
      setFormMsg('اطلاعیه انتخاب‌شده حذف شد.');
      loadOverview(activeSchoolId, false);
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'خطا در حذف اطلاعیه.');
    }
  };

  const copyCode = (code: string) => {
    const finish = () => {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(code)
        .then(finish)
        .catch(() => {
          setFormMsg(`کد سازمانی مدرسه: ${code}`);
        });
    } else {
      setFormMsg(`کد سازمانی مدرسه: ${code}`);
    }
  };

  // School Administrators strictly do NOT have access to the Question Bank
  const navItems: NavItem[] = [
    { id: 'overview', label: 'نمای کلی و ثبت مدرسه', icon: <Building2 className="w-4 h-4" /> },
    { id: 'members', label: 'دبیران و دانش‌آموزان', icon: <Users className="w-4 h-4" /> },
    { id: 'classes', label: 'ساختار کلاس‌ها', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'reports', label: 'گزارش‌های مدیریتی', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'announcements', label: 'اطلاعیه‌ها و ارتباطات', icon: <Megaphone className="w-4 h-4" /> },
  ];

  const teachers = overview?.members.filter((m) => m.member_role === 'teacher') || [];
  const students = overview?.members.filter((m) => m.member_role === 'student') || [];

  const filteredMembers = useMemo(() => {
    const list = overview?.members || [];
    const q = memberSearch.trim().toLowerCase();
    return list.filter((m) => {
      if (memberRoleFilter !== 'all' && m.member_role !== memberRoleFilter) return false;
      if (q) {
        const hay = `${m.full_name} ${m.email} ${m.department || ''} ${m.grade_level || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [overview, memberRoleFilter, memberSearch]);

  const shouldShowCreateForm = schools.length === 0 || showCreateForm;

  return (
    <AppShell
      user={user}
      navItems={navItems}
      activeSection={section}
      onSelectSection={(id) => {
        setSection(id);
        setFormErr('');
        setFormMsg('');
      }}
      onLogout={onLogout}
    >
      <div className="space-y-6">
        {schools.length > 1 && (
          <div className="surface-card flex flex-wrap items-center gap-3 px-4 py-3">
            <label
              htmlFor="active-school-select"
              className="text-xs font-bold text-slate-600 dark:text-slate-400"
            >
              واحد آموزشی فعال:
            </label>
            <select
              id="active-school-select"
              value={activeSchoolId}
              onChange={(e) => setActiveSchoolId(e.target.value)}
              className="w-full sm:w-auto max-w-full text-sm border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-white dark:bg-slate-900"
            >
              {schools.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.name} ({sc.code})
                </option>
              ))}
            </select>
          </div>
        )}

        {formMsg && (
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 font-semibold">
            {formMsg}
          </div>
        )}
        {formErr && (
          <div className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-2xl text-xs sm:text-sm text-red-800 dark:text-red-200 font-semibold">
            {formErr}
          </div>
        )}

        {section === 'overview' && (
          <div className="space-y-6">
            <PageHeader
              title="مدیریت مدرسه متوسطه اول"
              subtitle="ثبت و ویرایش واحد آموزشی، دریافت کد سازمانی عضویت و نظارت بر عملکرد کلاس‌ها و آزمون‌ها."
              action={
                schools.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setShowCreateForm((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold role-btn-primary rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    {showCreateForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    <span>{showCreateForm ? 'بستن فرم ثبت' : 'ثبت واحد آموزشی جدید'}</span>
                  </button>
                ) : undefined
              }
            />

            {overview && (
              <>
                <MetricStrip
                  items={[
                    {
                      label: 'کادر دبیران عضو',
                      value: teachers.length,
                      helper: 'ثبت‌شده در مدرسه',
                      icon: <Users className="w-4 h-4 role-text" />,
                    },
                    {
                      label: 'دانش‌آموزان مدرسه',
                      value: students.length,
                      helper: 'اعضای فعال',
                      icon: <Users className="w-4 h-4 role-text" />,
                    },
                    {
                      label: 'کلاس‌های ریاضی مدرسه',
                      value: overview.classes.length,
                      helper: 'متصل به مدرسه',
                      icon: <BookOpen className="w-4 h-4 role-text" />,
                    },
                    {
                      label: 'میانگین نمرات آزمون‌ها',
                      value:
                        overview.reports.avg_exam_percentage !== null
                          ? `${overview.reports.avg_exam_percentage.toFixed(1)}%`
                          : '—',
                      helper: `${overview.reports.total_submissions} پاسخنامه`,
                      icon: <BarChart3 className="w-4 h-4 role-text" />,
                    },
                  ]}
                />

                <section className="role-banner p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold role-text">
                      {overview.school.education_level || 'متوسطه اول'} ·{' '}
                      {overview.school.city || 'شهر ثبت‌نشده'}
                    </div>
                    <h2 className="text-lg font-black text-slate-950 dark:text-white">
                      {overview.school.name}
                    </h2>
                    {overview.school.description && (
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                        {overview.school.description}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={startEditSchool}
                      className="inline-flex items-center gap-1.5 text-xs font-bold role-text hover:underline pt-1 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>ویرایش مشخصات مدرسه</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-3 role-soft-box rounded-2xl px-4 py-3 shrink-0 self-start sm:self-center">
                    <div>
                      <span className="text-xs opacity-75 block">کد سازمانی عضویت</span>
                      <span className="text-base font-extrabold math-ltr">
                        {overview.school.code}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyCode(overview.school.code)}
                      className="p-2 rounded-xl hover:bg-white/60 dark:hover:bg-slate-800 cursor-pointer"
                      aria-label="کپی کد سازمانی مدرسه"
                    >
                      {copiedCode ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </section>

                {/* Inline Edit School Profile Form */}
                {editingSchool && (
                  <form onSubmit={handleUpdateSchool} className="surface-card p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                        ویرایش مشخصات «{overview.school.name}»
                      </h3>
                      <button
                        type="button"
                        onClick={() => setEditingSchool(false)}
                        className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                      >
                        انصراف
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label
                          htmlFor="edit-sch-name"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          نام مدرسه
                        </label>
                        <input
                          id="edit-sch-name"
                          type="text"
                          required
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full px-3.5 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
                        />
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor="edit-sch-city"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          شهر
                        </label>
                        <input
                          id="edit-sch-city"
                          type="text"
                          value={editCity}
                          onChange={(e) => setEditCity(e.target.value)}
                          className="w-full px-3.5 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label
                          htmlFor="edit-sch-level"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          مقطع تحصیلی
                        </label>
                        <select
                          id="edit-sch-level"
                          value={editEduLevel}
                          onChange={(e) => setEditEduLevel(e.target.value)}
                          className="w-full px-3.5 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900"
                        >
                          <option value="متوسطه اول (هفتم، هشتم و نهم)">
                            متوسطه اول (هفتم، هشتم و نهم)
                          </option>
                          <option value="مدرسه نمونه دولتی دوره اول">
                            مدرسه نمونه دولتی دوره اول
                          </option>
                          <option value="مدرسه استعدادهای درخشان دوره اول">
                            مدرسه استعدادهای درخشان دوره اول
                          </option>
                          <option value="آموزشگاه تخصصی ریاضی متوسطه اول">
                            آموزشگاه تخصصی ریاضی متوسطه اول
                          </option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor="edit-sch-desc"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          توضیحات کوتاه
                        </label>
                        <input
                          id="edit-sch-desc"
                          type="text"
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          className="w-full px-3.5 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-2 text-xs sm:text-sm font-bold role-btn-primary rounded-xl cursor-pointer"
                    >
                      ذخیره تغییرات مدرسه
                    </button>
                  </form>
                )}
              </>
            )}

            {shouldShowCreateForm && (
              <section className="surface-card p-6 max-w-2xl space-y-4">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {schools.length === 0
                    ? 'ثبت مدرسه متوسطه اول شما در سامانه'
                    : 'ثبت واحد آموزشی جدید'}
                </h2>
                <form onSubmit={handleCreateSchool} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label
                        htmlFor="sch-name"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        نام مدرسه
                      </label>
                      <input
                        id="sch-name"
                        type="text"
                        required
                        value={schoolName}
                        onChange={(e) => setSchoolName(e.target.value)}
                        placeholder="مثال: دبیرستان دوره اول علامه حلی"
                        className="w-full px-3.5 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-900 rounded-xl"
                      />
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="sch-city"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        شهر
                      </label>
                      <input
                        id="sch-city"
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="مثال: تهران"
                        className="w-full px-3.5 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-900 rounded-xl"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label
                        htmlFor="sch-level"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        مقطع تحصیلی
                      </label>
                      <select
                        id="sch-level"
                        value={eduLevel}
                        onChange={(e) => setEduLevel(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900"
                      >
                        <option value="متوسطه اول (هفتم، هشتم و نهم)">
                          متوسطه اول (هفتم، هشتم و نهم)
                        </option>
                        <option value="مدرسه نمونه دولتی دوره اول">
                          مدرسه نمونه دولتی دوره اول
                        </option>
                        <option value="مدرسه استعدادهای درخشان دوره اول">
                          مدرسه استعدادهای درخشان دوره اول
                        </option>
                        <option value="آموزشگاه تخصصی ریاضی متوسطه اول">
                          آموزشگاه تخصصی ریاضی متوسطه اول
                        </option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="sch-desc"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        توضیحات کوتاه
                      </label>
                      <input
                        id="sch-desc"
                        type="text"
                        value={schoolDesc}
                        onChange={(e) => setSchoolDesc(e.target.value)}
                        placeholder="شرح مختصر دپارتمان ریاضی"
                        className="w-full px-3.5 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-900 rounded-xl"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold role-btn-primary rounded-xl cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>ثبت مدرسه و تولید کد سازمانی</span>
                  </button>
                </form>
              </section>
            )}
          </div>
        )}

        {section === 'members' && (
          <div className="space-y-6">
            <PageHeader
              title="مدیریت دبیران و دانش‌آموزان مدرسه"
              subtitle="افزودن اعضای ثبت‌نام‌شده با ایمیل، فیلتر بر اساس نقش و مدیریت اعضای فعال مدرسه."
            />
            {!overview ? (
              <EmptyState
                icon={<Building2 className="w-5 h-5" />}
                title="ابتدا مدرسه خود را ثبت کنید"
                description="برای مدیریت دبیران و دانش‌آموزان، ابتدا در بخش نمای کلی مشخصات مدرسه را ایجاد کنید."
                action={
                  <button
                    type="button"
                    onClick={() => setSection('overview')}
                    className="px-5 py-2.5 text-sm font-semibold role-btn-primary rounded-xl cursor-pointer"
                  >
                    ثبت مدرسه
                  </button>
                }
              />
            ) : (
              <>
                <form
                  onSubmit={handleAddMember}
                  className="surface-card p-5 flex flex-col sm:flex-row gap-3 items-end"
                >
                  <div className="flex-1 w-full space-y-1">
                    <label
                      htmlFor="mem-email"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      ایمیل دبیر یا دانش‌آموز ثبت‌نام‌شده
                    </label>
                    <input
                      id="mem-email"
                      type="email"
                      required
                      value={memberEmail}
                      onChange={(e) => setMemberEmail(e.target.value)}
                      placeholder="teacher@example.com"
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl math-ltr"
                    />
                  </div>
                  <div className="w-full sm:w-52 space-y-1">
                    <label
                      htmlFor="mem-dept"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      گروه / پایه (اختیاری)
                    </label>
                    <input
                      id="mem-dept"
                      type="text"
                      value={memberDept}
                      onChange={(e) => setMemberDept(e.target.value)}
                      placeholder="مثال: گروه ریاضی هشتم"
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2 text-sm font-semibold role-btn-primary rounded-xl whitespace-nowrap cursor-pointer"
                  >
                    افزودن به مدرسه
                  </button>
                </form>

                {overview.members.length === 0 ? (
                  <EmptyState
                    icon={<Users className="w-5 h-5" />}
                    title="هنوز عضوی در این مدرسه ثبت نشده است"
                    description={`کد سازمانی ${overview.school.code} را در اختیار دبیران و دانش‌آموزان بگذارید یا ایمیل آن‌ها را در فرم بالا ثبت کنید.`}
                  />
                ) : (
                  <div className="space-y-3">
                    <div className="surface-card p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs">
                        {(
                          [
                            ['all', `همه (${overview.members.length})`],
                            ['teacher', `دبیران (${teachers.length})`],
                            ['student', `دانش‌آموزان (${students.length})`],
                          ] as const
                        ).map(([roleKey, lbl]) => (
                          <button
                            key={roleKey}
                            type="button"
                            onClick={() => setMemberRoleFilter(roleKey)}
                            className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                              memberRoleFilter === roleKey
                                ? 'bg-white dark:bg-slate-900 role-text shadow-xs'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>

                      <div className="relative w-full sm:flex-1 sm:min-w-[200px] sm:max-w-xs">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="search"
                          aria-label="جستجوی نام یا ایمیل عضو"
                          value={memberSearch}
                          onChange={(e) => setMemberSearch(e.target.value)}
                          placeholder="جستجوی نام یا ایمیل..."
                          className="w-full pr-8 pl-3 py-1.5 text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 rounded-xl"
                        />
                      </div>
                    </div>

                    <div className="surface-card overflow-x-auto">
                      <table className="w-full text-sm text-right">
                        <thead>
                          <tr className="border-b border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-800/50">
                            <th className="py-3 px-4 font-medium">نام کامل</th>
                            <th className="py-3 px-4 font-medium">نقش</th>
                            <th className="py-3 px-4 font-medium">ایمیل</th>
                            <th className="py-3 px-4 font-medium">دپارتمان / پایه</th>
                            <th className="py-3 px-4 font-medium">تاریخ عضویت</th>
                            <th className="py-3 px-4 font-medium">اقدام</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {filteredMembers.map((m) => (
                            <tr
                              key={m.id}
                              className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                            >
                              <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                                {m.full_name}
                              </td>
                              <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                                {m.member_role === 'teacher' ? 'دبیر' : 'دانش‌آموز'}
                              </td>
                              <td className="py-3 px-4 text-slate-600 dark:text-slate-400 math-ltr text-right">
                                {m.email}
                              </td>
                              <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                                {m.department || m.grade_level || '—'}
                              </td>
                              <td className="py-3 px-4 text-slate-500 dark:text-slate-400 text-xs">
                                {formatJalaliOrDate(m.joined_at)}
                              </td>
                              <td className="py-3 px-4">
                                <button
                                  type="button"
                                  aria-label={`حذف ${m.full_name} از مدرسه`}
                                  onClick={() => handleRemoveMember(m)}
                                  className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {section === 'classes' && (
          <div className="space-y-6">
            <PageHeader
              title="ساختار کلاس‌های مدرسه"
              subtitle="فهرست کلاس‌های هفتم، هشتم و نهم که دبیران عضو مدرسه ایجاد کرده‌اند."
            />
            {!overview || overview.classes.length === 0 ? (
              <EmptyState
                icon={<BookOpen className="w-5 h-5" />}
                title="هنوز کلاسی به این مدرسه متصل نشده است"
                description="هنگامی که دبیران عضو مدرسه کلاس جدیدی ایجاد کرده و مدرسه شما را انتخاب کنند، کلاس‌ها اینجا نمایش داده می‌شوند."
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {overview.classes.map((cls) => (
                  <div key={cls.id} className="surface-card p-5 space-y-3">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {cls.grade_level || 'متوسطه اول'} · {cls.subject}
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {cls.title}
                    </h3>
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      دبیر: {cls.teacher_name}
                    </div>
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                      <span className="tabular-nums">{cls.student_count || 0} دانش‌آموز</span>
                      <span className="tabular-nums">{cls.exam_count || 0} آزمون</span>
                      <span className="tabular-nums">{cls.assignment_count || 0} تکلیف</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {section === 'reports' && (
          <div className="space-y-6">
            <PageHeader
              title="گزارش‌های مدیریتی و نظارت آموزشی"
              subtitle="آمار واقعی استخراج‌شده از کلاس‌ها، آزمون‌ها و تکالیف ثبت‌شده در مدرسه شما به تفکیک هر کلاس."
            />
            {!overview ? (
              <EmptyState
                icon={<BarChart3 className="w-5 h-5" />}
                title="داده‌ای برای گزارش‌گیری وجود ندارد"
                description="پس از ثبت مدرسه و فعالیت کلاس‌ها و آزمون‌ها، شاخص‌های واقعی آموزشی در این بخش تجمیع می‌شوند."
              />
            ) : (
              <div className="space-y-6">
                <MetricStrip
                  items={[
                    { label: 'کل آزمون‌های برگزارشده', value: overview.reports.total_exams },
                    { label: 'پاسخنامه‌های ثبت‌شده', value: overview.reports.total_submissions },
                    { label: 'تکالیف تعریف‌شده', value: overview.reports.total_assignments },
                    {
                      label: 'میانگین عملکرد مدرسه',
                      value:
                        overview.reports.avg_exam_percentage !== null
                          ? `${overview.reports.avg_exam_percentage.toFixed(1)}%`
                          : 'بدون نمره',
                    },
                  ]}
                />

                {overview.classes.length > 0 ? (
                  <section className="surface-card overflow-hidden">
                    <div className="p-5 border-b border-slate-100 dark:border-slate-800">
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                        گزارش تفکیکی عملکرد کلاس‌های مدرسه
                      </h3>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-right">
                        <thead>
                          <tr className="border-b border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-800/50">
                            <th className="py-3 px-4 font-medium">نام کلاس</th>
                            <th className="py-3 px-4 font-medium">دبیر</th>
                            <th className="py-3 px-4 font-medium">دانش‌آموز</th>
                            <th className="py-3 px-4 font-medium">آزمون‌ها</th>
                            <th className="py-3 px-4 font-medium">تکالیف</th>
                            <th className="py-3 px-4 font-medium">پاسخنامه‌ها</th>
                            <th className="py-3 px-4 font-medium">میانگین نمرات</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {overview.classes.map((cls) => (
                            <tr
                              key={cls.id}
                              className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                            >
                              <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                                {cls.title}
                              </td>
                              <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                                {cls.teacher_name}
                              </td>
                              <td className="py-3 px-4 math-ltr text-slate-700 dark:text-slate-200">
                                {cls.student_count || 0}
                              </td>
                              <td className="py-3 px-4 math-ltr text-slate-700 dark:text-slate-200">
                                {cls.exam_count || 0}
                              </td>
                              <td className="py-3 px-4 math-ltr text-slate-700 dark:text-slate-200">
                                {cls.assignment_count || 0}
                              </td>
                              <td className="py-3 px-4 math-ltr text-slate-700 dark:text-slate-200">
                                {cls.submission_count || 0}
                              </td>
                              <td className="py-3 px-4 math-ltr font-bold role-text">
                                {typeof cls.avg_percentage === 'number'
                                  ? `${cls.avg_percentage.toFixed(1)}%`
                                  : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                ) : (
                  <EmptyState
                    icon={<BarChart3 className="w-5 h-5" />}
                    title="هنوز کلاسی در این مدرسه ثبت نشده است"
                    description="به‌محض ایجاد کلاس و برگزاری آزمون توسط دبیران عضو مدرسه، جدول تحلیلی عملکرد اینجا ظاهر می‌شود."
                  />
                )}
              </div>
            )}
          </div>
        )}

        {section === 'announcements' && (
          <div className="space-y-6">
            <PageHeader
              title="اطلاعیه‌ها و ارتباطات مدرسه"
              subtitle="ارسال پیام‌های رسمی به همه اعضای مدرسه، فقط دبیران یا فقط دانش‌آموزان."
            />
            {!overview ? (
              <EmptyState
                icon={<Megaphone className="w-5 h-5" />}
                title="ابتدا مدرسه را ثبت کنید"
                description="پس از ایجاد مدرسه می‌توانید اطلاعیه‌های رسمی برای دبیران و دانش‌آموزان منتشر کنید."
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={handleCreateAnnouncement}
                  className="lg:col-span-5 surface-card p-5 space-y-4"
                >
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    انتشار اطلاعیه جدید
                  </h2>
                  <div className="space-y-1">
                    <label
                      htmlFor="ann-title"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      عنوان اطلاعیه
                    </label>
                    <input
                      id="ann-title"
                      type="text"
                      required
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="ann-target"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      مخاطبان
                    </label>
                    <select
                      id="ann-target"
                      value={annTarget}
                      onChange={(e) => setAnnTarget(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900"
                    >
                      <option value="all">همه اعضای مدرسه</option>
                      <option value="teacher">فقط دبیران</option>
                      <option value="student">فقط دانش‌آموزان</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="ann-body"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      متن اطلاعیه
                    </label>
                    <textarea
                      id="ann-body"
                      rows={4}
                      required
                      value={annBody}
                      onChange={(e) => setAnnBody(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl resize-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 text-sm font-semibold role-btn-primary rounded-xl cursor-pointer"
                  >
                    انتشار اطلاعیه
                  </button>
                </form>

                <div className="lg:col-span-7 space-y-3">
                  {overview.announcements.length === 0 ? (
                    <EmptyState
                      icon={<Megaphone className="w-5 h-5" />}
                      title="هنوز اطلاعیه‌ای منتشر نشده است"
                      description="اولین اطلاعیه مدرسه را از فرم کناری منتشر کنید."
                    />
                  ) : (
                    overview.announcements.map((a) => (
                      <article key={a.id} className="surface-card p-5 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span>
                            مخاطب:{' '}
                            {a.target_role === 'all'
                              ? 'همه اعضا'
                              : a.target_role === 'teacher'
                              ? 'دبیران'
                              : 'دانش‌آموزان'}
                          </span>
                          <div className="flex items-center gap-2">
                            <span>{formatJalaliOrDate(a.created_at)}</span>
                            <button
                              type="button"
                              aria-label={`حذف اطلاعیه ${a.title}`}
                              onClick={() => handleDeleteAnnouncement(a.id)}
                              className="p-1 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {a.title}
                        </h3>
                        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                          {a.body}
                        </p>
                      </article>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {(loading || overviewLoading) && !overview && (
          <div className="text-xs text-slate-500 dark:text-slate-400">
            در حال بارگذاری اطلاعات مدرسه...
          </div>
        )}
      </div>
    </AppShell>
  );
}
