import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Compass,
  Eye,
  EyeOff,
  FileDown,
  Gamepad2,
  GraduationCap,
  Layers,
  Library,
  Lock,
  Mail,
  Moon,
  Sparkles,
  Sun,
  Target,
  User as UserIcon,
  Users,
  Video,
  Wand2,
  X,
} from 'lucide-react';
import { apiRequest, setAuthToken } from '../lib/api';
import { useTheme } from '../lib/theme';
import { MIDDLE_SCHOOL_GRADES } from '../math/curriculumData';
import type { User, UserRole } from '../types';
import { BrandLogo } from './BrandLogo';
import { LandingSupportWidget } from './LandingSupportWidget';
import heroVisualImg from '../assets/images/borhan_hero_visual_1796203730483.jpg';

type ShowcaseRole = 'student' | 'teacher' | 'admin';

const ROLE_SHOWCASES: Record<
  ShowcaseRole,
  {
    id: ShowcaseRole;
    label: string;
    subtitle: string;
    headline: string;
    description: string;
    ctaLabel: string;
    tabActiveClass: string;
    solidHeaderBg: string;
    softBoxClass: string;
    accentTextClass: string;
    icon: typeof GraduationCap;
    features: { title: string; detail: string; icon: typeof BookOpen }[];
    metrics: { value: string; label: string }[];
  }
> = {
  student: {
    id: 'student',
    label: 'پنل دانش‌آموز',
    subtitle: 'ویژه پایه‌های هفتم، هشتم و نهم',
    headline: 'یادگیری مفهومی فصل‌به‌فصل، ۲۴ بازی ریاضی و آزمون‌ساز هوشمند',
    description:
      'با انتخاب پایه در زمان ثبت‌نام، دقیقاً کتاب درسی همان پایه در اختیار شما قرار می‌گیرد. درسنامه‌های کامل، ۲۴ بازی تعاملی، آزمون‌ساز با تکمیل هوشمند و دستیار چندرسانه‌ای همه یکجا آماده‌اند.',
    ctaLabel: 'ساخت حساب دانش‌آموز',
    tabActiveClass: 'bg-blue-600 text-white shadow-sm',
    solidHeaderBg: 'bg-slate-900 dark:bg-slate-950',
    softBoxClass: 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700',
    accentTextClass: 'text-blue-700 dark:text-blue-400',
    icon: GraduationCap,
    features: [
      {
        title: 'درسنامه‌های جامع پایه خودتان',
        detail:
          'تقسیم هر فصل به قسمت‌های منظم همراه با مثال‌های حل‌شده، نکات امتحانی و آزمونک قفل‌گشایی.',
        icon: BookOpen,
      },
      {
        title: 'آزمون‌ساز با بانک سؤال واحد و هوش مصنوعی',
        detail:
          'انتخاب پایه، سطح دشواری و تعداد سؤال؛ در صورت کمبود سؤال، هوش مصنوعی همان لحظه طراحی و در بانک ذخیره می‌کند.',
        icon: ClipboardCheck,
      },
      {
        title: 'باشگاه ۲۴ بازی تعاملی ریاضی',
        detail:
          '۸ بازی آموزشی برای هر پایه در ۶ سبک جذاب شامل مختصات‌یاب فضایی، زاویه‌سنج لیزری، کارت حافظه و میدان سرعت.',
        icon: Gamepad2,
      },
      {
        title: 'آزمون تعیین سطح دقیق از پایه قبل',
        detail:
          'ارزیابی کامل کتاب سال قبل (نهم از هشتم، هشتم از هفتم، هفتم از ششم) با کارنامه از ۲۰ و نقشه مرور.',
        icon: Target,
      },
    ],
    metrics: [
      { value: '۲۴ بازی', label: 'تعاملی پایه ۷ تا ۹' },
      { value: '۸۵', label: 'آزمایشگاه بصری' },
      { value: '۰ تا ۲۰', label: 'کارنامه دقیق تشریحی' },
    ],
  },
  teacher: {
    id: 'teacher',
    label: 'پنل دبیر ریاضی',
    subtitle: 'طراحی آزمون آنلاین، PDF و مدیریت کلاس',
    headline: 'ساخت آزمون در ۳ قدم، بانک سؤال واحد و دستیار هوشمند دبیر',
    description:
      'در یک محیط منظم و بدون شلوغی آزمون بسازید، از هوش مصنوعی سؤال و درسنامه بگیرید، خروجی PDF استاندارد A4 با پاسخنامه چاپ کنید و تکالیف و ویدیوهای کلاسی را مدیریت نمایید.',
    ctaLabel: 'ساخت حساب دبیر ریاضی',
    tabActiveClass: 'bg-emerald-600 text-white shadow-sm',
    solidHeaderBg: 'bg-emerald-950 dark:bg-slate-950',
    softBoxClass: 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700',
    accentTextClass: 'text-emerald-700 dark:text-emerald-400',
    icon: Wand2,
    features: [
      {
        title: 'ساخت آزمون ۳ مرحله‌ای + خروجی PDF',
        detail:
          'چیدمان سؤالات از بانک سؤال واحد یا هوش مصنوعی با چاپ رسمی A4، سربرگ و کلید پاسخ تشریحی.',
        icon: FileDown,
      },
      {
        title: 'بانک سؤال واحد با کنترل محرمانگی',
        detail:
          'همه سؤالات رسمی و دبیران در یک بانک یکپارچه؛ سؤالات «فقط معلمان» هرگز برای دانش‌آموز نمایش داده نمی‌شوند.',
        icon: Library,
      },
      {
        title: 'دستیار هوشمند با قابلیت ارسال فایل و PDF',
        detail:
          'تحلیل تصویر صفحه کتاب یا برگه امتحانی، تدوین طرح درس، بارم‌بندی و طراحی سؤال استاندارد.',
        icon: Sparkles,
      },
      {
        title: 'هاب کلاس، ویدیو (آپارات/یوتیوب) و تکلیف',
        detail:
          'درج ویدیوهای آموزشی، دریافت فایل تکلیف دانش‌آموز، تصحیح تشریحی و ثبت بازخورد.',
        icon: Video,
      },
    ],
    metrics: [
      { value: '۳ قدم', label: 'تا انتشار یا چاپ PDF' },
      { value: 'بانک واحد', label: 'رسمی + دبیران + AI' },
      { value: '۱۰۰٪', label: 'محرمانگی سؤال دبیر' },
    ],
  },
  admin: {
    id: 'admin',
    label: 'پنل مدیر مدرسه',
    subtitle: 'نظارت آموزشی و ساختار سازمانی مدرسه',
    headline: 'ثبت مدرسه، صدور کد سازمانی و رصد واقعی عملکرد کلاس‌های ریاضی',
    description:
      'واحد آموزشی متوسطه اول خود را ثبت کنید، دبیران و دانش‌آموزان را با کد اختصاصی متصل نمایید و گزارش‌های واقعی از میانگین نمرات، تعداد آزمون‌ها و وضعیت هر کلاس دریافت کنید.',
    ctaLabel: 'ساخت حساب مدیر مدرسه',
    tabActiveClass: 'bg-rose-600 text-white shadow-sm',
    solidHeaderBg: 'bg-rose-950 dark:bg-slate-950',
    softBoxClass: 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700',
    accentTextClass: 'text-rose-700 dark:text-rose-400',
    icon: Building2,
    features: [
      {
        title: 'ثبت و ویرایش واحد آموزشی با کد اختصاصی',
        detail: 'تولید فوری کد سازمانی برای پیوستن آسان دبیران و دانش‌آموزان به مدرسه.',
        icon: Building2,
      },
      {
        title: 'مدیریت اعضای مدرسه با جستجو و فیلتر نقش',
        detail: 'افزودن یا مدیریت دبیران و دانش‌آموزان مدرسه همراه با دپارتمان و پایه تحصیلی.',
        icon: Users,
      },
      {
        title: 'گزارش‌های واقعی به تفکیک هر کلاس',
        detail: 'نمایش میانگین نمرات، تعداد پاسخنامه‌ها، آزمون‌ها و تکالیف هر کلاس به‌صورت زنده.',
        icon: Layers,
      },
      {
        title: 'انتشار و مدیریت اطلاعیه‌های هدفمند',
        detail: 'ارسال پیام رسمی برای همه اعضا، فقط کادر دبیران یا فقط دانش‌آموزان مدرسه.',
        icon: CheckCircle2,
      },
    ],
    metrics: [
      { value: 'کد مدرسه', label: 'اتصال سریع اعضا' },
      { value: 'گزارش کلاسی', label: 'آمار واقعی آزمون‌ها' },
      { value: 'تفکیک نقش', label: 'دسترسی امن و مستقل' },
    ],
  },
};

const LEARNING_PILLARS = [
  {
    num: '۰۱',
    icon: Gamepad2,
    accent: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50',
    title: 'باشگاه ۲۴ بازی تعاملی ریاضی',
    description:
      'برای هر پایه هفتم، هشتم و نهم ۸ بازی اختصاصی در ۶ سبک متنوع (مختصات‌یاب SVG، زاویه‌سنج لیزری، جدول شکارچی ۴×۴، کارت حافظه و میدان سرعت) طراحی شده تا یادگیری ریاضی شیرین و ماندگار شود.',
  },
  {
    num: '۰۲',
    icon: Library,
    accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50',
    title: 'یک بانک سؤال واحد و خودرشد',
    description:
      'تمامی سؤالات رسمی کتاب درسی و طراحی‌های دبیران در یک بانک سؤال یکپارچه قرار دارند. در آزمون‌ساز دانش‌آموز، اگر سؤالی کم باشد هوش مصنوعی همان لحظه طراحی کرده و برای آینده در همین بانک ذخیره می‌کند.',
  },
  {
    num: '۰۳',
    icon: Compass,
    accent: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50',
    title: '۸۵ آزمایشگاه بصری و دستیار چندرسانه‌ای',
    description:
      'از اثبات بصری فیثاغورس و اتحادها تا تالس و آمار، همراه با دستیار هوشمند دانش‌آموز و دبیر با قابلیت ارسال عکس دفتر، صفحه کتاب و فایل PDF برای رفع اشکال و طراحی درسنامه.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'سامانه برهان دقیقاً برای چه پایه‌هایی طراحی شده است؟',
    a: 'برهان به‌صورت تخصصی برای ریاضی دوره اول متوسطه (پایه‌های هفتم، هشتم و نهم) طراحی شده است. تمام درسنامه‌ها، ۲۴ بازی ریاضی، ۸۵ آزمایشگاه تعاملی و بانک سؤال واحد مطابق سرفصل رسمی کتاب درسی تنظیم شده‌اند.',
  },
  {
    q: 'آزمون تعیین سطح پایه قبل چگونه عمل می‌کند؟',
    a: 'برای هر دانش‌آموز دقیقاً مطابق پایه ثبت‌نام‌شده، آزمون تعیین سطح از کل کتاب سال قبل فعال می‌شود: دانش‌آموز پایه نهم از کتاب هشتم، پایه هشتم از کتاب هفتم و پایه هفتم از کتاب ششم سنجیده می‌شود و کارنامه از ۲۰ دریافت می‌کند.',
  },
  {
    q: 'آزمون‌ساز دانش‌آموز چطور کار می‌کند و اگر سؤال کم بود چه می‌شود؟',
    a: 'آزمون‌ساز مستقیماً به بانک سؤال واحد برهان متصل است. اگر تعداد سؤالات مطابق فیلتر شما کمتر از عدد درخواستی باشد، سیستم به‌طور خودکار از هوش مصنوعی می‌خواهد کمبود را همان لحظه طراحی کند و سؤالات جدید را برای دفعات بعدی نیز در همان بانک سؤال ذخیره می‌نماید.',
  },
  {
    q: 'آیا دانش‌آموزان می‌توانند سؤالات محرمانه دبیران را ببینند؟',
    a: 'خیر. سؤالات ثبت‌شده با وضعیت «محرمانه (فقط دبیران)» در سمت سرور فیلتر می‌شوند و هرگز در پنل دانش‌آموز یا آزمون‌ساز نمایش داده نمی‌شوند. مدیر مدرسه نیز دسترسی به بانک سؤال ندارد.',
  },
  {
    q: 'دبیران چگونه از آزمون خود خروجی PDF استاندارد بگیرند؟',
    a: 'در پنل دبیر و بخش «آزمون‌ها و PDF»، کافی است روی دکمه «خروجی PDF» هر آزمون کلیک کنید تا برگه امتحانی رسمی A4 با سربرگ، بارم هر سؤال و امکان چاپ جداگانه کلید و پاسخنامه تشریحی آماده شود.',
  },
  {
    q: 'آیا می‌توان در دستیار هوشمند عکس تمرین یا فایل PDF فرستاد؟',
    a: 'بله! هم دانش‌آموزان در «دستیار ریاضی» و هم دبیران در «دستیار دبیر» می‌توانند علاوه بر متن و نمادهای ریاضی، تصویر تمرین، عکس دفترچه یا فایل PDF را پیوست کنند تا گام‌به‌گام تحلیل و راهنمایی شود.',
  },
];

const AUTH_ROLE_META: Record<
  UserRole,
  {
    label: string;
    shortDesc: string;
    activeClass: string;
    submitBg: string;
    panelBg: string;
    bullets: string[];
    icon: typeof GraduationCap;
  }
> = {
  student: {
    label: 'دانش‌آموز',
    shortDesc: 'پایه هفتم تا نهم',
    activeClass:
      'border-blue-600 bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-500 ring-2 ring-blue-500/20',
    submitBg: 'bg-blue-600 hover:bg-blue-700',
    panelBg: 'bg-slate-900',
    bullets: [
      'درسنامه‌های فصل‌به‌فصل متناسب با پایه ثبت‌نامی شما',
      '۲۴ بازی تعاملی ریاضی + ۸۵ آزمایشگاه بصری',
      'آزمون‌ساز با بانک سؤال واحد و تکمیل خودکار هوش مصنوعی',
      'دستیار ریاضی با قابلیت ارسال عکس دفتر و فایل PDF',
    ],
    icon: GraduationCap,
  },
  teacher: {
    label: 'دبیر ریاضی',
    shortDesc: 'کلاس، آزمون و PDF',
    activeClass:
      'border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-500 ring-2 ring-emerald-500/20',
    submitBg: 'bg-emerald-600 hover:bg-emerald-700',
    panelBg: 'bg-emerald-950',
    bullets: [
      'ساخت آزمون آنلاین و برگه PDF استاندارد A4 در ۳ گام',
      'بانک سؤال واحد با کنترل محرمانگی سؤالات دبیران',
      'طراحی سؤال و درسنامه هوشمند با قابلیت آپلود PDF',
      'مدیریت کلاس، ویدیوهای آموزشی و تصحیح تشریحی',
    ],
    icon: Wand2,
  },
  admin: {
    label: 'مدیر مدرسه',
    shortDesc: 'مدیریت واحد آموزشی',
    activeClass:
      'border-rose-600 bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-500 ring-2 ring-rose-500/20',
    submitBg: 'bg-rose-600 hover:bg-rose-700',
    panelBg: 'bg-rose-950',
    bullets: [
      'ثبت و ویرایش مشخصات مدرسه و صدور کد سازمانی',
      'مدیریت کادر دبیران و دانش‌آموزان با جستجو و فیلتر',
      'گزارش‌های واقعی به تفکیک هر کلاس و میانگین آزمون‌ها',
      'انتشار اطلاعیه‌های هدفمند برای دبیران و دانش‌آموزان',
    ],
    icon: Building2,
  },
};

export function PublicPortal({ onAuthenticated }: { onAuthenticated: (user: User) => void }) {
  const { isDark, toggleTheme } = useTheme();
  const [activeShowcase, setActiveShowcase] = useState<ShowcaseRole>('student');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Auth modal state
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [role, setRole] = useState<UserRole>('student');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [gradeLevel, setGradeLevel] = useState<string>('پایه هشتم');
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (!authModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAuthModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authModalOpen]);

  const openAuth = (mode: 'login' | 'register', presetRole?: UserRole) => {
    setAuthMode(mode);
    if (presetRole) setRole(presetRole);
    setAuthError('');
    setShowPassword(false);
    setAuthModalOpen(true);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setLoading(true);
    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        authMode === 'login'
          ? { email: email.trim(), password }
          : {
              fullName: fullName.trim(),
              email: email.trim(),
              password,
              role,
              gradeLevel: role === 'student' ? gradeLevel : '',
            };
      const res = await apiRequest<{ token: string; user: User }>(endpoint, {
        method: 'POST',
        body,
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'ورود یا ثبت‌نام با خطا مواجه شد.');
    } finally {
      setLoading(false);
    }
  };

  const showcase = ROLE_SHOWCASES[activeShowcase];
  const ShowcaseIcon = showcase.icon;
  const activeRoleMeta = AUTH_ROLE_META[role];

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F8FAFC] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200">
      {/* Clean Solid Opaque Sticky Top Header — Zero Colored Line */}
      <header className="sticky top-0 z-30 h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-8 min-w-0">
            <a href="#top" className="focus:outline-none shrink-0">
              <BrandLogo size={32} showWordmark />
            </a>
            <nav className="hidden md:flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-300">
              <a
                href="#roles"
                className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white transition-colors"
              >
                پنل‌های تخصصی
              </a>
              <a
                href="#pillars"
                className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white transition-colors"
              >
                مزیت‌های آموزشی
              </a>
              <a
                href="#faq"
                className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white transition-colors"
              >
                سؤالات متداول
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>
            <button
              type="button"
              onClick={() => openAuth('login')}
              className="px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              ورود
            </button>
            <button
              type="button"
              onClick={() => openAuth('register', 'student')}
              className="px-3.5 sm:px-5 py-2 text-xs sm:text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              ثبت‌نام رایگان
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* ==================== EDITORIAL HERO SECTION ==================== */}
        <section className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div className="lg:col-span-6 space-y-6">
                <p className="text-xs font-extrabold tracking-wide text-blue-700 dark:text-blue-400">
                  سامانه جامع آموزش و سنجش ریاضی متوسطه اول · پایه‌های هفتم، هشتم و نهم
                </p>

                <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-black text-slate-950 dark:text-white leading-[1.32] tracking-tight">
                  یادگیری دقیق ریاضی متوسطه اول، از درسنامه کتاب درسی تا بازی و آزمون
                </h1>

                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-8 max-w-xl">
                  برهان همه ابزارهای استاندارد ریاضی هفتم، هشتم و نهم را در یک محیط منظم کنار هم
                  آورده است: درسنامه‌های فصل‌به‌فصل، ۲۴ بازی ریاضی، بانک سؤال واحد با تکمیل هوشمند،
                  ۸۵ آزمایشگاه تعاملی و آزمون‌ساز PDF برای دبیران.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => openAuth('register', 'student')}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors cursor-pointer"
                  >
                    <span>شروع یادگیری یا تدریس</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuth('login')}
                    className="px-5 py-3 text-sm font-bold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
                  >
                    ورود به حساب کاربری
                  </button>
                </div>

                {/* Clean Academic Grade Overview Row */}
                <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-200 dark:border-slate-800 max-w-lg">
                  <div>
                    <div className="text-sm font-black text-slate-950 dark:text-white">پایه هفتم</div>
                    <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      ۹ فصل · تعیین سطح ششم
                    </div>
                  </div>
                  <div className="border-r border-slate-200 dark:border-slate-800 pr-3">
                    <div className="text-sm font-black text-slate-950 dark:text-white">پایه هشتم</div>
                    <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      ۹ فصل · تعیین سطح هفتم
                    </div>
                  </div>
                  <div className="border-r border-slate-200 dark:border-slate-800 pr-3">
                    <div className="text-sm font-black text-slate-950 dark:text-white">پایه نهم</div>
                    <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      ۸ فصل · تعیین سطح هشتم
                    </div>
                  </div>
                </div>
              </div>

              {/* Clean Framed Visual Card */}
              <div className="lg:col-span-6">
                <div className="rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg">
                  <img
                    src={heroVisualImg}
                    alt="فضای آموزشی و هندسی ریاضی برهان"
                    className="w-full aspect-[16/10] object-cover block"
                  />
                  <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 text-center">
                    <div className="py-4 px-2">
                      <div className="text-base sm:text-lg font-black text-slate-950 dark:text-white tabular-nums">
                        ۲۴ بازی
                      </div>
                      <div className="text-[11px] sm:text-xs font-medium text-slate-600 dark:text-slate-400">
                        آموزشی پایه ۷ تا ۹
                      </div>
                    </div>
                    <div className="py-4 px-2">
                      <div className="text-base sm:text-lg font-black text-slate-950 dark:text-white tabular-nums">
                        ۸۵ آزمایشگاه
                      </div>
                      <div className="text-[11px] sm:text-xs font-medium text-slate-600 dark:text-slate-400">
                        شبیه‌ساز تعاملی
                      </div>
                    </div>
                    <div className="py-4 px-2">
                      <div className="text-base sm:text-lg font-black text-slate-950 dark:text-white">
                        بانک واحد
                      </div>
                      <div className="text-[11px] sm:text-xs font-medium text-slate-600 dark:text-slate-400">
                        تکمیل خودکار با AI
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== UNIFIED INTERACTIVE ROLE SHOWCASE ==================== */}
        <section
          id="roles"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-18 space-y-8"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-black text-slate-950 dark:text-white tracking-tight">
                سه پنل تخصصی برای دانش‌آموز، دبیر و مدیر مدرسه
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-7">
                هر نقش محیط کاری، ابزارها و دسترسی اختصاصی خود را دارد. نقش مورد نظر را انتخاب کنید:
              </p>
            </div>

            <div
              role="tablist"
              aria-label="انتخاب پنل تخصصی برای پیش‌نمایش"
              className="flex overflow-x-auto max-w-full p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 gap-1 self-start md:self-auto"
            >
              {(['student', 'teacher', 'admin'] as ShowcaseRole[]).map((key) => {
                const item = ROLE_SHOWCASES[key];
                const Icon = item.icon;
                const active = activeShowcase === key;
                return (
                  <button
                    key={key}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => setActiveShowcase(key)}
                    className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? item.tabActiveClass
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Calm Dark Editorial Identity Column */}
              <div
                className={`lg:col-span-5 p-6 sm:p-9 ${showcase.solidHeaderBg} text-white flex flex-col justify-between gap-7`}
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                    <ShowcaseIcon className="w-4 h-4" />
                    <span>{showcase.subtitle}</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black leading-snug">
                    {showcase.headline}
                  </h3>
                  <p className="text-sm text-slate-300 leading-7">{showcase.description}</p>
                </div>

                <div className="space-y-5">
                  <div className="grid grid-cols-3 gap-2.5">
                    {showcase.metrics.map((m) => (
                      <div
                        key={m.label}
                        className="p-3 rounded-xl bg-white/10 border border-white/10"
                      >
                        <div className="text-sm sm:text-base font-black">{m.value}</div>
                        <div className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                          {m.label}
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => openAuth('register', showcase.id)}
                    className="w-full py-3 px-5 rounded-xl bg-white text-slate-950 hover:bg-slate-100 font-extrabold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{showcase.ctaLabel}</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Clean 2x2 Capabilities Grid */}
              <div className="lg:col-span-7 p-6 sm:p-9 grid grid-cols-1 sm:grid-cols-2 gap-4 content-center">
                {showcase.features.map((feat) => {
                  const FIcon = feat.icon;
                  return (
                    <div
                      key={feat.title}
                      className={`p-5 rounded-xl border ${showcase.softBoxClass} space-y-2.5`}
                    >
                      <div
                        className={`w-9 h-9 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center ${showcase.accentTextClass}`}
                      >
                        <FIcon className="w-4 h-4" />
                      </div>
                      <h4 className="text-sm font-extrabold text-slate-950 dark:text-white">
                        {feat.title}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-6">
                        {feat.detail}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ==================== AIRY 3-PILLAR EDITORIAL STRIP (NO COLLIDING DARK BOXES) ==================== */}
        <section
          id="pillars"
          className="bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2 max-w-xl">
                <p className="text-xs font-extrabold text-blue-700 dark:text-blue-400">
                  چرا دانش‌آموزان و دبیران برهان را انتخاب می‌کنند؟
                </p>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-950 dark:text-white tracking-tight">
                  یک زیست‌بوم کامل، یکپارچه و بدون پراکندگی
                </h2>
              </div>
              <button
                type="button"
                onClick={() => openAuth('register', 'student')}
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold text-blue-600 dark:text-blue-400 hover:underline self-start sm:self-auto cursor-pointer"
              >
                <span>تجربه رایگان همه امکانات</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-slate-200 dark:divide-slate-800">
              {LEARNING_PILLARS.map((pillar, idx) => {
                const PIcon = pillar.icon;
                return (
                  <div
                    key={pillar.num}
                    className={`space-y-3.5 ${
                      idx === 0
                        ? 'pb-7 md:pb-0 md:pl-8'
                        : idx === 1
                        ? 'py-7 md:py-0 md:px-8'
                        : 'pt-7 md:pt-0 md:pr-8'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center ${pillar.accent}`}
                      >
                        <PIcon className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-black text-slate-300 dark:text-slate-700">
                        {pillar.num}
                      </span>
                    </div>
                    <h3 className="text-base font-black text-slate-950 dark:text-white">
                      {pillar.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-7">
                      {pillar.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ==================== INTERACTIVE FAQ ACCORDION ==================== */}
        <section
          id="faq"
          className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-18 space-y-6"
        >
          <div className="space-y-2 text-center">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-950 dark:text-white">
              سؤالات متداول درباره برهان
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              پاسخ پرتکرارترین پرسش‌های دانش‌آموزان، دبیران و مدیران مدارس متوسطه اول
            </p>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full text-right px-5 sm:px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                  >
                    <span className="text-sm font-bold text-slate-900 dark:text-white leading-7">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 sm:px-6 pb-5 pt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-7">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Clean Solid Footer */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo size={28} showWordmark />
            <span className="text-xs text-slate-500 dark:text-slate-400">
              اکوسیستم آموزشی ریاضی متوسطه اول (هفتم، هشتم و نهم)
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <a href="#roles" className="hover:text-blue-600 dark:hover:text-blue-400">
              پنل‌ها
            </a>
            <a href="#pillars" className="hover:text-blue-600 dark:hover:text-blue-400">
              مزیت‌ها
            </a>
            <a href="#faq" className="hover:text-blue-600 dark:hover:text-blue-400">
              سؤالات متداول
            </a>
            <button
              type="button"
              onClick={() => openAuth('login')}
              className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              ورود به سامانه
            </button>
          </div>
        </div>
      </footer>

      {/* Floating Smart Support Widget */}
      <LandingSupportWidget />

      {/* ==================== UPGRADED SPLIT-PANEL AUTH MODAL ==================== */}
      {authModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={authMode === 'login' ? 'ورود به حساب کاربری' : 'ساخت حساب کاربری در برهان'}
          onClick={(e) => {
            if (e.target === e.currentTarget) setAuthModalOpen(false);
          }}
        >
          <div className="w-full max-w-3xl max-h-[92dvh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl grid grid-cols-1 md:grid-cols-12">
            {/* Branded Role Context Side Panel with Subtle Blueprint Grid (Desktop) */}
            <div
              className={`hidden md:flex md:col-span-5 ${activeRoleMeta.panelBg} text-white p-8 flex-col justify-between relative overflow-hidden transition-colors duration-300`}
            >
              <svg
                aria-hidden="true"
                className="absolute inset-0 w-full h-full opacity-[0.07] pointer-events-none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <pattern id="auth-grid" width="28" height="28" patternUnits="userSpaceOnUse">
                    <path d="M 28 0 L 0 0 0 28" fill="none" stroke="white" strokeWidth="1" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#auth-grid)" />
              </svg>

              <div className="relative z-10 space-y-6">
                <div className="inline-flex items-center gap-2.5 bg-white/10 border border-white/15 px-3.5 py-2 rounded-2xl">
                  <BrandLogo size={26} showWordmark={false} />
                  <span className="text-sm font-black tracking-tight text-white">برهان ریاضی</span>
                </div>

                <div className="space-y-2.5">
                  <div className="text-[11px] font-bold text-slate-300 tracking-wide">
                    {authMode === 'login' ? 'ورود سریع به پنل' : `پروفایل اختصاصی ${activeRoleMeta.label}`}
                  </div>
                  <h2 className="text-2xl font-black leading-snug">
                    {authMode === 'login'
                      ? 'خوش آمدید به برهان'
                      : `شروع مسیر ${activeRoleMeta.label}`}
                  </h2>
                  <p className="text-xs text-slate-300 leading-6">
                    {authMode === 'login'
                      ? 'ایمیل و رمز عبور خود را وارد کنید تا دقیقاً از ادامه درسنامه‌ها، بازی‌ها و آزمون‌های خود شروع کنید.'
                      : 'تنها در چند ثانیه حساب کاربری خود را بسازید و وارد فضای آموزشی ریاضی متوسطه اول شوید.'}
                  </p>
                </div>

                <ul className="space-y-3 text-xs text-slate-100">
                  {activeRoleMeta.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2.5 leading-6">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-1" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="relative z-10 pt-5 border-t border-white/15 text-[11px] text-slate-300">
                دوره اول متوسطه · پایه‌های هفتم، هشتم و نهم
              </div>
            </div>

            {/* Clean High-Contrast Form Side */}
            <div className="md:col-span-7 p-5 sm:p-8 space-y-5">
              {/* Mobile Branded Strip + Close Button */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 md:hidden">
                  <BrandLogo size={28} showWordmark />
                </div>
                <div className="hidden md:block">
                  <h3 className="text-lg font-black text-slate-950 dark:text-white">
                    {authMode === 'login' ? 'ورود به حساب کاربری' : 'ثبت‌نام در سامانه برهان'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {authMode === 'login'
                      ? 'اطلاعات حساب خود را وارد کنید'
                      : 'نقش و پایه خود را برای شخصی‌سازی پنل مشخص کنید'}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="بستن پنجره ورود"
                  onClick={() => setAuthModalOpen(false)}
                  className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Segmented Auth Mode Switcher */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setAuthError('');
                  }}
                  className={`py-2.5 rounded-xl transition-all cursor-pointer ${
                    authMode === 'register'
                      ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  ثبت‌نام جدید
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError('');
                  }}
                  className={`py-2.5 rounded-xl transition-all cursor-pointer ${
                    authMode === 'login'
                      ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  ورود به حساب
                </button>
              </div>

              {authError && (
                <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs font-semibold text-red-700 dark:text-red-300 leading-6">
                  {authError}
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {authMode === 'register' && (
                  <>
                    {/* Tactile Role Cards */}
                    <div className="space-y-1.5">
                      <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                        نقش کاربری شما
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {(['student', 'teacher', 'admin'] as UserRole[]).map((rKey) => {
                          const meta = AUTH_ROLE_META[rKey];
                          const RIcon = meta.icon;
                          const selected = role === rKey;
                          return (
                            <button
                              key={rKey}
                              type="button"
                              onClick={() => setRole(rKey)}
                              className={`p-3 rounded-2xl border text-right transition-all cursor-pointer flex flex-col gap-1 ${
                                selected
                                  ? meta.activeClass
                                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                              }`}
                            >
                              <RIcon className="w-4 h-4" />
                              <span className="text-xs font-extrabold">{meta.label}</span>
                              <span className="text-[10px] opacity-80 leading-4">
                                {meta.shortDesc}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="auth-fullname"
                        className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        نام و نام خانوادگی
                      </label>
                      <div className="relative">
                        <UserIcon className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="auth-fullname"
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="مثال: سارا رضایی"
                          className="w-full pr-10 pl-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 rounded-xl transition-colors"
                        />
                      </div>
                    </div>

                    {role === 'student' && (
                      <div className="space-y-1.5">
                        <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                          پایه تحصیلی (تنظیم دقیق کتاب درسی و تعیین سطح پایه قبل)
                        </span>
                        <div
                          className="grid grid-cols-3 gap-2"
                          role="radiogroup"
                          aria-label="انتخاب پایه تحصیلی"
                        >
                          {MIDDLE_SCHOOL_GRADES.map((g) => {
                            const active = gradeLevel === g;
                            return (
                              <button
                                key={g}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                onClick={() => setGradeLevel(g)}
                                className={`py-2.5 px-2 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                                  active
                                    ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-blue-400'
                                }`}
                              >
                                {g}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    ایمیل
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full pr-10 pl-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 rounded-xl math-ltr text-right transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    رمز عبور
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="حداقل ۶ کاراکتر"
                      dir="auto"
                      className="w-full pr-10 pl-10 py-2.5 text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 rounded-xl text-right transition-colors"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'مخفی کردن رمز عبور' : 'نمایش رمز عبور'}
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full py-3.5 px-4 rounded-2xl text-sm font-extrabold text-white ${
                    authMode === 'login' ? 'bg-blue-600 hover:bg-blue-700' : activeRoleMeta.submitBg
                  } disabled:opacity-50 transition-colors cursor-pointer shadow-sm`}
                >
                  {loading
                    ? 'لطفاً صبر کنید...'
                    : authMode === 'login'
                    ? 'ورود به پنل کاربری'
                    : `ساخت حساب ${activeRoleMeta.label} و ورود`}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
