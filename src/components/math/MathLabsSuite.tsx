import { useEffect, useMemo, useState } from 'react';
import { Search, Compass } from 'lucide-react';
import { MIDDLE_SCHOOL_GRADES } from '../../math/curriculumData';
import {
  LAB_DOMAINS,
  MATH_LABS_CATALOG,
  resolveLabId,
  type LabDomain,
  type MathLabModule,
} from '../../math/labsCatalog';
import { PageHeader } from '../ui/Primitives';
import { LabInteractiveStage } from './LabRenderers';

export type MathLabId = string;

/**
 * Shared 65-module Interactive Math Lab Workbench.
 * All 65 modules are ALWAYS shared and immediately visible across ALL grades (7, 8, and 9).
 */
export function MathLabsSuite({
  initialLab,
}: {
  initialLab?: MathLabId;
  defaultGrade?: string;
}) {
  const [activeId, setActiveId] = useState<string>(() => resolveLabId(initialLab));
  const [gradeFilter, setGradeFilter] = useState<string>('همه');
  const [domainFilter, setDomainFilter] = useState<LabDomain | 'همه'>('همه');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (initialLab) {
      setActiveId(resolveLabId(initialLab));
    }
  }, [initialLab]);

  const filteredLabs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return MATH_LABS_CATALOG.filter((lab) => {
      if (gradeFilter !== 'همه' && lab.grade !== gradeFilter) return false;
      if (domainFilter !== 'همه' && lab.domain !== domainFilter) return false;
      if (q) {
        const hay = `${lab.title} ${lab.chapter} ${lab.domain} ${lab.summary}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [gradeFilter, domainFilter, search]);

  const activeLab: MathLabModule =
    MATH_LABS_CATALOG.find((l) => l.id === activeId) || filteredLabs[0] || MATH_LABS_CATALOG[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`آزمایشگاه جامع ریاضی متوسطه اول (${MATH_LABS_CATALOG.length} ماژول تعاملی)`}
        subtitle="تمام ۸۵ ماژول آزمایشگاه به‌صورت مشترک در دسترس همه پایه‌های هفتم، هشتم و نهم قرار دارد."
      />

      {/* Minimal Filter & Search Bar */}
      <div className="surface-card p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="جستجو در ۸۵ آزمایشگاه ریاضی"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجو در ۸۵ آزمایشگاه (فیثاغورس، مثلثات، ساعت، اتحاد، تالس...)"
              className="w-full pr-10 pl-4 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-900 rounded-xl"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto">
            {['همه', ...MIDDLE_SCHOOL_GRADES].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGradeFilter(g)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                  gradeFilter === g
                    ? 'bg-white dark:bg-slate-900 role-text font-semibold shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {g === 'همه' ? `همه پایه‌ها (${MATH_LABS_CATALOG.length})` : g}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(['همه', ...LAB_DOMAINS] as const).map((dom) => (
            <button
              key={dom}
              type="button"
              onClick={() => setDomainFilter(dom)}
              className={`px-3 py-1.5 text-xs font-medium rounded-xl whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                domainFilter === dom
                  ? 'role-btn-primary border-transparent'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {dom}
            </button>
          ))}
        </div>
      </div>

      {/* Two-Zone Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4 surface-card overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-900 dark:text-slate-100">فهرست ماژول‌ها</span>
            <span className="text-slate-500 dark:text-slate-400 tabular-nums">
              {filteredLabs.length} از {MATH_LABS_CATALOG.length}
            </span>
          </div>
          <div className="max-h-[560px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {filteredLabs.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                ماژولی با این فیلتر یافت نشد.
              </div>
            ) : (
              filteredLabs.map((lab, idx) => {
                const selected = lab.id === activeLab.id;
                return (
                  <button
                    key={lab.id}
                    type="button"
                    onClick={() => setActiveId(lab.id)}
                    className={`w-full text-right p-3.5 transition-colors cursor-pointer ${
                      selected
                        ? 'role-soft-box border-0'
                        : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">
                      <span>
                        {lab.grade} · {lab.chapter}
                      </span>
                      <span className="math-ltr opacity-70">#{idx + 1}</span>
                    </div>
                    <div
                      className={`text-sm font-semibold leading-snug ${
                        selected ? 'role-text' : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {lab.title}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section className="lg:col-span-8 space-y-5">
          <div className="surface-card p-6 space-y-5">
            <div className="pb-4 border-b border-slate-100 dark:border-slate-800 space-y-1.5">
              <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <Compass className="w-3.5 h-3.5 role-text" />
                <span className="font-semibold role-text">{activeLab.grade}</span>
                <span aria-hidden="true">·</span>
                <span>{activeLab.chapter}</span>
                <span aria-hidden="true">·</span>
                <span>{activeLab.domain}</span>
              </div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{activeLab.title}</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{activeLab.summary}</p>
            </div>

            <LabInteractiveStage key={activeLab.id} lab={activeLab} />

            <div className="p-4 rounded-xl role-soft-box text-xs leading-7">
              <strong className="font-bold">نکته مفهومی آزمایشگاه: </strong>
              {activeLab.conceptNote}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
