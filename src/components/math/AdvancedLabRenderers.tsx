import { useState } from 'react';
import { gcdWithSteps } from '../../math/solvers';

export type AdvancedLabEngineType =
  | 'order-of-operations'
  | 'fraction-multiply-grid'
  | 'decimal-place-value'
  | 'unit-converter-metric'
  | 'circle-pi-unroll'
  | 'clock-angles'
  | 'bar-pie-chart'
  | 'repeating-decimal'
  | 'scientific-ops'
  | 'polynomial-tiles'
  | 'translation-rotation'
  | 'median-altitude'
  | 'inscribed-quad'
  | 'stem-leaf-plot'
  | 'set-intervals-ops'
  | 'common-term-identity'
  | 'cube-sum-visual'
  | 'trig-right-triangle'
  | 'line-from-two-points'
  | 'frustum-slice';

export const ADVANCED_LAB_ENGINE_SET = new Set<string>([
  'order-of-operations',
  'fraction-multiply-grid',
  'decimal-place-value',
  'unit-converter-metric',
  'circle-pi-unroll',
  'clock-angles',
  'bar-pie-chart',
  'repeating-decimal',
  'scientific-ops',
  'polynomial-tiles',
  'translation-rotation',
  'median-altitude',
  'inscribed-quad',
  'stem-leaf-plot',
  'set-intervals-ops',
  'common-term-identity',
  'cube-sum-visual',
  'trig-right-triangle',
  'line-from-two-points',
  'frustum-slice',
]);

function AdvSlider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (val: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-700 dark:text-slate-300">{label}</span>
        <span className="math-ltr font-bold text-slate-900 dark:text-white">
          {value}
          {unit}
        </span>
      </div>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-blue-600 cursor-pointer"
      />
    </div>
  );
}

function AdvBox({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 space-y-1.5 text-xs">
      <div className="font-bold text-slate-500 dark:text-slate-400">{title}</div>
      <div className="text-slate-900 dark:text-slate-100 space-y-1 leading-6">{children}</div>
    </div>
  );
}

export function AdvancedLabRenderer({ mode }: { mode: AdvancedLabEngineType }) {
  // Shared numeric controls for the 20 specialized modules
  const [a, setA] = useState(
    mode === 'clock-angles' ? 3 : mode === 'trig-right-triangle' ? 35 : mode === 'circle-pi-unroll' ? 4 : mode === 'repeating-decimal' ? 5 : 3
  );
  const [b, setB] = useState(
    mode === 'clock-angles' ? 20 : mode === 'trig-right-triangle' ? 10 : mode === 'repeating-decimal' ? 6 : mode === 'fraction-multiply-grid' ? 4 : 4
  );
  const [c, setC] = useState(
    mode === 'fraction-multiply-grid' ? 2 : mode === 'bar-pie-chart' ? 18 : mode === 'set-intervals-ops' ? 1 : 2
  );
  const [d, setD] = useState(
    mode === 'fraction-multiply-grid' ? 5 : mode === 'bar-pie-chart' ? 12 : mode === 'set-intervals-ops' ? 6 : 5
  );
  const [extra, setExtra] = useState(mode === 'decimal-place-value' ? 4.68 : mode === 'inscribed-quad' ? 110 : 2);
  const [flagA, setFlagA] = useState(true);
  const [flagB, setFlagB] = useState(false);

  // 1. Order of Operations
  if (mode === 'order-of-operations') {
    const inside = b + c;
    const powered = Math.pow(inside, 2);
    const mult = a * powered;
    const correct = mult - d;
    const wrongLeftToRight = Math.pow(a * b + c, 2) - d;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-5">
          <div className="p-5 rounded-xl bg-slate-900 text-white text-center space-y-2">
            <div className="text-xs text-slate-400">عبارت ترکیبی</div>
            <div className="text-2xl font-bold math-ltr">
              {a} × ({b} + {c})² - {d}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800">
              <div className="font-bold text-blue-700 dark:text-blue-300">۱. پرانتز</div>
              <div className="math-ltr font-bold mt-1">{b} + {c} = {inside}</div>
            </div>
            <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
              <div className="font-bold text-indigo-700 dark:text-indigo-300">۲. توان</div>
              <div className="math-ltr font-bold mt-1">{inside}² = {powered}</div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
              <div className="font-bold text-emerald-700 dark:text-emerald-300">۳. ضرب</div>
              <div className="math-ltr font-bold mt-1">{a} × {powered} = {mult}</div>
            </div>
            <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800">
              <div className="font-bold text-teal-700 dark:text-teal-300">۴. تفریق</div>
              <div className="math-ltr font-bold mt-1">{mult} - {d} = {correct}</div>
            </div>
          </div>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <AdvSlider label="عدد a" value={a} min={1} max={8} onChange={setA} />
          <AdvSlider label="عدد b" value={b} min={1} max={6} onChange={setB} />
          <AdvSlider label="عدد c" value={c} min={1} max={6} onChange={setC} />
          <AdvSlider label="عدد d" value={d} min={1} max={20} onChange={setD} />
          <AdvBox title="مقایسه نتیجه">
            <div>پاسخ صحیح: <strong className="math-ltr text-emerald-600">{correct}</strong></div>
            <div>خطای نادیده گرفتن اولویت: <strong className="math-ltr text-rose-600">{wrongLeftToRight}</strong></div>
          </AdvBox>
        </div>
      </div>
    );
  }

  // 2. Fraction Multiply Grid
  if (mode === 'fraction-multiply-grid') {
    const n1 = Math.min(Math.max(1, a), Math.max(2, b));
    const d1 = Math.max(2, b);
    const n2 = Math.min(Math.max(1, c), Math.max(2, d));
    const d2 = Math.max(2, d);
    const prodNum = n1 * n2;
    const prodDen = d1 * d2;
    const g = gcdWithSteps(prodNum, prodDen).gcd;
    const cellW = 240 / d2;
    const cellH = 180 / d1;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 flex flex-col items-center gap-4">
          <svg viewBox="0 0 300 230" className="w-full max-w-md h-56">
            {Array.from({ length: d1 }).map((_, r) =>
              Array.from({ length: d2 }).map((__, col) => {
                const in1 = r < n1;
                const in2 = col < n2;
                const fill = in1 && in2 ? '#2563EB' : in1 ? '#BFDBFE' : in2 ? '#A7F3D0' : '#F8FAFC';
                return (
                  <rect
                    key={`${r}-${col}`}
                    x={30 + col * cellW}
                    y={20 + r * cellH}
                    width={cellW}
                    height={cellH}
                    fill={fill}
                    stroke="#64748B"
                    strokeWidth="1.2"
                  />
                );
              })
            )}
            <text x="150" y="220" textAnchor="middle" fontSize="13" fill="#0F172A" fontFamily="IBM Plex Mono" direction="ltr">
              ({n1}/{d1}) × ({n2}/{d2}) = {prodNum}/{prodDen} = {prodNum / g}/{prodDen / g}
            </text>
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <AdvSlider label="صورت کسر اول" value={n1} min={1} max={d1} onChange={setA} />
          <AdvSlider label="مخرج کسر اول" value={d1} min={2} max={6} onChange={setB} />
          <AdvSlider label="صورت کسر دوم" value={n2} min={1} max={d2} onChange={setC} />
          <AdvSlider label="مخرج کسر دوم" value={d2} min={2} max={6} onChange={setD} />
          <AdvBox title="تفسیر شبکه مساحتی">
            <div>خانه‌های آبی پررنگ (مشترک): <strong className="math-ltr">{prodNum}</strong> از <strong>{prodDen}</strong></div>
            <div>کسر ساده‌شده: <strong className="math-ltr">{prodNum / g}/{prodDen / g}</strong></div>
          </AdvBox>
        </div>
      </div>
    );
  }

  // 3. Decimal Place Value & Rounding
  if (mode === 'decimal-place-value') {
    const val = Number(extra.toFixed(2));
    const ones = Math.floor(val);
    const tenths = Math.floor((val * 10) % 10);
    const hundredths = Math.round((val * 100) % 10);
    const roundedTenth = Number(val.toFixed(1));
    const roundedWhole = Math.round(val);
    const low = Math.floor(val * 10) / 10;
    const high = Number((low + 0.1).toFixed(1));
    const pos = ((val - low) / 0.1) * 320 + 60;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-5">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800">
              <div className="text-[11px] text-slate-500">یکان</div>
              <div className="text-2xl font-black math-ltr text-blue-700 dark:text-blue-300">{ones}</div>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
              <div className="text-[11px] text-slate-500">دهم (×0.1)</div>
              <div className="text-2xl font-black math-ltr text-emerald-700 dark:text-emerald-300">{tenths}</div>
            </div>
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
              <div className="text-[11px] text-slate-500">صدم (×0.01)</div>
              <div className="text-2xl font-black math-ltr text-amber-700 dark:text-amber-300">{hundredths}</div>
            </div>
          </div>
          <svg viewBox="0 0 440 100" className="w-full h-24">
            <line x1="60" y1="50" x2="380" y2="50" stroke="#94A3B8" strokeWidth="3" />
            <line x1="220" y1="36" x2="220" y2="64" stroke="#64748B" strokeDasharray="3 3" />
            <circle cx="60" cy="50" r="5" fill="#475569" />
            <circle cx="380" cy="50" r="5" fill="#475569" />
            <circle cx={pos} cy="50" r="8" fill="#2563EB" />
            <text x="60" y="82" textAnchor="middle" fontSize="12" fill="#475569" direction="ltr">{low.toFixed(1)}</text>
            <text x="380" y="82" textAnchor="middle" fontSize="12" fill="#475569" direction="ltr">{high.toFixed(1)}</text>
            <text x={pos} y="26" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#2563EB" direction="ltr">{val.toFixed(2)}</text>
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <AdvSlider label="مقدار عدد اعشاری" value={val} min={0.05} max={9.95} step={0.01} onChange={setExtra} />
          <AdvBox title="نتایج گرد کردن">
            <div>گرد شده تا دهم: <strong className="math-ltr">{roundedTenth.toFixed(1)}</strong></div>
            <div>گرد شده تا یکان: <strong className="math-ltr">{roundedWhole}</strong></div>
            <div>بسط ارزش مکانی: <strong className="math-ltr">{ones} + {tenths}/10 + {hundredths}/100</strong></div>
          </AdvBox>
        </div>
      </div>
    );
  }

  // 4. Metric Unit Converter Staircase
  if (mode === 'unit-converter-metric') {
    const units = ['mm', 'cm', 'dm', 'm', 'km'];
    const powers = [-3, -2, -1, 0, 3];
    const fromIdx = Math.min(4, Math.max(0, a - 1));
    const toIdx = Math.min(4, Math.max(0, b - 1));
    const dim = Math.min(3, Math.max(1, c)); // 1=length, 2=area, 3=volume
    const diff = (powers[fromIdx] - powers[toIdx]) * dim;
    const baseVal = d;
    const converted = baseVal * Math.pow(10, diff);
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex items-end justify-between gap-2 h-44 px-4 pt-6 bg-slate-50 dark:bg-slate-800/70 rounded-xl">
            {units.map((u, idx) => {
              const active = idx === fromIdx || idx === toIdx;
              return (
                <div
                  key={u}
                  style={{ height: `${28 + idx * 24}px` }}
                  className={`flex-1 rounded-t-xl flex items-center justify-center text-xs font-bold math-ltr transition-all ${
                    idx === fromIdx
                      ? 'bg-blue-600 text-white'
                      : idx === toIdx
                      ? 'bg-emerald-600 text-white'
                      : active
                      ? 'bg-slate-300'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {u}{dim > 1 ? `^${dim}` : ''}
                </div>
              );
            })}
          </div>
          <div className="p-4 rounded-xl bg-slate-900 text-white text-center math-ltr text-lg font-bold">
            {baseVal} {units[fromIdx]}{dim > 1 ? `^${dim}` : ''} = {converted >= 0.0001 && converted <= 1e7 ? Number(converted.toPrecision(6)) : converted.toExponential(2)} {units[toIdx]}{dim > 1 ? `^${dim}` : ''}
          </div>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <AdvSlider label="مقدار اولیه" value={d} min={1} max={50} onChange={setD} />
          <AdvSlider label="واحد مبدأ (1=mm تا 5=km)" value={fromIdx + 1} min={1} max={5} onChange={setA} />
          <AdvSlider label="واحد مقصد (1=mm تا 5=km)" value={toIdx + 1} min={1} max={5} onChange={setB} />
          <AdvSlider label="بعد (۱: طول، ۲: مساحت، ۳: حجم)" value={dim} min={1} max={3} onChange={setC} />
          <AdvBox title="ضریب تبدیل">
            <div>تغییر توان ۱۰: <strong className="math-ltr">10^{diff}</strong></div>
          </AdvBox>
        </div>
      </div>
    );
  }

  // 5. Circle Pi Unroll
  if (mode === 'circle-pi-unroll') {
    const r = Math.max(1, a);
    const circ = 2 * Math.PI * r;
    const diam = 2 * r;
    const ratio = circ / diam;
    const pxR = 24 + r * 5;
    const unrollLen = Math.min(360, pxR * 2 * Math.PI * 0.55);
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900">
          <svg viewBox="0 0 460 190" className="w-full h-48">
            <line x1="40" y1="150" x2="420" y2="150" stroke="#CBD5E1" strokeWidth="3" />
            <line x1="70" y1="150" x2={70 + unrollLen} y2="150" stroke="#2563EB" strokeWidth="6" strokeLinecap="round" />
            <circle cx={70 + unrollLen} cy={150 - pxR} r={pxR} fill="#DBEAFE" stroke="#2563EB" strokeWidth="2.5" />
            <line x1={70 + unrollLen - pxR} y1={150 - pxR} x2={70 + unrollLen + pxR} y2={150 - pxR} stroke="#0F766E" strokeWidth="2" strokeDasharray="4 3" />
            <text x={70 + unrollLen / 2} y="176" textAnchor="middle" fontSize="12" fill="#1D4ED8" fontFamily="IBM Plex Mono" direction="ltr">
              C = 2πr ≈ {circ.toFixed(2)}
            </text>
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <AdvSlider label="شعاع دایره (r)" value={r} min={1} max={10} onChange={setA} />
          <AdvBox title="نسبت ثابت پی (π)">
            <div>قطر (2r): <strong className="math-ltr">{diam}</strong></div>
            <div>محیط بازشده (C): <strong className="math-ltr">{circ.toFixed(3)}</strong></div>
            <div>نسبت محیط به قطر (C/d): <strong className="math-ltr text-blue-600">{ratio.toFixed(4)} = π</strong></div>
            <div>مساحت دایره (πr²): <strong className="math-ltr">{(Math.PI * r * r).toFixed(2)}</strong></div>
          </AdvBox>
        </div>
      </div>
    );
  }

  // 6. Clock Angles
  if (mode === 'clock-angles') {
    const H = ((a - 1) % 12) + 1;
    const M = Math.min(59, Math.max(0, b));
    const hourDeg = (H % 12) * 30 + M * 0.5;
    const minDeg = M * 6;
    const rawDiff = Math.abs(hourDeg - minDeg);
    const angle = Math.min(rawDiff, 360 - rawDiff);
    const hx = 120 + 50 * Math.sin((hourDeg * Math.PI) / 180);
    const hy = 120 - 50 * Math.cos((hourDeg * Math.PI) / 180);
    const mx = 120 + 76 * Math.sin((minDeg * Math.PI) / 180);
    const my = 120 - 76 * Math.cos((minDeg * Math.PI) / 180);
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 flex justify-center">
          <svg viewBox="0 0 240 240" className="w-56 h-56">
            <circle cx="120" cy="120" r="100" fill="#F8FAFC" stroke="#334155" strokeWidth="3" />
            {Array.from({ length: 12 }).map((_, i) => {
              const deg = ((i + 1) * 30 * Math.PI) / 180;
              return (
                <text key={i} x={120 + 84 * Math.sin(deg)} y={124 - 84 * Math.cos(deg)} textAnchor="middle" fontSize="11" fontWeight="bold" fill="#475569">
                  {i + 1}
                </text>
              );
            })}
            <line x1="120" y1="120" x2={hx} y2={hy} stroke="#0F172A" strokeWidth="5" strokeLinecap="round" />
            <line x1="120" y1="120" x2={mx} y2={my} stroke="#2563EB" strokeWidth="3" strokeLinecap="round" />
            <circle cx="120" cy="120" r="5" fill="#2563EB" />
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <AdvSlider label="ساعت (H)" value={H} min={1} max={12} onChange={setA} />
          <AdvSlider label="دقیقه (M)" value={M} min={0} max={59} onChange={setB} />
          <AdvBox title="زاویه بین دو عقربه">
            <div>ساعت فعلی: <strong className="math-ltr">{String(H).padStart(2, '0')}:{String(M).padStart(2, '0')}</strong></div>
            <div>زاویه کوچک‌تر: <strong className="math-ltr text-blue-600">{angle.toFixed(1)}°</strong></div>
            <div>زاویه مکمل ۳۶۰ درجه: <strong className="math-ltr">{(360 - angle).toFixed(1)}°</strong></div>
          </AdvBox>
        </div>
      </div>
    );
  }

  // 7. Bar & Pie Chart Converter
  if (mode === 'bar-pie-chart') {
    const vals = [Math.max(1, a * 3), Math.max(1, b * 3), Math.max(1, c), Math.max(1, d)];
    const labels = ['ریاضی', 'علوم', 'ادبیات', 'ورزش'];
    const colors = ['#2563EB', '#059669', '#D97706', '#E11D48'];
    const total = vals.reduce((s, x) => s + x, 0);
    let acc = 0;
    const slices = vals.map((v, idx) => {
      const start = (acc / total) * 2 * Math.PI;
      acc += v;
      const end = (acc / total) * 2 * Math.PI;
      const x1 = 100 + 75 * Math.cos(start);
      const y1 = 100 + 75 * Math.sin(start);
      const x2 = 100 + 75 * Math.cos(end);
      const y2 = 100 + 75 * Math.sin(end);
      const large = end - start > Math.PI ? 1 : 0;
      const deg = (v / total) * 360;
      return { path: `M 100 100 L ${x1} ${y1} A 75 75 0 ${large} 1 ${x2} ${y2} Z`, color: colors[idx], label: labels[idx], v, deg };
    });
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <svg viewBox="0 0 200 200" className="w-48 h-48 mx-auto">
            {slices.map((s) => (
              <path key={s.label} d={s.path} fill={s.color} stroke="#FFFFFF" strokeWidth="2" />
            ))}
          </svg>
          <div className="space-y-2 text-xs">
            {slices.map((s) => (
              <div key={s.label} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800">
                <span className="flex items-center gap-2 font-bold">
                  <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: s.color }} />
                  {s.label}
                </span>
                <span className="math-ltr">{s.v} نفر · {s.deg.toFixed(1)}°</span>
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-4 space-y-3">
          <AdvSlider label="فراوانی ریاضی (×3)" value={a} min={1} max={10} onChange={setA} />
          <AdvSlider label="فراوانی علوم (×3)" value={b} min={1} max={10} onChange={setB} />
          <AdvSlider label="فراوانی ادبیات" value={c} min={1} max={30} onChange={setC} />
          <AdvSlider label="فراوانی ورزش" value={d} min={1} max={30} onChange={setD} />
          <AdvBox title="مجموع کل داده‌ها">
            <div>کل فراوانی: <strong className="math-ltr">{total}</strong> (معادل ۳۶۰ درجه)</div>
          </AdvBox>
        </div>
      </div>
    );
  }

  // 8. Repeating vs Terminating Decimal
  if (mode === 'repeating-decimal') {
    const num = Math.max(1, a);
    const den = Math.max(2, b);
    const g = gcdWithSteps(num, den).gcd;
    const simpN = num / g;
    const simpD = den / g;
    let rem = simpD;
    while (rem % 2 === 0) rem /= 2;
    while (rem % 5 === 0) rem /= 5;
    const isTerminating = rem === 1;
    const dec = (simpN / simpD).toFixed(8);
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-4">
          <div className="p-5 rounded-xl bg-slate-900 text-white text-center space-y-2">
            <div className="text-xs text-slate-400">کسر ساده‌شده و نمایش اعشاری</div>
            <div className="text-3xl font-bold math-ltr">
              {simpN}/{simpD} = {isTerminating ? Number(dec) : `${dec}...`}
            </div>
          </div>
          <div className={`p-4 rounded-xl text-sm font-bold ${isTerminating ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300' : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'}`}>
            {isTerminating
              ? `اعشار مختوم: مخرج ساده‌شده (${simpD}) فقط شامل عوامل اول ۲ و ۵ است.`
              : `اعشار متناوب: مخرج ساده‌شده (${simpD}) دارای عامل اول غیر از ۲ و ۵ (مثل ${rem}) است.`}
          </div>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <AdvSlider label="صورت کسر" value={num} min={1} max={25} onChange={setA} />
          <AdvSlider label="مخرج کسر" value={den} min={2} max={24} onChange={setB} />
          <AdvBox title="تحلیل مخرج">
            <div>ب.م.م صورت و مخرج: <strong className="math-ltr">{g}</strong></div>
            <div>نوع عدد: <strong>گویا ({isTerminating ? 'مختوم' : 'متناوب'})</strong></div>
          </AdvBox>
        </div>
      </div>
    );
  }

  // 9. Scientific Notation Ops
  if (mode === 'scientific-ops') {
    const m1 = Math.max(1, a);
    const e1 = b - 4;
    const m2 = Math.max(1, c);
    const e2 = d - 4;
    const rawM = flagA ? m1 * m2 : m1 / m2;
    const rawE = flagA ? e1 + e2 : e1 - e2;
    const normExp = rawE + Math.floor(Math.log10(rawM));
    const normMant = rawM / Math.pow(10, Math.floor(Math.log10(rawM)));
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex gap-2">
            <button type="button" onClick={() => setFlagA(true)} className={`px-4 py-2 text-xs font-bold rounded-xl cursor-pointer ${flagA ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>ضرب (×)</button>
            <button type="button" onClick={() => setFlagA(false)} className={`px-4 py-2 text-xs font-bold rounded-xl cursor-pointer ${!flagA ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>تقسیم (÷)</button>
          </div>
          <div className="p-5 rounded-xl bg-slate-900 text-white text-center space-y-2 math-ltr">
            <div className="text-sm text-slate-300">({m1} × 10^{e1}) {flagA ? '×' : '÷'} ({m2} × 10^{e2})</div>
            <div className="text-lg text-amber-300">= {rawM.toFixed(2)} × 10^{rawE}</div>
            <div className="text-2xl font-bold text-emerald-300">استاندارد: {normMant.toFixed(2)} × 10^{normExp}</div>
          </div>
        </div>
        <div className="lg:col-span-4 space-y-3">
          <AdvSlider label="ضریب اول" value={m1} min={1} max={9} onChange={setA} />
          <AdvSlider label="توان ۱۰ اول" value={e1} min={-3} max={6} onChange={(v) => setB(v + 4)} />
          <AdvSlider label="ضریب دوم" value={m2} min={1} max={9} onChange={setC} />
          <AdvSlider label="توان ۱۰ دوم" value={e2} min={-3} max={6} onChange={(v) => setD(v + 4)} />
        </div>
      </div>
    );
  }

  // 10. Polynomial Tiles
  if (mode === 'polynomial-tiles') {
    const x2 = a;
    const x1 = b;
    const u = c;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-5">
          <div className="flex flex-wrap gap-3 items-end">
            {Array.from({ length: x2 }).map((_, i) => (
              <div key={`x2-${i}`} className="w-16 h-16 rounded-xl bg-blue-600 text-white font-bold math-ltr flex items-center justify-center text-sm shadow-xs">x²</div>
            ))}
            {Array.from({ length: x1 }).map((_, i) => (
              <div key={`x1-${i}`} className="w-8 h-16 rounded-lg bg-emerald-600 text-white font-bold math-ltr flex items-center justify-center text-xs shadow-xs">x</div>
            ))}
            {Array.from({ length: u }).map((_, i) => (
              <div key={`u-${i}`} className="w-8 h-8 rounded-lg bg-amber-500 text-white font-bold math-ltr flex items-center justify-center text-xs shadow-xs">1</div>
            ))}
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 text-center text-lg font-bold math-ltr">
            P(x) = {x2}x² + {x1}x + {u} ··· P(2) = {x2 * 4 + x1 * 2 + u}
          </div>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <AdvSlider label="تعداد کاشی x²" value={x2} min={1} max={4} onChange={setA} />
          <AdvSlider label="تعداد کاشی x" value={x1} min={0} max={6} onChange={setB} />
          <AdvSlider label="تعداد کاشی واحد (1)" value={u} min={0} max={8} onChange={setC} />
          <AdvBox title="مقدار عددی چندجمله‌ای">
            <div>به ازای x = 3: <strong className="math-ltr">{x2 * 9 + x1 * 3 + u}</strong></div>
          </AdvBox>
        </div>
      </div>
    );
  }

  // 11. Translation & Rotation
  if (mode === 'translation-rotation') {
    const dx = a - 3;
    const dy = b - 3;
    const rotDeg = (c % 4) * 90;
    const rad = (rotDeg * Math.PI) / 180;
    const basePts: [number, number][] = [[1, 1], [3, 1], [1, 3]];
    const transform = ([x, y]: [number, number]): [number, number] => {
      const rx = Math.round(x * Math.cos(rad) - y * Math.sin(rad));
      const ry = Math.round(x * Math.sin(rad) + y * Math.cos(rad));
      return [rx + dx, ry + dy];
    };
    const newPts = basePts.map(transform);
    const toSvg = ([x, y]: [number, number]) => `${160 + x * 22},${130 - y * 22}`;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900">
          <svg viewBox="0 0 320 260" className="w-full h-60">
            <line x1="20" y1="130" x2="300" y2="130" stroke="#94A3B8" strokeWidth="1.5" />
            <line x1="160" y1="15" x2="160" y2="245" stroke="#94A3B8" strokeWidth="1.5" />
            <polygon points={basePts.map(toSvg).join(' ')} fill="#CBD5E1" fillOpacity="0.6" stroke="#475569" strokeWidth="2" />
            <polygon points={newPts.map(toSvg).join(' ')} fill="#3B82F6" fillOpacity="0.45" stroke="#1D4ED8" strokeWidth="2.5" />
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <AdvSlider label="انتقال افقی (dx)" value={dx} min={-3} max={3} onChange={(v) => setA(v + 3)} />
          <AdvSlider label="انتقال عمودی (dy)" value={dy} min={-3} max={3} onChange={(v) => setB(v + 3)} />
          <AdvSlider label="دوران حول مبدأ (×90°)" value={c % 4} min={0} max={3} onChange={setC} />
          <AdvBox title="مختصات رئوس جدید">
            <div className="math-ltr">{newPts.map((p) => `(${p[0]},${p[1]})`).join(' · ')}</div>
          </AdvBox>
        </div>
      </div>
    );
  }

  // 12. Median, Altitude & Centroid
  if (mode === 'median-altitude') {
    const topX = 110 + a * 26;
    const topY = 40;
    const bx = 60, by = 190, cx = 340, cy = 190;
    const midBCx = (bx + cx) / 2;
    const gx = (topX + bx + cx) / 3;
    const gy = (topY + by + cy) / 3;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900">
          <svg viewBox="0 0 400 220" className="w-full h-56">
            <polygon points={`${topX},${topY} ${bx},${by} ${cx},${cy}`} fill="#EFF6FF" stroke="#1E3A8A" strokeWidth="2.5" />
            <line x1={topX} y1={topY} x2={midBCx} y2={by} stroke="#059669" strokeWidth="2" />
            <line x1={topX} y1={topY} x2={topX} y2={by} stroke="#E11D48" strokeWidth="2" strokeDasharray="5 4" />
            <circle cx={gx} cy={gy} r="5" fill="#059669" />
            <text x={gx + 8} y={gy} fontSize="11" fontWeight="bold" fill="#059669">G (مرکز ثقل)</text>
            <text x={topX} y={topY - 8} textAnchor="middle" fontSize="12" fontWeight="bold" fill="#1E3A8A">A</text>
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <AdvSlider label="جابه‌جایی افقی رأس A" value={a} min={0} max={8} onChange={setA} />
          <AdvBox title="راهنمای خطوط مثلث">
            <div>خط سبز: <strong>میانه (وصل رأس به وسط ضلع مقابل)</strong></div>
            <div>خط‌چین قرمز: <strong>ارتفاع (عمود بر قاعده)</strong></div>
            <div>نقطه G: <strong>مرکز ثقل با نسبت ۲ به ۱</strong></div>
          </AdvBox>
        </div>
      </div>
    );
  }

  // 13. Inscribed Quadrilateral
  if (mode === 'inscribed-quad') {
    const angA = Math.max(45, Math.min(135, extra));
    const angC = 180 - angA;
    const angB = Math.max(50, Math.min(130, 50 + a * 10));
    const angD = 180 - angB;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 flex justify-center">
          <svg viewBox="0 0 260 220" className="w-64 h-56">
            <circle cx="130" cy="110" r="85" fill="#F8FAFC" stroke="#64748B" strokeWidth="2" />
            <polygon points="130,25 210,85 155,192 52,140" fill="#DBEAFE" fillOpacity="0.65" stroke="#2563EB" strokeWidth="2.5" />
            <text x="130" y="18" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#1D4ED8">A = {angA}°</text>
            <text x="220" y="88" fontSize="11" fontWeight="bold" fill="#059669">B = {angB}°</text>
            <text x="155" y="210" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#1D4ED8">C = {angC}°</text>
            <text x="14" y="144" fontSize="11" fontWeight="bold" fill="#059669">D = {angD}°</text>
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <AdvSlider label="زاویه A" value={angA} min={45} max={135} unit="°" onChange={setExtra} />
          <AdvSlider label="تنظیم زاویه B" value={a} min={0} max={8} onChange={setA} />
          <AdvBox title="قضیه چهارضلعی محاطی">
            <div><span className="math-ltr font-bold">A + C = {angA}° + {angC}° = 180°</span></div>
            <div><span className="math-ltr font-bold">B + D = {angB}° + {angD}° = 180°</span></div>
          </AdvBox>
        </div>
      </div>
    );
  }

  // 14. Stem and Leaf Plot
  if (mode === 'stem-leaf-plot') {
    const scores = [12, 14, 15, 15, 17, 18, 19, 20, 10 + a, 12 + b, 11 + c].sort((x, y) => x - y);
    const stems = [1, 2];
    const median = scores[Math.floor(scores.length / 2)];
    const mean = scores.reduce((s, x) => s + x, 0) / scores.length;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-4">
          <div className="text-xs font-bold text-slate-500">نمودار ساقه (دهگان) و برگ (یکان) نمرات ریاضی</div>
          <div className="divide-y divide-slate-200 dark:divide-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden math-ltr">
            {stems.map((st) => {
              const leaves = scores.filter((s) => Math.floor(s / 10) === st).map((s) => s % 10);
              return (
                <div key={st} className="grid grid-cols-12 text-sm">
                  <div className="col-span-3 p-3 bg-blue-50 dark:bg-blue-950/50 font-black text-center text-blue-700 dark:text-blue-300 border-l border-slate-200 dark:border-slate-700">
                    {st}
                  </div>
                  <div className="col-span-9 p-3 flex flex-wrap gap-2 font-bold text-slate-900 dark:text-white">
                    {leaves.length > 0 ? leaves.map((lv, idx) => <span key={idx} className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">{lv}</span>) : '—'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="lg:col-span-4 space-y-3">
          <AdvSlider label="نمره متغیر ۱ (10 + a)" value={a} min={0} max={10} onChange={setA} />
          <AdvSlider label="نمره متغیر ۲ (12 + b)" value={b} min={0} max={8} onChange={setB} />
          <AdvSlider label="نمره متغیر ۳ (11 + c)" value={c} min={0} max={9} onChange={setC} />
          <AdvBox title="شاخص‌های آماری">
            <div>میانه: <strong className="math-ltr">{median}</strong></div>
            <div>میانگین: <strong className="math-ltr">{mean.toFixed(2)}</strong></div>
          </AdvBox>
        </div>
      </div>
    );
  }

  // 15. Real Intervals Operations
  if (mode === 'set-intervals-ops') {
    const a1 = Math.min(a - 5, b);
    const a2 = Math.max(a - 5, b);
    const b1 = Math.min(c - 2, d);
    const b2 = Math.max(c - 2, d);
    const interL = Math.max(a1, b1);
    const interR = Math.min(a2, b2);
    const hasInter = interL <= interR;
    const toX = (v: number) => 220 + v * 22;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900">
          <svg viewBox="0 0 440 160" className="w-full h-44">
            <line x1="20" y1="120" x2="420" y2="120" stroke="#94A3B8" strokeWidth="2" />
            {[-8, -4, 0, 4, 8].map((t) => (
              <text key={t} x={toX(t)} y="142" textAnchor="middle" fontSize="11" fill="#64748B" direction="ltr">{t}</text>
            ))}
            <line x1={toX(a1)} y1="45" x2={toX(a2)} y2="45" stroke="#2563EB" strokeWidth="6" />
            <circle cx={toX(a1)} cy="45" r="5" fill={flagA ? '#2563EB' : '#FFFFFF'} stroke="#2563EB" strokeWidth="2" />
            <circle cx={toX(a2)} cy="45" r="5" fill="#2563EB" />
            <line x1={toX(b1)} y1="80" x2={toX(b2)} y2="80" stroke="#059669" strokeWidth="6" />
            <circle cx={toX(b1)} cy="80" r="5" fill={flagB ? '#059669' : '#FFFFFF'} stroke="#059669" strokeWidth="2" />
            <circle cx={toX(b2)} cy="80" r="5" fill="#059669" />
            {hasInter && <line x1={toX(interL)} y1="120" x2={toX(interR)} y2="120" stroke="#E11D48" strokeWidth="7" />}
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-3">
          <AdvSlider label="شروع A" value={a1} min={-6} max={4} onChange={(v) => setA(v + 5)} />
          <AdvSlider label="پایان A" value={a2} min={-2} max={8} onChange={setB} />
          <AdvSlider label="شروع B" value={b1} min={-4} max={5} onChange={(v) => setC(v + 2)} />
          <AdvSlider label="پایان B" value={b2} min={0} max={8} onChange={setD} />
          <div className="flex gap-2">
            <button type="button" onClick={() => setFlagA(!flagA)} className="px-2.5 py-1 text-[11px] font-bold bg-slate-100 dark:bg-slate-800 rounded-lg cursor-pointer">
              شروع A: {flagA ? 'بسته [' : 'باز ('}
            </button>
            <button type="button" onClick={() => setFlagB(!flagB)} className="px-2.5 py-1 text-[11px] font-bold bg-slate-100 dark:bg-slate-800 rounded-lg cursor-pointer">
              شروع B: {flagB ? 'بسته [' : 'باز ('}
            </button>
          </div>
          <AdvBox title="اشتراک دو بازه (A ∩ B)">
            <div className="math-ltr font-bold">{hasInter ? `[${interL}, ${interR}]` : '∅ (تهی)'}</div>
          </AdvBox>
        </div>
      </div>
    );
  }

  // 16. Common Term Identity (x+a)(x+b)
  if (mode === 'common-term-identity') {
    const x = 5;
    const p = Math.max(1, a);
    const q = Math.max(1, b);
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 flex flex-col items-center gap-4">
          <svg viewBox="0 0 320 220" className="w-full max-w-md h-52">
            <rect x="40" y="20" width="140" height="110" fill="#DBEAFE" stroke="#2563EB" strokeWidth="2" />
            <rect x="180" y="20" width={p * 18} height="110" fill="#D1FAE5" stroke="#059669" strokeWidth="2" />
            <rect x="40" y="130" width="140" height={q * 14} fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
            <rect x="180" y="130" width={p * 18} height={q * 14} fill="#FCE7F3" stroke="#DB2777" strokeWidth="2" />
            <text x="110" y="80" textAnchor="middle" fontSize="14" fontWeight="bold" fill="#1D4ED8">x²</text>
            <text x={180 + p * 9} y="80" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#047857">{p}x</text>
            <text x="110" y={130 + q * 7 + 4} textAnchor="middle" fontSize="12" fontWeight="bold" fill="#B45309">{q}x</text>
            <text x={180 + p * 9} y={130 + q * 7 + 4} textAnchor="middle" fontSize="12" fontWeight="bold" fill="#BE185D">{p * q}</text>
          </svg>
          <div className="text-sm font-bold math-ltr">
            (x + {p})(x + {q}) = x² + {p + q}x + {p * q}
          </div>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <AdvSlider label="عدد a" value={p} min={1} max={5} onChange={setA} />
          <AdvSlider label="عدد b" value={q} min={1} max={5} onChange={setB} />
          <AdvBox title="آزمون عددی به ازای x = 5">
            <div className="math-ltr">({x}+{p})({x}+{q}) = {(x + p) * (x + q)}</div>
            <div className="math-ltr">{x * x} + {(p + q) * x} + {p * q} = {x * x + (p + q) * x + p * q}</div>
          </AdvBox>
        </div>
      </div>
    );
  }

  // 17. Cube Sum / Difference Visual
  if (mode === 'cube-sum-visual') {
    const p = Math.max(1, a);
    const q = Math.max(1, b);
    const sumCubed = Math.pow(p + q, 3);
    const cubesSum = Math.pow(p, 3) + Math.pow(q, 3);
    const diffMissing = sumCubed - cubesSum;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-center">
            <div className="p-5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800">
              <div className="text-xs text-slate-500">مکعب مجموع (a + b)³</div>
              <div className="text-3xl font-black math-ltr text-blue-700 dark:text-blue-300 mt-1">{sumCubed}</div>
            </div>
            <div className="p-5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800">
              <div className="text-xs text-slate-500">مجموع مکعب‌ها a³ + b³</div>
              <div className="text-3xl font-black math-ltr text-rose-700 dark:text-rose-300 mt-1">{cubesSum}</div>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-900 text-white text-center text-xs sm:text-sm math-ltr space-y-1">
            <div>a³ + b³ = (a + b)(a² - ab + b²) = ({p + q})({p * p - p * q + q * q}) = {cubesSum}</div>
            <div className="text-amber-300">اختلاف 3ab(a+b) = {diffMissing}</div>
          </div>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <AdvSlider label="مقدار a" value={p} min={1} max={6} onChange={setA} />
          <AdvSlider label="مقدار b" value={q} min={1} max={6} onChange={setB} />
          <AdvBox title="نکته طلایی اتحاد مکعب">
            <div>هیچ‌گاه (a+b)³ را برابر a³+b³ ننویسید! جمله میانی 3a²b + 3ab² برابر <strong className="math-ltr">{diffMissing}</strong> است.</div>
          </AdvBox>
        </div>
      </div>
    );
  }

  // 18. Right Triangle Trigonometry
  if (mode === 'trig-right-triangle') {
    const theta = Math.max(15, Math.min(75, a));
    const hyp = Math.max(4, b);
    const rad = (theta * Math.PI) / 180;
    const opp = hyp * Math.sin(rad);
    const adj = hyp * Math.cos(rad);
    const scale = 15;
    const x0 = 60, y0 = 185;
    const x1 = x0 + adj * scale;
    const y2 = y0 - opp * scale;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900">
          <svg viewBox="0 0 360 220" className="w-full h-56">
            <polygon points={`${x0},${y0} ${x1},${y0} ${x1},${y2}`} fill="#EFF6FF" stroke="#2563EB" strokeWidth="2.5" />
            <rect x={x1 - 12} y={y0 - 12} width="12" height="12" fill="none" stroke="#1E3A8A" strokeWidth="1.5" />
            <text x={(x0 + x1) / 2} y={y0 + 18} textAnchor="middle" fontSize="11" fill="#0F172A">مجاور = {adj.toFixed(2)}</text>
            <text x={x1 + 8} y={(y0 + y2) / 2} fontSize="11" fill="#059669">مقابل = {opp.toFixed(2)}</text>
            <text x={(x0 + x1) / 2 - 22} y={(y0 + y2) / 2 - 8} fontSize="11" fontWeight="bold" fill="#2563EB">وتر = {hyp}</text>
            <text x={x0 + 26} y={y0 - 8} fontSize="11" fontWeight="bold" fill="#E11D48">{theta}°</text>
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <AdvSlider label="زاویه حاده θ" value={theta} min={15} max={75} unit="°" onChange={setA} />
          <AdvSlider label="طول وتر" value={hyp} min={4} max={14} onChange={setB} />
          <AdvBox title="نسبت‌های مثلثاتی">
            <div className="math-ltr">sin({theta}°) = {Math.sin(rad).toFixed(3)}</div>
            <div className="math-ltr">cos({theta}°) = {Math.cos(rad).toFixed(3)}</div>
            <div className="math-ltr">tan({theta}°) = {Math.tan(rad).toFixed(3)}</div>
          </AdvBox>
        </div>
      </div>
    );
  }

  // 19. Line From Two Points
  if (mode === 'line-from-two-points') {
    const x1 = a - 5;
    const y1 = b - 4;
    const x2 = x1 === c - 1 ? c : c - 1;
    const y2 = d - 2;
    const slope = (y2 - y1) / (x2 - x1);
    const intercept = y1 - slope * x1;
    const toSvg = (x: number, y: number): [number, number] => [170 + x * 22, 120 - y * 22];
    const [sx1, sy1] = toSvg(-6, slope * -6 + intercept);
    const [sx2, sy2] = toSvg(6, slope * 6 + intercept);
    const [px1, py1] = toSvg(x1, y1);
    const [px2, py2] = toSvg(x2, y2);
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900">
          <svg viewBox="0 0 340 240" className="w-full h-60">
            <line x1="20" y1="120" x2="320" y2="120" stroke="#94A3B8" strokeWidth="1.5" />
            <line x1="170" y1="10" x2="170" y2="230" stroke="#94A3B8" strokeWidth="1.5" />
            <line x1={sx1} y1={sy1} x2={sx2} y2={sy2} stroke="#2563EB" strokeWidth="2.5" />
            <circle cx={px1} cy={py1} r="6" fill="#059669" />
            <circle cx={px2} cy={py2} r="6" fill="#E11D48" />
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-3">
          <AdvSlider label="x₁" value={x1} min={-4} max={2} onChange={(v) => setA(v + 5)} />
          <AdvSlider label="y₁" value={y1} min={-3} max={4} onChange={(v) => setB(v + 4)} />
          <AdvSlider label="x₂" value={x2} min={-2} max={5} onChange={(v) => setC(v + 1)} />
          <AdvSlider label="y₂" value={y2} min={-3} max={5} onChange={(v) => setD(v + 2)} />
          <AdvBox title="معادله خط y = mx + b">
            <div className="math-ltr font-bold">m = {slope.toFixed(2)} · b = {intercept.toFixed(2)}</div>
            <div className="math-ltr text-blue-600 font-bold">y = {slope.toFixed(2)}x {intercept >= 0 ? '+' : '-'} {Math.abs(intercept).toFixed(2)}</div>
          </AdvBox>
        </div>
      </div>
    );
  }

  // 20. Frustum Slice (Cone Cross-Section)
  const R = Math.max(3, a + 2);
  const H = Math.max(6, b + 4);
  const cutRatio = Math.max(0.2, Math.min(0.8, c / 10));
  const rTop = R * cutRatio;
  const hTop = H * cutRatio;
  const volFull = (Math.PI * R * R * H) / 3;
  const volTop = (Math.PI * rTop * rTop * hTop) / 3;
  const volFrustum = volFull - volTop;
  const cutY = 30 + cutRatio * 150;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 flex justify-center">
        <svg viewBox="0 0 320 210" className="w-72 h-52">
          <polygon points={`160,30 ${160 - R * 12},180 ${160 + R * 12},180`} fill="#DBEAFE" stroke="#2563EB" strokeWidth="2" />
          <polygon points={`160,30 ${160 - rTop * 12},${cutY} ${160 + rTop * 12},${cutY}`} fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
          <line x1="40" y1={cutY} x2="280" y2={cutY} stroke="#E11D48" strokeWidth="2" strokeDasharray="5 4" />
        </svg>
      </div>
      <div className="lg:col-span-4 space-y-4">
        <AdvSlider label="شعاع قاعده بزرگ (R)" value={R} min={3} max={9} onChange={(v) => setA(v - 2)} />
        <AdvSlider label="ارتفاع کل مخروط (H)" value={H} min={6} max={14} onChange={(v) => setB(v - 4)} />
        <AdvSlider label="محل برش از رأس (×10٪)" value={Math.round(cutRatio * 10)} min={2} max={8} onChange={setC} />
        <AdvBox title="محاسبه حجم‌ها">
          <div>شعاع مقطع بالایی: <strong className="math-ltr">{rTop.toFixed(2)}</strong></div>
          <div>حجم کل مخروط: <strong className="math-ltr">{volFull.toFixed(1)}</strong></div>
          <div>حجم مخروط ناقص (پایینی): <strong className="math-ltr text-blue-600">{volFrustum.toFixed(1)}</strong></div>
        </AdvBox>
      </div>
    </div>
  );
}
