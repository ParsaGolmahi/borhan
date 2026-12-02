import { useState } from 'react';
import { computeSetOperations } from '../../math/middleSchoolSolvers';
import { gcdWithSteps, primeFactorization } from '../../math/solvers';
import type { MathLabModule } from '../../math/labsCatalog';
import { ExtendedLabRenderer, type ExtendedLabEngineType } from './ExtendedLabRenderers';
import {
  ADVANCED_LAB_ENGINE_SET,
  AdvancedLabRenderer,
  type AdvancedLabEngineType,
} from './AdvancedLabRenderers';

const gcd = (a: number, b: number) => gcdWithSteps(Math.abs(Math.round(a)) || 1, Math.abs(Math.round(b)) || 1).gcd;
const lcm = (a: number, b: number) => gcdWithSteps(Math.abs(Math.round(a)) || 1, Math.abs(Math.round(b)) || 1).lcm;

function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  accent = 'accent-blue-600',
  unit = '',
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (val: number) => void;
  accent?: string;
  unit?: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="math-ltr font-bold text-slate-900">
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
        className={`w-full ${accent} cursor-pointer`}
      />
    </div>
  );
}

function ResultCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5 text-xs">
      <div className="font-semibold text-slate-500">{title}</div>
      <div className="text-slate-900 space-y-1">{children}</div>
    </div>
  );
}

export function LabInteractiveStage({ lab }: { lab: MathLabModule }) {
  switch (lab.engine) {
    case 'number-line-ops':
    case 'number-line-abs':
    case 'number-line-sign-mul':
    case 'real-intervals':
    case 'abs-equation':
    case 'scientific-scale':
      return <NumberLineEngine mode={lab.engine} />;

    case 'fraction-line':
    case 'fraction-bars':
      return <FractionsEngine mode={lab.engine} />;

    case 'irrational-spiral':
    case 'sqrt-square':
    case 'radical-simplify':
      return <RadicalsEngine mode={lab.engine} />;

    case 'eratosthenes-sieve':
    case 'factor-tree':
    case 'gcd-lcm-venn':
    case 'powers-rules':
      return <NumberTheoryEngine mode={lab.engine} />;

    case 'balance-one-side':
    case 'linear-patterns':
    case 'balance-two-side':
    case 'identity-sum-sq':
    case 'identity-diff-sq':
    case 'identity-conjugate':
    case 'rational-domain':
      return <AlgebraVisualEngine mode={lab.engine} />;

    case 'angle-pairs':
    case 'parallel-transversal':
    case 'polygon-angles':
    case 'quadrilaterals':
    case 'pythagoras-proof':
    case 'triangle-congruence':
    case 'circle-angles':
    case 'thales-theorem':
    case 'triangle-similarity':
      return <PlaneGeometryEngine mode={lab.engine} />;

    case 'coord-symmetry':
    case 'vector-sum':
    case 'vector-scalar':
    case 'line-slope':
    case 'parallel-perp-lines':
    case 'linear-system-2x2':
      return <CoordinateVectorEngine mode={lab.engine} />;

    case 'solid-prism':
    case 'solid-cylinder':
    case 'solid-cone-pyramid':
    case 'solid-sphere':
      return <Solids3DEngine mode={lab.engine} />;

    case 'venn-sets':
    case 'subsets-power':
    case 'dice-coin-prob':
    case 'stats-bars':
      return <SetsStatsEngine mode={lab.engine} />;

    default:
      if (ADVANCED_LAB_ENGINE_SET.has(lab.engine)) {
        return <AdvancedLabRenderer mode={lab.engine as AdvancedLabEngineType} />;
      }
      return <ExtendedLabRenderer mode={lab.engine as ExtendedLabEngineType} />;
  }
}

/* ==================== ENGINE 1: NUMBER LINE & REAL NUMBERS ==================== */

function NumberLineEngine({
  mode,
}: {
  mode:
    | 'number-line-ops'
    | 'number-line-abs'
    | 'number-line-sign-mul'
    | 'real-intervals'
    | 'abs-equation'
    | 'scientific-scale';
}) {
  const [a, setA] = useState(mode === 'scientific-scale' ? 3.4 : mode === 'real-intervals' ? -3 : -4);
  const [b, setB] = useState(mode === 'scientific-scale' ? 4 : mode === 'real-intervals' ? 4 : 6);
  const [c, setC] = useState(1);
  const [d, setD] = useState(7);
  const [op, setOp] = useState<'+' | '-'>('+');

  if (mode === 'scientific-scale') {
    const val = a * Math.pow(10, b);
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 bg-white space-y-6">
          <div className="p-6 rounded-xl bg-slate-900 text-white text-center space-y-2">
            <div className="text-xs text-slate-400">نمایش استاندارد نماد علمی</div>
            <div className="text-3xl font-bold math-ltr">
              {a.toFixed(1)} × 10^{b}
            </div>
            <div className="text-sm text-teal-300 math-ltr pt-1">
              = {b >= 0 ? Math.round(val).toLocaleString('en-US') : val.toFixed(Math.min(8, Math.abs(b) + 1))}
            </div>
          </div>
          <svg viewBox="0 0 520 120" className="w-full h-32">
            <line x1="30" y1="65" x2="490" y2="65" stroke="#94A3B8" strokeWidth="2" />
            {[-6, -4, -2, 0, 2, 4, 6].map((exp) => {
              const x = 260 + exp * 34;
              const active = exp === b;
              return (
                <g key={exp}>
                  <line x1={x} y1="56" x2={x} y2="74" stroke={active ? '#2563EB' : '#94A3B8'} strokeWidth={active ? 3 : 1.5} />
                  <text x={x} y="96" textAnchor="middle" fontSize="11" fill={active ? '#1D4ED8' : '#64748B'} fontFamily="IBM Plex Mono" direction="ltr">
                    10^{exp}
                  </text>
                </g>
              );
            })}
            <circle cx={260 + Math.max(-6, Math.min(6, b)) * 34} cy="65" r="8" fill="#2563EB" />
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <Slider label="ضریب a (بین ۱ تا ۱۰)" value={a} min={1} max={9.9} step={0.1} onChange={setA} />
          <Slider label="توان ۱۰ (n)" value={b} min={-6} max={6} step={1} onChange={setB} accent="accent-teal-600" />
          <ResultCard title="تحلیل جابه‌جایی ممیز">
            <div>
              {b >= 0
                ? `ممیز ${b} رقم به سمت راست حرکت کرده است (عدد بزرگ‌تر از ۱).`
                : `ممیز ${Math.abs(b)} رقم به سمت چپ حرکت کرده است (عدد کوچک‌تر از ۱).`}
            </div>
          </ResultCard>
        </div>
      </div>
    );
  }

  const toX = (n: number) => 260 + n * 22;
  const ticks = Array.from({ length: 21 }, (_, i) => i - 10);

  if (mode === 'real-intervals') {
    const start1 = Math.min(a, b);
    const end1 = Math.max(a, b);
    const start2 = Math.min(c, d);
    const end2 = Math.max(c, d);
    const interStart = Math.max(start1, start2);
    const interEnd = Math.min(end1, end2);
    const hasInter = interStart <= interEnd;

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-5 rounded-2xl border border-slate-200/80 bg-white">
          <svg viewBox="0 0 520 260" className="w-full h-[270px]">
            <line x1="20" y1="190" x2="500" y2="190" stroke="#64748B" strokeWidth="2" />
            {ticks.map((t) => (
              <g key={t}>
                <line x1={toX(t)} y1="184" x2={toX(t)} y2="196" stroke="#94A3B8" strokeWidth="1.2" />
                {t % 2 === 0 && (
                  <text x={toX(t)} y="214" textAnchor="middle" fontSize="10" fill="#64748B" fontFamily="IBM Plex Mono" direction="ltr">
                    {t}
                  </text>
                )}
              </g>
            ))}
            {/* Interval A */}
            <line x1={toX(start1)} y1="70" x2={toX(end1)} y2="70" stroke="#2563EB" strokeWidth="6" strokeLinecap="round" />
            <circle cx={toX(start1)} cy="70" r="6" fill="#2563EB" />
            <circle cx={toX(end1)} cy="70" r="6" fill="#2563EB" />
            <text x="485" y="62" textAnchor="end" fontSize="11" fill="#1D4ED8" fontFamily="IBM Plex Mono" direction="ltr">
              A = [{start1}, {end1}]
            </text>
            {/* Interval B */}
            <line x1={toX(start2)} y1="120" x2={toX(end2)} y2="120" stroke="#0D9488" strokeWidth="6" strokeLinecap="round" />
            <circle cx={toX(start2)} cy="120" r="6" fill="#FFFFFF" stroke="#0D9488" strokeWidth="2.5" />
            <circle cx={toX(end2)} cy="120" r="6" fill="#0D9488" />
            <text x="485" y="112" textAnchor="end" fontSize="11" fill="#0F766E" fontFamily="IBM Plex Mono" direction="ltr">
              B = ({start2}, {end2}]
            </text>
            {/* Intersection highlight */}
            {hasInter && (
              <rect
                x={toX(interStart)}
                y="48"
                width={Math.max(4, toX(interEnd) - toX(interStart))}
                height="142"
                fill="rgba(245, 158, 11, 0.14)"
                stroke="#D97706"
                strokeDasharray="4 3"
              />
            )}
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-3.5">
          <Slider label="ابتدای بازه A" value={a} min={-9} max={8} onChange={setA} />
          <Slider label="انتهای بازه A" value={b} min={-8} max={9} onChange={setB} />
          <Slider label="ابتدای بازه B (باز)" value={c} min={-9} max={8} onChange={setC} accent="accent-teal-600" />
          <Slider label="انتهای بازه B (بسته)" value={d} min={-8} max={9} onChange={setD} accent="accent-teal-600" />
          <ResultCard title="اشتراک و اجتماع بازه‌ها">
            <div className="math-ltr font-bold text-amber-700">
              A ∩ B = {hasInter ? `[${interStart}, ${interEnd}]` : '∅ (تهی)'}
            </div>
            <div className="math-ltr font-semibold text-slate-700">
              محدوده کل: [{Math.min(start1, start2)}, {Math.max(end1, end2)}]
            </div>
          </ResultCard>
        </div>
      </div>
    );
  }

  if (mode === 'abs-equation') {
    const center = Math.max(-5, Math.min(5, a));
    const radius = Math.max(0, Math.min(5, Math.abs(b)));
    const x1 = center - radius;
    const x2 = center + radius;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-5 rounded-2xl border border-slate-200/80 bg-white">
          <svg viewBox="0 0 520 220" className="w-full h-[240px]">
            <line x1="20" y1="130" x2="500" y2="130" stroke="#64748B" strokeWidth="2" />
            {ticks.map((t) => (
              <g key={t}>
                <line x1={toX(t)} y1="124" x2={toX(t)} y2="136" stroke="#94A3B8" />
                {t % 2 === 0 && (
                  <text x={toX(t)} y="155" textAnchor="middle" fontSize="10" fill="#64748B" fontFamily="IBM Plex Mono" direction="ltr">
                    {t}
                  </text>
                )}
              </g>
            ))}
            <line x1={toX(x1)} y1="130" x2={toX(x2)} y2="130" stroke="#2563EB" strokeWidth="5" />
            <circle cx={toX(center)} cy="130" r="6" fill="#0F172A" />
            <circle cx={toX(x1)} cy="130" r="7" fill="#0D9488" />
            <circle cx={toX(x2)} cy="130" r="7" fill="#0D9488" />
            <text x={toX(center)} y="95" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0F172A" fontFamily="IBM Plex Mono" direction="ltr">
              مرکز a = {center}
            </text>
            <text x={toX(x1)} y="182" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F766E" fontFamily="IBM Plex Mono" direction="ltr">
              x₁ = {x1}
            </text>
            <text x={toX(x2)} y="182" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F766E" fontFamily="IBM Plex Mono" direction="ltr">
              x₂ = {x2}
            </text>
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <Slider label="مرکز (a)" value={center} min={-5} max={5} onChange={setA} />
          <Slider label="فاصله (r)" value={radius} min={0} max={5} onChange={setB} accent="accent-teal-600" />
          <ResultCard title="معادله قدرمطلقی">
            <div className="math-ltr font-bold text-blue-700">
              |x {center >= 0 ? `- ${center}` : `+ ${Math.abs(center)}`}| = {radius}
            </div>
            <div className="math-ltr font-semibold">
              {radius === 0 ? `جواب یکتا: x = ${center}` : `جواب‌ها: x = ${x1}  و  x = ${x2}`}
            </div>
          </ResultCard>
        </div>
      </div>
    );
  }

  // Integer ops / abs distance / sign multiplication
  const effB = op === '+' ? b : -b;
  const result = mode === 'number-line-sign-mul' ? a * b : a + effB;
  const clampedA = Math.max(-10, Math.min(10, a));
  const clampedRes = Math.max(-10, Math.min(10, result));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 p-5 rounded-2xl border border-slate-200/80 bg-white">
        <svg viewBox="0 0 520 220" className="w-full h-[250px]">
          <line x1="20" y1="145" x2="500" y2="145" stroke="#475569" strokeWidth="2" />
          {ticks.map((t) => (
            <g key={t}>
              <line x1={toX(t)} y1="138" x2={toX(t)} y2="152" stroke={t === 0 ? '#0F172A' : '#94A3B8'} strokeWidth={t === 0 ? 2.2 : 1.2} />
              <text x={toX(t)} y="172" textAnchor="middle" fontSize="10" fill={t === 0 ? '#0F172A' : '#64748B'} fontFamily="IBM Plex Mono" direction="ltr">
                {t}
              </text>
            </g>
          ))}

          {mode === 'number-line-abs' ? (
            <>
              <line x1={toX(clampedA)} y1="115" x2={toX(Math.max(-10, Math.min(10, b)))} y2="115" stroke="#D97706" strokeWidth="3.5" />
              <circle cx={toX(clampedA)} cy="145" r="7" fill="#2563EB" />
              <circle cx={toX(-clampedA)} cy="145" r="5" fill="#93C5FD" />
              <circle cx={toX(Math.max(-10, Math.min(10, b)))} cy="145" r="7" fill="#0D9488" />
              <text x={(toX(clampedA) + toX(Math.max(-10, Math.min(10, b)))) / 2} y="102" textAnchor="middle" fontSize="12" fontWeight="700" fill="#B45309" fontFamily="IBM Plex Mono" direction="ltr">
                فاصله = |{a} - ({b})| = {Math.abs(a - b)}
              </text>
            </>
          ) : mode === 'number-line-sign-mul' ? (
            <>
              <path
                d={`M ${toX(0)} 145 Q ${(toX(0) + toX(clampedRes)) / 2} 55 ${toX(clampedRes)} 145`}
                fill="none"
                stroke={result >= 0 ? '#0D9488' : '#DC2626'}
                strokeWidth="3"
              />
              <circle cx={toX(clampedRes)} cy="145" r="7" fill={result >= 0 ? '#0D9488' : '#DC2626'} />
              <text x="260" y="45" textAnchor="middle" fontSize="15" fontWeight="700" fill={result >= 0 ? '#0F766E' : '#B91C1C'} fontFamily="IBM Plex Mono" direction="ltr">
                ({a}) × ({b}) = {result}
              </text>
            </>
          ) : (
            <>
              {/* Jump 1: 0 -> a */}
              <path
                d={`M ${toX(0)} 145 Q ${(toX(0) + toX(clampedA)) / 2} 95 ${toX(clampedA)} 145`}
                fill="none"
                stroke="#2563EB"
                strokeWidth="2.8"
              />
              {/* Jump 2: a -> a + effB */}
              <path
                d={`M ${toX(clampedA)} 145 Q ${(toX(clampedA) + toX(clampedRes)) / 2} 60 ${toX(clampedRes)} 145`}
                fill="none"
                stroke="#0D9488"
                strokeWidth="2.8"
                strokeDasharray="5 3"
              />
              <circle cx={toX(clampedA)} cy="145" r="6" fill="#2563EB" />
              <circle cx={toX(clampedRes)} cy="145" r="7" fill="#0D9488" />
              <text x="260" y="38" textAnchor="middle" fontSize="15" fontWeight="700" fill="#0F172A" fontFamily="IBM Plex Mono" direction="ltr">
                ({a}) {op} ({b}) = {result}
              </text>
            </>
          )}
        </svg>
      </div>

      <div className="lg:col-span-4 space-y-4">
        {mode === 'number-line-ops' && (
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl text-xs">
            <button type="button" onClick={() => setOp('+')} className={`flex-1 py-1.5 rounded-lg font-semibold cursor-pointer ${op === '+' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'}`}>
              جمع (+)
            </button>
            <button type="button" onClick={() => setOp('-')} className={`flex-1 py-1.5 rounded-lg font-semibold cursor-pointer ${op === '-' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'}`}>
              تفریق (-)
            </button>
          </div>
        )}
        <Slider label="عدد اول (a)" value={a} min={-5} max={5} onChange={setA} />
        <Slider label="عدد دوم (b)" value={b} min={-5} max={5} onChange={setB} accent="accent-teal-600" />
        <ResultCard title="نتیجه محاسبه">
          {mode === 'number-line-abs' ? (
            <>
              <div className="math-ltr font-bold">|a| = {Math.abs(a)} · قرینه a = {-a}</div>
              <div className="math-ltr font-bold text-amber-700">فاصله دو نقطه = {Math.abs(a - b)}</div>
            </>
          ) : mode === 'number-line-sign-mul' ? (
            <>
              <div className="math-ltr font-bold text-base">({a}) × ({b}) = {result}</div>
              <div>{a * b >= 0 ? 'دو عدد هم‌علامت (یا صفر) ← حاصل نامنفی' : 'دو عدد غیرهم‌علامت ← حاصل منفی'}</div>
            </>
          ) : (
            <>
              <div className="math-ltr font-bold text-base">
                ({a}) {op} ({b}) = {result}
              </div>
              {op === '-' && (
                <div className="math-ltr text-slate-600">تبدیل به جمع: ({a}) + ({-b}) = {result}</div>
              )}
            </>
          )}
        </ResultCard>
      </div>
    </div>
  );
}

/* ==================== ENGINE 2: FRACTIONS & RATIONALS ==================== */

function FractionsEngine({ mode }: { mode: 'fraction-line' | 'fraction-bars' }) {
  const [n1, setN1] = useState(1);
  const [d1, setD1] = useState(3);
  const [n2, setN2] = useState(1);
  const [d2, setD2] = useState(2);

  const v1 = n1 / d1;
  const v2 = n2 / d2;
  const commonD = lcm(d1, d2);
  const eqN1 = n1 * (commonD / d1);
  const eqN2 = n2 * (commonD / d2);
  const sumN = eqN1 + eqN2;
  const g = gcd(Math.abs(sumN), commonD);

  if (mode === 'fraction-bars') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 bg-white space-y-5">
          {[
            { label: `کسر اول: ${n1}/${d1} = ${eqN1}/${commonD}`, count: Math.max(0, eqN1), total: commonD, color: 'bg-blue-500' },
            { label: `کسر دوم: ${n2}/${d2} = ${eqN2}/${commonD}`, count: Math.max(0, eqN2), total: commonD, color: 'bg-teal-500' },
            { label: `مجموع: ${sumN}/${commonD} = ${sumN / g}/${commonD / g}`, count: Math.max(0, sumN), total: Math.max(commonD, sumN), color: 'bg-amber-500' },
          ].map((row, idx) => (
            <div key={idx} className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-700 math-ltr text-right">{row.label}</div>
              <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${Math.min(24, row.total)}, minmax(0, 1fr))` }}>
                {Array.from({ length: Math.min(24, row.total) }).map((_, ci) => (
                  <div
                    key={ci}
                    className={`h-9 rounded-md border ${
                      ci < row.count ? `${row.color} border-transparent` : 'bg-slate-100 border-slate-200'
                    }`}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="lg:col-span-4 space-y-3.5">
          <Slider label="صورت کسر اول" value={n1} min={1} max={5} onChange={setN1} />
          <Slider label="مخرج کسر اول" value={d1} min={2} max={6} onChange={setD1} />
          <Slider label="صورت کسر دوم" value={n2} min={1} max={5} onChange={setN2} accent="accent-teal-600" />
          <Slider label="مخرج کسر دوم" value={d2} min={2} max={6} onChange={setD2} accent="accent-teal-600" />
          <ResultCard title="مخرج مشترک و حاصل">
            <div className="math-ltr font-bold">ک.م.م مخرج‌ها = {commonD}</div>
            <div className="math-ltr font-bold text-blue-700">
              {n1}/{d1} + {n2}/{d2} = {sumN / g}/{commonD / g}
            </div>
          </ResultCard>
        </div>
      </div>
    );
  }

  const mid = (v1 + v2) / 2;
  const toX = (v: number) => 260 + Math.max(-2, Math.min(2, v)) * 110;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 p-5 rounded-2xl border border-slate-200/80 bg-white">
        <svg viewBox="0 0 520 210" className="w-full h-[240px]">
          <line x1="25" y1="120" x2="495" y2="120" stroke="#64748B" strokeWidth="2" />
          {[-2, -1, 0, 1, 2].map((t) => (
            <g key={t}>
              <line x1={toX(t)} y1="112" x2={toX(t)} y2="128" stroke="#475569" strokeWidth="2" />
              <text x={toX(t)} y="150" textAnchor="middle" fontSize="11" fill="#475569" fontFamily="IBM Plex Mono" direction="ltr">
                {t}
              </text>
            </g>
          ))}
          <circle cx={toX(v1)} cy="120" r="7" fill="#2563EB" />
          <text x={toX(v1)} y="92" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1D4ED8" fontFamily="IBM Plex Mono" direction="ltr">
            {n1}/{d1}
          </text>
          <circle cx={toX(v2)} cy="120" r="7" fill="#0D9488" />
          <text x={toX(v2)} y="72" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F766E" fontFamily="IBM Plex Mono" direction="ltr">
            {n2}/{d2}
          </text>
          <circle cx={toX(mid)} cy="120" r="6" fill="#D97706" />
          <text x={toX(mid)} y="178" textAnchor="middle" fontSize="11" fontWeight="700" fill="#B45309" fontFamily="IBM Plex Mono" direction="ltr">
            وسط = {mid.toFixed(2)}
          </text>
        </svg>
      </div>
      <div className="lg:col-span-4 space-y-3.5">
        <Slider label="صورت اول" value={n1} min={-5} max={5} onChange={setN1} />
        <Slider label="مخرج اول" value={d1} min={2} max={6} onChange={setD1} />
        <Slider label="صورت دوم" value={n2} min={-5} max={5} onChange={setN2} accent="accent-teal-600" />
        <Slider label="مخرج دوم" value={d2} min={2} max={6} onChange={setD2} accent="accent-teal-600" />
        <ResultCard title="مقایسه و عدد گویای میانی">
          <div className="math-ltr font-bold">
            {n1}/{d1} {v1 > v2 ? '>' : v1 < v2 ? '<' : '='} {n2}/{d2}
          </div>
          <div className="math-ltr text-amber-800">
            میانگین (عدد بین دو کسر): {sumN}/{commonD * 2} ≈ {mid.toFixed(3)}
          </div>
        </ResultCard>
      </div>
    </div>
  );
}

/* ==================== ENGINE 3: RADICALS & IRRATIONALS ==================== */

function RadicalsEngine({ mode }: { mode: 'irrational-spiral' | 'sqrt-square' | 'radical-simplify' }) {
  const [n, setN] = useState(mode === 'radical-simplify' ? 72 : mode === 'irrational-spiral' ? 7 : 30);

  if (mode === 'irrational-spiral') {
    // Spiral of Theodorus for sqrt(1) to sqrt(n)
    const cx = 240;
    const cy = 180;
    const scale = 38;
    let angle = 0;
    const triangles: { x1: number; y1: number; x2: number; y2: number; idx: number }[] = [];
    for (let k = 1; k <= n; k++) {
      const r1 = Math.sqrt(k) * scale;
      const x1 = cx + r1 * Math.cos(angle);
      const y1 = cy - r1 * Math.sin(angle);
      const nextAngle = angle + Math.atan(1 / Math.sqrt(k));
      const r2 = Math.sqrt(k + 1) * scale;
      const x2 = cx + r2 * Math.cos(nextAngle);
      const y2 = cy - r2 * Math.sin(nextAngle);
      triangles.push({ x1, y1, x2, y2, idx: k + 1 });
      angle = nextAngle;
    }

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-5 rounded-2xl border border-slate-200/80 bg-white">
          <svg viewBox="0 0 480 340" className="w-full h-[340px]">
            {triangles.map((t, i) => (
              <g key={t.idx}>
                <polygon
                  points={`${cx},${cy} ${t.x1},${t.y1} ${t.x2},${t.y2}`}
                  fill={i === triangles.length - 1 ? 'rgba(37,99,235,0.22)' : 'rgba(13,148,136,0.1)'}
                  stroke={i === triangles.length - 1 ? '#2563EB' : '#0D9488'}
                  strokeWidth="1.6"
                />
                <text x={(cx + t.x2) / 2} y={(cy + t.y2) / 2} fontSize="10" fill="#0F172A" fontFamily="IBM Plex Mono" direction="ltr">
                  √{t.idx}
                </text>
              </g>
            ))}
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <Slider label="تعداد مثلث‌های مارپیچ (تا √(n+1))" value={n} min={1} max={12} onChange={setN} />
          <ResultCard title="طول آخرین وتر ساخته‌شده">
            <div className="math-ltr font-bold text-lg text-blue-700">
              √{n + 1} ≈ {Math.sqrt(n + 1).toFixed(4)}
            </div>
            <div>
              {Number.isInteger(Math.sqrt(n + 1)) ? 'این عدد مربع کامل و گویاست.' : 'این عدد یک عدد گنگ است.'}
            </div>
          </ResultCard>
        </div>
      </div>
    );
  }

  // Extract largest square factor
  let outside = 1;
  let inside = n;
  for (let k = Math.floor(Math.sqrt(n)); k >= 2; k--) {
    if (n % (k * k) === 0) {
      outside = k;
      inside = n / (k * k);
      break;
    }
  }
  const low = Math.floor(Math.sqrt(n));
  const high = Math.ceil(Math.sqrt(n));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 bg-white flex flex-col items-center justify-center gap-4 min-h-[280px]">
        <div className="text-3xl font-bold text-slate-900 math-ltr">
          √{n} = {inside === 1 ? outside : outside > 1 ? `${outside}√${inside}` : `√${n}`}
        </div>
        <div className="w-40 h-40 rounded-2xl bg-blue-50 border-2 border-blue-600 flex flex-col items-center justify-center gap-1">
          <span className="text-xs text-blue-700">مساحت مربع</span>
          <span className="text-2xl font-bold text-blue-900 math-ltr">{n}</span>
          <span className="text-xs text-teal-700 math-ltr">ضلع ≈ {Math.sqrt(n).toFixed(3)}</span>
        </div>
      </div>
      <div className="lg:col-span-4 space-y-4">
        <Slider label="عدد زیر رادیکال (N)" value={n} min={2} max={144} onChange={setN} />
        <ResultCard title="تحلیل جذر و ساده‌سازی">
          <div className="math-ltr font-bold">
            شکل ساده: {inside === 1 ? outside : outside > 1 ? `${outside}√${inside}` : `√${n}`}
          </div>
          <div className="math-ltr text-slate-700">
            مقدار تقریبی: {Math.sqrt(n).toFixed(4)}
          </div>
          <div className="text-slate-600">
            {low === high ? `مربع کامل (${low}² = ${n})` : `محصور بین ${low} و ${high}`}
          </div>
        </ResultCard>
      </div>
    </div>
  );
}

/* ==================== ENGINE 4: NUMBER THEORY & POWERS ==================== */

function NumberTheoryEngine({
  mode,
}: {
  mode: 'eratosthenes-sieve' | 'factor-tree' | 'gcd-lcm-venn' | 'powers-rules';
}) {
  const [step, setStep] = useState(7);
  const [numA, setNumA] = useState(36);
  const [numB, setNumB] = useState(24);
  const [base, setBase] = useState(2);
  const [exp1, setExp1] = useState(3);
  const [exp2, setExp2] = useState(-2);

  if (mode === 'eratosthenes-sieve') {
    const isCrossed = (k: number) => {
      if (k === 1) return true;
      for (const p of [2, 3, 5, 7]) {
        if (p <= step && k !== p && k % p === 0) return true;
      }
      return false;
    };
    const remainingCount = Array.from({ length: 100 }, (_, i) => i + 1).filter((k) => !isCrossed(k)).length;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-4 rounded-2xl border border-slate-200/80 bg-white">
          <div className="grid grid-cols-10 gap-1.5">
            {Array.from({ length: 100 }, (_, i) => i + 1).map((k) => {
              const crossed = isCrossed(k);
              return (
                <div
                  key={k}
                  className={`h-8 rounded-lg flex items-center justify-center text-xs font-mono font-bold transition-colors ${
                    crossed
                      ? 'bg-slate-100 text-slate-300 line-through'
                      : 'bg-blue-600 text-white'
                  }`}
                >
                  {k}
                </div>
              );
            })}
          </div>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-700 block">مرحله خط زدن مضرب‌ها:</span>
            <div className="grid grid-cols-2 gap-2">
              {[
                { v: 1, label: 'شروع (فقط ۱)' },
                { v: 2, label: 'تا مضرب‌های ۲' },
                { v: 3, label: 'تا مضرب‌های ۳' },
                { v: 5, label: 'تا مضرب‌های ۵' },
                { v: 7, label: 'تا مضرب‌های ۷ (کامل)' },
              ].map((s) => (
                <button
                  key={s.v}
                  type="button"
                  onClick={() => setStep(s.v)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer border ${
                    step === s.v ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <ResultCard title="نتیجه غربال تا ۱۰۰">
            <div className="font-bold text-blue-700">تعداد اعداد خط‌نخورده: {remainingCount}</div>
            <div>در مرحله ۷ دقیقاً ۲۵ عدد اول بین ۱ تا ۱۰۰ باقی می‌مانند.</div>
          </ResultCard>
        </div>
      </div>
    );
  }

  if (mode === 'powers-rules') {
    const sumExp = exp1 + exp2;
    const diffExp = exp1 - exp2;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 bg-white space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-blue-50/70 border border-blue-100 space-y-2">
              <div className="text-xs font-semibold text-blue-700">ضرب توان‌های هم‌پایه</div>
              <div className="text-xl font-bold math-ltr text-slate-900">
                {base}^{exp1} × {base}^{exp2} = {base}^{sumExp}
              </div>
              <div className="text-xs math-ltr text-slate-600">
                = {sumExp >= 0 ? Math.pow(base, sumExp) : `1 / ${Math.pow(base, Math.abs(sumExp))}`}
              </div>
            </div>
            <div className="p-5 rounded-2xl bg-teal-50/70 border border-teal-100 space-y-2">
              <div className="text-xs font-semibold text-teal-700">تقسیم توان‌های هم‌پایه</div>
              <div className="text-xl font-bold math-ltr text-slate-900">
                {base}^{exp1} ÷ {base}^{exp2} = {base}^{diffExp}
              </div>
              <div className="text-xs math-ltr text-slate-600">
                = {diffExp >= 0 ? Math.pow(base, diffExp) : `1 / ${Math.pow(base, Math.abs(diffExp))}`}
              </div>
            </div>
          </div>
        </div>
        <div className="lg:col-span-4 space-y-3.5">
          <Slider label="پایه (a)" value={base} min={2} max={6} onChange={setBase} />
          <Slider label="توان اول (m)" value={exp1} min={-4} max={5} onChange={setExp1} />
          <Slider label="توان دوم (n)" value={exp2} min={-4} max={5} onChange={setExp2} accent="accent-teal-600" />
        </div>
      </div>
    );
  }

  const fA = primeFactorization(numA);
  const fB = primeFactorization(numB);
  const gl = gcdWithSteps(numA, numB);
  const g = gl.gcd;
  const l = gl.lcm;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 bg-white space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-100 space-y-1">
            <div className="text-xs font-semibold text-blue-700">تجزیه عدد اول ({numA})</div>
            <div className="text-lg font-bold math-ltr text-slate-900">
              {fA.factors.map((f) => (f.power > 1 ? `${f.prime}^${f.power}` : String(f.prime))).join(' × ') || numA}
            </div>
          </div>
          {mode === 'gcd-lcm-venn' && (
            <div className="p-4 rounded-xl bg-teal-50/60 border border-teal-100 space-y-1">
              <div className="text-xs font-semibold text-teal-700">تجزیه عدد دوم ({numB})</div>
              <div className="text-lg font-bold math-ltr text-slate-900">
                {fB.factors.map((f) => (f.power > 1 ? `${f.prime}^${f.power}` : String(f.prime))).join(' × ') || numB}
              </div>
            </div>
          )}
        </div>
        {mode === 'gcd-lcm-venn' && (
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-center">
              <div className="text-xs text-amber-800">ب.م.م (عوامل مشترک)</div>
              <div className="text-2xl font-bold math-ltr text-amber-900">{g}</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 text-white text-center">
              <div className="text-xs text-slate-300">ک.م.م (همه عوامل)</div>
              <div className="text-2xl font-bold math-ltr">{l}</div>
            </div>
          </div>
        )}
      </div>
      <div className="lg:col-span-4 space-y-4">
        <Slider label="عدد اول" value={numA} min={4} max={120} onChange={setNumA} />
        {mode === 'gcd-lcm-venn' && (
          <Slider label="عدد دوم" value={numB} min={4} max={120} onChange={setNumB} accent="accent-teal-600" />
        )}
        <ResultCard title="بررسی ویژگی">
          <div className="math-ltr">
            {mode === 'gcd-lcm-venn'
              ? `gcd × lcm = ${g * l}  |  a × b = ${numA * numB}`
              : fA.isPrime
              ? `${numA} یک عدد اول است.`
              : `${numA} مرکب است (${fA.factors.length} عامل اول متمایز).`}
          </div>
        </ResultCard>
      </div>
    </div>
  );
}

/* ==================== ENGINE 5: ALGEBRA BALANCE & IDENTITIES ==================== */

function AlgebraVisualEngine({
  mode,
}: {
  mode:
    | 'balance-one-side'
    | 'linear-patterns'
    | 'balance-two-side'
    | 'identity-sum-sq'
    | 'identity-diff-sq'
    | 'identity-conjugate'
    | 'rational-domain';
}) {
  const [a, setA] = useState(mode.startsWith('identity') ? 5 : 3);
  const [b, setB] = useState(mode.startsWith('identity') ? 2 : 4);
  const [c, setC] = useState(mode === 'balance-two-side' ? 1 : 13);
  const [d, setD] = useState(10);

  if (mode === 'identity-sum-sq' || mode === 'identity-diff-sq' || mode === 'identity-conjugate') {
    const big = Math.max(a, b + 1);
    const small = Math.min(b, big - 1);
    const s = 260 / (mode === 'identity-sum-sq' ? a + b : big);

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 bg-white flex flex-col items-center gap-4">
          <svg viewBox="0 0 320 300" className="w-full max-w-[340px] h-[290px]">
            {mode === 'identity-sum-sq' && (
              <g transform="translate(30,20)">
                <rect x="0" y="0" width={a * s} height={a * s} fill="rgba(37,99,235,0.18)" stroke="#2563EB" strokeWidth="2" />
                <rect x={a * s} y="0" width={b * s} height={a * s} fill="rgba(13,148,136,0.18)" stroke="#0D9488" strokeWidth="2" />
                <rect x="0" y={a * s} width={a * s} height={b * s} fill="rgba(13,148,136,0.18)" stroke="#0D9488" strokeWidth="2" />
                <rect x={a * s} y={a * s} width={b * s} height={b * s} fill="rgba(245,158,11,0.22)" stroke="#D97706" strokeWidth="2" />
                <text x={(a * s) / 2} y={(a * s) / 2 + 4} textAnchor="middle" fontSize="13" fontWeight="700" fill="#1D4ED8" fontFamily="IBM Plex Mono">a²={a * a}</text>
                <text x={a * s + (b * s) / 2} y={(a * s) / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F766E" fontFamily="IBM Plex Mono">ab={a * b}</text>
                <text x={(a * s) / 2} y={a * s + (b * s) / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F766E" fontFamily="IBM Plex Mono">ab={a * b}</text>
                <text x={a * s + (b * s) / 2} y={a * s + (b * s) / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#B45309" fontFamily="IBM Plex Mono">b²={b * b}</text>
              </g>
            )}
            {mode === 'identity-diff-sq' && (
              <g transform="translate(30,20)">
                <rect x="0" y="0" width={(big - small) * s} height={(big - small) * s} fill="rgba(37,99,235,0.22)" stroke="#2563EB" strokeWidth="2" />
                <rect x={(big - small) * s} y="0" width={small * s} height={(big - small) * s} fill="rgba(148,163,184,0.18)" stroke="#64748B" strokeDasharray="4 3" />
                <rect x="0" y={(big - small) * s} width={(big - small) * s} height={small * s} fill="rgba(148,163,184,0.18)" stroke="#64748B" strokeDasharray="4 3" />
                <rect x={(big - small) * s} y={(big - small) * s} width={small * s} height={small * s} fill="rgba(245,158,11,0.25)" stroke="#D97706" strokeWidth="2" />
                <text x={((big - small) * s) / 2} y={((big - small) * s) / 2 + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#1D4ED8" fontFamily="IBM Plex Mono">
                  (a-b)²={(big - small) ** 2}
                </text>
              </g>
            )}
            {mode === 'identity-conjugate' && (
              <g transform="translate(30,20)">
                <rect x="0" y="0" width={big * s} height={(big - small) * s} fill="rgba(37,99,235,0.2)" stroke="#2563EB" strokeWidth="2" />
                <rect x="0" y={(big - small) * s} width={(big - small) * s} height={small * s} fill="rgba(13,148,136,0.2)" stroke="#0D9488" strokeWidth="2" />
                <rect x={(big - small) * s} y={(big - small) * s} width={small * s} height={small * s} fill="rgba(239,68,68,0.12)" stroke="#DC2626" strokeDasharray="4 3" />
                <text x={(big * s) / 2} y={((big - small) * s) / 2 + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#1D4ED8" fontFamily="IBM Plex Mono">
                  a² - b² = {big * big - small * small}
                </text>
                <text x={(big - small) * s + (small * s) / 2} y={(big - small) * s + (small * s) / 2 + 4} textAnchor="middle" fontSize="10" fill="#B91C1C" fontFamily="IBM Plex Mono">
                  -b²
                </text>
              </g>
            )}
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <Slider label="طول ضلع a" value={a} min={2} max={8} onChange={setA} />
          <Slider label="طول ضلع b" value={b} min={1} max={6} onChange={setB} accent="accent-teal-600" />
          <ResultCard title="تساوی عددی اتحاد">
            {mode === 'identity-sum-sq' && (
              <div className="math-ltr font-bold text-blue-700">
                ({a}+{b})² = {a * a} + 2({a * b}) + {b * b} = {(a + b) ** 2}
              </div>
            )}
            {mode === 'identity-diff-sq' && (
              <div className="math-ltr font-bold text-blue-700">
                ({big}-{small})² = {big * big} - {2 * big * small} + {small * small} = {(big - small) ** 2}
              </div>
            )}
            {mode === 'identity-conjugate' && (
              <div className="math-ltr font-bold text-blue-700">
                {big}² - {small}² = ({big}-{small})({big}+{small}) = {big * big - small * small}
              </div>
            )}
          </ResultCard>
        </div>
      </div>
    );
  }

  if (mode === 'linear-patterns') {
    const terms = [1, 2, 3, 4, 5, 6].map((k) => a * k + b);
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 bg-white space-y-5">
          <div className="text-center text-lg font-bold math-ltr text-blue-700">
            tₙ = {a}n {b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}
          </div>
          <div className="flex items-end justify-around h-44 gap-3 pt-4">
            {terms.map((val, i) => (
              <div key={i} className="flex flex-col items-center gap-1.5 flex-1">
                <span className="text-xs font-bold math-ltr text-slate-700">{val}</span>
                <div
                  className="w-full max-w-[42px] rounded-t-xl bg-blue-600/85 transition-all"
                  style={{ height: `${Math.max(12, Math.min(130, Math.abs(val) * 3.5))}px` }}
                />
                <span className="text-[11px] text-slate-500 math-ltr">n={i + 1}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <Slider label="قدر نسبت / شیب الگو (a)" value={a} min={1} max={6} onChange={setA} />
          <Slider label="عدد ثابت اولیه (b)" value={b} min={-4} max={8} onChange={setB} accent="accent-teal-600" />
          <ResultCard title="پیش‌بینی جمله دهم">
            <div className="math-ltr font-bold">t₁₀ = {a}(10) + ({b}) = {a * 10 + b}</div>
          </ResultCard>
        </div>
      </div>
    );
  }

  if (mode === 'rational-domain') {
    const pole = c !== 0 ? -d / c : null;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 bg-white text-center space-y-5">
          <div className="p-5 rounded-2xl bg-slate-900 text-white math-ltr text-xl font-bold">
            f(x) = ({a}x + {b}) / ({c}x + {d})
          </div>
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-900">
            {pole !== null
              ? `مقدار تعریف‌نشده (ریشه مخرج): x = ${pole.toFixed(2)}  ←  دامنه: R - {${pole.toFixed(2)}}`
              : d === 0
              ? 'مخرج همواره صفر است (همه‌جا تعریف‌نشده).'
              : 'مخرج هرگز صفر نمی‌شود (دامنه کل R است).'}
          </div>
        </div>
        <div className="lg:col-span-4 space-y-3">
          <Slider label="ضریب صورت (a)" value={a} min={1} max={5} onChange={setA} />
          <Slider label="ضریب x در مخرج (c)" value={c} min={1} max={5} onChange={setC} accent="accent-teal-600" />
          <Slider label="عدد ثابت مخرج (d)" value={d} min={-10} max={10} onChange={setD} accent="accent-amber-600" />
        </div>
      </div>
    );
  }

  // Equation balance (one-side or two-side)
  const leftX = a;
  const rightX = mode === 'balance-two-side' ? c : 0;
  const rightConst = mode === 'balance-two-side' ? d : c;
  const denom = leftX - rightX;
  const sol = denom !== 0 ? (rightConst - b) / denom : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 bg-white space-y-6">
        <div className="text-center text-xl font-bold math-ltr text-slate-900">
          {leftX}x {b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`} ={' '}
          {mode === 'balance-two-side' ? `${rightX}x + ${rightConst}` : rightConst}
        </div>
        <div className="flex items-end justify-center gap-8 pt-2">
          <div className="flex-1 max-w-[200px] p-4 rounded-2xl bg-blue-50 border-2 border-blue-200 text-center space-y-2">
            <div className="text-xs font-semibold text-blue-700">کفه چپ</div>
            <div className="flex flex-wrap justify-center gap-1.5">
              {Array.from({ length: leftX }).map((_, i) => (
                <span key={i} className="w-8 h-8 rounded-lg bg-blue-600 text-white text-xs font-bold flex items-center justify-center math-ltr">
                  x
                </span>
              ))}
              {b !== 0 && (
                <span className="px-2.5 h-8 rounded-lg bg-slate-800 text-white text-xs font-bold flex items-center justify-center math-ltr">
                  {b > 0 ? `+${b}` : b}
                </span>
              )}
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-400 pb-6">=</div>
          <div className="flex-1 max-w-[200px] p-4 rounded-2xl bg-teal-50 border-2 border-teal-200 text-center space-y-2">
            <div className="text-xs font-semibold text-teal-700">کفه راست</div>
            <div className="flex flex-wrap justify-center gap-1.5">
              {Array.from({ length: rightX }).map((_, i) => (
                <span key={i} className="w-8 h-8 rounded-lg bg-teal-600 text-white text-xs font-bold flex items-center justify-center math-ltr">
                  x
                </span>
              ))}
              <span className="px-2.5 h-8 rounded-lg bg-slate-800 text-white text-xs font-bold flex items-center justify-center math-ltr">
                {rightConst}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-4 space-y-3.5">
        <Slider label="تعداد x سمت چپ (a)" value={a} min={1} max={6} onChange={setA} />
        <Slider label="عدد ثابت سمت چپ (b)" value={b} min={-6} max={10} onChange={setB} />
        {mode === 'balance-two-side' ? (
          <>
            <Slider label="تعداد x سمت راست (c)" value={c} min={0} max={5} onChange={setC} accent="accent-teal-600" />
            <Slider label="عدد ثابت سمت راست (d)" value={d} min={-5} max={15} onChange={setD} accent="accent-teal-600" />
          </>
        ) : (
          <Slider label="عدد سمت راست (c)" value={c} min={-5} max={20} onChange={setC} accent="accent-teal-600" />
        )}
        <ResultCard title="جواب دقیق معادله">
          <div className="math-ltr font-bold text-base text-blue-700">
            {sol !== null ? `x = ${Number(sol.toFixed(3))}` : rightConst === b ? 'بی‌شمار جواب' : 'بدون جواب'}
          </div>
        </ResultCard>
      </div>
    </div>
  );
}

/* ==================== ENGINE 6: PLANE GEOMETRY & CIRCLES ==================== */

function PlaneGeometryEngine({
  mode,
}: {
  mode:
    | 'angle-pairs'
    | 'parallel-transversal'
    | 'polygon-angles'
    | 'quadrilaterals'
    | 'pythagoras-proof'
    | 'triangle-congruence'
    | 'circle-angles'
    | 'thales-theorem'
    | 'triangle-similarity';
}) {
  const [p1, setP1] = useState(
    mode === 'polygon-angles'
      ? 6
      : mode === 'pythagoras-proof'
      ? 3
      : mode === 'circle-angles'
      ? 110
      : mode === 'angle-pairs' || mode === 'parallel-transversal'
      ? 55
      : mode === 'triangle-similarity'
      ? 2
      : 50
  );
  const [p2, setP2] = useState(mode === 'pythagoras-proof' ? 4 : 6);
  const [quadType, setQuadType] = useState<'parallelogram' | 'rectangle' | 'rhombus' | 'square'>('rhombus');

  if (mode === 'pythagoras-proof') {
    const a = Math.max(1.5, Math.min(5, p1));
    const b = Math.max(1.5, Math.min(5, p2));
    const c = Math.sqrt(a * a + b * b);
    const vbW = 520;
    const vbH = 380;
    const pad = 26;
    const scale = Math.min((vbW - pad * 2) / (a + 2 * b), (vbH - pad * 2) / (2 * a + b));
    const ox = (vbW - (a + 2 * b) * scale) / 2 + b * scale;
    const oy = (vbH - (2 * a + b) * scale) / 2 + (a + b) * scale;
    const pxA = ox + a * scale;
    const pyB = oy - b * scale;
    const a2x = pxA + b * scale;
    const a2y = oy - a * scale;
    const b2x = ox + b * scale;
    const b2y = pyB - a * scale;
    const cSqCenterX = ox + ((a + b) * scale) / 2;
    const cSqCenterY = oy - ((a + b) * scale) / 2;

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-4 rounded-2xl border border-slate-200/80 bg-white">
          <svg viewBox={`0 0 ${vbW} ${vbH}`} className="w-full h-[360px]">
            <rect x={ox} y={oy} width={a * scale} height={a * scale} fill="rgba(37,99,235,0.14)" stroke="#2563EB" strokeWidth="1.8" />
            <rect x={ox - b * scale} y={pyB} width={b * scale} height={b * scale} fill="rgba(13,148,136,0.14)" stroke="#0D9488" strokeWidth="1.8" />
            <polygon points={`${ox},${pyB} ${pxA},${oy} ${a2x},${a2y} ${b2x},${b2y}`} fill="rgba(245,158,11,0.16)" stroke="#D97706" strokeWidth="1.8" />
            <polygon points={`${ox},${oy} ${pxA},${oy} ${ox},${pyB}`} fill="rgba(241,245,249,0.9)" stroke="#0F172A" strokeWidth="2.4" />
            <rect x={ox} y={oy - 12} width={12} height={12} fill="none" stroke="#0F172A" strokeWidth="1.5" />
            <text x={ox + (a * scale) / 2} y={oy + (a * scale) / 2 + 4} textAnchor="middle" fontSize="12" fontWeight="600" fill="#1D4ED8" fontFamily="IBM Plex Mono" direction="ltr">
              a²={(a * a).toFixed(1)}
            </text>
            <text x={ox - (b * scale) / 2} y={pyB + (b * scale) / 2 + 4} textAnchor="middle" fontSize="12" fontWeight="600" fill="#0F766E" fontFamily="IBM Plex Mono" direction="ltr">
              b²={(b * b).toFixed(1)}
            </text>
            <text x={cSqCenterX} y={cSqCenterY - 2} textAnchor="middle" fontSize="12" fontWeight="700" fill="#B45309" fontFamily="IBM Plex Mono" direction="ltr">
              c²={(c * c).toFixed(1)}
            </text>
            <text x={cSqCenterX} y={cSqCenterY + 14} textAnchor="middle" fontSize="11" fill="#92400E" fontFamily="IBM Plex Mono" direction="ltr">
              (c={c.toFixed(2)})
            </text>
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <Slider label="ضلع قائمه افقی (a)" value={a} min={1.5} max={5} step={0.5} onChange={setP1} />
          <Slider label="ضلع قائمه عمودی (b)" value={b} min={1.5} max={5} step={0.5} onChange={setP2} accent="accent-teal-600" />
          <ResultCard title="تساوی مساحت مربع‌ها">
            <div className="math-ltr font-bold text-base">
              {(a * a).toFixed(2)} + {(b * b).toFixed(2)} = {(c * c).toFixed(2)}
            </div>
            <div className="math-ltr text-amber-800">وتر c = {c.toFixed(3)}</div>
          </ResultCard>
        </div>
      </div>
    );
  }

  if (mode === 'polygon-angles') {
    const sides = Math.max(3, Math.min(12, Math.round(p1)));
    const r = 115;
    const pts = Array.from({ length: sides }, (_, i) => {
      const ang = (i * 2 * Math.PI) / sides - Math.PI / 2;
      return `${(200 + r * Math.cos(ang)).toFixed(1)},${(155 + r * Math.sin(ang)).toFixed(1)}`;
    }).join(' ');
    const sumIn = (sides - 2) * 180;
    const eachIn = sumIn / sides;
    const eachOut = 360 / sides;

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-5 rounded-2xl border border-slate-200/80 bg-white flex justify-center">
          <svg viewBox="0 0 400 310" className="w-full max-w-[380px] h-[300px]">
            <polygon points={pts} fill="rgba(37,99,235,0.12)" stroke="#2563EB" strokeWidth="2.4" />
            <text x="200" y="160" textAnchor="middle" fontSize="14" fontWeight="700" fill="#1E3A8A" fontFamily="IBM Plex Mono">
              n = {sides}
            </text>
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <Slider label="تعداد اضلاع (n)" value={sides} min={3} max={12} onChange={setP1} />
          <ResultCard title="زاویه‌های چندضلعی منتظم">
            <div className="math-ltr font-bold">مجموع داخلی: {sumIn}°</div>
            <div className="math-ltr font-bold text-blue-700">هر زاویه داخلی: {eachIn.toFixed(1)}°</div>
            <div className="math-ltr font-bold text-teal-700">هر زاویه خارجی: {eachOut.toFixed(1)}°</div>
          </ResultCard>
        </div>
      </div>
    );
  }

  if (mode === 'circle-angles') {
    const arcDeg = Math.max(30, Math.min(240, p1));
    const inscribed = arcDeg / 2;
    const r = 110;
    const cx = 200;
    const cy = 155;
    const radA = ((-arcDeg / 2) * Math.PI) / 180;
    const radB = ((arcDeg / 2) * Math.PI) / 180;
    const ax = cx + r * Math.cos(radA);
    const ay = cy + r * Math.sin(radA);
    const bx = cx + r * Math.cos(radB);
    const by = cy + r * Math.sin(radB);
    const px = cx - r;
    const py = cy;

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-5 rounded-2xl border border-slate-200/80 bg-white flex justify-center">
          <svg viewBox="0 0 400 310" className="w-full max-w-[380px] h-[300px]">
            <circle cx={cx} cy={cy} r={r} fill="none" stroke="#CBD5E1" strokeWidth="2" />
            <line x1={cx} y1={cy} x2={ax} y2={ay} stroke="#2563EB" strokeWidth="2.2" />
            <line x1={cx} y1={cy} x2={bx} y2={by} stroke="#2563EB" strokeWidth="2.2" />
            <line x1={px} y1={py} x2={ax} y2={ay} stroke="#0D9488" strokeWidth="2.2" />
            <line x1={px} y1={py} x2={bx} y2={by} stroke="#0D9488" strokeWidth="2.2" />
            <circle cx={cx} cy={cy} r="4" fill="#2563EB" />
            <circle cx={px} cy={py} r="4" fill="#0D9488" />
            <text x={cx + 12} y={cy + 4} fontSize="11" fontWeight="700" fill="#1D4ED8" fontFamily="IBM Plex Mono">{arcDeg}°</text>
            <text x={px + 14} y={py + 4} fontSize="11" fontWeight="700" fill="#0F766E" fontFamily="IBM Plex Mono">{inscribed}°</text>
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <Slider label="اندازه کمان و زاویه مرکزی" value={arcDeg} min={30} max={220} step={2} onChange={setP1} unit="°" />
          <ResultCard title="رابطه مرکزی و محاطی">
            <div className="math-ltr font-bold text-blue-700">زاویه مرکزی = کمان = {arcDeg}°</div>
            <div className="math-ltr font-bold text-teal-700">زاویه محاطی = {inscribed}°</div>
            {arcDeg === 180 && <div className="text-amber-700 font-bold">زاویه محاطی روبه‌رو به قطر = ۹۰° (قائمه)!</div>}
          </ResultCard>
        </div>
      </div>
    );
  }

  if (mode === 'thales-theorem' || mode === 'triangle-similarity') {
    const ratio = mode === 'thales-theorem' ? Math.max(0.2, Math.min(0.85, p1 / 100)) : Math.max(0.5, Math.min(3, p1));
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-5 rounded-2xl border border-slate-200/80 bg-white flex justify-center">
          <svg viewBox="0 0 460 300" className="w-full h-[290px]">
            {mode === 'thales-theorem' ? (
              <>
                <polygon points="230,30 80,260 380,260" fill="rgba(37,99,235,0.08)" stroke="#0F172A" strokeWidth="2.2" />
                <line
                  x1={230 - 150 * ratio}
                  y1={30 + 230 * ratio}
                  x2={230 + 150 * ratio}
                  y2={30 + 230 * ratio}
                  stroke="#0D9488"
                  strokeWidth="3"
                />
                <text x="230" y="20" textAnchor="middle" fontSize="12" fontWeight="700">A</text>
                <text x="66" y="268" fontSize="12" fontWeight="700">B</text>
                <text x="388" y="268" fontSize="12" fontWeight="700">C</text>
                <text x={230 - 150 * ratio - 18} y={30 + 230 * ratio + 4} fontSize="11" fontWeight="700" fill="#0F766E">D</text>
                <text x={230 + 150 * ratio + 8} y={30 + 230 * ratio + 4} fontSize="11" fontWeight="700" fill="#0F766E">E</text>
              </>
            ) : (
              <>
                <polygon points="60,240 140,240 100,170" fill="rgba(37,99,235,0.16)" stroke="#2563EB" strokeWidth="2" />
                <polygon
                  points={`210,240 ${210 + 80 * Math.min(2.4, ratio)},240 ${210 + 40 * Math.min(2.4, ratio)},${240 - 70 * Math.min(2.4, ratio)}`}
                  fill="rgba(13,148,136,0.16)"
                  stroke="#0D9488"
                  strokeWidth="2"
                />
                <text x="100" y="265" textAnchor="middle" fontSize="11" fill="#1D4ED8" fontFamily="IBM Plex Mono">S₁ = 1</text>
                <text x="310" y="265" textAnchor="middle" fontSize="11" fill="#0F766E" fontFamily="IBM Plex Mono">
                  S₂ = k² = {(ratio * ratio).toFixed(2)}
                </text>
              </>
            )}
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-4">
          {mode === 'thales-theorem' ? (
            <>
              <Slider label="موقعیت خط موازی DE (درصد از رأس)" value={p1} min={25} max={85} onChange={setP1} unit="%" />
              <ResultCard title="نسبت‌های قضیه تالس">
                <div className="math-ltr font-bold text-teal-700">
                  AD / AB = AE / AC = DE / BC = {ratio.toFixed(2)}
                </div>
                <div className="math-ltr">اگر BC = 12 باشد ← DE = {(12 * ratio).toFixed(2)}</div>
              </ResultCard>
            </>
          ) : (
            <>
              <Slider label="نسبت تشابه (k)" value={ratio} min={0.5} max={3} step={0.5} onChange={setP1} />
              <ResultCard title="نسبت محیط و مساحت">
                <div className="math-ltr font-bold text-blue-700">نسبت محیط‌ها = k = {ratio}</div>
                <div className="math-ltr font-bold text-teal-700">نسبت مساحت‌ها = k² = {(ratio * ratio).toFixed(2)}</div>
              </ResultCard>
            </>
          )}
        </div>
      </div>
    );
  }

  if (mode === 'quadrilaterals') {
    const info: Record<typeof quadType, { name: string; pts: string; prop: string }> = {
      parallelogram: { name: 'متوازی‌الاضلاع', pts: '110,80 320,80 270,220 60,220', prop: 'قطرها یکدیگر را نصف می‌کنند.' },
      rectangle: { name: 'مستطیل', pts: '90,80 310,80 310,220 90,220', prop: 'قطرها برابرند و یکدیگر را نصف می‌کنند (همه زاویه‌ها ۹۰°).' },
      rhombus: { name: 'لوزی', pts: '200,50 320,150 200,250 80,150', prop: 'اضلاع برابرند و قطرها بر هم عمود و نیمساز زاویه‌ها هستند.' },
      square: { name: 'مربع', pts: '120,70 280,70 280,230 120,230', prop: 'قطرها هم برابرند، هم عمودند و هم یکدیگر را نصف می‌کنند.' },
    };
    const cur = info[quadType];
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-5 rounded-2xl border border-slate-200/80 bg-white flex justify-center">
          <svg viewBox="0 0 400 300" className="w-full max-w-[380px] h-[280px]">
            <polygon points={cur.pts} fill="rgba(37,99,235,0.14)" stroke="#2563EB" strokeWidth="2.4" />
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(info) as (keyof typeof info)[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setQuadType(k)}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                  quadType === k ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {info[k].name}
              </button>
            ))}
          </div>
          <ResultCard title={`ویژگی کلیدی ${cur.name}`}>
            <div>{cur.prop}</div>
          </ResultCard>
        </div>
      </div>
    );
  }

  // Angles pairs / parallel transversal / triangle congruence
  const angle = Math.max(15, Math.min(85, p1));
  const supp = 180 - angle;
  const comp = 90 - angle;
  const rad = (angle * Math.PI) / 180;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 p-5 rounded-2xl border border-slate-200/80 bg-white flex justify-center">
        <svg viewBox="0 0 460 270" className="w-full h-[270px]">
          {mode === 'parallel-transversal' ? (
            <>
              <line x1="50" y1="85" x2="410" y2="85" stroke="#0F172A" strokeWidth="2.5" />
              <line x1="50" y1="190" x2="410" y2="190" stroke="#0F172A" strokeWidth="2.5" />
              <line x1={230 - 110 / Math.tan(rad)} y1="250" x2={230 + 110 / Math.tan(rad)} y2="25" stroke="#2563EB" strokeWidth="2.5" />
              <text x="250" y="75" fontSize="12" fontWeight="700" fill="#1D4ED8" fontFamily="IBM Plex Mono">{angle}°</text>
              <text x="195" y="75" fontSize="12" fontWeight="700" fill="#0F766E" fontFamily="IBM Plex Mono">{supp}°</text>
              <text x="200" y="180" fontSize="12" fontWeight="700" fill="#1D4ED8" fontFamily="IBM Plex Mono">{angle}°</text>
            </>
          ) : (
            <>
              <line x1="60" y1="200" x2="400" y2="200" stroke="#0F172A" strokeWidth="2.5" />
              <line x1="230" y1="200" x2="230" y2="60" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="4 4" />
              <line x1="230" y1="200" x2={230 + 130 * Math.cos(rad)} y2={200 - 130 * Math.sin(rad)} stroke="#2563EB" strokeWidth="3" />
              <text x="275" y="188" fontSize="12" fontWeight="700" fill="#1D4ED8" fontFamily="IBM Plex Mono">α = {angle}°</text>
              <text x="150" y="188" fontSize="12" fontWeight="700" fill="#0F766E" fontFamily="IBM Plex Mono">مکمل = {supp}°</text>
            </>
          )}
        </svg>
      </div>
      <div className="lg:col-span-4 space-y-4">
        <Slider label="اندازه زاویه α" value={angle} min={15} max={85} onChange={setP1} unit="°" />
        <ResultCard title="روابط زاویه‌ها">
          <div className="math-ltr font-bold text-blue-700">زاویه تند (متناظر/متبادله): {angle}°</div>
          <div className="math-ltr font-bold text-teal-700">مکمل: {supp}°</div>
          <div className="math-ltr text-slate-600">متمم: {comp}°</div>
        </ResultCard>
      </div>
    </div>
  );
}

/* ==================== ENGINE 7: COORDINATE, VECTORS & LINES ==================== */

function CoordinateVectorEngine({
  mode,
}: {
  mode:
    | 'coord-symmetry'
    | 'vector-sum'
    | 'vector-scalar'
    | 'line-slope'
    | 'parallel-perp-lines'
    | 'linear-system-2x2';
}) {
  const [x1, setX1] = useState(mode === 'line-slope' ? 2 : 3);
  const [y1, setY1] = useState(mode === 'line-slope' ? 1 : 2);
  const [x2, setX2] = useState(-1);
  const [y2, setY2] = useState(3);
  const [k, setK] = useState(-2);

  const cx = 230;
  const cy = 175;
  const scale = 28;
  const toX = (x: number) => cx + x * scale;
  const toY = (y: number) => cy - y * scale;

  const isLineMode = mode === 'line-slope' || mode === 'parallel-perp-lines' || mode === 'linear-system-2x2';
  const m1 = x1;
  const b1 = y1;
  const m2 = mode === 'parallel-perp-lines' ? (m1 !== 0 ? -1 / m1 : 0) : x2;
  const b2 = y2;
  const parallel = Math.abs(m1 - m2) < 1e-6;
  const ix = !parallel ? (b2 - b1) / (m1 - m2) : null;
  const iy = ix !== null ? m1 * ix + b1 : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 p-4 rounded-2xl border border-slate-200/80 bg-white">
        <svg viewBox="0 0 460 350" className="w-full h-[350px]">
          <defs>
            <marker id="vArrBlue" markerWidth="8" markerHeight="8" refX="7" refY="3.5" orient="auto">
              <polygon points="0 0, 8 3.5, 0 7" fill="#2563EB" />
            </marker>
            <marker id="vArrTeal" markerWidth="8" markerHeight="8" refX="7" refY="3.5" orient="auto">
              <polygon points="0 0, 8 3.5, 0 7" fill="#0D9488" />
            </marker>
            <marker id="vArrRed" markerWidth="8" markerHeight="8" refX="7" refY="3.5" orient="auto">
              <polygon points="0 0, 8 3.5, 0 7" fill="#DC2626" />
            </marker>
          </defs>
          {Array.from({ length: 15 }, (_, i) => i - 7).map((g) => (
            <line key={`gx-${g}`} x1={toX(g)} y1="0" x2={toX(g)} y2="350" stroke="#F1F5F9" />
          ))}
          {Array.from({ length: 13 }, (_, i) => i - 6).map((g) => (
            <line key={`gy-${g}`} x1="0" y1={toY(g)} x2="460" y2={toY(g)} stroke="#F1F5F9" />
          ))}
          <line x1="0" y1={cy} x2="460" y2={cy} stroke="#94A3B8" strokeWidth="1.6" />
          <line x1={cx} y1="0" x2={cx} y2="350" stroke="#94A3B8" strokeWidth="1.6" />

          {mode === 'coord-symmetry' && (
            <>
              <circle cx={toX(x1)} cy={toY(y1)} r="7" fill="#2563EB" />
              <circle cx={toX(x1)} cy={toY(-y1)} r="6" fill="#0D9488" />
              <circle cx={toX(-x1)} cy={toY(y1)} r="6" fill="#D97706" />
              <circle cx={toX(-x1)} cy={toY(-y1)} r="6" fill="#DC2626" />
            </>
          )}

          {mode === 'vector-sum' && (
            <>
              <line x1={toX(0)} y1={toY(0)} x2={toX(x1)} y2={toY(y1)} stroke="#2563EB" strokeWidth="2.8" markerEnd="url(#vArrBlue)" />
              <line x1={toX(x1)} y1={toY(y1)} x2={toX(x1 + x2)} y2={toY(y1 + y2)} stroke="#0D9488" strokeWidth="2.5" strokeDasharray="5 3" markerEnd="url(#vArrTeal)" />
              <line x1={toX(0)} y1={toY(0)} x2={toX(x1 + x2)} y2={toY(y1 + y2)} stroke="#DC2626" strokeWidth="3" markerEnd="url(#vArrRed)" />
            </>
          )}

          {mode === 'vector-scalar' && (
            <>
              <line x1={toX(0)} y1={toY(0)} x2={toX(x1)} y2={toY(y1)} stroke="#2563EB" strokeWidth="2.8" markerEnd="url(#vArrBlue)" />
              <line x1={toX(0)} y1={toY(0)} x2={toX(k * x1)} y2={toY(k * y1)} stroke="#DC2626" strokeWidth="2.8" markerEnd="url(#vArrRed)" />
            </>
          )}

          {isLineMode && (
            <>
              <line x1={toX(-8)} y1={toY(m1 * -8 + b1)} x2={toX(8)} y2={toY(m1 * 8 + b1)} stroke="#2563EB" strokeWidth="2.8" />
              {mode !== 'line-slope' && (
                <line x1={toX(-8)} y1={toY(m2 * -8 + b2)} x2={toX(8)} y2={toY(m2 * 8 + b2)} stroke="#0D9488" strokeWidth="2.6" />
              )}
              {mode !== 'line-slope' && ix !== null && iy !== null && (
                <circle cx={toX(ix)} cy={toY(iy)} r="6" fill="#DC2626" />
              )}
            </>
          )}
        </svg>
      </div>

      <div className="lg:col-span-4 space-y-3.5">
        {isLineMode ? (
          <>
            <Slider label="شیب خط اول (m₁)" value={x1} min={-4} max={4} step={0.5} onChange={setX1} />
            <Slider label="عرض از مبدأ اول (b₁)" value={y1} min={-4} max={4} step={0.5} onChange={setY1} />
            {mode === 'linear-system-2x2' && (
              <>
                <Slider label="شیب خط دوم (m₂)" value={x2} min={-4} max={4} step={0.5} onChange={setX2} accent="accent-teal-600" />
                <Slider label="عرض از مبدأ دوم (b₂)" value={y2} min={-4} max={4} step={0.5} onChange={setY2} accent="accent-teal-600" />
              </>
            )}
            <ResultCard title="معادله و تقاطع">
              <div className="math-ltr font-bold text-blue-700">y = {m1}x {b1 >= 0 ? `+ ${b1}` : `- ${Math.abs(b1)}`}</div>
              {mode === 'parallel-perp-lines' && (
                <div className="math-ltr text-teal-700">خط عمود: m₂ = {m1 !== 0 ? (-1 / m1).toFixed(2) : 'عمودی'}</div>
              )}
              {mode === 'linear-system-2x2' && (
                <div className="math-ltr font-bold text-red-700">
                  {parallel ? 'دو خط موازی (بدون تقاطع)' : `تقاطع: (${ix!.toFixed(2)}, ${iy!.toFixed(2)})`}
                </div>
              )}
            </ResultCard>
          </>
        ) : (
          <>
            <Slider label="مؤلفه طول (x)" value={x1} min={-5} max={5} onChange={setX1} />
            <Slider label="مؤلفه عرض (y)" value={y1} min={-5} max={5} onChange={setY1} />
            {mode === 'vector-sum' && (
              <>
                <Slider label="طول بردار دوم (vₓ)" value={x2} min={-5} max={5} onChange={setX2} accent="accent-teal-600" />
                <Slider label="عرض بردار دوم (vᵧ)" value={y2} min={-5} max={5} onChange={setY2} accent="accent-teal-600" />
              </>
            )}
            {mode === 'vector-scalar' && (
              <Slider label="ضریب عددی (k)" value={k} min={-3} max={3} step={0.5} onChange={setK} accent="accent-amber-600" />
            )}
            <ResultCard title="مختصات خروجی">
              {mode === 'coord-symmetry' && (
                <>
                  <div className="math-ltr">نسبت به x: ({x1}, {-y1})</div>
                  <div className="math-ltr">نسبت به y: ({-x1}, {y1})</div>
                  <div className="math-ltr">نسبت به مبدأ: ({-x1}, {-y1})</div>
                </>
              )}
              {mode === 'vector-sum' && (
                <div className="math-ltr font-bold text-red-700">u + v = [{x1 + x2}, {y1 + y2}]</div>
              )}
              {mode === 'vector-scalar' && (
                <div className="math-ltr font-bold text-red-700">k·u = [{(k * x1).toFixed(1)}, {(k * y1).toFixed(1)}]</div>
              )}
            </ResultCard>
          </>
        )}
      </div>
    </div>
  );
}

/* ==================== ENGINE 8: 3D SOLIDS ==================== */

function Solids3DEngine({
  mode,
}: {
  mode: 'solid-prism' | 'solid-cylinder' | 'solid-cone-pyramid' | 'solid-sphere';
}) {
  const [r, setR] = useState(4);
  const [h, setH] = useState(6);
  const [w, setW] = useState(3);

  const vol =
    mode === 'solid-prism'
      ? r * w * h
      : mode === 'solid-cylinder'
      ? Math.PI * r * r * h
      : mode === 'solid-cone-pyramid'
      ? (Math.PI * r * r * h) / 3
      : (4 / 3) * Math.PI * r * r * r;

  const area =
    mode === 'solid-prism'
      ? 2 * (r * w + r * h + w * h)
      : mode === 'solid-cylinder'
      ? 2 * Math.PI * r * (r + h)
      : mode === 'solid-cone-pyramid'
      ? Math.PI * r * (r + Math.sqrt(r * r + h * h))
      : 4 * Math.PI * r * r;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 bg-white flex justify-center">
        <svg viewBox="0 0 380 280" className="w-full max-w-[360px] h-[270px]">
          {mode === 'solid-prism' && (
            <g transform="translate(95,60)">
              <rect x="0" y="40" width={r * 24} height={h * 18} fill="rgba(37,99,235,0.16)" stroke="#2563EB" strokeWidth="2" />
              <polygon points={`0,40 ${w * 12},15 ${r * 24 + w * 12},15 ${r * 24},40`} fill="rgba(13,148,136,0.18)" stroke="#0D9488" strokeWidth="2" />
              <polygon points={`${r * 24},40 ${r * 24 + w * 12},15 ${r * 24 + w * 12},${15 + h * 18} ${r * 24},${40 + h * 18}`} fill="rgba(37,99,235,0.08)" stroke="#2563EB" strokeWidth="2" />
            </g>
          )}
          {mode === 'solid-cylinder' && (
            <g>
              <ellipse cx="190" cy="65" rx={r * 13} ry="18" fill="rgba(13,148,136,0.2)" stroke="#0D9488" strokeWidth="2" />
              <line x1={190 - r * 13} y1="65" x2={190 - r * 13} y2={65 + h * 20} stroke="#2563EB" strokeWidth="2" />
              <line x1={190 + r * 13} y1="65" x2={190 + r * 13} y2={65 + h * 20} stroke="#2563EB" strokeWidth="2" />
              <ellipse cx="190" cy={65 + h * 20} rx={r * 13} ry="18" fill="rgba(37,99,235,0.15)" stroke="#2563EB" strokeWidth="2" />
            </g>
          )}
          {mode === 'solid-cone-pyramid' && (
            <g>
              <ellipse cx="190" cy="220" rx={r * 14} ry="18" fill="rgba(245,158,11,0.18)" stroke="#D97706" strokeWidth="2" />
              <line x1="190" y1={220 - h * 22} x2={190 - r * 14} y2="220" stroke="#2563EB" strokeWidth="2.2" />
              <line x1="190" y1={220 - h * 22} x2={190 + r * 14} y2="220" stroke="#2563EB" strokeWidth="2.2" />
              <line x1="190" y1={220 - h * 22} x2="190" y2="220" stroke="#64748B" strokeDasharray="4 3" />
            </g>
          )}
          {mode === 'solid-sphere' && (
            <g>
              <circle cx="190" cy="140" r={r * 16} fill="rgba(13,148,136,0.14)" stroke="#0D9488" strokeWidth="2.4" />
              <ellipse cx="190" cy="140" rx={r * 16} ry={r * 5} fill="none" stroke="#2563EB" strokeDasharray="5 3" strokeWidth="1.6" />
              <line x1="190" y1="140" x2={190 + r * 16} y2="140" stroke="#D97706" strokeWidth="2" />
            </g>
          )}
        </svg>
      </div>

      <div className="lg:col-span-4 space-y-3.5">
        <Slider label={mode === 'solid-prism' ? 'طول (a)' : 'شعاع (r)'} value={r} min={2} max={7} onChange={setR} />
        {mode === 'solid-prism' && <Slider label="عرض (b)" value={w} min={2} max={6} onChange={setW} accent="accent-teal-600" />}
        {mode !== 'solid-sphere' && <Slider label="ارتفاع (h)" value={h} min={2} max={8} onChange={setH} accent="accent-amber-600" />}
        <ResultCard title="محاسبات دقیق حجم و سطح">
          <div className="math-ltr font-bold text-blue-700">حجم V ≈ {vol.toFixed(2)}</div>
          <div className="math-ltr font-bold text-teal-700">مساحت کل S ≈ {area.toFixed(2)}</div>
        </ResultCard>
      </div>
    </div>
  );
}

/* ==================== ENGINE 9: SETS, VENN, PROBABILITY & STATS ==================== */

function SetsStatsEngine({
  mode,
}: {
  mode: 'venn-sets' | 'subsets-power' | 'dice-coin-prob' | 'stats-bars';
}) {
  const [setAText, setSetAText] = useState('1, 2, 3, 4, 5');
  const [setBText, setSetBText] = useState('4, 5, 6, 7');
  const [subN, setSubN] = useState(3);
  const [counts, setCounts] = useState<number[]>([0, 0, 0, 0, 0, 0]);
  const [scores, setScores] = useState<number[]>([12, 15, 16, 17, 20]);

  if (mode === 'venn-sets') {
    const parseElems = (t: string) =>
      t
        .split(/[,،\s]+/)
        .map((s) => s.trim())
        .filter(Boolean);
    const ops = computeSetOperations(parseElems(setAText), parseElems(setBText));
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 p-4 rounded-2xl border border-slate-200/80 bg-white">
          <svg viewBox="0 0 460 280" className="w-full h-[270px]">
            <circle cx="170" cy="145" r="92" fill="rgba(37,99,235,0.14)" stroke="#2563EB" strokeWidth="2.2" />
            <circle cx="290" cy="145" r="92" fill="rgba(13,148,136,0.14)" stroke="#0D9488" strokeWidth="2.2" />
            <text x="125" y="148" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1D4ED8" fontFamily="IBM Plex Mono">{ops.aMinusB.join(', ') || '∅'}</text>
            <text x="230" y="148" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0F172A" fontFamily="IBM Plex Mono">{ops.intersection.join(', ') || '∅'}</text>
            <text x="335" y="148" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0F766E" fontFamily="IBM Plex Mono">{ops.bMinusA.join(', ') || '∅'}</text>
          </svg>
        </div>
        <div className="lg:col-span-5 space-y-3">
          <input aria-label="اعضای مجموعه A" value={setAText} onChange={(e) => setSetAText(e.target.value)} className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl math-ltr" />
          <input aria-label="اعضای مجموعه B" value={setBText} onChange={(e) => setSetBText(e.target.value)} className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl math-ltr" />
          <ResultCard title="نتایج اعمال روی مجموعه‌ها">
            <div className="math-ltr">A ∪ B = {'{'}{ops.union.join(', ')}{'}'}</div>
            <div className="math-ltr">A ∩ B = {'{'}{ops.intersection.join(', ')}{'}'}</div>
            <div className="math-ltr">A - B = {'{'}{ops.aMinusB.join(', ')}{'}'}</div>
          </ResultCard>
        </div>
      </div>
    );
  }

  if (mode === 'subsets-power') {
    const baseElems = ['a', 'b', 'c', 'd', 'e'].slice(0, subN);
    const total = Math.pow(2, subN);
    const subsets: string[] = [];
    for (let mask = 0; mask < total; mask++) {
      const items = baseElems.filter((_, idx) => (mask & (1 << idx)) !== 0);
      subsets.push(items.length === 0 ? '∅' : `{${items.join(',')}}`);
    }
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-5 rounded-2xl border border-slate-200/80 bg-white">
          <div className="flex flex-wrap gap-2">
            {subsets.map((s, i) => (
              <span key={i} className="px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-100 text-xs font-bold text-blue-900 math-ltr">
                {s}
              </span>
            ))}
          </div>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <Slider label="تعداد اعضای مجموعه (n)" value={subN} min={1} max={5} onChange={setSubN} />
          <ResultCard title="فرمول تعداد زیرمجموعه‌ها">
            <div className="math-ltr font-bold text-lg text-blue-700">2^{subN} = {total} زیرمجموعه</div>
          </ResultCard>
        </div>
      </div>
    );
  }

  if (mode === 'dice-coin-prob') {
    const roll = (n: number) => {
      const next = [...counts];
      for (let i = 0; i < n; i++) next[Math.floor(Math.random() * 6)]++;
      setCounts(next);
    };
    const total = counts.reduce((s, c) => s + c, 0);
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 bg-white space-y-4">
          <div className="grid grid-cols-6 gap-2.5 items-end h-44">
            {counts.map((c, idx) => {
              const pct = total > 0 ? Math.round((c / total) * 100) : 0;
              return (
                <div key={idx} className="flex flex-col items-center gap-1">
                  <span className="text-[11px] math-ltr text-slate-600">{pct}%</span>
                  <div className="w-full max-w-[44px] bg-teal-600/85 rounded-t-xl transition-all" style={{ height: `${Math.max(8, pct * 3)}px` }} />
                  <span className="text-xs font-bold math-ltr">{idx + 1}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="lg:col-span-4 space-y-3">
          <div className="flex gap-2">
            <button type="button" onClick={() => roll(10)} className="flex-1 py-2 text-xs font-semibold text-white bg-blue-600 rounded-xl cursor-pointer">۱۰ پرتاب</button>
            <button type="button" onClick={() => roll(100)} className="flex-1 py-2 text-xs font-semibold text-white bg-teal-600 rounded-xl cursor-pointer">۱۰۰ پرتاب</button>
            <button type="button" onClick={() => setCounts([0, 0, 0, 0, 0, 0])} className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-xl cursor-pointer">صفر</button>
          </div>
          <ResultCard title="آمار آزمایش تصادفی">
            <div className="math-ltr font-bold">کل پرتاب‌ها: {total}</div>
            <div>احتمال نظری هر وجه تاس سالم: ۱۶.۷٪ (1/6)</div>
          </ResultCard>
        </div>
      </div>
    );
  }

  // Stats bars
  const sorted = [...scores].sort((a, b) => a - b);
  const mean = scores.reduce((s, v) => s + v, 0) / scores.length;
  const median = sorted[Math.floor(sorted.length / 2)];
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-200/80 bg-white">
        <div className="flex items-end justify-around h-48 gap-4">
          {scores.map((v, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5 flex-1">
              <span className="text-xs font-bold math-ltr">{v}</span>
              <div className="w-full max-w-[46px] bg-blue-600 rounded-t-xl transition-all" style={{ height: `${v * 7}px` }} />
              <span className="text-[11px] text-slate-500">نمره {i + 1}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="lg:col-span-4 space-y-3">
        {scores.map((v, i) => (
          <Slider
            key={i}
            label={`داده ${i + 1}`}
            value={v}
            min={0}
            max={20}
            onChange={(next) => setScores((prev) => prev.map((item, idx) => (idx === i ? next : item)))}
          />
        ))}
        <ResultCard title="شاخص‌های مرکزی">
          <div className="math-ltr font-bold text-blue-700">میانگین: {mean.toFixed(2)}</div>
          <div className="math-ltr font-bold text-teal-700">میانه: {median}</div>
          <div className="math-ltr text-slate-600">دامنه تغییرات: {sorted[sorted.length - 1] - sorted[0]}</div>
        </ResultCard>
      </div>
    </div>
  );
}
