export interface FractionResult {
  numerator: number;
  denominator: number;
  formatted: string;
  mixed?: string;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function lcm(a: number, b: number): number {
  const x = Math.abs(Math.trunc(a));
  const y = Math.abs(Math.trunc(b));
  if (x === 0 || y === 0) return 0;
  return (x / gcd(x, y)) * y;
}

export function simplifyFraction(num: number, den: number): FractionResult | null {
  if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return null;
  let n = Math.trunc(num);
  let d = Math.trunc(den);
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  n = n / g;
  d = d / g;
  const formatted = d === 1 ? String(n) : `${n}/${d}`;
  let mixed: string | undefined;
  if (d > 1 && Math.abs(n) > d) {
    const whole = Math.trunc(n / d);
    const rem = Math.abs(n % d);
    if (rem > 0) mixed = `${whole} و ${rem}/${d}`;
  }
  return { numerator: n, denominator: d, formatted, mixed };
}

export function decimalToFraction(value: number, maxDenominator = 1000): FractionResult | null {
  if (!Number.isFinite(value)) return null;
  if (Math.abs(value - Math.round(value)) < 1e-10) {
    const rounded = Math.round(value);
    return { numerator: rounded, denominator: 1, formatted: String(rounded) };
  }

  const sign = value < 0 ? -1 : 1;
  const x = Math.abs(value);

  // Continued fraction approximation
  let h1 = 1, h2 = 0;
  let k1 = 0, k2 = 1;
  let b = x;
  for (let iter = 0; iter < 24; iter++) {
    const a = Math.floor(b);
    const h = a * h1 + h2;
    const k = a * k1 + k2;
    if (k > maxDenominator) break;
    h2 = h1;
    h1 = h;
    k2 = k1;
    k1 = k;
    const frac = b - a;
    if (frac < 1e-10) break;
    b = 1 / frac;
  }

  if (k1 > 0 && Math.abs(x - h1 / k1) < 1e-6) {
    return simplifyFraction(sign * h1, k1);
  }
  return null;
}

export function primeFactorization(n: number): number[] {
  let num = Math.abs(Math.trunc(n));
  if (num < 2 || num > 10_000_000) return [];
  const factors: number[] = [];
  let d = 2;
  while (d * d <= num) {
    while (num % d === 0) {
      factors.push(d);
      num = Math.floor(num / d);
    }
    d = d === 2 ? 3 : d + 2;
  }
  if (num > 1) factors.push(num);
  return factors;
}

export function solveLinearAxPlusB(
  a: number,
  b: number,
  c: number,
  d: number
): { status: 'unique' | 'infinite' | 'none'; x?: number; steps: string[] } {
  // Solve a*x + b = c*x + d
  const lhsCoeff = a - c;
  const rhsConst = d - b;
  const steps = [
    `معادله اولیه: ${a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${c}x ${d >= 0 ? '+' : '-'} ${Math.abs(d)}`,
    `انتقال جملات مجهول به چپ و معلوم به راست: (${a} - ${c})x = ${d} - (${b})`,
    `ساده‌سازی: ${lhsCoeff}x = ${rhsConst}`,
  ];
  if (Math.abs(lhsCoeff) < 1e-12) {
    if (Math.abs(rhsConst) < 1e-12) {
      steps.push('هر عدد حقیقی در معادله صدق می‌کند (بی‌نهایت جواب).');
      return { status: 'infinite', steps };
    }
    steps.push('تساوی غیرممکن است؛ معادله هیچ جوابی ندارد.');
    return { status: 'none', steps };
  }
  const x = rhsConst / lhsCoeff;
  const frac = decimalToFraction(x);
  steps.push(
    `تقسیم طرفین بر ${lhsCoeff}: x = ${Number(x.toFixed(6))}${
      frac && frac.denominator > 1 ? ` (یا به‌صورت کسر: ${frac.formatted})` : ''
    }`
  );
  return { status: 'unique', x, steps };
}

// Safe recursive-descent math expression evaluator (NO eval / Function)
type Token =
  | { type: 'num'; value: number }
  | { type: 'op'; value: string }
  | { type: 'fn'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' };

function normalizePersianDigits(input: string): string {
  const persian = '۰۱۲۳۴۵۶۷۸۹';
  const arabic = '٠١٢٣٤٥٦٧٨٩';
  return input
    .replace(/[۰-۹]/g, (d) => String(persian.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(arabic.indexOf(d)))
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/،/g, '.');
}

function tokenizeExpression(raw: string, ansValue: number): Token[] {
  const s = normalizePersianDigits(raw).replace(/\s+/g, '');
  const tokens: Token[] = [];
  let i = 0;

  while (i < s.length) {
    const ch = s[i];

    // Number
    if (/[0-9.]/.test(ch)) {
      let j = i;
      let dotCount = 0;
      while (j < s.length && /[0-9.]/.test(s[j])) {
        if (s[j] === '.') dotCount += 1;
        j += 1;
      }
      if (dotCount > 1) throw new Error('عدد اعشاری نامعتبر است.');
      const val = Number(s.slice(i, j));
      if (!Number.isFinite(val)) throw new Error('عدد نامعتبر است.');
      tokens.push({ type: 'num', value: val });
      i = j;
      continue;
    }

    // Constants & functions
    if (ch === 'π') {
      tokens.push({ type: 'num', value: Math.PI });
      i += 1;
      continue;
    }
    if (ch === '√') {
      tokens.push({ type: 'fn', value: 'sqrt' });
      i += 1;
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      let j = i;
      while (j < s.length && /[a-zA-Z]/.test(s[j])) j += 1;
      const word = s.slice(i, j).toLowerCase();
      if (word === 'pi') {
        tokens.push({ type: 'num', value: Math.PI });
      } else if (word === 'ans') {
        tokens.push({ type: 'num', value: ansValue });
      } else if (word === 'sqrt' || word === 'abs' || word === 'sin' || word === 'cos' || word === 'tan') {
        tokens.push({ type: 'fn', value: word });
      } else {
        throw new Error(`تابع یا نماد ناشناخته: ${word}`);
      }
      i = j;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i += 1;
      continue;
    }
    if ('+-*/^%'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }

    throw new Error(`کاراکتر نامعتبر در عبارت: ${ch}`);
  }

  // Insert implicit multiplication: e.g. 2(3+4), 2π, (2)(3), 3sqrt(4)
  const expanded: Token[] = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const cur = tokens[idx];
    const prev = expanded[expanded.length - 1];
    if (
      prev &&
      (prev.type === 'num' || prev.type === 'rparen') &&
      (cur.type === 'lparen' || cur.type === 'fn' || (cur.type === 'num' && prev.type === 'rparen'))
    ) {
      expanded.push({ type: 'op', value: '*' });
    }
    expanded.push(cur);
  }
  return expanded;
}

export function evaluateMiddleSchoolExpression(
  expression: string,
  ansValue = 0
): { value: number; formatted: string; fraction: FractionResult | null } {
  const trimmed = expression.trim();
  if (!trimmed) throw new Error('عبارت محاسباتی خالی است.');
  const tokens = tokenizeExpression(trimmed, ansValue);
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpression(): number {
    let left = parseTerm();
    while (peek()?.type === 'op' && ((peek() as { value: string }).value === '+' || (peek() as { value: string }).value === '-')) {
      const op = (consume() as { value: string }).value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parseUnary();
    while (peek()?.type === 'op' && ((peek() as { value: string }).value === '*' || (peek() as { value: string }).value === '/')) {
      const op = (consume() as { value: string }).value;
      const right = parseUnary();
      if (op === '/') {
        if (Math.abs(right) < 1e-15) throw new Error('تقسیم بر صفر مجاز نیست.');
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  }

  function parseUnary(): number {
    const t = peek();
    if (t?.type === 'op' && (t.value === '+' || t.value === '-')) {
      consume();
      const val = parseUnary();
      return t.value === '-' ? -val : val;
    }
    return parsePower();
  }

  function parsePower(): number {
    let base = parsePostfix();
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '^') {
      consume();
      const exp = parseUnary();
      base = Math.pow(base, exp);
    }
    return base;
  }

  function parsePostfix(): number {
    let val = parsePrimary();
    while (peek()?.type === 'op' && (peek() as { value: string }).value === '%') {
      consume();
      val = val / 100;
    }
    return val;
  }

  function parsePrimary(): number {
    const t = peek();
    if (!t) throw new Error('عبارت ناقص است.');
    if (t.type === 'num') {
      consume();
      return t.value;
    }
    if (t.type === 'fn') {
      consume();
      const arg = parseUnary();
      if (t.value === 'sqrt') {
        if (arg < 0) throw new Error('جذر عدد منفی در اعداد حقیقی تعریف نشده است.');
        return Math.sqrt(arg);
      }
      if (t.value === 'abs') return Math.abs(arg);
      if (t.value === 'sin') return Math.sin((arg * Math.PI) / 180);
      if (t.value === 'cos') return Math.cos((arg * Math.PI) / 180);
      if (t.value === 'tan') return Math.tan((arg * Math.PI) / 180);
    }
    if (t.type === 'lparen') {
      consume();
      const inner = parseExpression();
      if (peek()?.type !== 'rparen') throw new Error('پرانتز بسته نشده است.');
      consume();
      return inner;
    }
    throw new Error('ساختار عبارت ریاضی معتبر نیست.');
  }

  const result = parseExpression();
  if (pos < tokens.length) throw new Error('عبارت ریاضی کامل یا صحیح نیست.');
  if (!Number.isFinite(result)) throw new Error('نتیجه خارج از محدوده اعداد حقیقی است.');

  const clean = Math.abs(result) < 1e-12 ? 0 : Number(result.toPrecision(10));
  const formatted = String(clean);
  const fraction = decimalToFraction(clean);
  return { value: clean, formatted, fraction };
}
