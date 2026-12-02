import { useCallback, useEffect, useState } from 'react';
import {
  Calculator,
  Delete,
  Divide,
  Equal,
  History,
  RotateCcw,
  Sparkles,
  Triangle,
} from 'lucide-react';
import {
  evaluateMiddleSchoolExpression,
  gcd,
  lcm,
  primeFactorization,
  simplifyFraction,
  solveLinearAxPlusB,
  type FractionResult,
} from '../../math/calculatorEngine';
import { PageHeader } from '../ui/Primitives';

interface HistoryEntry {
  id: string;
  expr: string;
  value: number;
  formatted: string;
  fraction: FractionResult | null;
}

type HelperTab = 'history' | 'fractions' | 'solvers';

export function MiddleSchoolCalculator({
  onSendToAI,
}: {
  onSendToAI?: (prompt: string, topic: string) => void;
}) {
  const [expression, setExpression] = useState('');
  const [resultValue, setResultValue] = useState<number | null>(null);
  const [resultFormatted, setResultFormatted] = useState<string>('0');
  const [resultFraction, setResultFraction] = useState<FractionResult | null>(null);
  const [showAsFraction, setShowAsFraction] = useState(true);
  const [calcError, setCalcError] = useState('');
  const [lastAns, setLastAns] = useState<number>(0);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [helperTab, setHelperTab] = useState<HelperTab>('history');

  // Fraction & GCD/LCM helper state
  const [fracNum, setFracNum] = useState('24');
  const [fracDen, setFracDen] = useState('36');
  const [numA, setNumA] = useState('18');
  const [numB, setNumB] = useState('24');

  // Linear equation & Pythagoras helper state
  const [eqA, setEqA] = useState('3');
  const [eqB, setEqB] = useState('-7');
  const [eqC, setEqC] = useState('1');
  const [eqD, setEqD] = useState('9');
  const [pythA, setPythA] = useState('6');
  const [pythB, setPythB] = useState('8');

  const appendToken = useCallback((token: string) => {
    setCalcError('');
    setExpression((prev) => prev + token);
  }, []);

  const handleClear = useCallback(() => {
    setExpression('');
    setResultValue(null);
    setResultFormatted('0');
    setResultFraction(null);
    setCalcError('');
  }, []);

  const handleBackspace = useCallback(() => {
    setCalcError('');
    setExpression((prev) => prev.slice(0, -1));
  }, []);

  const handleEvaluate = useCallback(() => {
    if (!expression.trim()) return;
    setCalcError('');
    try {
      const res = evaluateMiddleSchoolExpression(expression, lastAns);
      setResultValue(res.value);
      setResultFormatted(res.formatted);
      setResultFraction(res.fraction);
      setLastAns(res.value);
      setHistory((prev) => [
        {
          id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          expr: expression,
          value: res.value,
          formatted: res.formatted,
          fraction: res.fraction,
        },
        ...prev.slice(0, 14),
      ]);
    } catch (err) {
      setCalcError(err instanceof Error ? err.message : 'عبارت نامعتبر است.');
    }
  }, [expression, lastAns]);

  // Physical keyboard support when not typing in side helper inputs
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (/^[0-9.()+\-*/^%]$/.test(e.key)) {
        e.preventDefault();
        appendToken(e.key);
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEvaluate();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [appendToken, handleBackspace, handleClear, handleEvaluate]);

  const simplified = simplifyFraction(Number(fracNum), Number(fracDen));
  const valA = Math.trunc(Number(numA) || 0);
  const valB = Math.trunc(Number(numB) || 0);
  const computedGcd = valA !== 0 || valB !== 0 ? gcd(valA, valB) : 0;
  const computedLcm = valA !== 0 && valB !== 0 ? lcm(valA, valB) : 0;
  const factorsA = primeFactorization(valA);

  const linearSolution = solveLinearAxPlusB(
    Number(eqA) || 0,
    Number(eqB) || 0,
    Number(eqC) || 0,
    Number(eqD) || 0
  );

  const legA = Number(pythA) || 0;
  const legB = Number(pythB) || 0;
  const hypotenuse = legA > 0 && legB > 0 ? Math.sqrt(legA * legA + legB * legB) : null;

  const displayOutput =
    showAsFraction && resultFraction && resultFraction.denominator > 1
      ? resultFraction.formatted
      : resultFormatted;

  return (
    <div className="space-y-6">
      <PageHeader
        title="ماشین حساب حرفه‌ای متوسطه اول"
        subtitle="طراحی‌شده برای پایه‌های هفتم، هشتم و نهم — با پشتیبانی از کسر دقیق، توان، رادیکال، قدرمطلق، ب.م.م/ک.م.م و حل معادله."
        action={
          resultValue !== null && onSendToAI ? (
            <button
              type="button"
              onClick={() =>
                onSendToAI(
                  `مراحل محاسبه عبارت ${expression} که پاسخ آن ${displayOutput} شده است را برای دانش‌آموز متوسطه اول توضیح بده.`,
                  'محاسبات ریاضی'
                )
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold role-soft-box rounded-xl cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>توضیح مراحل با دستیار هوشمند</span>
            </button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ==================== MAIN TACTILE CALCULATOR ==================== */}
        <section
          aria-label="ماشین حساب علمی و کسری"
          className="lg:col-span-7 bg-slate-900 dark:bg-slate-900 text-white rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-700/80 space-y-5"
        >
          {/* LCD Screen */}
          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 sm:p-5 space-y-2.5 min-h-[132px] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-semibold text-sky-400">
                <Calculator className="w-3.5 h-3.5" />
                <span>برهان علمی · DEG</span>
              </span>
              <button
                type="button"
                onClick={() => setShowAsFraction((v) => !v)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold transition-colors cursor-pointer"
              >
                {showAsFraction ? 'نمایش: کسر دقیق (a/b)' : 'نمایش: اعشاری (0.75)'}
              </button>
            </div>

            <input
              type="text"
              aria-label="عبارت ریاضی ماشین حساب"
              value={expression}
              onChange={(e) => {
                setCalcError('');
                setExpression(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleEvaluate();
                }
              }}
              placeholder="مثال: √(144) + 3/4"
              className="w-full bg-transparent text-left text-base sm:text-lg text-slate-300 placeholder:text-slate-600 font-mono math-ltr focus:outline-none"
            />

            <div className="flex items-end justify-between gap-3 pt-1 border-t border-slate-800/90">
              <div className="text-xs text-rose-400 truncate">{calcError}</div>
              <div className="text-left">
                <div
                  data-testid="calc-result"
                  className="text-3xl sm:text-4xl font-black text-white font-mono math-ltr tracking-tight"
                >
                  {displayOutput}
                </div>
                {resultFraction && resultFraction.denominator > 1 && (
                  <div className="text-[11px] text-emerald-400 font-mono math-ltr">
                    {showAsFraction
                      ? `≈ ${resultFormatted}${resultFraction.mixed ? ` · عدد مخلوط: ${resultFraction.mixed}` : ''}`
                      : `کسر دقیق: ${resultFraction.formatted}`}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Scientific Row (Tailored for Grades 7-9) */}
          <div className="grid grid-cols-5 gap-2">
            {[
              { label: '√', insert: '√(', aria: 'رادیکال' },
              { label: 'x²', insert: '^2', aria: 'توان دو' },
              { label: 'xʸ', insert: '^', aria: 'توان دلخواه' },
              { label: '|x|', insert: 'abs(', aria: 'قدرمطلق' },
              { label: 'π', insert: 'π', aria: 'عدد پی' },
              { label: '(', insert: '(', aria: 'پرانتز باز' },
              { label: ')', insert: ')', aria: 'پرانتز بسته' },
              { label: 'a/b', insert: '/', aria: 'خط کسری' },
              { label: '%', insert: '%', aria: 'درصد' },
              { label: 'Ans', insert: 'Ans', aria: 'پاسخ قبلی' },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                aria-label={btn.aria}
                onClick={() => appendToken(btn.insert)}
                className="h-11 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-[0.98] border border-slate-700/80 text-sky-300 font-mono font-bold text-sm transition-all cursor-pointer math-ltr"
              >
                {btn.label}
              </button>
            ))}
          </div>

          {/* Main Numeric & Operator Keypad */}
          <div className="grid grid-cols-4 gap-2.5" dir="ltr">
            <button
              type="button"
              onClick={handleClear}
              className="h-13 rounded-2xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 font-extrabold text-sm cursor-pointer transition-all"
            >
              AC
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              aria-label="پاک کردن آخرین کاراکتر"
              className="h-13 rounded-2xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 font-bold flex items-center justify-center cursor-pointer transition-all"
            >
              <Delete className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => appendToken('(-1)*')}
              aria-label="قرینه کردن"
              className="h-13 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-sm cursor-pointer transition-all"
            >
              +/−
            </button>
            <button
              type="button"
              onClick={() => appendToken('/')}
              aria-label="تقسیم"
              className="h-13 rounded-2xl bg-blue-600/25 hover:bg-blue-600/40 border border-blue-500/40 text-blue-300 font-black text-xl cursor-pointer transition-all"
            >
              ÷
            </button>

            {['7', '8', '9'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => appendToken(d)}
                className="h-13 rounded-2xl bg-slate-800/95 hover:bg-slate-700 border border-slate-700/70 text-white font-bold text-lg font-mono cursor-pointer transition-all"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={() => appendToken('*')}
              aria-label="ضرب"
              className="h-13 rounded-2xl bg-blue-600/25 hover:bg-blue-600/40 border border-blue-500/40 text-blue-300 font-black text-xl cursor-pointer transition-all"
            >
              ×
            </button>

            {['4', '5', '6'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => appendToken(d)}
                className="h-13 rounded-2xl bg-slate-800/95 hover:bg-slate-700 border border-slate-700/70 text-white font-bold text-lg font-mono cursor-pointer transition-all"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={() => appendToken('-')}
              aria-label="تفریق"
              className="h-13 rounded-2xl bg-blue-600/25 hover:bg-blue-600/40 border border-blue-500/40 text-blue-300 font-black text-xl cursor-pointer transition-all"
            >
              −
            </button>

            {['1', '2', '3'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => appendToken(d)}
                className="h-13 rounded-2xl bg-slate-800/95 hover:bg-slate-700 border border-slate-700/70 text-white font-bold text-lg font-mono cursor-pointer transition-all"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={() => appendToken('+')}
              aria-label="جمع"
              className="h-13 rounded-2xl bg-blue-600/25 hover:bg-blue-600/40 border border-blue-500/40 text-blue-300 font-black text-xl cursor-pointer transition-all"
            >
              +
            </button>

            <button
              type="button"
              onClick={() => appendToken('0')}
              className="col-span-2 h-13 rounded-2xl bg-slate-800/95 hover:bg-slate-700 border border-slate-700/70 text-white font-bold text-lg font-mono cursor-pointer transition-all"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => appendToken('.')}
              aria-label="ممیز اعشار"
              className="h-13 rounded-2xl bg-slate-800/95 hover:bg-slate-700 border border-slate-700/70 text-white font-bold text-xl font-mono cursor-pointer transition-all"
            >
              .
            </button>
            <button
              type="button"
              onClick={handleEvaluate}
              aria-label="محاسبه نتیجه"
              className="h-13 rounded-2xl bg-gradient-to-l from-blue-600 to-teal-500 hover:brightness-110 text-white font-black text-xl flex items-center justify-center shadow-lg shadow-blue-600/30 cursor-pointer transition-all"
            >
              <Equal className="w-6 h-6" />
            </button>
          </div>
        </section>

        {/* ==================== COMPANION MIDDLE-SCHOOL PANEL ==================== */}
        <section className="lg:col-span-5 surface-card p-5 space-y-5">
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold">
            {(
              [
                ['history', 'تاریخچه', History],
                ['fractions', 'کسر و ب.م.م', Divide],
                ['solvers', 'معادله و فیثاغورس', Triangle],
              ] as const
            ).map(([tabId, label, Icon]) => (
              <button
                key={tabId}
                type="button"
                onClick={() => setHelperTab(tabId)}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg transition-colors cursor-pointer ${
                  helperTab === tabId
                    ? 'bg-white dark:bg-slate-900 role-text shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>

          {/* Tab 1: History Tape */}
          {helperTab === 'history' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">تاریخچه محاسبات</h2>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHistory([])}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>پاک‌سازی</span>
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <div className="p-6 text-center rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700 space-y-2">
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    هنوز محاسبه‌ای انجام نشده است
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    می‌توانید با کیبورد یا دکمه‌ها محاسبه کنید؛ مثل <span className="math-ltr font-bold">√(144) + 3/4</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setExpression('√(144) + 3/4')}
                    className="mt-1 px-3 py-1.5 rounded-xl text-xs font-bold role-soft-box cursor-pointer"
                  >
                    درج نمونه محاسبه
                  </button>
                </div>
              ) : (
                <div className="space-y-2 max-h-[360px] overflow-y-auto">
                  {history.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setExpression(h.expr)}
                      className="w-full text-left p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-blue-50 dark:hover:bg-blue-950/40 border border-slate-200/80 dark:border-slate-700 transition-colors cursor-pointer"
                    >
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono math-ltr truncate">
                        {h.expr}
                      </div>
                      <div className="text-base font-extrabold text-slate-900 dark:text-white font-mono math-ltr">
                        = {h.fraction && h.fraction.denominator > 1 ? `${h.fraction.formatted} (${h.formatted})` : h.formatted}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Fraction Simplifier + GCD/LCM + Prime Factorization */}
          {helperTab === 'fractions' && (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">ساده‌سازی کسر و عدد مخلوط</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="calc-fnum" className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">صورت</label>
                    <input
                      id="calc-fnum"
                      type="number"
                      value={fracNum}
                      onChange={(e) => setFracNum(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 math-ltr"
                    />
                  </div>
                  <div>
                    <label htmlFor="calc-fden" className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">مخرج</label>
                    <input
                      id="calc-fden"
                      type="number"
                      value={fracDen}
                      onChange={(e) => setFracDen(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 math-ltr"
                    />
                  </div>
                </div>
                {simplified ? (
                  <div className="p-3 rounded-xl role-soft-box text-xs space-y-1">
                    <div>
                      کسر ساده‌شده: <strong className="math-ltr text-sm">{simplified.formatted}</strong>
                    </div>
                    {simplified.mixed && (
                      <div>
                        صورت عدد مخلوط: <strong>{simplified.mixed}</strong>
                      </div>
                    )}
                    <div>
                      مقدار اعشاری:{' '}
                      <strong className="math-ltr">
                        {Number((simplified.numerator / simplified.denominator).toFixed(4))}
                      </strong>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-rose-600">مخرج نمی‌تواند صفر باشد.</p>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">ب.م.م، ک.م.م و تجزیه به عوامل اول</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="calc-numa" className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">عدد اول</label>
                    <input
                      id="calc-numa"
                      type="number"
                      value={numA}
                      onChange={(e) => setNumA(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 math-ltr"
                    />
                  </div>
                  <div>
                    <label htmlFor="calc-numb" className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">عدد دوم</label>
                    <input
                      id="calc-numb"
                      type="number"
                      value={numB}
                      onChange={(e) => setNumB(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 math-ltr"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                    <span className="text-slate-500 block">ب.م.م</span>
                    <strong className="text-base role-text math-ltr">{computedGcd}</strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                    <span className="text-slate-500 block">ک.م.م</span>
                    <strong className="text-base role-text math-ltr">{computedLcm}</strong>
                  </div>
                </div>
                {factorsA.length > 0 && (
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    تجزیه عدد اول:{' '}
                    <span className="font-bold math-ltr">{factorsA.join(' × ')}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 3: Linear Equation & Pythagoras */}
          {helperTab === 'solvers' && (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  حل گام‌به‌گام معادله خطی (<span className="math-ltr">ax + b = cx + d</span>)
                </h3>
                <div className="grid grid-cols-4 gap-2 text-xs">
                  {[
                    ['a', eqA, setEqA],
                    ['b', eqB, setEqB],
                    ['c', eqC, setEqC],
                    ['d', eqD, setEqD],
                  ].map(([lbl, val, setter]) => (
                    <div key={lbl as string}>
                      <label className="block text-[11px] text-slate-500 mb-1 math-ltr">{lbl as string}</label>
                      <input
                        type="number"
                        value={val as string}
                        onChange={(e) => (setter as (v: string) => void)(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 math-ltr"
                      />
                    </div>
                  ))}
                </div>
                <div className="p-3 rounded-xl role-soft-box text-xs space-y-1 leading-6">
                  {linearSolution.steps.map((st, idx) => (
                    <div key={idx}>• {st}</div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  محاسبه‌گر سریع فیثاغورس (<span className="math-ltr">c = √(a² + b²)</span>)
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="pyth-a" className="block text-[11px] text-slate-500 mb-1">ضلع قائمه اول (a)</label>
                    <input
                      id="pyth-a"
                      type="number"
                      min={0}
                      value={pythA}
                      onChange={(e) => setPythA(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 math-ltr"
                    />
                  </div>
                  <div>
                    <label htmlFor="pyth-b" className="block text-[11px] text-slate-500 mb-1">ضلع قائمه دوم (b)</label>
                    <input
                      id="pyth-b"
                      type="number"
                      min={0}
                      value={pythB}
                      onChange={(e) => setPythB(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 math-ltr"
                    />
                  </div>
                </div>
                {hypotenuse !== null && (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200">
                    طول وتر (c):{' '}
                    <strong className="math-ltr text-sm">
                      {Number(hypotenuse.toFixed(4))}
                    </strong>{' '}
                    (از <span className="math-ltr">√({legA * legA + legB * legB})</span>)
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
