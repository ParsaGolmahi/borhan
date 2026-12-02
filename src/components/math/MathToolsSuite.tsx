import { useState } from 'react';
import { evaluateExpression, formatNumber } from '../../math/expression';
import { computeStatistics, gcdWithSteps, primeFactorization } from '../../math/solvers';
import {
  computeSetOperations,
  expandIdentity,
  polygonAngles,
  simplifyFraction,
  solidGeometry,
  solveLinearEquation,
  solvePythagoras,
  solveSystem2x2,
} from '../../math/middleSchoolSolvers';
import { PageHeader } from '../ui/Primitives';

export type MathToolId = 'algebra-calc' | 'equations' | 'number-theory' | 'geometry' | 'sets-stats';

const TOOL_TABS: { id: MathToolId; label: string }[] = [
  { id: 'algebra-calc', label: 'عبارت جبری و کسرها' },
  { id: 'equations', label: 'معادله، دستگاه و اتحاد' },
  { id: 'number-theory', label: 'ب.م.م، ک.م.م و تجزیه' },
  { id: 'geometry', label: 'فیثاغورس، چندضلعی و حجم' },
  { id: 'sets-stats', label: 'مجموعه‌ها و آمار' },
];

export function MathToolsSuite({
  initialTool = 'algebra-calc',
  onSendToAI: _onSendToAI,
}: {
  initialTool?: MathToolId;
  onSendToAI?: (prompt: string, topic: string) => void;
}) {
  const [activeTool, setActiveTool] = useState<MathToolId>(initialTool);

  return (
    <div className="space-y-6">
      <PageHeader
        title="ابزارهای محاسباتی ریاضی متوسطه اول"
        subtitle="مجموعه کامل ابزارهای دقیق و گام‌به‌گام منطبق با کتاب‌های ریاضی پایه هفتم، هشتم و نهم."
      />

      <div
        role="tablist"
        aria-label="ابزارهای محاسباتی متوسطه اول"
        className="flex items-center gap-1.5 p-1.5 bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-[0_2px_8px_rgba(15,23,42,0.03)]"
      >
        {TOOL_TABS.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={activeTool === tab.id}
            onClick={() => setActiveTool(tab.id)}
            className={`px-4 py-2 text-sm font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTool === tab.id
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTool === 'algebra-calc' && <AlgebraFractionTool />}
      {activeTool === 'equations' && <MiddleSchoolEquationsTool />}
      {activeTool === 'number-theory' && <NumberTheoryTool />}
      {activeTool === 'geometry' && <GeometryVolumesTool />}
      {activeTool === 'sets-stats' && <SetsAndStatsTool />}
    </div>
  );
}

// ==================== 1. ALGEBRAIC EXPRESSION & FRACTION SIMPLIFIER ====================

function AlgebraFractionTool() {
  const [expr, setExpr] = useState('3x^2 - 4x + 5');
  const [xVal, setXVal] = useState('-2');
  const [num, setNum] = useState('-24');
  const [den, setDen] = useState('36');

  let evalResult: number | null = null;
  let evalError = '';
  try {
    evalResult = evaluateExpression(expr, { x: Number(xVal) || 0 });
  } catch (e) {
    evalError = e instanceof Error ? e.message : 'عبارت نامعتبر است.';
  }

  let fracResult = null;
  let fracError = '';
  try {
    fracResult = simplifyFraction(Number(num), Number(den));
  } catch (e) {
    fracError = e instanceof Error ? e.message : 'کسر نامعتبر است.';
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <section className="surface-card p-6 space-y-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">محاسبه مقدار عددی عبارت جبری (هفتم تا نهم)</h2>
          <p className="text-xs text-slate-500 mt-1">
            پشتیبانی از اعداد صحیح منفی، توان (<code>^</code>)، جذر (<code>sqrt</code>)، قدر مطلق (<code>abs</code>) و ترتیب عملیات.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label htmlFor="alg-expr" className="block text-xs font-medium text-slate-600 mb-1.5">
              عبارت جبری یا عددی
            </label>
            <input
              id="alg-expr"
              type="text"
              value={expr}
              onChange={(e) => setExpr(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl math-ltr focus:border-blue-500"
            />
          </div>
          <div>
            <label htmlFor="alg-x" className="block text-xs font-medium text-slate-600 mb-1.5">
              مقدار متغیر x
            </label>
            <input
              id="alg-x"
              type="number"
              step="any"
              value={xVal}
              onChange={(e) => setXVal(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl math-ltr focus:border-blue-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {['3x^2 - 4x + 5', '(-8) - (-13) + (-4)*3', 'sqrt(144) + 2^5', 'abs(3x - 10) / 2'].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setExpr(p)}
              className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 math-ltr cursor-pointer"
            >
              {p}
            </button>
          ))}
        </div>

        {evalError ? (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">{evalError}</div>
        ) : (
          <div className="p-4 bg-blue-50/60 border border-blue-100 rounded-xl flex items-center justify-between">
            <span className="text-xs font-medium text-slate-700">مقدار نهایی عبارت:</span>
            <span className="text-2xl font-bold text-blue-700 math-ltr">{formatNumber(evalResult ?? NaN, 4)}</span>
          </div>
        )}
      </section>

      <section className="surface-card p-6 space-y-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">ساده‌سازی عدد گویا و تبدیل به عدد مخلوط (هفتم و هشتم)</h2>
          <p className="text-xs text-slate-500 mt-1">
            صورت و مخرج صحیح را وارد کنید تا کسر به ساده‌ترین شکل، عدد مخلوط و شکل اعشاری تبدیل شود.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="frac-num" className="block text-xs font-medium text-slate-600 mb-1.5">صورت کسر</label>
            <input
              id="frac-num"
              type="number"
              value={num}
              onChange={(e) => setNum(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl math-ltr"
            />
          </div>
          <div>
            <label htmlFor="frac-den" className="block text-xs font-medium text-slate-600 mb-1.5">مخرج کسر</label>
            <input
              id="frac-den"
              type="number"
              value={den}
              onChange={(e) => setDen(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl math-ltr"
            />
          </div>
        </div>

        {fracError ? (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">{fracError}</div>
        ) : (
          fracResult && (
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3.5 bg-teal-50/60 border border-teal-100 rounded-xl">
                <div className="text-xs text-slate-500 mb-1">کسر ساده‌شده</div>
                <div className="text-lg font-bold text-teal-800 math-ltr">{fracResult.simplifiedText}</div>
              </div>
              <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl">
                <div className="text-xs text-slate-500 mb-1">مقدار اعشاری</div>
                <div className="text-lg font-bold text-slate-900 math-ltr">{formatNumber(fracResult.decimal, 4)}</div>
              </div>
              <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl">
                <div className="text-xs text-slate-500 mb-1">عدد مخلوط</div>
                <div className="text-sm font-bold text-slate-900 pt-1">{fracResult.mixedText}</div>
              </div>
            </div>
          )
        )}
      </section>
    </div>
  );
}

// ==================== 2. LINEAR EQUATIONS, 2x2 SYSTEMS & IDENTITIES ====================

function MiddleSchoolEquationsTool() {
  // Linear: ax + b = cx + d
  const [a, setA] = useState(5);
  const [b, setB] = useState(-8);
  const [c, setC] = useState(2);
  const [d, setD] = useState(13);

  // 2x2 System: a1x + b1y = c1 , a2x + b2y = c2
  const [a1, setA1] = useState(1);
  const [b1, setB1] = useState(1);
  const [c1, setC1] = useState(7);
  const [a2, setA2] = useState(2);
  const [b2, setB2] = useState(-1);
  const [c2, setC2] = useState(5);

  // Grade 9 Identities
  const [idType, setIdType] = useState<'square_sum' | 'square_diff' | 'conjugate' | 'common_term'>('square_sum');
  const [idA, setIdA] = useState(2);
  const [idB, setIdB] = useState(3);

  const linSol = solveLinearEquation(a, b, c, d);
  const sysSol = solveSystem2x2(a1, b1, c1, a2, b2, c2);
  const idRes = expandIdentity(idType, idA, idB);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Linear Equation */}
        <section className="surface-card p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">حل گام‌به‌گام معادله خطی ax + b = cx + d (هفتم و هشتم)</h2>
          <div className="grid grid-cols-4 gap-2.5">
            {[
              { id: 'la', label: 'a', val: a, set: setA },
              { id: 'lb', label: 'b', val: b, set: setB },
              { id: 'lc', label: 'c', val: c, set: setC },
              { id: 'ld', label: 'd', val: d, set: setD },
            ].map((f) => (
              <div key={f.id}>
                <label htmlFor={f.id} className="block text-xs text-slate-500 mb-1 math-ltr">{f.label}</label>
                <input
                  id={f.id}
                  type="number"
                  value={f.val}
                  onChange={(e) => f.set(Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-xl math-ltr"
                />
              </div>
            ))}
          </div>
          <div className="p-4 bg-blue-50/55 border border-blue-100 rounded-xl space-y-1.5">
            <div className="text-sm font-bold text-blue-800 math-ltr">
              {linSol.status === 'unique'
                ? `x = ${linSol.fractionText}`
                : linSol.status === 'infinite'
                ? 'بی‌نهایت جواب'
                : 'بدون جواب'}
            </div>
            <ol className="text-xs text-slate-700 space-y-1 list-decimal list-inside">
              {linSol.steps.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ol>
          </div>
        </section>

        {/* 2x2 Linear System */}
        <section className="surface-card p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">حل دستگاه دو معادله و دو مجهول (پایه نهم)</h2>
          <div className="space-y-2.5 text-xs">
            <div className="grid grid-cols-3 gap-2">
              <input aria-label="a1" type="number" value={a1} onChange={(e) => setA1(Number(e.target.value))} className="px-2.5 py-2 border border-slate-300 rounded-xl math-ltr" placeholder="a₁" />
              <input aria-label="b1" type="number" value={b1} onChange={(e) => setB1(Number(e.target.value))} className="px-2.5 py-2 border border-slate-300 rounded-xl math-ltr" placeholder="b₁" />
              <input aria-label="c1" type="number" value={c1} onChange={(e) => setC1(Number(e.target.value))} className="px-2.5 py-2 border border-slate-300 rounded-xl math-ltr" placeholder="c₁" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input aria-label="a2" type="number" value={a2} onChange={(e) => setA2(Number(e.target.value))} className="px-2.5 py-2 border border-slate-300 rounded-xl math-ltr" placeholder="a₂" />
              <input aria-label="b2" type="number" value={b2} onChange={(e) => setB2(Number(e.target.value))} className="px-2.5 py-2 border border-slate-300 rounded-xl math-ltr" placeholder="b₂" />
              <input aria-label="c2" type="number" value={c2} onChange={(e) => setC2(Number(e.target.value))} className="px-2.5 py-2 border border-slate-300 rounded-xl math-ltr" placeholder="c₂" />
            </div>
          </div>
          <div className="p-4 bg-teal-50/55 border border-teal-100 rounded-xl space-y-1.5">
            <div className="text-sm font-bold text-teal-800 math-ltr">
              {sysSol.status === 'unique'
                ? `(x, y) = (${formatNumber(sysSol.x!, 3)}, ${formatNumber(sysSol.y!, 3)})`
                : sysSol.status === 'coincident'
                ? 'منطبق (بی‌نهایت جواب)'
                : 'موازی (بدون جواب)'}
            </div>
            <ol className="text-xs text-slate-700 space-y-1 list-decimal list-inside">
              {sysSol.steps.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ol>
          </div>
        </section>
      </div>

      {/* Grade 9 Algebraic Identities */}
      <section className="surface-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">بسط و تمرین اتحادهای جبری (فصل ۵ ریاضی نهم)</h2>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl text-xs">
            {(
              [
                ['square_sum', 'مربع مجموع'],
                ['square_diff', 'مربع تفاضل'],
                ['conjugate', 'اتحاد مزدوج'],
                ['common_term', 'جمله مشترک'],
              ] as const
            ).map(([t, l]) => (
              <button
                key={t}
                type="button"
                onClick={() => setIdType(t)}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                  idType === t ? 'bg-white text-slate-900 font-semibold shadow-xs' : 'text-slate-600'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-4 grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ida" className="block text-xs text-slate-500 mb-1">عدد اول (a)</label>
              <input id="ida" type="number" value={idA} onChange={(e) => setIdA(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl math-ltr" />
            </div>
            <div>
              <label htmlFor="idb" className="block text-xs text-slate-500 mb-1">عدد دوم (b)</label>
              <input id="idb" type="number" value={idB} onChange={(e) => setIdB(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl math-ltr" />
            </div>
          </div>
          <div className="md:col-span-8 p-4 bg-slate-50 border border-slate-200/80 rounded-xl space-y-2">
            <div className="text-base font-bold text-slate-900 math-ltr">
              {idRes.expression} = <span className="text-blue-700">{idRes.expanded}</span>
            </div>
            <ul className="text-xs text-slate-600 space-y-1">
              {idRes.steps.map((s, idx) => (
                <li key={idx}>• {s}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}

// ==================== 3. GCD, LCM & PRIME FACTORIZATION ====================

function NumberTheoryTool() {
  const [n1, setN1] = useState(24);
  const [n2, setN2] = useState(36);
  const [factorTarget, setFactorTarget] = useState(360);

  const gRes = gcdWithSteps(n1 || 1, n2 || 1);
  const pRes = primeFactorization(Math.max(2, Math.abs(Math.round(factorTarget || 2))));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <section className="surface-card p-6 space-y-5">
        <h2 className="text-base font-bold text-slate-900">ب.م.م و ک.م.م دو عدد (ریاضی هفتم و هشتم)</h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="nt-a" className="block text-xs text-slate-600 mb-1">عدد اول (a)</label>
            <input id="nt-a" type="number" min={1} value={n1} onChange={(e) => setN1(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl math-ltr" />
          </div>
          <div>
            <label htmlFor="nt-b" className="block text-xs text-slate-600 mb-1">عدد دوم (b)</label>
            <input id="nt-b" type="number" min={1} value={n2} onChange={(e) => setN2(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl math-ltr" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="p-4 bg-blue-50/60 border border-blue-100 rounded-xl">
            <span className="text-xs text-slate-500 block">ب.م.م (بزرگ‌ترین شمارنده مشترک)</span>
            <span className="text-2xl font-bold text-blue-700 math-ltr">{gRes.gcd}</span>
          </div>
          <div className="p-4 bg-teal-50/60 border border-teal-100 rounded-xl">
            <span className="text-xs text-slate-500 block">ک.م.م (کوچک‌ترین مضرب مشترک)</span>
            <span className="text-2xl font-bold text-teal-800 math-ltr">{gRes.lcm}</span>
          </div>
        </div>
        <div className="space-y-1.5 text-xs text-slate-600">
          <div className="font-semibold text-slate-800">گام‌های تقسیم متوالی (الگوریتم اقلیدس):</div>
          {gRes.steps.map((s, idx) => (
            <div key={idx} className="math-ltr text-right bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200/70">
              {s}
            </div>
          ))}
        </div>
      </section>

      <section className="surface-card p-6 space-y-5">
        <h2 className="text-base font-bold text-slate-900">تجزیه به عوامل اول (پایه هفتم)</h2>
        <div>
          <label htmlFor="nt-f" className="block text-xs text-slate-600 mb-1">عدد طبیعی برای تجزیه</label>
          <input id="nt-f" type="number" min={2} max={10000000} value={factorTarget} onChange={(e) => setFactorTarget(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl math-ltr" />
        </div>
        <div className="p-5 bg-slate-50 border border-slate-200/80 rounded-xl space-y-2">
          <div className="text-xs text-slate-500">حاصل‌ضرب عددهای اول:</div>
          <div className="text-xl font-bold text-slate-900 math-ltr">
            {factorTarget} ={' '}
            {pRes.factors.length > 0
              ? pRes.factors.map((f) => (f.power > 1 ? `${f.prime}^${f.power}` : String(f.prime))).join(' × ')
              : factorTarget}
          </div>
          <div className="text-xs text-slate-600">
            وضعیت عدد:{' '}
            <strong>{pRes.isPrime ? 'عدد اول است (تنها ۲ شمارنده دارد)' : 'عدد مرکب است'}</strong>
          </div>
        </div>
      </section>
    </div>
  );
}

// ==================== 4. PYTHAGORAS, POLYGONS & VOLUMES ====================

function GeometryVolumesTool() {
  const [pyMode, setPyMode] = useState<'hyp' | 'leg'>('hyp');
  const [legA, setLegA] = useState(6);
  const [legB, setLegB] = useState(8);
  const [hypC, setHypC] = useState(13);

  const [polyN, setPolyN] = useState(6);
  const [shape, setShape] = useState<'cylinder' | 'cone' | 'sphere' | 'prism'>('cylinder');
  const [rad, setRad] = useState(3);
  const [height, setHeight] = useState(10);

  let pyRes = null;
  let pyErr = '';
  try {
    pyRes = pyMode === 'hyp' ? solvePythagoras({ a: legA, b: legB }) : solvePythagoras({ a: legA, c: hypC });
  } catch (e) {
    pyErr = e instanceof Error ? e.message : 'مقادیر نامعتبر است.';
  }

  const polyRes = polygonAngles(polyN);
  let volRes = null;
  let volErr = '';
  try {
    volRes = solidGeometry(shape, rad, height);
  } catch (e) {
    volErr = e instanceof Error ? e.message : 'مقادیر نامعتبر است.';
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Pythagoras */}
      <section className="surface-card p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">قضیه فیثاغورس (هشتم)</h2>
        <div className="flex gap-1 p-1 bg-slate-100 rounded-xl text-xs">
          <button type="button" onClick={() => setPyMode('hyp')} className={`flex-1 py-1.5 rounded-lg cursor-pointer ${pyMode === 'hyp' ? 'bg-white font-semibold shadow-xs' : 'text-slate-600'}`}>
            محاسبه وتر (c)
          </button>
          <button type="button" onClick={() => setPyMode('leg')} className={`flex-1 py-1.5 rounded-lg cursor-pointer ${pyMode === 'leg' ? 'bg-white font-semibold shadow-xs' : 'text-slate-600'}`}>
            محاسبه ضلع قائمه (b)
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="py-a" className="block text-xs text-slate-500 mb-1">ضلع قائمه a</label>
            <input id="py-a" type="number" step="any" min={0.1} value={legA} onChange={(e) => setLegA(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl math-ltr" />
          </div>
          {pyMode === 'hyp' ? (
            <div>
              <label htmlFor="py-b" className="block text-xs text-slate-500 mb-1">ضلع قائمه b</label>
              <input id="py-b" type="number" step="any" min={0.1} value={legB} onChange={(e) => setLegB(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl math-ltr" />
            </div>
          ) : (
            <div>
              <label htmlFor="py-c" className="block text-xs text-slate-500 mb-1">وتر c</label>
              <input id="py-c" type="number" step="any" min={0.2} value={hypC} onChange={(e) => setHypC(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl math-ltr" />
            </div>
          )}
        </div>
        {pyErr ? (
          <p className="text-xs text-red-700">{pyErr}</p>
        ) : (
          pyRes && (
            <div className="p-4 bg-blue-50/55 border border-blue-100 rounded-xl space-y-2 text-xs">
              <div className="text-sm font-bold text-blue-800 math-ltr">
                {pyMode === 'hyp' ? `c = ${formatNumber(pyRes.c, 3)}` : `b = ${formatNumber(pyRes.b, 3)}`}
              </div>
              <div className="text-slate-600">
                مساحت: <strong className="math-ltr">{formatNumber(pyRes.area, 2)}</strong> · محیط:{' '}
                <strong className="math-ltr">{formatNumber(pyRes.perimeter, 2)}</strong>
              </div>
              {pyRes.steps.map((s, i) => (
                <div key={i} className="math-ltr text-right text-slate-700">{s}</div>
              ))}
            </div>
          )
        )}
      </section>

      {/* Polygons */}
      <section className="surface-card p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">چندضلعی‌های منتظم (هشتم)</h2>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-600">تعداد اضلاع (n)</span>
            <span className="font-bold math-ltr">{polyN}-ضلعی</span>
          </div>
          <input aria-label="تعداد اضلاع چندضلعی" type="range" min={3} max={16} value={polyN} onChange={(e) => setPolyN(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="p-3 bg-slate-50 border border-slate-200/70 rounded-xl">
            <span className="text-slate-500 block">مجموع زوایای داخلی</span>
            <strong className="text-base text-slate-900 math-ltr">{polyRes.interiorSum}°</strong>
          </div>
          <div className="p-3 bg-slate-50 border border-slate-200/70 rounded-xl">
            <span className="text-slate-500 block">هر زاویه داخلی</span>
            <strong className="text-base text-blue-700 math-ltr">{formatNumber(polyRes.eachInterior, 1)}°</strong>
          </div>
          <div className="p-3 bg-slate-50 border border-slate-200/70 rounded-xl">
            <span className="text-slate-500 block">هر زاویه خارجی</span>
            <strong className="text-base text-teal-700 math-ltr">{formatNumber(polyRes.eachExterior, 1)}°</strong>
          </div>
          <div className="p-3 bg-slate-50 border border-slate-200/70 rounded-xl">
            <span className="text-slate-500 block">تعداد کل قطرها</span>
            <strong className="text-base text-slate-900 math-ltr">{polyRes.diagonals}</strong>
          </div>
        </div>
      </section>

      {/* Solid Volumes */}
      <section className="surface-card p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">حجم و مساحت احجام (هفتم و نهم)</h2>
        <div className="grid grid-cols-2 gap-1.5 text-xs">
          {(
            [
              ['cylinder', 'استوانه'],
              ['cone', 'مخروط'],
              ['sphere', 'کره'],
              ['prism', 'منشور مربعی'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setShape(id)}
              className={`py-1.5 rounded-xl border cursor-pointer ${
                shape === id ? 'bg-blue-600 text-white border-blue-600 font-semibold' : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="vol-r" className="block text-xs text-slate-500 mb-1">
              {shape === 'prism' ? 'ضلع قاعده (a)' : 'شعاع (r)'}
            </label>
            <input id="vol-r" type="number" step="any" min={0.1} value={rad} onChange={(e) => setRad(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl math-ltr" />
          </div>
          {shape !== 'sphere' && (
            <div>
              <label htmlFor="vol-h" className="block text-xs text-slate-500 mb-1">ارتفاع (h)</label>
              <input id="vol-h" type="number" step="any" min={0.1} value={height} onChange={(e) => setHeight(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl math-ltr" />
            </div>
          )}
        </div>
        {volErr ? (
          <p className="text-xs text-red-700">{volErr}</p>
        ) : (
          volRes && (
            <div className="p-4 bg-teal-50/55 border border-teal-100 rounded-xl space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">حجم ({volRes.formulaVolume}):</span>
                <strong className="text-teal-800 math-ltr">{formatNumber(volRes.volume, 2)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">مساحت کل ({volRes.formulaArea}):</span>
                <strong className="text-slate-900 math-ltr">{formatNumber(volRes.surfaceArea, 2)}</strong>
              </div>
            </div>
          )
        )}
      </section>
    </div>
  );
}

// ==================== 5. SETS & DESCRIPTIVE STATISTICS ====================

function SetsAndStatsTool() {
  const [setAText, setSetAText] = useState('1, 2, 3, 5, 7');
  const [setBText, setSetBText] = useState('2, 4, 5, 6, 8');
  const [dataText, setDataText] = useState('14, 16, 18, 18, 19, 20, 15');

  const sets = computeSetOperations(setAText.split(/[,،\s]+/), setBText.split(/[,،\s]+/));
  const nums = dataText
    .split(/[,،\s]+/)
    .map(Number)
    .filter((v) => Number.isFinite(v));

  let stats = null;
  if (nums.length > 0) {
    try {
      stats = computeStatistics(nums);
    } catch {
      stats = null;
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <section className="surface-card p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">اعمال روی مجموعه‌ها (فصل ۱ ریاضی نهم)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="set-a" className="block text-xs text-slate-600 mb-1">اعضای مجموعه A (با ویرگول)</label>
            <input id="set-a" type="text" value={setAText} onChange={(e) => setSetAText(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl math-ltr" />
          </div>
          <div>
            <label htmlFor="set-b" className="block text-xs text-slate-600 mb-1">اعضای مجموعه B (با ویرگول)</label>
            <input id="set-b" type="text" value={setBText} onChange={(e) => setSetBText(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl math-ltr" />
          </div>
        </div>
        <div className="space-y-2 text-xs">
          <div className="p-3 bg-blue-50/55 border border-blue-100 rounded-xl flex justify-between gap-2">
            <span className="font-semibold text-blue-800">اجتماع (A ∪ B):</span>
            <span className="math-ltr">{`{ ${sets.union.join(', ')} }`}</span>
          </div>
          <div className="p-3 bg-teal-50/55 border border-teal-100 rounded-xl flex justify-between gap-2">
            <span className="font-semibold text-teal-800">اشتراک (A ∩ B):</span>
            <span className="math-ltr">{sets.intersection.length ? `{ ${sets.intersection.join(', ')} }` : '∅ (تهی)'}</span>
          </div>
          <div className="p-3 bg-slate-50 border border-slate-200/70 rounded-xl flex justify-between gap-2">
            <span className="font-semibold text-slate-700">تفاضل (A − B):</span>
            <span className="math-ltr">{sets.aMinusB.length ? `{ ${sets.aMinusB.join(', ')} }` : '∅'}</span>
          </div>
          <div className="p-3 bg-slate-50 border border-slate-200/70 rounded-xl flex justify-between gap-2">
            <span className="font-semibold text-slate-700">تعداد زیرمجموعه‌های A (2ⁿ):</span>
            <span className="math-ltr font-bold">{sets.subsetCountA}</span>
          </div>
        </div>
      </section>

      <section className="surface-card p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">آمار و میانگین داده‌ها (هفتم و هشتم)</h2>
        <div>
          <label htmlFor="stat-nums" className="block text-xs text-slate-600 mb-1">داده‌های عددی (جداشده با ویرگول)</label>
          <input id="stat-nums" type="text" value={dataText} onChange={(e) => setDataText(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl math-ltr" />
        </div>
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 bg-blue-50/55 border border-blue-100 rounded-xl">
              <span className="text-slate-500 block">میانگین</span>
              <strong className="text-lg text-blue-700 math-ltr">{formatNumber(stats.mean, 2)}</strong>
            </div>
            <div className="p-3.5 bg-teal-50/55 border border-teal-100 rounded-xl">
              <span className="text-slate-500 block">میانه</span>
              <strong className="text-lg text-teal-800 math-ltr">{formatNumber(stats.median, 2)}</strong>
            </div>
            <div className="p-3.5 bg-slate-50 border border-slate-200/70 rounded-xl">
              <span className="text-slate-500 block">دامنه تغییرات</span>
              <strong className="text-lg text-slate-900 math-ltr">{formatNumber(stats.max - stats.min, 2)}</strong>
            </div>
            <div className="p-3.5 bg-slate-50 border border-slate-200/70 rounded-xl">
              <span className="text-slate-500 block">مد (نما)</span>
              <strong className="text-sm text-slate-900 math-ltr">
                {stats.modes.length ? stats.modes.join(', ') : 'ندارد'}
              </strong>
            </div>
            <div className="p-3.5 bg-slate-50 border border-slate-200/70 rounded-xl">
              <span className="text-slate-500 block">کمترین / بیشترین</span>
              <strong className="text-sm text-slate-900 math-ltr">{stats.min} / {stats.max}</strong>
            </div>
            <div className="p-3.5 bg-slate-50 border border-slate-200/70 rounded-xl">
              <span className="text-slate-500 block">تعداد داده‌ها</span>
              <strong className="text-sm text-slate-900 math-ltr">{stats.count}</strong>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
