/**
 * Specialized pure math solvers tailored strictly for Iranian Middle-School Mathematics
 * (Grades 7, 8, and 9 — متوسطه اول).
 */

export interface FractionResult {
  numerator: number;
  denominator: number;
  simplifiedText: string;
  decimal: number;
  mixedText: string;
  gcdValue: number;
}

export function simplifyFraction(num: number, den: number): FractionResult {
  if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) {
    throw new Error('مخرج کسر نمی‌تواند صفر باشد.');
  }
  const sign = (num < 0 ? -1 : 1) * (den < 0 ? -1 : 1);
  const a = Math.abs(Math.round(num));
  const b = Math.abs(Math.round(den));
  let x = a;
  let y = b;
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  const g = x || 1;
  const sNum = sign * (a / g);
  const sDen = b / g;
  const simplifiedText = sDen === 1 ? String(sNum) : `${sNum}/${sDen}`;
  const whole = Math.trunc(sNum / sDen);
  const rem = Math.abs(sNum % sDen);
  const mixedText =
    sDen === 1 || Math.abs(sNum) < sDen
      ? simplifiedText
      : `${whole} و ${rem}/${sDen}`;

  return {
    numerator: sNum,
    denominator: sDen,
    simplifiedText,
    decimal: sNum / sDen,
    mixedText,
    gcdValue: g,
  };
}

export interface LinearEquationSolution {
  status: 'unique' | 'infinite' | 'none';
  x?: number;
  fractionText?: string;
  steps: string[];
}

/** Solves ax + b = cx + d step-by-step (Grades 7–9) */
export function solveLinearEquation(a: number, b: number, c: number, d: number): LinearEquationSolution {
  const coeff = a - c;
  const rhs = d - b;
  const steps: string[] = [
    `معادله اصلی: ${a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${c}x ${d >= 0 ? '+' : '-'} ${Math.abs(d)}`,
    `انتقال مجهول‌ها به سمت چپ و معلوم‌ها به سمت راست: (${a} - ${c})x = ${d} - (${b})`,
    `ساده‌سازی: ${coeff}x = ${rhs}`,
  ];

  if (Math.abs(coeff) < 1e-12) {
    if (Math.abs(rhs) < 1e-12) {
      steps.push('طرفین همواره برابرند؛ معادله بی‌نهایت جواب دارد.');
      return { status: 'infinite', steps };
    }
    steps.push('تساوی غیرممکن است؛ معادله هیچ جوابی ندارد.');
    return { status: 'none', steps };
  }

  const x = rhs / coeff;
  const isIntInputs = Number.isInteger(rhs) && Number.isInteger(coeff);
  const fractionText = isIntInputs ? simplifyFraction(rhs, coeff).simplifiedText : Number(x.toFixed(4)).toString();
  steps.push(`تقسیم طرفین بر ${coeff}: x = ${fractionText} (${Number(x.toFixed(4))})`);

  return { status: 'unique', x, fractionText, steps };
}

export interface System2x2Solution {
  status: 'unique' | 'parallel' | 'coincident';
  x?: number;
  y?: number;
  steps: string[];
}

/** Solves a1*x + b1*y = c1 and a2*x + b2*y = c2 (Grade 9 Chapter 6) */
export function solveSystem2x2(
  a1: number,
  b1: number,
  c1: number,
  a2: number,
  b2: number,
  c2: number
): System2x2Solution {
  const det = a1 * b2 - a2 * b1;
  const dx = c1 * b2 - c2 * b1;
  const dy = a1 * c2 - a2 * c1;
  const steps: string[] = [
    `معادله (۱): ${a1}x ${b1 >= 0 ? '+' : '-'} ${Math.abs(b1)}y = ${c1}`,
    `معادله (۲): ${a2}x ${b2 >= 0 ? '+' : '-'} ${Math.abs(b2)}y = ${c2}`,
  ];

  if (Math.abs(det) < 1e-12) {
    if (Math.abs(dx) < 1e-12 && Math.abs(dy) < 1e-12) {
      steps.push('دو خط کاملاً بر هم منطبق هستند؛ دستگاه بی‌نهایت جواب دارد.');
      return { status: 'coincident', steps };
    }
    steps.push('دو خط موازی هستند (شیب برابر و عرض از مبدأ متفاوت)؛ دستگاه جواب ندارد.');
    return { status: 'parallel', steps };
  }

  const x = dx / det;
  const y = dy / det;
  steps.push(`با روش حذفی: (${det})x = ${dx}  ⇒  x = ${Number(x.toFixed(4))}`);
  steps.push(`جایگذاری x در معادله اول: y = ${Number(y.toFixed(4))}`);
  steps.push(`نقطه برخورد دو خط: (${Number(x.toFixed(4))}, ${Number(y.toFixed(4))})`);
  return { status: 'unique', x, y, steps };
}

export function solvePythagoras(params: { a?: number; b?: number; c?: number }): {
  a: number;
  b: number;
  c: number;
  area: number;
  perimeter: number;
  steps: string[];
} {
  const { a, b, c } = params;
  if (a !== undefined && b !== undefined && a > 0 && b > 0) {
    const hyp = Math.sqrt(a * a + b * b);
    return {
      a,
      b,
      c: hyp,
      area: (a * b) / 2,
      perimeter: a + b + hyp,
      steps: [
        `c² = a² + b² = ${a}² + ${b}² = ${Number((a * a + b * b).toFixed(4))}`,
        `c = √${Number((a * a + b * b).toFixed(4))} ≈ ${Number(hyp.toFixed(4))}`,
      ],
    };
  }
  if (c !== undefined && a !== undefined && c > a && a > 0) {
    const leg = Math.sqrt(c * c - a * a);
    return {
      a,
      b: leg,
      c,
      area: (a * leg) / 2,
      perimeter: a + leg + c,
      steps: [
        `b² = c² - a² = ${c}² - ${a}² = ${Number((c * c - a * a).toFixed(4))}`,
        `b = √${Number((c * c - a * a).toFixed(4))} ≈ ${Number(leg.toFixed(4))}`,
      ],
    };
  }
  throw new Error('مقادیر واردشده برای مثلث قائم‌الزاویه معتبر نیست (وتر باید بزرگ‌تر از ضلع قائمه باشد).');
}

export function polygonAngles(n: number): {
  n: number;
  interiorSum: number;
  eachInterior: number;
  eachExterior: number;
  diagonals: number;
} {
  const sides = Math.max(3, Math.round(n));
  const interiorSum = (sides - 2) * 180;
  return {
    n: sides,
    interiorSum,
    eachInterior: interiorSum / sides,
    eachExterior: 360 / sides,
    diagonals: (sides * (sides - 3)) / 2,
  };
}

export function solidGeometry(
  shape: 'cylinder' | 'cone' | 'sphere' | 'prism',
  r: number,
  h: number
): { volume: number; surfaceArea: number; formulaVolume: string; formulaArea: string } {
  if (r <= 0 || (shape !== 'sphere' && h <= 0)) {
    throw new Error('ابعاد هندسی باید عدد مثبت باشند.');
  }
  if (shape === 'cylinder') {
    return {
      volume: Math.PI * r * r * h,
      surfaceArea: 2 * Math.PI * r * (r + h),
      formulaVolume: 'V = π r² h',
      formulaArea: 'S = 2π r (r + h)',
    };
  }
  if (shape === 'cone') {
    const slant = Math.sqrt(r * r + h * h);
    return {
      volume: (Math.PI * r * r * h) / 3,
      surfaceArea: Math.PI * r * (r + slant),
      formulaVolume: 'V = (1/3) π r² h',
      formulaArea: 'S = π r (r + l)',
    };
  }
  if (shape === 'sphere') {
    return {
      volume: (4 / 3) * Math.PI * r * r * r,
      surfaceArea: 4 * Math.PI * r * r,
      formulaVolume: 'V = (4/3) π r³',
      formulaArea: 'S = 4 π r²',
    };
  }
  return {
    volume: r * r * h,
    surfaceArea: 2 * r * r + 4 * r * h,
    formulaVolume: 'V = a² × h',
    formulaArea: 'S = 2a² + 4ah',
  };
}

export function computeSetOperations(setA: string[], setB: string[]): {
  a: string[];
  b: string[];
  union: string[];
  intersection: string[];
  aMinusB: string[];
  bMinusA: string[];
  subsetCountA: number;
  subsetCountB: number;
} {
  const cleanA = Array.from(new Set(setA.map((s) => s.trim()).filter(Boolean)));
  const cleanB = Array.from(new Set(setB.map((s) => s.trim()).filter(Boolean)));
  const bSet = new Set(cleanB);
  const aSet = new Set(cleanA);

  return {
    a: cleanA,
    b: cleanB,
    union: Array.from(new Set([...cleanA, ...cleanB])),
    intersection: cleanA.filter((x) => bSet.has(x)),
    aMinusB: cleanA.filter((x) => !bSet.has(x)),
    bMinusA: cleanB.filter((x) => !aSet.has(x)),
    subsetCountA: cleanA.length <= 20 ? Math.pow(2, cleanA.length) : Infinity,
    subsetCountB: cleanB.length <= 20 ? Math.pow(2, cleanB.length) : Infinity,
  };
}

export function expandIdentity(
  type: 'square_sum' | 'square_diff' | 'conjugate' | 'common_term',
  a: number,
  b: number
): { expression: string; expanded: string; steps: string[] } {
  if (type === 'square_sum') {
    const a2 = a * a;
    const mid = 2 * a * b;
    const b2 = b * b;
    return {
      expression: `(${a}x + ${b})²`,
      expanded: `${a2}x² ${mid >= 0 ? '+' : '-'} ${Math.abs(mid)}x + ${b2}`,
      steps: [
        `اتحاد مربع مجموع: (A + B)² = A² + 2AB + B²`,
        `A = ${a}x  و  B = ${b}`,
        `(${a}x)² + 2(${a}x)(${b}) + (${b})² = ${a2}x² ${mid >= 0 ? '+' : '-'} ${Math.abs(mid)}x + ${b2}`,
      ],
    };
  }
  if (type === 'square_diff') {
    const a2 = a * a;
    const mid = -2 * a * b;
    const b2 = b * b;
    return {
      expression: `(${a}x - ${b})²`,
      expanded: `${a2}x² ${mid >= 0 ? '+' : '-'} ${Math.abs(mid)}x + ${b2}`,
      steps: [
        `اتحاد مربع تفاضل: (A - B)² = A² - 2AB + B²`,
        `A = ${a}x  و  B = ${b}`,
        `(${a}x)² - 2(${a}x)(${b}) + (${b})² = ${a2}x² ${mid >= 0 ? '+' : '-'} ${Math.abs(mid)}x + ${b2}`,
      ],
    };
  }
  if (type === 'conjugate') {
    return {
      expression: `(${a}x - ${b})(${a}x + ${b})`,
      expanded: `${a * a}x² - ${b * b}`,
      steps: [
        `اتحاد مزدوج: (A - B)(A + B) = A² - B²`,
        `(${a}x)² - (${b})² = ${a * a}x² - ${b * b}`,
      ],
    };
  }
  const s = a + b;
  const p = a * b;
  return {
    expression: `(x ${a >= 0 ? '+' : '-'} ${Math.abs(a)})(x ${b >= 0 ? '+' : '-'} ${Math.abs(b)})`,
    expanded: `x² ${s >= 0 ? '+' : '-'} ${Math.abs(s)}x ${p >= 0 ? '+' : '-'} ${Math.abs(p)}`,
    steps: [
      `اتحاد جمله مشترک: (x + a)(x + b) = x² + (a + b)x + ab`,
      `جمع دو جمله غیرمشترک: ${a} + (${b}) = ${s}`,
      `ضرب دو جمله غیرمشترک: (${a}) × (${b}) = ${p}`,
    ],
  };
}
