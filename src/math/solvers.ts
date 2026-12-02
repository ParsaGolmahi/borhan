import { findRealRoots, formatNumber, parseExpression, evaluateAST } from './expression';

export interface QuadraticSolution {
  a: number;
  b: number;
  c: number;
  discriminant: number;
  nature: 'two_real' | 'one_real' | 'complex' | 'linear' | 'degenerate';
  roots: string[];
  vertex?: { x: number; y: number };
  steps: string[];
}

export function solveQuadratic(a: number, b: number, c: number): QuadraticSolution {
  const steps: string[] = [];

  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b) < 1e-12) {
      return {
        a,
        b,
        c,
        discriminant: 0,
        nature: 'degenerate',
        roots: Math.abs(c) < 1e-12 ? ['بی‌نهایت جواب (همه اعداد حقیقی)'] : ['بدون جواب'],
        steps: [
          'ضریب x² و ضریب x هر دو برابر صفر هستند.',
          Math.abs(c) < 1e-12 ? 'معادله به تساوی 0 = 0 تبدیل می‌شود.' : `تساوی ${formatNumber(c)} = 0 ناممکن است.`,
        ],
      };
    }
    const root = -c / b;
    steps.push(`چون a = 0 است، معادله درجه اول است: ${formatNumber(b)}x + (${formatNumber(c)}) = 0`);
    steps.push(`x = -(${formatNumber(c)}) / ${formatNumber(b)} = ${formatNumber(root)}`);
    return {
      a,
      b,
      c,
      discriminant: 0,
      nature: 'linear',
      roots: [formatNumber(root)],
      steps,
    };
  }

  const delta = b * b - 4 * a * c;
  const vx = -b / (2 * a);
  const vy = a * vx * vx + b * vx + c;

  steps.push(`معادله استاندارد: (${formatNumber(a)})x² + (${formatNumber(b)})x + (${formatNumber(c)}) = 0`);
  steps.push(`محاسبه مبین (دلتا): Δ = b² − 4ac = (${formatNumber(b)})² − 4(${formatNumber(a)})(${formatNumber(c)}) = ${formatNumber(delta)}`);
  steps.push(`رأس سهمی: (${formatNumber(vx)} , ${formatNumber(vy)}) و محور تقارن: x = ${formatNumber(vx)}`);

  if (delta > 1e-12) {
    const sqrtD = Math.sqrt(delta);
    const x1 = (-b + sqrtD) / (2 * a);
    const x2 = (-b - sqrtD) / (2 * a);
    steps.push('چون Δ > 0 است، معادله دو ریشه حقیقی متمایز دارد.');
    steps.push(`x₁ = (−b + √Δ) / 2a = (${formatNumber(-b)} + ${formatNumber(sqrtD)}) / ${formatNumber(2 * a)} = ${formatNumber(x1)}`);
    steps.push(`x₂ = (−b − √Δ) / 2a = (${formatNumber(-b)} − ${formatNumber(sqrtD)}) / ${formatNumber(2 * a)} = ${formatNumber(x2)}`);
    return {
      a,
      b,
      c,
      discriminant: delta,
      nature: 'two_real',
      roots: [formatNumber(x1), formatNumber(x2)],
      vertex: { x: vx, y: vy },
      steps,
    };
  }

  if (Math.abs(delta) <= 1e-12) {
    const x = -b / (2 * a);
    steps.push('چون Δ = 0 است، معادله یک ریشه حقیقی مضاعف دارد.');
    steps.push(`x = −b / 2a = ${formatNumber(x)}`);
    return {
      a,
      b,
      c,
      discriminant: 0,
      nature: 'one_real',
      roots: [formatNumber(x)],
      vertex: { x: vx, y: vy },
      steps,
    };
  }

  const realPart = -b / (2 * a);
  const imagPart = Math.sqrt(-delta) / Math.abs(2 * a);
  steps.push('چون Δ < 0 است، معادله ریشه حقیقی ندارد و دو ریشه مختلط مزدوج دارد.');
  steps.push(`x₁,₂ = ${formatNumber(realPart)} ± ${formatNumber(imagPart)}i`);
  return {
    a,
    b,
    c,
    discriminant: delta,
    nature: 'complex',
    roots: [`${formatNumber(realPart)} + ${formatNumber(imagPart)}i`, `${formatNumber(realPart)} - ${formatNumber(imagPart)}i`],
    vertex: { x: vx, y: vy },
    steps,
  };
}

export function solveGeneralEquation(equationStr: string, min = -25, max = 25): {
  normalizedExpr: string;
  roots: number[];
  steps: string[];
} {
  const parts = equationStr.split('=');
  if (parts.length > 2) {
    throw new Error('معادله نباید بیش از یک علامت مساوی (=) داشته باشد.');
  }
  const normalizedExpr = parts.length === 2 ? `(${parts[0].trim()}) - (${parts[1].trim()})` : parts[0].trim();
  const ast = parseExpression(normalizedExpr);
  // Validate expression evaluates cleanly at sample point
  evaluateAST(ast, { x: 1.2345 });
  const roots = findRealRoots(normalizedExpr, min, max, 1200);
  const steps = [
    `تبدیل معادله به فرم استاندارد f(x) = 0:  ${normalizedExpr} = 0`,
    `جستجوی ریشه‌های حقیقی در بازه [${min}, ${max}] با روش دوبخشی و پالایش عددی.`,
    roots.length > 0
      ? `تعداد ${roots.length} ریشه حقیقی در بازه یافت شد: ${roots.map((r) => `x = ${formatNumber(r)}`).join(' , ')}`
      : `هیچ ریشه حقیقی در بازه [${min}, ${max}] یافت نشد.`,
  ];
  return { normalizedExpr, roots, steps };
}

// ==================== MATRIX ENGINE ====================

export type Matrix = number[][];

export function matrixAdd(A: Matrix, B: Matrix, sign: 1 | -1 = 1): Matrix {
  if (A.length !== B.length || A[0].length !== B[0].length) {
    throw new Error('برای جمع یا تفریق، ابعاد دو ماتریس باید یکسان باشد.');
  }
  return A.map((row, i) => row.map((val, j) => val + sign * B[i][j]));
}

export function matrixMultiply(A: Matrix, B: Matrix): Matrix {
  if (A[0].length !== B.length) {
    throw new Error('تعداد ستون‌های ماتریس اول باید برابر تعداد سطرهای ماتریس دوم باشد.');
  }
  const rows = A.length;
  const cols = B[0].length;
  const shared = B.length;
  const result: Matrix = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      let sum = 0;
      for (let k = 0; k < shared; k++) {
        sum += A[i][k] * B[k][j];
      }
      result[i][j] = Math.abs(sum) < 1e-12 ? 0 : sum;
    }
  }
  return result;
}

export function matrixTranspose(A: Matrix): Matrix {
  return A[0].map((_, j) => A.map((row) => row[j]));
}

export function matrixDeterminant(A: Matrix): number {
  const n = A.length;
  if (n === 0 || A.some((row) => row.length !== n)) {
    throw new Error('دترمینان فقط برای ماتریس‌های مربعی تعریف می‌شود.');
  }
  const M = A.map((row) => [...row]);
  let det = 1;
  let swaps = 0;

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivotRow][col])) {
        pivotRow = r;
      }
    }
    if (Math.abs(M[pivotRow][col]) < 1e-12) return 0;
    if (pivotRow !== col) {
      [M[col], M[pivotRow]] = [M[pivotRow], M[col]];
      swaps++;
    }
    const pivot = M[col][col];
    det *= pivot;
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot;
      for (let c = col; c < n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  const finalDet = swaps % 2 === 0 ? det : -det;
  return Math.abs(finalDet) < 1e-12 ? 0 : finalDet;
}

export function matrixInverse(A: Matrix): { inverse: Matrix; steps: string[] } {
  const n = A.length;
  if (n === 0 || A.some((row) => row.length !== n)) {
    throw new Error('وارون ماتریس فقط برای ماتریس مربعی تعریف می‌شود.');
  }
  const det = matrixDeterminant(A);
  if (Math.abs(det) < 1e-10) {
    throw new Error('دترمینان ماتریس صفر است؛ بنابراین ماتریس وارون‌پذیر نیست.');
  }

  const aug: Matrix = A.map((row, i) => [
    ...row,
    ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  ]);
  const steps: string[] = [`تشکیل ماتریس افزوده [A | I] با دترمینان det(A) = ${formatNumber(det)}`];

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(aug[r][col]) > Math.abs(aug[pivotRow][col])) pivotRow = r;
    }
    if (pivotRow !== col) {
      [aug[col], aug[pivotRow]] = [aug[pivotRow], aug[col]];
      steps.push(`جابه‌جایی سطر ${col + 1} با سطر ${pivotRow + 1}`);
    }
    const pivot = aug[col][col];
    if (Math.abs(pivot - 1) > 1e-12) {
      for (let c = 0; c < 2 * n; c++) aug[col][c] /= pivot;
      steps.push(`تقسیم سطر ${col + 1} بر لولا (${formatNumber(pivot)})`);
    }
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = aug[r][col];
      if (Math.abs(factor) > 1e-12) {
        for (let c = 0; c < 2 * n; c++) {
          aug[r][c] -= factor * aug[col][c];
        }
        steps.push(`حذف ستون ${col + 1} از سطر ${r + 1}: R${r + 1} ← R${r + 1} − (${formatNumber(factor)})·R${col + 1}`);
      }
    }
  }

  const inverse = aug.map((row) => row.slice(n).map((v) => (Math.abs(v) < 1e-12 ? 0 : v)));
  return { inverse, steps };
}

export function solveLinearSystem(A: Matrix, b: number[]): {
  status: 'unique' | 'infinite' | 'inconsistent';
  solution?: number[];
  rref: Matrix;
  steps: string[];
} {
  const m = A.length;
  const n = A[0].length;
  if (b.length !== m) {
    throw new Error('تعداد مقادیر بردار ثابت باید برابر تعداد معادلات باشد.');
  }
  const aug: Matrix = A.map((row, i) => [...row, b[i]]);
  const steps: string[] = ['تشکیل ماتریس افزوده [A | b] و اجرای حذف گاوس-جردن:'];

  let pivotRow = 0;
  for (let col = 0; col < n && pivotRow < m; col++) {
    let maxRow = pivotRow;
    for (let r = pivotRow + 1; r < m; r++) {
      if (Math.abs(aug[r][col]) > Math.abs(aug[maxRow][col])) maxRow = r;
    }
    if (Math.abs(aug[maxRow][col]) < 1e-10) continue;

    if (maxRow !== pivotRow) {
      [aug[pivotRow], aug[maxRow]] = [aug[maxRow], aug[pivotRow]];
      steps.push(`جابه‌جایی سطر ${pivotRow + 1} و سطر ${maxRow + 1}`);
    }
    const pivot = aug[pivotRow][col];
    for (let c = col; c <= n; c++) aug[pivotRow][c] /= pivot;
    steps.push(`نرمال‌سازی سطر ${pivotRow + 1} با تقسیم بر ${formatNumber(pivot)}`);

    for (let r = 0; r < m; r++) {
      if (r === pivotRow) continue;
      const factor = aug[r][col];
      if (Math.abs(factor) > 1e-10) {
        for (let c = col; c <= n; c++) aug[r][c] -= factor * aug[pivotRow][c];
      }
    }
    pivotRow++;
  }

  const cleaned = aug.map((row) => row.map((v) => (Math.abs(v) < 1e-10 ? 0 : v)));

  for (let r = 0; r < m; r++) {
    const allZeroCoeff = cleaned[r].slice(0, n).every((v) => Math.abs(v) < 1e-10);
    if (allZeroCoeff && Math.abs(cleaned[r][n]) > 1e-10) {
      steps.push(`تناقض در سطر ${r + 1}: 0 = ${formatNumber(cleaned[r][n])} → دستگاه ناسازگار است.`);
      return { status: 'inconsistent', rref: cleaned, steps };
    }
  }

  if (pivotRow < n) {
    steps.push('تعداد لولاها کمتر از تعداد متغیرهاست؛ دستگاه دارای بی‌نهایت جواب است.');
    return { status: 'infinite', rref: cleaned, steps };
  }

  const solution = Array.from({ length: n }, (_, i) => cleaned[i][n]);
  steps.push(`جواب یکتای دستگاه: (${solution.map((v) => formatNumber(v)).join(' , ')})`);
  return { status: 'unique', solution, rref: cleaned, steps };
}

export function eigen2x2(a: number, b: number, c: number, d: number): {
  trace: number;
  det: number;
  realEigenvalues: number[];
  eigenvectors: [number, number][];
} {
  const trace = a + d;
  const det = a * d - b * c;
  const disc = trace * trace - 4 * det;
  if (disc < -1e-10) {
    return { trace, det, realEigenvalues: [], eigenvectors: [] };
  }
  const sqrtD = Math.sqrt(Math.max(0, disc));
  const l1 = (trace + sqrtD) / 2;
  const l2 = (trace - sqrtD) / 2;
  const lambdas = Math.abs(l1 - l2) < 1e-9 ? [l1] : [l1, l2];
  const eigenvectors: [number, number][] = lambdas.map((lam) => {
    // (a - lam)x + b y = 0  =>  (-b, a - lam) or (d - lam, -c)
    if (Math.abs(b) > 1e-9 || Math.abs(a - lam) > 1e-9) {
      const vx = -b;
      const vy = a - lam;
      const norm = Math.hypot(vx, vy) || 1;
      return [vx / norm, vy / norm];
    }
    if (Math.abs(c) > 1e-9 || Math.abs(d - lam) > 1e-9) {
      const vx = d - lam;
      const vy = -c;
      const norm = Math.hypot(vx, vy) || 1;
      return [vx / norm, vy / norm];
    }
    return [1, 0];
  });
  return { trace, det, realEigenvalues: lambdas, eigenvectors };
}

// ==================== STATISTICS & PROBABILITY ====================

export interface DescriptiveStats {
  count: number;
  sum: number;
  mean: number;
  median: number;
  modes: number[];
  min: number;
  max: number;
  range: number;
  q1: number;
  q3: number;
  iqr: number;
  populationVariance: number;
  sampleVariance: number;
  populationStdDev: number;
  sampleStdDev: number;
}

function percentileSorted(sorted: number[], p: number): number {
  if (sorted.length === 1) return sorted[0];
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

export function computeStatistics(values: number[]): DescriptiveStats {
  if (values.length === 0) {
    throw new Error('حداقل یک داده عددی وارد کنید.');
  }
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;
  const median = percentileSorted(sorted, 50);
  const q1 = percentileSorted(sorted, 25);
  const q3 = percentileSorted(sorted, 75);

  const freq = new Map<number, number>();
  let maxFreq = 0;
  for (const v of sorted) {
    const f = (freq.get(v) || 0) + 1;
    freq.set(v, f);
    if (f > maxFreq) maxFreq = f;
  }
  const modes =
    maxFreq > 1 ? Array.from(freq.entries()).filter(([, f]) => f === maxFreq).map(([v]) => v) : [];

  const sqDiffSum = sorted.reduce((acc, v) => acc + (v - mean) ** 2, 0);
  const populationVariance = sqDiffSum / n;
  const sampleVariance = n > 1 ? sqDiffSum / (n - 1) : 0;

  return {
    count: n,
    sum,
    mean,
    median,
    modes,
    min: sorted[0],
    max: sorted[n - 1],
    range: sorted[n - 1] - sorted[0],
    q1,
    q3,
    iqr: q3 - q1,
    populationVariance,
    sampleVariance,
    populationStdDev: Math.sqrt(populationVariance),
    sampleStdDev: Math.sqrt(sampleVariance),
  };
}

export function linearRegression(points: { x: number; y: number }[]): {
  slope: number;
  intercept: number;
  r: number;
  rSquared: number;
} {
  if (points.length < 2) {
    throw new Error('برای رگرسیون خطی حداقل دو نقطه (x, y) لازم است.');
  }
  const n = points.length;
  const meanX = points.reduce((s, p) => s + p.x, 0) / n;
  const meanY = points.reduce((s, p) => s + p.y, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (const p of points) {
    const dx = p.x - meanX;
    const dy = p.y - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  if (denX === 0) {
    throw new Error('مقادیر x نمی‌توانند همگی یکسان باشند.');
  }
  const slope = num / denX;
  const intercept = meanY - slope * meanX;
  const r = denY === 0 ? 1 : num / Math.sqrt(denX * denY);
  return { slope, intercept, r, rSquared: r * r };
}

export function combinations(n: number, r: number): number {
  if (r < 0 || r > n || !Number.isInteger(n) || !Number.isInteger(r)) return 0;
  const k = Math.min(r, n - r);
  let result = 1;
  for (let i = 1; i <= k; i++) {
    result = (result * (n - k + i)) / i;
  }
  return Math.round(result);
}

export function permutations(n: number, r: number): number {
  if (r < 0 || r > n || !Number.isInteger(n) || !Number.isInteger(r)) return 0;
  let result = 1;
  for (let i = 0; i < r; i++) {
    result *= n - i;
  }
  return result;
}

export function binomialPMF(n: number, k: number, p: number): number {
  if (k < 0 || k > n || p < 0 || p > 1) return 0;
  return combinations(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
}

export function normalPDF(x: number, mean = 0, stdDev = 1): number {
  if (stdDev <= 0) throw new Error('انحراف معیار باید مثبت باشد.');
  const z = (x - mean) / stdDev;
  return Math.exp(-0.5 * z * z) / (stdDev * Math.sqrt(2 * Math.PI));
}

export function normalCDF(x: number, mean = 0, stdDev = 1): number {
  if (stdDev <= 0) throw new Error('انحراف معیار باید مثبت باشد.');
  const z = (x - mean) / (stdDev * Math.SQRT2);
  // Abramowitz & Stegun erf approximation (max error < 1.5e-7)
  const sign = z < 0 ? -1 : 1;
  const az = Math.abs(z);
  const t = 1 / (1 + 0.3275911 * az);
  const poly =
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t);
  const erf = sign * (1 - poly * Math.exp(-az * az));
  return 0.5 * (1 + erf);
}

// ==================== NUMBER THEORY ====================

export function gcdWithSteps(a: number, b: number): { gcd: number; lcm: number; steps: string[] } {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  const origX = x;
  const origY = y;
  const steps: string[] = [];

  if (x === 0 && y === 0) {
    return { gcd: 0, lcm: 0, steps: ['ب.م.م دو عدد صفر تعریف‌نشده است.'] };
  }
  while (y !== 0) {
    const q = Math.floor(x / y);
    const r = x % y;
    steps.push(`${x} = ${y} × ${q} + ${r}`);
    x = y;
    y = r;
  }
  const lcm = x === 0 ? 0 : Math.abs(origX * origY) / x;
  return { gcd: x, lcm, steps };
}

export function primeFactorization(n: number): { factors: { prime: number; power: number }[]; isPrime: boolean } {
  const num = Math.trunc(n);
  if (num < 2) {
    return { factors: [], isPrime: false };
  }
  let remaining = num;
  const factors: { prime: number; power: number }[] = [];
  for (let p = 2; p * p <= remaining; p++) {
    if (remaining % p === 0) {
      let power = 0;
      while (remaining % p === 0) {
        remaining /= p;
        power++;
      }
      factors.push({ prime: p, power });
    }
  }
  if (remaining > 1) {
    factors.push({ prime: remaining, power: 1 });
  }
  const isPrime = factors.length === 1 && factors[0].power === 1;
  return { factors, isPrime };
}

export function eulerTotient(n: number): number {
  const num = Math.trunc(n);
  if (num < 1) return 0;
  const { factors } = primeFactorization(num);
  let result = num;
  for (const { prime } of factors) {
    result = Math.round((result / prime) * (prime - 1));
  }
  return result;
}

export function modPow(base: number, exp: number, mod: number): number {
  if (mod <= 0) throw new Error('پیمانه باید عدد صحیح مثبت باشد.');
  let b = ((Math.trunc(base) % mod) + mod) % mod;
  let e = Math.trunc(exp);
  let res = 1 % mod;
  while (e > 0) {
    if (e % 2 === 1) res = (res * b) % mod;
    b = (b * b) % mod;
    e = Math.floor(e / 2);
  }
  return res;
}
