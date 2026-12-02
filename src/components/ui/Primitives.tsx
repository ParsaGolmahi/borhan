import type { ReactNode } from 'react';

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200/75 dark:border-slate-800/80">
      <div className="space-y-1 min-w-0">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0 flex items-center gap-2.5">{action}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="surface-card p-8 sm:p-10 text-center flex flex-col items-center justify-center max-w-lg mx-auto">
      {icon && (
        <div className="w-11 h-11 rounded-2xl role-soft-box flex items-center justify-center mb-4">
          {icon}
        </div>
      )}
      <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 mb-1.5">
        {title}
      </h3>
      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-7 mb-5 max-w-sm">
        {description}
      </p>
      {action && <div>{action}</div>}
    </div>
  );
}

export function MetricStrip({
  items,
}: {
  items: { label: string; value: string | number; helper?: string; icon?: ReactNode }[];
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="surface-card p-5 flex flex-col justify-between gap-2.5 transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {item.label}
            </span>
            {item.icon && (
              <span className="w-8 h-8 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-center shrink-0">
                {item.icon}
              </span>
            )}
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
            {item.value}
          </div>
          {item.helper && (
            <span className="text-xs text-slate-500 dark:text-slate-400">{item.helper}</span>
          )}
        </div>
      ))}
    </div>
  );
}

export function ProgressRing({
  percent,
  size = 92,
  strokeWidth = 8,
  label,
}: {
  percent: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className="stroke-slate-200 dark:stroke-slate-800"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          style={{ stroke: 'var(--role-accent)' }}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-base font-bold text-slate-900 dark:text-slate-50 tabular-nums math-ltr">
          {clamped}%
        </span>
        {label && (
          <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{label}</span>
        )}
      </div>
    </div>
  );
}
