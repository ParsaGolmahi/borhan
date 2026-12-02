import { useMemo, useState, type ReactNode } from 'react';
import { Menu, X, LogOut, Search, Sun, Moon, MoreHorizontal } from 'lucide-react';
import type { User } from '../types';
import { useTheme } from '../lib/theme';
import { BrandLogo } from './BrandLogo';

export interface NavItem {
  id: string;
  label: string;
  icon: ReactNode;
}

export interface QuickSearchItem {
  id: string;
  label: string;
  category: string;
  onSelect: () => void;
}

const ROLE_LABELS: Record<User['role'], string> = {
  student: 'پنل دانش‌آموز',
  teacher: 'پنل دبیر ریاضی',
  admin: 'پنل مدیر مدرسه',
};

const ROLE_AVATAR_BG: Record<User['role'], string> = {
  student: 'bg-gradient-to-br from-blue-600 to-sky-500 text-white',
  teacher: 'bg-gradient-to-br from-emerald-600 to-teal-500 text-white',
  admin: 'bg-gradient-to-br from-red-600 to-rose-500 text-white',
};

export function AppShell({
  user,
  navItems,
  activeSection,
  onSelectSection,
  onLogout,
  searchItems = [],
  children,
}: {
  user: User;
  navItems: NavItem[];
  activeSection: string;
  onSelectSection: (id: string) => void;
  onLogout: () => void;
  searchItems?: QuickSearchItem[];
  children: ReactNode;
}) {
  const { isDark, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const activeLabel = navItems.find((n) => n.id === activeSection)?.label || '';

  const filteredSearch = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const navMatches: QuickSearchItem[] = navItems
      .filter((n) => n.label.toLowerCase().includes(q))
      .map((n) => ({
        id: `nav-${n.id}`,
        label: n.label,
        category: 'بخش‌های پنل',
        onSelect: () => onSelectSection(n.id),
      }));
    const customMatches = searchItems.filter(
      (item) => item.label.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)
    );
    return [...customMatches, ...navMatches].slice(0, 6);
  }, [query, navItems, searchItems, onSelectSection]);

  const userSubtitle =
    user.role === 'student' && user.grade_level
      ? `${ROLE_LABELS[user.role]} · ${user.grade_level}`
      : ROLE_LABELS[user.role];

  const userInitial = (user.full_name || 'ک').trim().charAt(0);
  const mobileQuickItems = navItems.slice(0, 4);

  return (
    <div
      data-role={user.role}
      className="min-h-screen overflow-x-clip bg-[#F3F6FB] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row transition-colors duration-200"
    >
      {/* Mobile Header — 100% Solid Opaque, 56px tall, Clean Border */}
      <header className="no-print lg:hidden sticky top-0 z-30 h-14 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-xs px-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            aria-label="باز کردن منوی ناوبری"
            onClick={() => setMobileOpen(true)}
            className="p-2 -mr-1 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>
          <BrandLogo size={26} showWordmark />
          <span className="text-slate-300 dark:text-slate-700 shrink-0" aria-hidden="true">
            /
          </span>
          <span className="text-xs font-bold role-text truncate">{activeLabel}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
            className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onLogout}
            aria-label="خروج از حساب کاربری"
            className="p-2 text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 rounded-xl cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-slate-950/55"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full border-l border-slate-200 dark:border-slate-800 flex flex-col z-50 shadow-2xl">
            <div className="h-14 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <BrandLogo size={30} />
              <button
                type="button"
                aria-label="بستن منو"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto" aria-label="منوی اصلی موبایل">
              {navItems.map((item) => {
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectSection(item.id);
                      setMobileOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm rounded-xl transition-all cursor-pointer ${
                      active
                        ? 'role-nav-active font-bold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium'
                    }`}
                  >
                    <span className="shrink-0">{item.icon}</span>
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-1">
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                {user.full_name}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {userSubtitle}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Desktop Sidebar — Clean Solid Surface */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:self-start lg:w-64 lg:shrink-0 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 sticky top-0 h-screen transition-colors shadow-xs">
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <BrandLogo size={34} />
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg role-soft-box">
            {user.role === 'student' ? 'دانش‌آموز' : user.role === 'teacher' ? 'دبیر' : 'مدیر'}
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="منوی اصلی دسکتاپ">
          {navItems.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-[13px] rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'role-nav-active font-bold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-950 dark:hover:text-white font-medium'
                }`}
              >
                <span className={`shrink-0 ${active ? 'text-white' : 'role-text opacity-85'}`}>
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3.5 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="px-3 py-2.5 rounded-xl role-soft-box flex items-center gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 ${ROLE_AVATAR_BG[user.role]}`}
            >
              {userInitial}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                {user.full_name}
              </div>
              <div className="text-[11px] opacity-85 truncate">{userSubtitle}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200 dark:hover:bg-red-950/40 dark:hover:text-red-300 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>خروج</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 flex flex-col">
        {/* Desktop Sticky Header — 100% Solid Opaque, No Colored Top Line */}
        <div className="no-print hidden lg:flex items-center justify-between gap-6 px-8 h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-xs sticky top-0 z-20 transition-colors">
          <div className="relative w-full max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="جستجوی سریع در سامانه"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
              placeholder="جستجوی سریع بخش‌ها، درسنامه‌ها، بازی‌ها و آزمایشگاه‌ها..."
              className="w-full pr-10 pl-4 py-2 text-xs sm:text-sm bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-500 border border-slate-200/80 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 rounded-xl transition-colors"
            />
            {searchFocused && filteredSearch.length > 0 && (
              <div className="absolute right-0 left-0 top-full mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl overflow-hidden z-30">
                {filteredSearch.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      item.onSelect();
                      setQuery('');
                      setSearchFocused(false);
                    }}
                    className="w-full text-right px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between gap-3 text-xs cursor-pointer border-b last:border-b-0 border-slate-100 dark:border-slate-800"
                  >
                    <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {item.label}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                      {item.category}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
            >
              {isDark ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-indigo-600" />
              )}
              <span>{isDark ? 'حالت روشن' : 'حالت تاریک'}</span>
            </button>
            <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2 pr-1">
              <span className="font-bold text-slate-900 dark:text-white">{user.full_name}</span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                ·
              </span>
              <span className="role-text font-semibold">{userSubtitle}</span>
            </div>
          </div>
        </div>

        <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-20 lg:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Quick-Navigation Bar (56px tall; top+bottom = 112px <= 15% cap) */}
      <nav
        aria-label="ناوبری سریع موبایل"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center px-1"
      >
        {mobileQuickItems.map((item) => {
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-bold transition-colors cursor-pointer ${
                active ? 'role-text' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <span>{item.icon}</span>
              <span className="truncate max-w-[68px]">{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-bold text-slate-500 dark:text-slate-400 cursor-pointer"
        >
          <MoreHorizontal className="w-4 h-4" />
          <span>بیشتر</span>
        </button>
      </nav>
    </div>
  );
}
