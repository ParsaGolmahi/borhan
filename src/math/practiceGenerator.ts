export type PracticeGradeKey = 'پایه هفتم' | 'پایه هشتم' | 'پایه نهم';

export type PracticeTopic =
  | 'g7_integers'
  | 'g7_linear_eq'
  | 'g7_gcd_lcm'
  | 'g8_rationals'
  | 'g8_pythagoras'
  | 'g8_polygons'
  | 'g9_sets_prob'
  | 'g9_identities'
  | 'g9_lines_systems';

export type PracticeDifficulty = 'basic' | 'intermediate' | 'advanced';

export interface PracticeProblem {
  id: string;
  gradeLevel: PracticeGradeKey;
  topic: PracticeTopic;
  topicLabel: string;
  difficulty: PracticeDifficulty;
  prompt: string;
  mathExpr?: string;
  expectedAnswer: string;
  tolerance: number;
  hint: string;
  solutionSteps: string[];
  /** Optional choices for quiz mode */
  choices?: string[];
}

export const PRACTICE_TOPICS: {
  id: PracticeTopic;
  label: string;
  gradeLevel: PracticeGradeKey;
}[] = [
  { id: 'g7_integers', label: 'عددهای صحیح (هفتم)', gradeLevel: 'پایه هفتم' },
  { id: 'g7_linear_eq', label: 'جبر و معادله (هفتم)', gradeLevel: 'پایه هفتم' },
  { id: 'g7_gcd_lcm', label: 'ب.م.م و ک.م.م (هفتم)', gradeLevel: 'پایه هفتم' },
  { id: 'g8_rationals', label: 'عددهای گویا و کسرها (هشتم)', gradeLevel: 'پایه هشتم' },
  { id: 'g8_pythagoras', label: 'مثلث و فیثاغورس (هشتم)', gradeLevel: 'پایه هشتم' },
  { id: 'g8_polygons', label: 'چندضلعی‌ها و دایره (هشتم)', gradeLevel: 'پایه هشتم' },
  { id: 'g9_sets_prob', label: 'مجموعه‌ها و احتمال (نهم)', gradeLevel: 'پایه نهم' },
  { id: 'g9_identities', label: 'اتحادها و تجزیه (نهم)', gradeLevel: 'پایه نهم' },
  { id: 'g9_lines_systems', label: 'خط، شیب و دستگاه (نهم)', gradeLevel: 'پایه نهم' },
];

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function gcdNum(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

export function getTopicsForGrade(gradeLevel?: string): typeof PRACTICE_TOPICS {
  if (gradeLevel === 'پایه هفتم' || gradeLevel === 'پایه هشتم' || gradeLevel === 'پایه نهم') {
    return PRACTICE_TOPICS.filter((t) => t.gradeLevel === gradeLevel);
  }
  return PRACTICE_TOPICS;
}

export function generatePracticeProblem(
  topic: PracticeTopic,
  difficulty: PracticeDifficulty
): PracticeProblem {
  const id = `prb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  switch (topic) {
    // -------------------- GRADE 7 --------------------
    case 'g7_integers': {
      if (difficulty === 'basic') {
        const a = randInt(-12, -2);
        const b = randInt(3, 15);
        const ans = a + b;
        return {
          id,
          gradeLevel: 'پایه هفتم',
          topic,
          topicLabel: 'عددهای صحیح',
          difficulty,
          prompt: 'حاصل جمع دو عدد صحیح زیر را محاسبه کنید:',
          mathExpr: `(${a}) + (+${b}) = ?`,
          expectedAnswer: String(ans),
          tolerance: 1e-6,
          hint: 'دو عدد مختلف‌العلامت را از هم کم کرده و علامت عدد بزرگ‌تر (از نظر قدر مطلق) را بگذارید.',
          solutionSteps: [
            `قدر مطلق اعداد برابر ${Math.abs(a)} و ${b} است.`,
            `تفاضل آن‌ها را می‌یابیم و علامت عدد بزرگ‌تر را انتخاب می‌کنیم: ${ans}.`,
          ],
        };
      }
      if (difficulty === 'intermediate') {
        const a = randInt(-14, -3);
        const b = randInt(-12, -2);
        const ans = a - b;
        return {
          id,
          gradeLevel: 'پایه هفتم',
          topic,
          topicLabel: 'عددهای صحیح',
          difficulty,
          prompt: 'حاصل تفریق زیر را با تبدیل به جمع با قرینه بیابید:',
          mathExpr: `(${a}) - (${b}) = ?`,
          expectedAnswer: String(ans),
          tolerance: 1e-6,
          hint: 'تفریق یک عدد منفی معادل جمع با قرینه مثبت آن است.',
          solutionSteps: [
            `قرینه (${b}) برابر (+${Math.abs(b)}) است.`,
            `پس عبارت برابر (${a}) + (${Math.abs(b)}) = ${ans} می‌شود.`,
          ],
        };
      }
      const a = randInt(-7, -2);
      const b = randInt(2, 6);
      const c = randInt(-10, -2);
      const ans = a * b - c;
      return {
        id,
        gradeLevel: 'پایه هفتم',
        topic,
        topicLabel: 'عددهای صحیح',
        difficulty,
        prompt: 'با رعایت ترتیب عملیات، حاصل عبارت زیر را بیابید:',
        mathExpr: `(${a}) × ${b} - (${c}) = ?`,
        expectedAnswer: String(ans),
        tolerance: 1e-6,
        hint: 'ابتدا ضرب را انجام دهید، سپس تفریق را به جمع با قرینه تبدیل کنید.',
        solutionSteps: [
          `حاصل ضرب: (${a}) × ${b} = ${a * b}.`,
          `تبدیل تفریق به جمع: ${a * b} + (${Math.abs(c)}) = ${ans}.`,
        ],
      };
    }

    case 'g7_linear_eq': {
      if (difficulty === 'basic') {
        const a = randInt(2, 8);
        const x = randInt(-6, 9);
        const b = randInt(-10, 12);
        const c = a * x + b;
        return {
          id,
          gradeLevel: 'پایه هفتم',
          topic,
          topicLabel: 'جبر و معادله',
          difficulty,
          prompt: 'مقدار مجهول x را در معادله خطی زیر بیابید:',
          mathExpr: `${a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${c}`,
          expectedAnswer: String(x),
          tolerance: 1e-4,
          hint: 'عدد ثابت را با تغییر علامت به سمت راست ببرید و طرفین را بر ضریب x تقسیم کنید.',
          solutionSteps: [
            `انتقال عدد معلوم: ${a}x = ${c} ${b >= 0 ? '-' : '+'} ${Math.abs(b)} = ${c - b}`,
            `تقسیم بر ${a}: x = ${c - b} / ${a} = ${x}`,
          ],
        };
      }
      const x = randInt(-5, 8);
      const a = randInt(4, 9);
      const c = randInt(1, 3);
      const b = randInt(-9, 9);
      const d = (a - c) * x + b;
      return {
        id,
        gradeLevel: 'پایه هفتم',
        topic,
        topicLabel: 'جبر و معادله',
        difficulty,
        prompt: 'معادله زیر را با انتقال جملات معلوم و مجهول حل کنید (مقدار x را بنویسید):',
        mathExpr: `${a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${c}x ${d >= 0 ? '+' : '-'} ${Math.abs(d)}`,
        expectedAnswer: String(x),
        tolerance: 1e-4,
        hint: 'مجهول‌ها را در یک سمت و اعداد معلوم را در سمت دیگر تساوی جمع کنید.',
        solutionSteps: [
          `${a}x - ${c}x = ${d} ${b >= 0 ? '-' : '+'} ${Math.abs(b)}`,
          `${a - c}x = ${d - b}  ⇒  x = ${x}`,
        ],
      };
    }

    case 'g7_gcd_lcm': {
      const base = randInt(2, difficulty === 'basic' ? 6 : 9);
      const m1 = randInt(2, 5);
      let m2 = randInt(3, 7);
      while (gcdNum(m1, m2) !== 1) m2++;
      const a = base * m1;
      const b = base * m2;
      const g = gcdNum(a, b);
      const l = (a * b) / g;

      if (difficulty === 'advanced') {
        return {
          id,
          gradeLevel: 'پایه هفتم',
          topic,
          topicLabel: 'ب.م.م و ک.م.م',
          difficulty,
          prompt: `کوچک‌ترین مضرب مشترک (ک.م.م) دو عدد ${a} و ${b} برابر چند است؟`,
          mathExpr: `[${a}, ${b}] = ?`,
          expectedAnswer: String(l),
          tolerance: 1e-6,
          hint: 'ابتدا ب.م.م را پیدا کنید و از رابطه ک.م.م = (a × b) ÷ ب.م.م استفاده نمایید.',
          solutionSteps: [
            `ب.م.م دو عدد برابر ${g} است.`,
            `ک.م.م = (${a} × ${b}) ÷ ${g} = ${l}.`,
          ],
        };
      }
      return {
        id,
        gradeLevel: 'پایه هفتم',
        topic,
        topicLabel: 'ب.م.م و ک.م.م',
        difficulty,
        prompt: `بزرگ‌ترین شمارنده مشترک (ب.م.م) دو عدد ${a} و ${b} را بیابید:`,
        mathExpr: `(${a}, ${b}) = ?`,
        expectedAnswer: String(g),
        tolerance: 1e-6,
        hint: 'هر دو عدد را به عوامل اول تجزیه کرده و عوامل مشترک را با کمترین توان ضرب کنید.',
        solutionSteps: [
          `${a} = ${g} × ${a / g} و ${b} = ${g} × ${b / g}.`,
          `چون ${a / g} و ${b / g} نسبت به هم اول‌اند، ب.م.م برابر ${g} است.`,
        ],
      };
    }

    // -------------------- GRADE 8 --------------------
    case 'g8_rationals': {
      const denoms = difficulty === 'basic' ? [2, 3, 4, 6] : [3, 4, 5, 6, 8];
      const d1 = denoms[randInt(0, denoms.length - 1)];
      const d2 = denoms[randInt(0, denoms.length - 1)];
      const n1 = randInt(-5, 5) || 1;
      const n2 = randInt(1, 5);
      const rawNum = n1 * d2 + n2 * d1;
      const rawDen = d1 * d2;
      const g = gcdNum(rawNum, rawDen);
      const sNum = rawNum / g;
      const sDen = rawDen / g;
      const ansText = sDen === 1 ? String(sNum) : `${sNum}/${sDen}`;

      return {
        id,
        gradeLevel: 'پایه هشتم',
        topic,
        topicLabel: 'عددهای گویا',
        difficulty,
        prompt: 'حاصل جمع دو عدد گویا را به صورت کسر ساده (مثل 3/4 یا عدد اعشاری) وارد کنید:',
        mathExpr: `(${n1}/${d1}) + (${n2}/${d2}) = ?`,
        expectedAnswer: ansText,
        tolerance: 0.005,
        hint: 'ابتدا مخرج مشترک بگیرید، صورت‌ها را جمع کنید و کسر نهایی را ساده نمایید.',
        solutionSteps: [
          `مخرج مشترک: ${rawDen}  ⇒  (${n1 * d2} + ${n2 * d1}) / ${rawDen} = ${rawNum}/${rawDen}`,
          `پس از ساده‌سازی بر ${g}: حاصل برابر ${ansText} است.`,
        ],
      };
    }

    case 'g8_pythagoras': {
      const triples: [number, number, number][] = [
        [3, 4, 5],
        [6, 8, 10],
        [5, 12, 13],
        [9, 12, 15],
        [8, 15, 17],
        [12, 16, 20],
      ];
      const [a, b, c] = triples[randInt(0, triples.length - 1)];
      if (difficulty === 'basic') {
        return {
          id,
          gradeLevel: 'پایه هشتم',
          topic,
          topicLabel: 'قضیه فیثاغورس',
          difficulty,
          prompt: `در یک مثلث قائم‌الزاویه، طول دو ضلع قائمه برابر ${a} و ${b} سانتی‌متر است. طول وتر چقدر است؟`,
          mathExpr: `c = √(${a}² + ${b}²)`,
          expectedAnswer: String(c),
          tolerance: 1e-4,
          hint: 'مربع دو ضلع قائمه را جمع کرده و جذر بگیرید.',
          solutionSteps: [
            `c² = ${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c}`,
            `c = √${c * c} = ${c}`,
          ],
        };
      }
      return {
        id,
        gradeLevel: 'پایه هشتم',
        topic,
        topicLabel: 'قضیه فیثاغورس',
        difficulty,
        prompt: `در یک مثلث قائم‌الزاویه، طول وتر ${c} و طول یک ضلع قائمه ${a} واحد است. ضلع قائمه دیگر چند واحد است؟`,
        mathExpr: `${a}² + b² = ${c}²`,
        expectedAnswer: String(b),
        tolerance: 1e-4,
        hint: 'مربع ضلع قائمه داده شده را از مربع وتر کم کرده و جذر بگیرید.',
        solutionSteps: [
          `b² = ${c}² - ${a}² = ${c * c} - ${a * a} = ${b * b}`,
          `b = √${b * b} = ${b}`,
        ],
      };
    }

    case 'g8_polygons': {
      const ns = [4, 5, 6, 8, 9, 10, 12];
      const n = ns[randInt(0, ns.length - 1)];
      if (difficulty === 'basic') {
        const sum = (n - 2) * 180;
        return {
          id,
          gradeLevel: 'پایه هشتم',
          topic,
          topicLabel: 'چندضلعی‌ها و دایره',
          difficulty,
          prompt: `مجموع زاویه‌های داخلی یک ${n}-ضلعی محدب چند درجه است؟`,
          mathExpr: `S = (${n} - 2) × 180°`,
          expectedAnswer: String(sum),
          tolerance: 1e-4,
          hint: 'از فرمول (n - 2) × 180 استفاده کنید.',
          solutionSteps: [
            `تعداد مثلث‌ها برابر ${n} - 2 = ${n - 2} است.`,
            `مجموع زاویه‌های داخلی = ${n - 2} × 180 = ${sum} درجه.`,
          ],
        };
      }
      if (difficulty === 'intermediate') {
        const eachInt = ((n - 2) * 180) / n;
        return {
          id,
          gradeLevel: 'پایه هشتم',
          topic,
          topicLabel: 'چندضلعی‌ها و دایره',
          difficulty,
          prompt: `اندازه هر زاویه داخلی یک ${n}-ضلعی منتظم چند درجه است؟`,
          mathExpr: `n = ${n}  ⇒  هر زاویه داخلی = ?`,
          expectedAnswer: String(eachInt),
          tolerance: 1e-4,
          hint: 'ابتدا هر زاویه خارجی (360 ÷ n) را حساب کرده و از 180 کم کنید.',
          solutionSteps: [
            `هر زاویه خارجی = 360 ÷ ${n} = ${360 / n} درجه.`,
            `هر زاویه داخلی = 180 - ${360 / n} = ${eachInt} درجه.`,
          ],
        };
      }
      const arc = randInt(4, 15) * 10;
      const inscribed = arc / 2;
      return {
        id,
        gradeLevel: 'پایه هشتم',
        topic,
        topicLabel: 'چندضلعی‌ها و دایره',
        difficulty,
        prompt: `در یک دایره، اندازه زاویه مرکزی روبه‌روی کمان AB برابر ${arc} درجه است. زاویه محیطی روبه‌روی همان کمان چند درجه است؟`,
        mathExpr: `∠مرکزی = ${arc}°  ⇒  ∠محیطی = ?`,
        expectedAnswer: String(inscribed),
        tolerance: 1e-4,
        hint: 'زاویه محیطی برابر نصف کمان (یا نصف زاویه مرکزی) روبه‌روی خود است.',
        solutionSteps: [
          `اندازه کمان AB برابر ${arc} درجه است.`,
          `زاویه محیطی = ${arc} ÷ 2 = ${inscribed} درجه.`,
        ],
      };
    }

    // -------------------- GRADE 9 --------------------
    case 'g9_sets_prob': {
      if (difficulty === 'basic') {
        const n = randInt(3, 6);
        const subsets = Math.pow(2, n);
        return {
          id,
          gradeLevel: 'پایه نهم',
          topic,
          topicLabel: 'مجموعه‌ها و احتمال',
          difficulty,
          prompt: `یک مجموعه ${n} عضوی دقیقاً چند زیرمجموعه دارد؟`,
          mathExpr: `n(A) = ${n}  ⇒  تعداد زیرمجموعه‌ها = ?`,
          expectedAnswer: String(subsets),
          tolerance: 1e-6,
          hint: 'تعداد زیرمجموعه‌های یک مجموعه n عضوی برابر 2ⁿ است.',
          solutionSteps: [`تعداد زیرمجموعه‌ها = 2^${n} = ${subsets}.`],
        };
      }
      const nA = randInt(6, 14);
      const nB = randInt(6, 14);
      const nInter = randInt(2, Math.min(nA, nB) - 1);
      const nUnion = nA + nB - nInter;
      return {
        id,
        gradeLevel: 'پایه نهم',
        topic,
        topicLabel: 'مجموعه‌ها و احتمال',
        difficulty,
        prompt: `اگر n(A) = ${nA}، n(B) = ${nB} و n(A ∩ B) = ${nInter} باشد، تعداد اعضای اجتماع n(A ∪ B) چقدر است؟`,
        mathExpr: `n(A ∪ B) = n(A) + n(B) - n(A ∩ B)`,
        expectedAnswer: String(nUnion),
        tolerance: 1e-6,
        hint: 'تعداد اعضای دو مجموعه را جمع کرده و تعداد اعضای مشترک را یک‌بار کم کنید.',
        solutionSteps: [`n(A ∪ B) = ${nA} + ${nB} - ${nInter} = ${nUnion}.`],
      };
    }

    case 'g9_identities': {
      if (difficulty === 'basic') {
        const a = randInt(12, 25);
        const b = randInt(2, 9);
        const ans = a * a - b * b;
        return {
          id,
          gradeLevel: 'پایه نهم',
          topic,
          topicLabel: 'اتحادها و تجزیه',
          difficulty,
          prompt: 'با استفاده از اتحاد مزدوج، حاصل عبارت عددی زیر را محاسبه کنید:',
          mathExpr: `${a}² - ${b}² = ?`,
          expectedAnswer: String(ans),
          tolerance: 1e-6,
          hint: 'از اتحاد مزدوج a² - b² = (a - b)(a + b) استفاده کنید.',
          solutionSteps: [
            `${a}² - ${b}² = (${a} - ${b})(${a} + ${b}) = ${a - b} × ${a + b} = ${ans}.`,
          ],
        };
      }
      const sum = randInt(5, 11);
      const prod = randInt(4, 12);
      const ans = sum * sum - 2 * prod;
      return {
        id,
        gradeLevel: 'پایه نهم',
        topic,
        topicLabel: 'اتحادها و تجزیه',
        difficulty,
        prompt: `اگر a + b = ${sum} و ab = ${prod} باشد، مقدار a² + b² را با اتحاد مربع دوجمله‌ای بیابید:`,
        mathExpr: `a + b = ${sum} ,  ab = ${prod}  ⇒  a² + b² = ?`,
        expectedAnswer: String(ans),
        tolerance: 1e-6,
        hint: 'از رابطه a² + b² = (a + b)² - 2ab استفاده کنید.',
        solutionSteps: [
          `(a + b)² = a² + b² + 2ab`,
          `a² + b² = ${sum}² - 2(${prod}) = ${sum * sum} - ${2 * prod} = ${ans}.`,
        ],
      };
    }

    case 'g9_lines_systems':
    default: {
      if (difficulty === 'basic') {
        const x1 = randInt(-3, 2);
        const dx = randInt(1, 4);
        const m = randInt(-4, 5) || 2;
        const y1 = randInt(-5, 5);
        const x2 = x1 + dx;
        const y2 = y1 + m * dx;
        return {
          id,
          gradeLevel: 'پایه نهم',
          topic: 'g9_lines_systems',
          topicLabel: 'خط، شیب و دستگاه',
          difficulty,
          prompt: `شیب خط گذرنده از دو نقطه A(${x1}, ${y1}) و B(${x2}, ${y2}) برابر چند است؟`,
          mathExpr: `m = (y₂ - y₁) / (x₂ - x₁)`,
          expectedAnswer: String(m),
          tolerance: 1e-4,
          hint: 'تفاضل عرض‌ها (y) را بر تفاضل طول‌ها (x) تقسیم کنید.',
          solutionSteps: [
            `m = (${y2} - (${y1})) / (${x2} - (${x1})) = ${y2 - y1} / ${dx} = ${m}.`,
          ],
        };
      }
      const x = randInt(1, 7);
      const y = randInt(1, 7);
      const c1 = x + y;
      const c2 = 2 * x - y;
      return {
        id,
        gradeLevel: 'پایه نهم',
        topic: 'g9_lines_systems',
        topicLabel: 'خط، شیب و دستگاه',
        difficulty,
        prompt: 'در دستگاه دو معادله خطی زیر، مقدار x را به روش حذفی پیدا کنید:',
        mathExpr: `x + y = ${c1}   ,   2x - y = ${c2}`,
        expectedAnswer: String(x),
        tolerance: 1e-4,
        hint: 'دو معادله را مستقیماً با هم جمع کنید تا y حذف شود.',
        solutionSteps: [
          `با جمع دو معادله: 3x = ${c1 + c2}`,
          `در نتیجه x = ${x} (و y = ${y}).`,
        ],
      };
    }
  }
}

export function generateChapterQuiz(gradeLevel: PracticeGradeKey, count = 5): PracticeProblem[] {
  const topics = getTopicsForGrade(gradeLevel);
  const diffs: PracticeDifficulty[] = ['basic', 'basic', 'intermediate', 'intermediate', 'advanced'];
  const problems: PracticeProblem[] = [];

  for (let i = 0; i < count; i++) {
    const t = topics[i % topics.length];
    const diff = diffs[i % diffs.length];
    problems.push(generatePracticeProblem(t.id, diff));
  }
  return problems;
}

export function checkPracticeAnswer(userInput: string, expected: string, tolerance = 0.01): boolean {
  const normalize = (s: string) =>
    s
      .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .replace(/−/g, '-')
      .replace(/\s+/g, '')
      .trim()
      .toLowerCase();

  const u = normalize(userInput);
  const e = normalize(expected);
  if (!u) return false;
  if (u === e) return true;

  const parseFracOrNum = (s: string): number => {
    if (s.includes('/')) {
      const [num, den] = s.split('/').map(Number);
      if (Number.isFinite(num) && Number.isFinite(den) && den !== 0) return num / den;
    }
    return Number(s);
  };

  const uNum = parseFracOrNum(u);
  const eNum = parseFracOrNum(e);
  if (Number.isFinite(uNum) && Number.isFinite(eNum)) {
    return Math.abs(uNum - eNum) <= tolerance;
  }

  return false;
}
