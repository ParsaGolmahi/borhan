import { useState } from 'react';
import type { LabEngineType } from '../../math/labsCatalog';

export type ExtendedLabEngineType = Extract<
  LabEngineType,
  | 'ratio-proportion'
  | 'percent-change'
  | 'map-scale'
  | 'algebra-machine'
  | 'distributive-area'
  | 'triangle-inequality'
  | 'exterior-angle'
  | 'composite-area'
  | 'divisibility-tester'
  | 'inequality-line'
  | 'angle-bisector'
  | 'midpoint-segment'
  | 'distance-formula'
  | 'tree-probability'
  | 'range-outliers'
  | 'regular-tessellation'
  | 'linear-function-table'
  | 'circle-tangents'
  | 'pyramid-net'
  | 'venn-complement'
>;

function RangeControl({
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
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-600 dark:text-slate-300">{label}</span>
        <span className="math-ltr font-bold text-slate-900 dark:text-slate-100">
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

function InfoBox({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5 text-xs">
      <div className="font-semibold text-slate-500 dark:text-slate-400">{title}</div>
      <div className="text-slate-900 dark:text-slate-100 space-y-1">{children}</div>
    </div>
  );
}

export function ExtendedLabRenderer({ mode }: { mode: ExtendedLabEngineType }) {
  const [v1, setV1] = useState(
    mode === 'percent-change'
      ? 200000
      : mode === 'divisibility-tester'
      ? 252
      : mode === 'exterior-angle'
      ? 55
      : mode === 'angle-bisector'
      ? 70
      : mode === 'regular-tessellation'
      ? 6
      : mode === 'circle-tangents'
      ? 5
      : 4
  );
  const [v2, setV2] = useState(
    mode === 'percent-change'
      ? 25
      : mode === 'exterior-angle'
      ? 65
      : mode === 'circle-tangents'
      ? 13
      : mode === 'map-scale'
      ? 100000
      : 6
  );
  const [v3, setV3] = useState(mode === 'triangle-inequality' ? 7 : 3);
  const [v4, setV4] = useState(5);
  const [toggle, setToggle] = useState(false);

  if (mode === 'ratio-proportion') {
    const a = Math.max(1, v1);
    const b = Math.max(1, v2);
    const k = Math.max(1, v3);
    const c = a * k;
    const d = b * k;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
          <div className="p-5 rounded-xl bg-slate-900 text-white text-center math-ltr text-2xl font-bold">
            {a} / {b} = {c} / {d}
          </div>
          <div className="grid grid-cols-5 gap-2 text-center text-xs">
            {[1, 2, 3, 4, 5].map((m) => (
              <div
                key={m}
                className={`p-3 rounded-xl border ${
                  m === k
                    ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-400 font-bold text-blue-700 dark:text-blue-300'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="math-ltr text-sm">{a * m}</div>
                <div className="border-t border-slate-300 dark:border-slate-600 my-1" />
                <div className="math-ltr text-sm">{b * m}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <RangeControl label="مقدار اول (a)" value={a} min={1} max={9} onChange={setV1} />
          <RangeControl label="مقدار دوم (b)" value={b} min={1} max={9} onChange={setV2} />
          <RangeControl label="ضریب تناسب (k)" value={k} min={1} max={5} onChange={setV3} />
          <InfoBox title="طرفین در وسطین">
            <div className="math-ltr font-bold text-blue-600 dark:text-blue-400">
              {a} × {d} = {a * d}  |  {b} × {c} = {b * c}
            </div>
          </InfoBox>
        </div>
      </div>
    );
  }

  if (mode === 'percent-change') {
    const base = Math.max(10000, v1);
    const pct = Math.max(0, Math.min(90, v2));
    const delta = Math.round((base * pct) / 100);
    const finalVal = toggle ? base + delta : base - delta;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setToggle(false)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                !toggle ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              تخفیف (کاهش)
            </button>
            <button
              type="button"
              onClick={() => setToggle(true)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                toggle ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              افزایش (مالیات / سود)
            </button>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
              <span>مبلغ پایه: {base.toLocaleString('fa-IR')} تومان</span>
              <span>
                {toggle ? '+' : '-'}
                {pct}٪ ({delta.toLocaleString('fa-IR')} تومان)
              </span>
            </div>
            <div className="h-8 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-hidden flex">
              <div
                className="bg-blue-600 h-full transition-all"
                style={{ width: `${toggle ? Math.round((100 / (100 + pct)) * 100) : 100 - pct}%` }}
              />
              <div
                className={`${toggle ? 'bg-emerald-500' : 'bg-amber-400'} h-full transition-all`}
                style={{ width: `${toggle ? Math.round((pct / (100 + pct)) * 100) : pct}%` }}
              />
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-center">
            <div className="text-xs text-slate-500 dark:text-slate-400">مبلغ نهایی پس از اعمال درصد</div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {finalVal.toLocaleString('fa-IR')} تومان
            </div>
          </div>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <RangeControl label="مبلغ اولیه (تومان)" value={base} min={50000} max={500000} step={25000} onChange={setV1} />
          <RangeControl label="نرخ درصد" value={pct} min={5} max={80} step={5} unit="%" onChange={setV2} />
          <InfoBox title="فرمول محاسبه">
            <div className="math-ltr">
              Final = Base × ({toggle ? `100 + ${pct}` : `100 - ${pct}`}) / 100
            </div>
          </InfoBox>
        </div>
      </div>
    );
  }

  if (mode === 'map-scale') {
    const cm = Math.max(1, v1);
    const scaleDen = Math.max(10000, v2);
    const realCm = cm * scaleDen;
    const realKm = realCm / 100000;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
          <svg viewBox="0 0 480 150" className="w-full h-36">
            <line x1="40" y1="80" x2={40 + cm * 35} y2="80" stroke="#2563EB" strokeWidth="6" strokeLinecap="round" />
            <circle cx="40" cy="80" r="7" fill="#2563EB" />
            <circle cx={40 + cm * 35} cy="80" r="7" fill="#059669" />
            <text x={40 + (cm * 35) / 2} y="55" textAnchor="middle" fontSize="13" fontWeight="700" fill="#2563EB" fontFamily="IBM Plex Mono">
              {cm} cm (نقشه)
            </text>
            <text x={40 + (cm * 35) / 2} y="118" textAnchor="middle" fontSize="13" fontWeight="700" fill="#059669" fontFamily="IBM Plex Mono">
              = {realKm.toFixed(2)} km (واقعی)
            </text>
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <RangeControl label="فاصله روی نقشه (سانتی‌متر)" value={cm} min={1} max={11} onChange={setV1} unit=" cm" />
          <RangeControl label="مخرج مقیاس (1 : N)" value={scaleDen} min={25000} max={250000} step={25000} onChange={setV2} />
          <InfoBox title="تبدیل واحد">
            <div className="math-ltr">{cm} × {scaleDen.toLocaleString('en-US')} cm = {realKm.toFixed(2)} km</div>
          </InfoBox>
        </div>
      </div>
    );
  }

  if (mode === 'divisibility-tester') {
    const n = Math.max(10, Math.min(999, Math.round(v1)));
    const digits = String(n).split('').map(Number);
    const sumDigits = digits.reduce((s, d) => s + d, 0);
    const divisors = [2, 3, 4, 5, 6, 9, 10];
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
          <div className="text-center">
            <div className="text-4xl font-extrabold math-ltr text-blue-600 dark:text-blue-400">{n}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              مجموع ارقام: {digits.join(' + ')} = {sumDigits} · رقم یکان: {n % 10}
            </div>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
            {divisors.map((d) => {
              const ok = n % d === 0;
              return (
                <div
                  key={d}
                  className={`p-3 rounded-xl text-center border text-xs font-bold ${
                    ok
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400'
                  }`}
                >
                  <div className="text-base math-ltr">{d}</div>
                  <div>{ok ? 'بخش‌پذیر' : 'خیر'}</div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <RangeControl label="عدد مورد بررسی" value={n} min={12} max={990} step={1} onChange={setV1} />
          <InfoBox title="تعداد مقسوم‌علیه‌ها در مجموعه بالا">
            <div className="font-bold">{divisors.filter((d) => n % d === 0).join('، ') || 'هیچ‌کدام'}</div>
          </InfoBox>
        </div>
      </div>
    );
  }

  if (mode === 'algebra-machine') {
    const a = v1;
    const b = v2;
    const x = v3;
    const out = a * x + b;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row items-center justify-around gap-4 min-h-[220px]">
          <div className="px-5 py-3 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-center">
            <div className="text-[11px] text-blue-600 dark:text-blue-400">ورودی x</div>
            <div className="text-2xl font-bold math-ltr">{x}</div>
          </div>
          <div className="px-6 py-5 rounded-2xl bg-slate-900 text-white text-center space-y-1">
            <div className="text-[11px] text-slate-400">قاعده ماشین جبری</div>
            <div className="text-xl font-bold math-ltr">
              {a}x {b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}
            </div>
            <div className="text-xs text-emerald-300 math-ltr">
              = ({a})({x}) + ({b})
            </div>
          </div>
          <div className="px-5 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-center">
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400">خروجی نهایی</div>
            <div className="text-2xl font-bold math-ltr">{out}</div>
          </div>
        </div>
        <div className="lg:col-span-4 space-y-3.5">
          <RangeControl label="ورودی (x)" value={x} min={-6} max={8} onChange={setV3} />
          <RangeControl label="ضریب (a)" value={a} min={-5} max={6} onChange={setV1} />
          <RangeControl label="عدد ثابت (b)" value={b} min={-8} max={8} onChange={setV2} />
        </div>
      </div>
    );
  }

  if (mode === 'distributive-area') {
    const a = Math.max(1, v1);
    const b = Math.max(1, v2);
    const c = Math.max(1, v3);
    const scale = 280 / (b + c);
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col items-center gap-4">
          <svg viewBox="0 0 340 190" className="w-full max-w-[380px] h-48">
            <g transform="translate(30,25)">
              <rect x="0" y="0" width={b * scale} height={Math.min(130, a * 20)} fill="rgba(37,99,235,0.2)" stroke="#2563EB" strokeWidth="2" />
              <rect x={b * scale} y="0" width={c * scale} height={Math.min(130, a * 20)} fill="rgba(16,185,129,0.2)" stroke="#059669" strokeWidth="2" />
              <text x={(b * scale) / 2} y={Math.min(130, a * 20) / 2 + 5} textAnchor="middle" fontSize="13" fontWeight="700" fill="#1D4ED8" fontFamily="IBM Plex Mono">
                {a}×{b} = {a * b}
              </text>
              <text x={b * scale + (c * scale) / 2} y={Math.min(130, a * 20) / 2 + 5} textAnchor="middle" fontSize="13" fontWeight="700" fill="#047857" fontFamily="IBM Plex Mono">
                {a}×{c} = {a * c}
              </text>
            </g>
          </svg>
          <div className="math-ltr text-base font-bold text-slate-900 dark:text-white">
            {a}({b} + {c}) = {a * b} + {a * c} = {a * (b + c)}
          </div>
        </div>
        <div className="lg:col-span-4 space-y-3.5">
          <RangeControl label="ارتفاع مستطیل (a)" value={a} min={1} max={6} onChange={setV1} />
          <RangeControl label="عرض بخش اول (b)" value={b} min={1} max={8} onChange={setV2} />
          <RangeControl label="عرض بخش دوم (c)" value={c} min={1} max={8} onChange={setV3} />
        </div>
      </div>
    );
  }

  if (mode === 'inequality-line') {
    const a = v1 === 0 ? 1 : v1;
    const b = v2;
    const c = v3;
    const bound = (c - b) / a;
    const flipped = a < 0;
    const clamped = Math.max(-8, Math.min(8, bound));
    const toX = (n: number) => 240 + n * 24;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="text-center math-ltr font-bold text-lg text-slate-900 dark:text-white">
            {a}x {b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`} &gt; {c}  ⇒  x {flipped ? '<' : '>'} {bound.toFixed(2)}
          </div>
          <svg viewBox="0 0 480 120" className="w-full h-32">
            <line x1="20" y1="65" x2="460" y2="65" stroke="#64748B" strokeWidth="2" />
            <line
              x1={flipped ? 20 : toX(clamped)}
              y1="65"
              x2={flipped ? toX(clamped) : 460}
              y2="65"
              stroke="#2563EB"
              strokeWidth="6"
            />
            <circle cx={toX(clamped)} cy="65" r="7" fill="#FFFFFF" stroke="#2563EB" strokeWidth="3" />
            <text x={toX(clamped)} y="100" textAnchor="middle" fontSize="11" fontWeight="700" fill="#2563EB" fontFamily="IBM Plex Mono">
              {bound.toFixed(1)}
            </text>
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-3.5">
          <RangeControl label="ضریب x (a)" value={a} min={-4} max={4} onChange={(n) => setV1(n === 0 ? 1 : n)} />
          <RangeControl label="ثابت سمت چپ (b)" value={b} min={-6} max={6} onChange={setV2} />
          <RangeControl label="عدد سمت راست (c)" value={c} min={-6} max={8} onChange={setV3} />
          <InfoBox title="نکته تغییر جهت">
            <div>{flipped ? 'چون بر عدد منفی تقسیم شد، علامت نامساوی معکوس شد!' : 'ضریب مثبت است پس جهت نامساوی تغییر نمی‌کند.'}</div>
          </InfoBox>
        </div>
      </div>
    );
  }

  if (mode === 'triangle-inequality') {
    const a = Math.max(1, v1);
    const b = Math.max(1, v2);
    const c = Math.max(1, v3);
    const valid = a + b > c && a + c > b && b + c > a;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col items-center justify-center gap-4 min-h-[240px]">
          <div
            className={`px-4 py-2 rounded-xl text-sm font-bold ${
              valid
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-300'
                : 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-300'
            }`}
          >
            {valid ? 'با این سه ضلع مثلث تشکیل می‌شود ✓' : 'نامساوی مثلثی نقض شد — مثلث تشکیل نمی‌شود ✗'}
          </div>
          <div className="grid grid-cols-3 gap-3 text-xs math-ltr w-full max-w-md text-center">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
              {a}+{b}={a + b} {a + b > c ? '>' : '≤'} {c}
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
              {a}+{c}={a + c} {a + c > b ? '>' : '≤'} {b}
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
              {b}+{c}={b + c} {b + c > a ? '>' : '≤'} {a}
            </div>
          </div>
        </div>
        <div className="lg:col-span-4 space-y-3.5">
          <RangeControl label="ضلع a" value={a} min={1} max={12} onChange={setV1} />
          <RangeControl label="ضلع b" value={b} min={1} max={12} onChange={setV2} />
          <RangeControl label="ضلع c" value={c} min={1} max={12} onChange={setV3} />
        </div>
      </div>
    );
  }

  if (mode === 'exterior-angle') {
    const A = Math.max(20, Math.min(85, v1));
    const B = Math.max(20, Math.min(85, v2));
    const C = 180 - A - B;
    const ext = A + B;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
          <svg viewBox="0 0 440 220" className="w-full h-56">
            <polygon points="80,175 260,175 180,45" fill="rgba(37,99,235,0.12)" stroke="#2563EB" strokeWidth="2.5" />
            <line x1="260" y1="175" x2="395" y2="175" stroke="#059669" strokeWidth="2.5" strokeDasharray="5 3" />
            <text x="110" y="164" fontSize="12" fontWeight="700" fill="#1D4ED8" fontFamily="IBM Plex Mono">A={A}°</text>
            <text x="180" y="75" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1D4ED8" fontFamily="IBM Plex Mono">B={B}°</text>
            <text x="230" y="164" fontSize="11" fill="#64748B" fontFamily="IBM Plex Mono">C={C}°</text>
            <text x="325" y="155" textAnchor="middle" fontSize="13" fontWeight="700" fill="#059669" fontFamily="IBM Plex Mono">
              خارجی = {ext}°
            </text>
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <RangeControl label="زاویه داخلی A" value={A} min={20} max={80} unit="°" onChange={setV1} />
          <RangeControl label="زاویه داخلی B" value={B} min={20} max={80} unit="°" onChange={setV2} />
          <InfoBox title="تساوی قضیه">
            <div className="math-ltr font-bold text-emerald-600 dark:text-emerald-400">
              زاویه خارجی = A + B = {A}° + {B}° = {ext}°
            </div>
          </InfoBox>
        </div>
      </div>
    );
  }

  if (mode === 'composite-area') {
    const base1 = Math.max(2, v1);
    const base2 = Math.max(2, v2);
    const h = Math.max(2, v3);
    const trapArea = ((base1 + base2) / 2) * h;
    const rectArea = Math.min(base1, base2) * h;
    const triArea = trapArea - rectArea;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 text-center">
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/50">
              <div className="text-slate-500">بخش مستطیل</div>
              <div className="text-xl font-bold math-ltr text-blue-700 dark:text-blue-300">{rectArea}</div>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50">
              <div className="text-slate-500">بخش مثلث</div>
              <div className="text-xl font-bold math-ltr text-emerald-700 dark:text-emerald-300">{triArea}</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 text-white">
              <div className="text-slate-300">مساحت کل ذوزنقه</div>
              <div className="text-xl font-bold math-ltr">{trapArea}</div>
            </div>
          </div>
        </div>
        <div className="lg:col-span-4 space-y-3.5">
          <RangeControl label="قاعده کوچک (a)" value={base1} min={2} max={10} onChange={setV1} />
          <RangeControl label="قاعده بزرگ (b)" value={base2} min={3} max={14} onChange={setV2} />
          <RangeControl label="ارتفاع (h)" value={h} min={2} max={10} onChange={setV3} />
        </div>
      </div>
    );
  }

  if (mode === 'angle-bisector') {
    const angle = Math.max(30, Math.min(120, v1));
    const distOnRay = Math.max(2, Math.min(10, v3));
    const perpDist = distOnRay * Math.sin(((angle / 2) * Math.PI) / 180);
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="grid grid-cols-2 gap-4 text-center">
            <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40">
              <div className="text-xs text-slate-500">هر نیم‌زاویه</div>
              <div className="text-2xl font-bold math-ltr text-blue-600 dark:text-blue-400">{(angle / 2).toFixed(1)}°</div>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40">
              <div className="text-xs text-slate-500">فاصله عمودی تا هر دو ضلع</div>
              <div className="text-2xl font-bold math-ltr text-emerald-600 dark:text-emerald-400">{perpDist.toFixed(2)}</div>
            </div>
          </div>
        </div>
        <div className="lg:col-span-4 space-y-3.5">
          <RangeControl label="اندازه زاویه کل" value={angle} min={30} max={120} unit="°" onChange={setV1} />
          <RangeControl label="فاصله نقطه M از رأس" value={distOnRay} min={2} max={10} onChange={setV3} />
        </div>
      </div>
    );
  }

  if (mode === 'regular-tessellation') {
    const n = Math.max(3, Math.min(10, Math.round(v1)));
    const interior = ((n - 2) * 180) / n;
    const tiles = 360 % interior === 0;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-3">
          <div className="text-3xl font-bold text-slate-900 dark:text-white">{n}‌ضلعی منتظم</div>
          <div className="math-ltr text-lg font-semibold text-blue-600 dark:text-blue-400">
            زاویه داخلی = {interior.toFixed(1)}°  |  360° ÷ {interior.toFixed(1)}° = {(360 / interior).toFixed(2)}
          </div>
          <div
            className={`inline-block px-4 py-2 rounded-xl text-xs font-bold ${
              tiles
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
            }`}
          >
            {tiles
              ? `کاشی‌کاری کامل ممکن است (${360 / interior} چندضلعی دور هر رأس می‌نشینند)`
              : 'عدد صحیح به دست نیامد — به‌تنهایی صفحه را کاشی‌کاری نمی‌کند'}
          </div>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <RangeControl label="تعداد اضلاع (n)" value={n} min={3} max={10} onChange={setV1} />
        </div>
      </div>
    );
  }

  if (mode === 'circle-tangents') {
    const r = Math.max(2, Math.min(8, v1));
    const d = Math.max(r + 1, Math.min(18, v2));
    const t = Math.sqrt(d * d - r * r);
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-3">
          <div className="text-xs text-slate-500 dark:text-slate-400">طول هر یک از دو مماس از نقطه P تا نقطه تماس</div>
          <div className="text-3xl font-bold math-ltr text-blue-600 dark:text-blue-400">
            PA = PB = √({d}² - {r}²) = {t.toFixed(2)}
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-300">
            زاویه بین شعاع OA و مماس PA همواره برابر ۹۰ درجه است.
          </div>
        </div>
        <div className="lg:col-span-4 space-y-3.5">
          <RangeControl label="شعاع دایره (r)" value={r} min={2} max={8} onChange={setV1} />
          <RangeControl label="فاصله نقطه P تا مرکز (d)" value={d} min={r + 1} max={18} onChange={setV2} />
        </div>
      </div>
    );
  }

  if (mode === 'midpoint-segment' || mode === 'distance-formula') {
    const x1 = v1 - 4;
    const y1 = v2 - 4;
    const x2 = v3;
    const y2 = v4;
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const dist = Math.hypot(x2 - x1, y2 - y1);
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="grid grid-cols-2 gap-4 text-center">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800">
              <div className="text-xs text-slate-500">دو نقطه</div>
              <div className="font-bold math-ltr mt-1">
                A({x1}, {y1}) · B({x2}, {y2})
              </div>
            </div>
            <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/50">
              <div className="text-xs text-blue-600 dark:text-blue-400">
                {mode === 'midpoint-segment' ? 'نقطه وسط M' : 'فاصله اقلیدسی AB'}
              </div>
              <div className="text-xl font-bold math-ltr text-blue-700 dark:text-blue-300 mt-1">
                {mode === 'midpoint-segment' ? `(${mx.toFixed(1)}, ${my.toFixed(1)})` : dist.toFixed(2)}
              </div>
            </div>
          </div>
        </div>
        <div className="lg:col-span-4 space-y-3">
          <RangeControl label="طول نقطه A (x₁)" value={x1} min={-5} max={5} onChange={(val) => setV1(val + 4)} />
          <RangeControl label="عرض نقطه A (y₁)" value={y1} min={-5} max={5} onChange={(val) => setV2(val + 4)} />
          <RangeControl label="طول نقطه B (x₂)" value={x2} min={-5} max={5} onChange={setV3} />
          <RangeControl label="عرض نقطه B (y₂)" value={y2} min={-5} max={5} onChange={setV4} />
        </div>
      </div>
    );
  }

  if (mode === 'linear-function-table') {
    const m = v1 - 2;
    const b = v2 - 4;
    const xs = [-2, -1, 0, 1, 2];
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="text-center text-xl font-bold math-ltr text-blue-600 dark:text-blue-400">
            y = {m}x {b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}
          </div>
          <div className="grid grid-cols-5 gap-2 text-center text-xs">
            {xs.map((x) => (
              <div key={x} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <div className="text-slate-400 math-ltr">x = {x}</div>
                <div className="text-base font-bold math-ltr text-slate-900 dark:text-white mt-1">
                  y = {m * x + b}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-4 space-y-3.5">
          <RangeControl label="شیب خط (m)" value={m} min={-4} max={5} onChange={(val) => setV1(val + 2)} />
          <RangeControl label="عرض از مبدأ (b)" value={b} min={-5} max={5} onChange={(val) => setV2(val + 4)} />
          <InfoBox title="تقاطع با محورها">
            <div className="math-ltr">عرض از مبدأ: (0, {b})</div>
            <div className="math-ltr">طول از مبدأ: {m !== 0 ? `(${(-b / m).toFixed(2)}, 0)` : 'موازی محور x'}</div>
          </InfoBox>
        </div>
      </div>
    );
  }

  if (mode === 'pyramid-net') {
    const side = Math.max(2, v1);
    const h = Math.max(2, v2);
    const slant = Math.hypot(side / 2, h);
    const baseArea = side * side;
    const lateralArea = 4 * (0.5 * side * slant);
    const totalArea = baseArea + lateralArea;
    const volume = (baseArea * h) / 3;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-2 sm:grid-cols-3 gap-4 text-center">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800">
            <div className="text-xs text-slate-500">ارتفاع مثلث جانبی</div>
            <div className="text-xl font-bold math-ltr mt-1">{slant.toFixed(2)}</div>
          </div>
          <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/50">
            <div className="text-xs text-blue-600 dark:text-blue-400">مساحت کل (گسترده)</div>
            <div className="text-xl font-bold math-ltr mt-1">{totalArea.toFixed(1)}</div>
          </div>
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50">
            <div className="text-xs text-emerald-600 dark:text-emerald-400">حجم هرم</div>
            <div className="text-xl font-bold math-ltr mt-1">{volume.toFixed(1)}</div>
          </div>
        </div>
        <div className="lg:col-span-4 space-y-3.5">
          <RangeControl label="ضلع قاعده مربع (a)" value={side} min={2} max={12} onChange={setV1} />
          <RangeControl label="ارتفاع هرم (h)" value={h} min={2} max={12} onChange={setV2} />
        </div>
      </div>
    );
  }

  if (mode === 'tree-probability') {
    const p1 = Math.max(10, Math.min(90, v1 * 10));
    const p2 = Math.max(10, Math.min(90, v2 * 10));
    const both = (p1 / 100) * (p2 / 100);
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-2 gap-4 text-center text-xs">
          <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40">
            <div>احتمال موفقیت در هر دو مرحله (A ∩ B)</div>
            <div className="text-2xl font-bold math-ltr text-blue-600 dark:text-blue-400 mt-1">
              {(both * 100).toFixed(1)}%
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800">
            <div>احتمال شکست در هر دو مرحله</div>
            <div className="text-2xl font-bold math-ltr mt-1">
              {(((100 - p1) * (100 - p2)) / 100).toFixed(1)}%
            </div>
          </div>
        </div>
        <div className="lg:col-span-4 space-y-3.5">
          <RangeControl label="احتمال مرحله اول (٪)" value={p1} min={10} max={90} step={10} unit="%" onChange={(val) => setV1(val / 10)} />
          <RangeControl label="احتمال مرحله دوم (٪)" value={p2} min={10} max={90} step={10} unit="%" onChange={(val) => setV2(val / 10)} />
        </div>
      </div>
    );
  }

  if (mode === 'range-outliers') {
    const outlier = Math.max(0, Math.min(20, v1));
    const nums = [14, 15, 16, 17, outlier].sort((a, b) => a - b);
    const mean = nums.reduce((s, x) => s + x, 0) / nums.length;
    const median = nums[2];
    const range = nums[nums.length - 1] - nums[0];
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex flex-wrap justify-center gap-2">
            {nums.map((x, idx) => (
              <span key={idx} className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold math-ltr text-sm">
                {x}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-3 text-center text-xs">
            <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40">
              <div>میانگین</div>
              <div className="text-lg font-bold math-ltr">{mean.toFixed(1)}</div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40">
              <div>میانه</div>
              <div className="text-lg font-bold math-ltr">{median}</div>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40">
              <div>دامنه تغییرات</div>
              <div className="text-lg font-bold math-ltr">{range}</div>
            </div>
          </div>
        </div>
        <div className="lg:col-span-4 space-y-3.5">
          <RangeControl label="نمره متغیر (داده پرت)" value={outlier} min={0} max={20} onChange={setV1} />
        </div>
      </div>
    );
  }

  // venn-complement (De Morgan's Law on U = {1..10})
  const U = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const splitA = Math.max(1, Math.min(8, v1));
  const splitB = Math.max(2, Math.min(9, v2));
  const A = U.filter((x) => x <= splitA);
  const B = U.filter((x) => x >= splitB);
  const compUnion = U.filter((x) => !A.includes(x) && !B.includes(x));
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 text-xs math-ltr">
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">U = {'{1, 2, 3, 4, 5, 6, 7, 8, 9, 10}'}</div>
        <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40">A = {'{' + A.join(', ') + '}'}  |  A′ = {'{' + U.filter((x) => !A.includes(x)).join(', ') + '}'}</div>
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40">B = {'{' + B.join(', ') + '}'}  |  B′ = {'{' + U.filter((x) => !B.includes(x)).join(', ') + '}'}</div>
        <div className="p-3 rounded-xl bg-slate-900 text-white font-bold">
          (A ∪ B)′ = A′ ∩ B′ = {'{' + (compUnion.join(', ') || '∅') + '}'}
        </div>
      </div>
      <div className="lg:col-span-4 space-y-3.5">
        <RangeControl label="بزرگ‌ترین عضو مجموعه A" value={splitA} min={1} max={8} onChange={setV1} />
        <RangeControl label="کوچک‌ترین عضو مجموعه B" value={splitB} min={2} max={9} onChange={setV2} />
      </div>
    </div>
  );
}
