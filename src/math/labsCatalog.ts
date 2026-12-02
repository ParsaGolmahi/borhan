import type { MiddleSchoolGrade } from './curriculumData';

export type LabDomain =
  | 'اعداد و محور'
  | 'نظریه اعداد و توان'
  | 'جبر، معادله و اتحاد'
  | 'هندسه مسطحه و دایره'
  | 'مختصات، بردار و خط'
  | 'احجام، مجموعه‌ها و آمار';

export type LabEngineType =
  | 'number-line-ops'
  | 'number-line-abs'
  | 'number-line-sign-mul'
  | 'fraction-line'
  | 'fraction-bars'
  | 'irrational-spiral'
  | 'real-intervals'
  | 'abs-equation'
  | 'scientific-scale'
  | 'eratosthenes-sieve'
  | 'factor-tree'
  | 'gcd-lcm-venn'
  | 'powers-rules'
  | 'sqrt-square'
  | 'radical-simplify'
  | 'balance-one-side'
  | 'linear-patterns'
  | 'balance-two-side'
  | 'identity-sum-sq'
  | 'identity-diff-sq'
  | 'identity-conjugate'
  | 'rational-domain'
  | 'angle-pairs'
  | 'parallel-transversal'
  | 'polygon-angles'
  | 'quadrilaterals'
  | 'pythagoras-proof'
  | 'triangle-congruence'
  | 'circle-angles'
  | 'thales-theorem'
  | 'triangle-similarity'
  | 'coord-symmetry'
  | 'vector-sum'
  | 'vector-scalar'
  | 'line-slope'
  | 'parallel-perp-lines'
  | 'linear-system-2x2'
  | 'solid-prism'
  | 'solid-cylinder'
  | 'solid-cone-pyramid'
  | 'solid-sphere'
  | 'venn-sets'
  | 'subsets-power'
  | 'dice-coin-prob'
  | 'stats-bars'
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

export interface MathLabModule {
  id: string;
  title: string;
  grade: MiddleSchoolGrade;
  chapter: string;
  domain: LabDomain;
  engine: LabEngineType;
  summary: string;
  conceptNote: string;
}

export const LAB_DOMAINS: LabDomain[] = [
  'اعداد و محور',
  'نظریه اعداد و توان',
  'جبر، معادله و اتحاد',
  'هندسه مسطحه و دایره',
  'مختصات، بردار و خط',
  'احجام، مجموعه‌ها و آمار',
];

export const MATH_LABS_CATALOG: MathLabModule[] = [
  // ==================== 1. اعداد و محور (9 Labs) ====================
  {
    id: 'g7-integers-line',
    title: 'جمع و تفریق عددهای صحیح روی محور',
    grade: 'پایه هفتم',
    chapter: 'فصل ۲ هفتم',
    domain: 'اعداد و محور',
    engine: 'number-line-ops',
    summary: 'نمایش برداری حرکت به راست (مثبت) و چپ (منفی) برای درک جمع و تفریق اعداد صحیح.',
    conceptNote: 'تفریق هر عدد صحیح معادل جمع با قرینه آن است: a - b = a + (-b).',
  },
  {
    id: 'g7-abs-distance',
    title: 'قرینه، قدرمطلق و فاصله روی محور',
    grade: 'پایه هفتم',
    chapter: 'فصل ۲ هفتم',
    domain: 'اعداد و محور',
    engine: 'number-line-abs',
    summary: 'مشاهده هم‌زمان دو نقطه، قرینه‌های آن‌ها و فاصله |a - b| روی محور اعداد.',
    conceptNote: 'قدرمطلق فاصله یک عدد تا مبدأ است و همواره غیرمنفی است.',
  },
  {
    id: 'g7-sign-rules',
    title: 'ضرب اعداد صحیح و قانون علامت‌ها',
    grade: 'پایه هفتم',
    chapter: 'فصل ۲ هفتم',
    domain: 'اعداد و محور',
    engine: 'number-line-sign-mul',
    summary: 'شبیه‌سازی تغییر جهت و تکرار پرش‌ها برای درک چرایی مثبت شدن ضرب دو عدد منفی.',
    conceptNote: 'هم‌علامت ← مثبت (+) · غیرهم‌علامت ← منفی (-).',
  },
  {
    id: 'g8-rationals-line',
    title: 'مقایسه و چگالی اعداد گویا روی محور',
    grade: 'پایه هشتم',
    chapter: 'فصل ۱ هشتم',
    domain: 'اعداد و محور',
    engine: 'fraction-line',
    summary: 'نمایش دقیق دو کسر مثبت یا منفی و میانگین گویای میان آن‌ها روی محور اعداد.',
    conceptNote: 'بین هر دو عدد گویا بی‌نهایت عدد گویا قرار دارد (مثلاً میانگین آن‌ها).',
  },
  {
    id: 'g8-fractions-bar',
    title: 'جمع و تفریق کسرها با مدل میله‌ای',
    grade: 'پایه هشتم',
    chapter: 'فصل ۱ هشتم',
    domain: 'اعداد و محور',
    engine: 'fraction-bars',
    summary: 'تبدیل دیداری دو کسر به مخرج مشترک با تقسیم‌بندی نوارهای هم‌اندازه.',
    conceptNote: 'برای جمع دو کسر ابتدا واحد را به ک.م.م مخرج‌ها تقسیم می‌کنیم.',
  },
  {
    id: 'g9-irrationals-spiral',
    title: 'مارپیچ فیثاغورس و نمایش اعداد گنگ (√n)',
    grade: 'پایه نهم',
    chapter: 'فصل ۲ نهم',
    domain: 'اعداد و محور',
    engine: 'irrational-spiral',
    summary: 'ساخت هندسی رادیکال‌های √2 تا √12 با مثلث‌های قائم‌الزاویه پی‌درپی.',
    conceptNote: 'اعداد گنگ را می‌توان دقیقاً با پرگار و قضیه فیثاغورس روی محور مشخص کرد.',
  },
  {
    id: 'g9-real-intervals',
    title: 'بازه‌های اعداد حقیقی، اشتراک و اجتماع',
    grade: 'پایه نهم',
    chapter: 'فصل ۲ نهم',
    domain: 'اعداد و محور',
    engine: 'real-intervals',
    summary: 'نمایش بازه‌های باز و بسته و محاسبه زنده اشتراک و اجتماع آن‌ها روی محور حقیقی.',
    conceptNote: 'دایره توپر یعنی کران عضو بازه است [ ] و دایره توخالی یعنی عضو نیست ( ).',
  },
  {
    id: 'g9-abs-equation',
    title: 'معادله و نامعادله قدرمطلقی روی محور',
    grade: 'پایه نهم',
    chapter: 'فصل ۲ نهم',
    domain: 'اعداد و محور',
    engine: 'abs-equation',
    summary: 'حل هندسی |x - a| = r به عنوان نقاطی به فاصله r از مرکز a روی محور.',
    conceptNote: 'معادله |x - a| = r برای r > 0 دو جواب x = a + r و x = a - r دارد.',
  },
  {
    id: 'g9-scientific-scale',
    title: 'نماد علمی و توان‌های عدد ۱۰',
    grade: 'پایه نهم',
    chapter: 'فصل ۴ نهم',
    domain: 'اعداد و محور',
    engine: 'scientific-scale',
    summary: 'مشاهده جابه‌جایی ممیز و تغییر مقیاس از میکرو تا مگا در قالب a × 10ⁿ.',
    conceptNote: 'در نماد علمی همواره باید شرط 1 ≤ a < 10 برقرار باشد.',
  },

  // ==================== 2. نظریه اعداد و توان (6 Labs) ====================
  {
    id: 'g7-sieve-primes',
    title: 'غربال اراتستن و کشف اعداد اول تا ۱۰۰',
    grade: 'پایه هفتم',
    chapter: 'فصل ۵ هفتم و ۲ هشتم',
    domain: 'نظریه اعداد و توان',
    engine: 'eratosthenes-sieve',
    summary: 'خط زدن مرحله‌به‌مرحله مضرب‌های ۲، ۳، ۵ و ۷ و کشف ۲۵ عدد اول کمتر از ۱۰۰.',
    conceptNote: 'چون 11² > 100 است، پس از خط زدن مضرب‌های ۷ همه اعداد باقی‌مانده اول‌اند.',
  },
  {
    id: 'g7-factor-tree',
    title: 'درخت تجزیه عدد به عوامل اول',
    grade: 'پایه هفتم',
    chapter: 'فصل ۵ هفتم',
    domain: 'نظریه اعداد و توان',
    engine: 'factor-tree',
    summary: 'ساخت خودکار درخت تجزیه و نمایش شکل توانی عوامل اول هر عدد طبیعی.',
    conceptNote: 'طبق قضیه اساسی حساب، تجزیه هر عدد بزرگ‌تر از ۱ به عوامل اول یکتاست.',
  },
  {
    id: 'g7-gcd-lcm-venn',
    title: 'نمودار ون ب.م.م و ک.م.م دو عدد',
    grade: 'پایه هفتم',
    chapter: 'فصل ۵ هفتم',
    domain: 'نظریه اعداد و توان',
    engine: 'gcd-lcm-venn',
    summary: 'تفکیک دیداری عوامل مشترک (ب.م.م) و اجتماع همه عوامل (ک.م.م) در نمودار ون.',
    conceptNote: 'همواره حاصل‌ضرب ب.م.م در ک.م.م برابر حاصل‌ضرب خود دو عدد است.',
  },
  {
    id: 'g7-powers-rules',
    title: 'قواعد ضرب، تقسیم و توان منفی',
    grade: 'پایه هشتم',
    chapter: 'فصل ۷ هفتم و هشتم',
    domain: 'نظریه اعداد و توان',
    engine: 'powers-rules',
    summary: 'بررسی زنده aᵐ × aⁿ = aᵐ⁺ⁿ، تقسیم توان‌ها و معکوس‌شدن در توان منفی.',
    conceptNote: 'توان منفی علامت عدد را منفی نمی‌کند، بلکه عدد را معکوس می‌کند.',
  },
  {
    id: 'g7-sqrt-square',
    title: 'جذر تقریبی و مربع کامل هندسی',
    grade: 'پایه هفتم',
    chapter: 'فصل ۷ هفتم',
    domain: 'نظریه اعداد و توان',
    engine: 'sqrt-square',
    summary: 'محصور کردن √N بین دو مربع کامل متوالی و نمایش ضلع مربع به مساحت N.',
    conceptNote: 'ضلع مربعی با مساحت N دقیقاً برابر √N است.',
  },
  {
    id: 'g9-radical-simplify',
    title: 'ساده‌سازی رادیکال و گویا کردن مخرج',
    grade: 'پایه نهم',
    chapter: 'فصل ۴ نهم',
    domain: 'نظریه اعداد و توان',
    engine: 'radical-simplify',
    summary: 'بیرون کشیدن بزرگ‌ترین مربع کامل از زیر رادیکال و نمایش هندسی و عددی.',
    conceptNote: '√(k²·m) = k√m و برای گویا کردن a/√b صورت و مخرج را در √b ضرب می‌کنیم.',
  },

  // ==================== 3. جبر، معادله و اتحاد (7 Labs) ====================
  {
    id: 'g7-linear-balance',
    title: 'ترازوی تعادل معادله خطی ax + b = c',
    grade: 'پایه هفتم',
    chapter: 'فصل ۳ هفتم',
    domain: 'جبر، معادله و اتحاد',
    engine: 'balance-one-side',
    summary: 'مشاهده کفه وزنه‌های مجهول x و ثابت‌ها و یافتن نقطه تعادل دقیق معادله.',
    conceptNote: 'حذف عدد ثابت از دو کفه و سپس تقسیم برابر بین وزنه‌های x، تعادل را حفظ می‌کند.',
  },
  {
    id: 'g7-linear-patterns',
    title: 'الگوی عددی و جمله عمومی دنباله',
    grade: 'پایه هفتم',
    chapter: 'فصل ۱ و ۳ هفتم',
    domain: 'جبر، معادله و اتحاد',
    engine: 'linear-patterns',
    summary: 'نمایش بلوکی رشد خطی an + b و پیش‌بینی جمله nام الگو.',
    conceptNote: 'اگر اختلاف جملات ثابت و برابر d باشد، جمله عمومی به شکل dn + c است.',
  },
  {
    id: 'g8-two-side-eq',
    title: 'معادله با مجهول در دو طرف ax + b = cx + d',
    grade: 'پایه هشتم',
    chapter: 'فصل ۴ هشتم',
    domain: 'جبر، معادله و اتحاد',
    engine: 'balance-two-side',
    summary: 'نمایش دو کفه ترازو با x در هر دو طرف و نمایش گام‌به‌گام حل جبری.',
    conceptNote: 'با کم کردن cx از هر دو طرف، مجهول‌ها یک سمت جمع می‌شوند.',
  },
  {
    id: 'g9-identity-sum',
    title: 'اثبات مساحتی اتحاد مربع مجموع (a + b)²',
    grade: 'پایه نهم',
    chapter: 'فصل ۵ نهم',
    domain: 'جبر، معادله و اتحاد',
    engine: 'identity-sum-sq',
    summary: 'تقسیم مربع به ضلع a + b به چهار بخش a²، b² و دو مستطیل ab.',
    conceptNote: 'مساحت کل نشان می‌دهد دو مستطیل ab یعنی +2ab هرگز قابل حذف نیستند!',
  },
  {
    id: 'g9-identity-diff',
    title: 'اثبات مساحتی اتحاد مربع تفاضل (a - b)²',
    grade: 'پایه نهم',
    chapter: 'فصل ۵ نهم',
    domain: 'جبر، معادله و اتحاد',
    engine: 'identity-diff-sq',
    summary: 'برش هندسی مربع به ضلع a و مشاهده دلیل مثبت بودن +b² در فرمول (a - b)².',
    conceptNote: 'وقتی دو نوار ab کم می‌شوند، مربع b² دوبار کم شده پس یک بار +b² اضافه می‌شود.',
  },
  {
    id: 'g9-identity-conjugate',
    title: 'اثبات هندسی اتحاد مزدوج a² - b²',
    grade: 'پایه نهم',
    chapter: 'فصل ۵ نهم',
    domain: 'جبر، معادله و اتحاد',
    engine: 'identity-conjugate',
    summary: 'تبدیل تفاضل دو مربع a² - b² به مستطیلی به ابعاد (a - b) و (a + b).',
    conceptNote: 'برش و چیدمان مجدد نشان می‌دهد a² - b² دقیقاً برابر (a - b)(a + b) است.',
  },
  {
    id: 'g9-rational-domain',
    title: 'عبارت‌های گویا، ریشه مخرج و دامنه تعریف',
    grade: 'پایه نهم',
    chapter: 'فصل ۷ نهم',
    domain: 'جبر، معادله و اتحاد',
    engine: 'rational-domain',
    summary: 'بررسی زنده مقدار عبارت (ax + b)/(cx + d) و نقطه تعریف‌نشده (حفره/مجانب) روی محور.',
    conceptNote: 'به ازای مقداری که مخرج صفر می‌شود (x = -d/c)، عبارت گویا تعریف نشده است.',
  },

  // ==================== 4. هندسه مسطحه و دایره (9 Labs) ====================
  {
    id: 'g7-angles-pairs',
    title: 'زاویه‌های متمم، مکمل و متقابل به رأس',
    grade: 'پایه هفتم',
    chapter: 'فصل ۴ هفتم',
    domain: 'هندسه مسطحه و دایره',
    engine: 'angle-pairs',
    summary: 'چرخش تعاملی نیم‌خط برای مشاهده لحظه‌ای متمم (90 - α) و مکمل (180 - α).',
    conceptNote: 'مکمل هر زاویه تند همواره دقیقاً ۹۰ درجه از متمم آن بیشتر است.',
  },
  {
    id: 'g7-parallel-transversal',
    title: 'دو خط موازی و خط مورب',
    grade: 'پایه هفتم',
    chapter: 'فصل ۴ هفتم',
    domain: 'هندسه مسطحه و دایره',
    engine: 'parallel-transversal',
    summary: 'تغییر شیب خط مورب و مشاهده هم‌رنگ شدن زاویه‌های متناظر و متبادله برابر.',
    conceptNote: 'در تقاطع مورب با دو خط موازی، ۴ زاویه تند برابر و ۴ زاویه باز برابر پدید می‌آیند.',
  },
  {
    id: 'g8-polygons-angles',
    title: 'چندضلعی‌های منتظم و زاویه‌های داخلی و خارجی',
    grade: 'پایه هشتم',
    chapter: 'فصل ۳ هشتم',
    domain: 'هندسه مسطحه و دایره',
    engine: 'polygon-angles',
    summary: 'تغییر تعداد اضلاع از مثلث تا ۱۲ضلعی و محاسبه زنده مجموع و هر زاویه داخلی/خارجی.',
    conceptNote: 'با افزایش اضلاع، زاویه داخلی به ۱۸۰° نزدیک و زاویه خارجی به ۰° نزدیک می‌شود.',
  },
  {
    id: 'g8-quadrilaterals',
    title: 'چهارضلعی‌های خاص و خواص قطرها',
    grade: 'پایه هشتم',
    chapter: 'فصل ۳ هشتم',
    domain: 'هندسه مسطحه و دایره',
    engine: 'quadrilaterals',
    summary: 'مقایسه تعاملی متوازی‌الاضلاع، مستطیل، لوزی، مربع و ذوزنقه همراه با قطرها.',
    conceptNote: 'در متوازی‌الاضلاع قطرها نصف هم می‌شوند؛ در مستطیل برابر و در لوزی عمودند.',
  },
  {
    id: 'g8-pythagoras',
    title: 'قضیه فیثاغورس (اثبات مساحتی سه مربع)',
    grade: 'پایه هشتم',
    chapter: 'فصل ۶ هشتم',
    domain: 'هندسه مسطحه و دایره',
    engine: 'pythagoras-proof',
    summary: 'تغییر اضلاع قائمه a و b و مشاهده برابری مساحت مربع وتر c² با a² + b².',
    conceptNote: 'در هر مثلث قائم‌الزاویه، مربع ساخته‌شده روی وتر دقیقاً هم‌مساحت مجموع دو مربع دیگر است.',
  },
  {
    id: 'g8-congruence',
    title: 'آزمایشگاه هم‌نهشتی مثلث‌ها (ض‌ض‌ض، ض‌ز‌ض، ز‌ض‌ز)',
    grade: 'پایه هشتم',
    chapter: 'فصل ۶ هشتم',
    domain: 'هندسه مسطحه و دایره',
    engine: 'triangle-congruence',
    summary: 'بررسی تطابق دو مثلث در حالت‌های استاندارد هم‌نهشتی و مقایسه با حالت غیرکافی ز‌ز‌ز.',
    conceptNote: 'برابری سه زاویه فقط تشابه می‌دهد، اما ض‌ض‌ض، ض‌ز‌ض و ز‌ض‌ز هم‌نهشتی کامل می‌سازند.',
  },
  {
    id: 'g8-circle-angles',
    title: 'زاویه مرکزی، زاویه محاطی و کمان دایره',
    grade: 'پایه هشتم',
    chapter: 'فصل ۹ هشتم',
    domain: 'هندسه مسطحه و دایره',
    engine: 'circle-angles',
    summary: 'تغییر اندازه کمان و مشاهده همیشگی بودن رابطه «زاویه محاطی = نصف زاویه مرکزی».',
    conceptNote: 'هنگامی که کمان ۱۸۰ درجه (نیم‌دایره) شود، زاویه محاطی دقیقاً ۹۰ درجه می‌شود.',
  },
  {
    id: 'g9-thales',
    title: 'قضیه تالس و خط موازی قاعده مثلث',
    grade: 'پایه نهم',
    chapter: 'فصل ۳ نهم',
    domain: 'هندسه مسطحه و دایره',
    engine: 'thales-theorem',
    summary: 'جابه‌جایی خط موازی DE داخل مثلث و بررسی زنده تساوی نسبت‌های AD/AB = AE/AC = DE/BC.',
    conceptNote: 'خط موازی یک ضلع مثلث، مثلث کوچک‌تری متشابه با مثلث اصلی می‌سازد.',
  },
  {
    id: 'g9-similarity',
    title: 'تشابه مثلث‌ها، نسبت محیط و نسبت مساحت (k²)',
    grade: 'پایه نهم',
    chapter: 'فصل ۳ نهم',
    domain: 'هندسه مسطحه و دایره',
    engine: 'triangle-similarity',
    summary: 'تغییر ضریب تشابه k و مشاهده اینکه محیط k برابر ولی مساحت k² برابر می‌شود.',
    conceptNote: 'اگر اضلاع ۲ برابر شوند محیط ۲ برابر ولی مساحت ۴ برابر می‌شود.',
  },

  // ==================== 5. مختصات، بردار و خط (6 Labs) ====================
  {
    id: 'g7-coords-symmetry',
    title: 'صفحه مختصات و تقارن نسبت به محورها و مبدأ',
    grade: 'پایه هفتم',
    chapter: 'فصل ۸ هفتم',
    domain: 'مختصات، بردار و خط',
    engine: 'coord-symmetry',
    summary: 'جابه‌جایی نقطه P(x, y) و مشاهده خودکار قرینه‌ها نسبت به محور x، محور y و مبدأ.',
    conceptNote: 'قرینه نسبت به محور x عرض را قرینه می‌کند و نسبت به محور y طول را.',
  },
  {
    id: 'g8-vectors-sum',
    title: 'جمع دو بردار به روش مثلثی و متوازی‌الاضلاع',
    grade: 'پایه هشتم',
    chapter: 'فصل ۸ هفتم و ۵ هشتم',
    domain: 'مختصات، بردار و خط',
    engine: 'vector-sum',
    summary: 'ترکیب دو بردار u و v در صفحه دکارتی و محاسبه برآیند u + v و نمایش بر حسب i, j.',
    conceptNote: 'مؤلفه‌های برآیند برابر مجموع مؤلفه‌های متناظر دو بردار است.',
  },
  {
    id: 'g8-vector-scalar',
    title: 'ضرب عدد حقیقی در بردار و بردار قرینه',
    grade: 'پایه هشتم',
    chapter: 'فصل ۵ هشتم',
    domain: 'مختصات، بردار و خط',
    engine: 'vector-scalar',
    summary: 'تغییر ضریب اسکالر k (مثبت، منفی و کسری) و مشاهده تغییر طول و جهت بردار ku.',
    conceptNote: 'ضرب عدد منفی در بردار، جهت آن را ۱۸۰ درجه معکوس می‌کند.',
  },
  {
    id: 'g9-line-slope',
    title: 'شیب خط، عرض از مبدأ و مثلث شیب',
    grade: 'پایه نهم',
    chapter: 'فصل ۶ نهم',
    domain: 'مختصات، بردار و خط',
    engine: 'line-slope',
    summary: 'نمایش مثلث Δy / Δx روی خط y = mx + b و بررسی شیب مثبت، منفی و صفر.',
    conceptNote: 'به ازای هر ۱ واحد حرکت به راست، خط به اندازه m واحد بالا یا پایین می‌رود.',
  },
  {
    id: 'g9-parallel-perp',
    title: 'خطوط موازی و عمود بر هم (رابطه شیب‌ها)',
    grade: 'پایه نهم',
    chapter: 'فصل ۶ نهم',
    domain: 'مختصات، بردار و خط',
    engine: 'parallel-perp-lines',
    summary: 'مقایسه خط موازی (m₂ = m₁) و خط عمود (m₁·m₂ = -1) در دستگاه مختصات.',
    conceptNote: 'دو خط موازی شیب مساوی و دو خط عمود شیب‌های معکوس و قرینه دارند.',
  },
  {
    id: 'g9-linear-system',
    title: 'حل هندسی دستگاه دو معادله و دو مجهول',
    grade: 'پایه نهم',
    chapter: 'فصل ۶ نهم',
    domain: 'مختصات، بردار و خط',
    engine: 'linear-system-2x2',
    summary: 'تنظیم دو خط d₁ و d₂ و یافتن لحظه‌ای نقطه تقاطع (جواب یکتا، موازی یا منطبق).',
    conceptNote: 'مختصات نقطه برخورد دو خط دقیقاً زوج مرتب جواب دستگاه است.',
  },

  // ==================== 6. احجام، مجموعه‌ها و آمار (8 Labs) ====================
  {
    id: 'g7-prism-volume',
    title: 'حجم و مساحت کل مکعب‌مستطیل و منشور',
    grade: 'پایه هفتم',
    chapter: 'فصل ۶ هفتم',
    domain: 'احجام، مجموعه‌ها و آمار',
    engine: 'solid-prism',
    summary: 'نمایش سه‌بعدی ایزومتریک مکعب‌مستطیل با کنترل طول، عرض و ارتفاع و محاسبه V و S.',
    conceptNote: 'حجم منشور برابر مساحت قاعده در ارتفاع (a·b·c) است.',
  },
  {
    id: 'g7-cylinder-volume',
    title: 'حجم و مساحت جانبی و گسترده استوانه',
    grade: 'پایه هفتم',
    chapter: 'فصل ۶ هفتم',
    domain: 'احجام، مجموعه‌ها و آمار',
    engine: 'solid-cylinder',
    summary: 'تنظیم شعاع r و ارتفاع h استوانه همراه با نمایش مستطیل گسترده جانبی (2πr × h).',
    conceptNote: 'سطح جانبی استوانه پس از باز شدن دقیقاً مستطیلی به طول 2πr است.',
  },
  {
    id: 'g9-cone-pyramid',
    title: 'حجم و مولد مخروط و هرم (نسبت ۱ به ۳)',
    grade: 'پایه نهم',
    chapter: 'فصل ۸ نهم',
    domain: 'احجام، مجموعه‌ها و آمار',
    engine: 'solid-cone-pyramid',
    summary: 'محاسبه مولد با فیثاغورس و مقایسه حجم مخروط (1/3)πr²h با استوانه هم‌ارتفاع.',
    conceptNote: 'حجم هر مخروط یا هرم دقیقاً یک‌سوم استوانه یا منشور هم‌قاعده و هم‌ارتفاع است.',
  },
  {
    id: 'g9-sphere-volume',
    title: 'حجم و مساحت کره و نیم‌کره',
    grade: 'پایه نهم',
    chapter: 'فصل ۸ نهم',
    domain: 'احجام، مجموعه‌ها و آمار',
    engine: 'solid-sphere',
    summary: 'تغییر شعاع r و مشاهده رشد مکعبی حجم (4/3)πr³ و مربعی مساحت 4πr².',
    conceptNote: 'اگر شعاع کره ۲ برابر شود، مساحت ۴ برابر و حجم ۸ برابر می‌شود.',
  },
  {
    id: 'g9-venn-ops',
    title: 'نمودار ون اجتماع، اشتراک و تفاضل مجموعه‌ها',
    grade: 'پایه نهم',
    chapter: 'فصل ۱ نهم',
    domain: 'احجام، مجموعه‌ها و آمار',
    engine: 'venn-sets',
    summary: 'ویرایش اعضای دو مجموعه A و B و مشاهده زنده نواحی A∪B، A∩B، A-B و B-A.',
    conceptNote: 'همواره n(A ∪ B) = n(A) + n(B) - n(A ∩ B).',
  },
  {
    id: 'g9-subsets-power',
    title: 'شمارش و فهرست زیرمجموعه‌های یک مجموعه (2ⁿ)',
    grade: 'پایه نهم',
    chapter: 'فصل ۱ نهم',
    domain: 'احجام، مجموعه‌ها و آمار',
    engine: 'subsets-power',
    summary: 'انتخاب n عضو و تولید کامل همه 2ⁿ زیرمجموعه شامل مجموعه تهی ∅ و خود مجموعه.',
    conceptNote: 'افزودن هر عضو جدید به مجموعه، تعداد کل زیرمجموعه‌ها را ۲ برابر می‌کند.',
  },
  {
    id: 'g7-dice-prob',
    title: 'شبیه‌ساز پرتاب تاس و سکه (احتمال تجربی و نظری)',
    grade: 'پایه هفتم',
    chapter: 'فصل ۹ هفتم و ۸ هشتم',
    domain: 'احجام، مجموعه‌ها و آمار',
    engine: 'dice-coin-prob',
    summary: 'پرتاب ده‌ها و صدها باره تاس و مقایسه فراوانی نسبی با احتمال نظری 1/6.',
    conceptNote: 'هرچه تعداد آزمایش‌ها بیشتر شود، احتمال تجربی به احتمال نظری نزدیک‌تر می‌شود.',
  },
  {
    id: 'g8-stats-measures',
    title: 'آزمایشگاه میانگین، میانه، مد و نمودار آماری',
    grade: 'پایه هشتم',
    chapter: 'فصل ۹ هفتم و ۸ هشتم',
    domain: 'احجام، مجموعه‌ها و آمار',
    engine: 'stats-bars',
    summary: 'تغییر ۵ نمره دانش‌آموز با اسلایدر و مشاهده اثر داده پرت روی میانگین و میانه.',
    conceptNote: 'میانه در برابر داده‌های خیلی بزرگ یا خیلی کوچک (پرت) مقاوم‌تر از میانگین است.',
  },

  // ==================== 7. 20 NEW INTERACTIVE MODULES (Total: 65 Labs) ====================
  {
    id: 'g7-ratio-proportion',
    title: 'نسبت، تناسب و جدول تناسب مستقیم',
    grade: 'پایه هفتم',
    chapter: 'فصل ۱ هفتم',
    domain: 'اعداد و محور',
    engine: 'ratio-proportion',
    summary: 'تغییر نسبت a:b و مشاهده حفظ برابری نسبت‌ها در جدول تناسب و محاسبه مجهول x.',
    conceptNote: 'در هر تناسب a/b = c/d، حاصل‌ضرب طرفین با حاصل‌ضرب وسطین برابر است: a·d = b·c.',
  },
  {
    id: 'g7-percent-change',
    title: 'درصد، تخفیف و افزایش قیمت',
    grade: 'پایه هفتم',
    chapter: 'فصل ۱ هفتم',
    domain: 'اعداد و محور',
    engine: 'percent-change',
    summary: 'نمایش نواری سهم درصد، مقدار تخفیف و قیمت نهایی با تغییر مبلغ پایه و نرخ درصد.',
    conceptNote: 'تخفیف p درصدی یعنی پرداخت (100 - p)/100 از قیمت اولیه.',
  },
  {
    id: 'g7-map-scale',
    title: 'مقیاس نقشه و تبدیل فاصله واقعی',
    grade: 'پایه هفتم',
    chapter: 'فصل ۱ و ۴ هفتم',
    domain: 'اعداد و محور',
    engine: 'map-scale',
    summary: 'تنظیم فاصله روی نقشه (سانتی‌متر) و نسبت مقیاس برای محاسبه زنده فاصله واقعی بر حسب کیلومتر.',
    conceptNote: 'مقیاس 1:100000 یعنی هر ۱ سانتی‌متر روی نقشه برابر ۱ کیلومتر در واقعیت است.',
  },
  {
    id: 'g7-divisibility-tester',
    title: 'آزمون بخش‌پذیری بر ۲، ۳، ۴، ۵، ۶، ۹ و ۱۰',
    grade: 'پایه هفتم',
    chapter: 'فصل ۵ هفتم',
    domain: 'نظریه اعداد و توان',
    engine: 'divisibility-tester',
    summary: 'بررسی خودکار مجموع ارقام، رقم یکان و دو رقم آخر برای تشخیص سریع بخش‌پذیری هر عدد.',
    conceptNote: 'عددی بر ۶ بخش‌پذیر است که هم‌زمان زوج باشد (بر ۲) و مجموع ارقامش مضرب ۳ باشد.',
  },
  {
    id: 'g7-algebra-machine',
    title: 'ماشین عددی و مقدارگذاری عبارت جبری',
    grade: 'پایه هفتم',
    chapter: 'فصل ۳ هفتم',
    domain: 'جبر، معادله و اتحاد',
    engine: 'algebra-machine',
    summary: 'وارد کردن عدد x به ماشین ax + b و مشاهده گام‌به‌گام تبدیل ورودی به خروجی.',
    conceptNote: 'در مقدارگذاری عبارت جبری، همیشه اولویت با ضرب و توان پیش از جمع و تفریق است.',
  },
  {
    id: 'g7-distributive-area',
    title: 'خاصیت توزیع‌پذیری a(b + c) با مدل مساحتی',
    grade: 'پایه هفتم',
    chapter: 'فصل ۳ هفتم',
    domain: 'جبر، معادله و اتحاد',
    engine: 'distributive-area',
    summary: 'تقسیم مستطیل به دو بخش ab و ac برای درک دیداری ضرب یک جمله‌ای در چندجمله‌ای.',
    conceptNote: 'ضرب عدد بیرون پرانتز در تک‌تک جملات داخل پرانتز مساحت کل مستطیل را ثابت نگه می‌دارد.',
  },
  {
    id: 'g8-inequality-line',
    title: 'حل نامعادله خطی ax + b > c روی محور',
    grade: 'پایه هشتم',
    chapter: 'فصل ۴ هشتم',
    domain: 'جبر، معادله و اتحاد',
    engine: 'inequality-line',
    summary: 'مشاهده مجموعه جواب نامعادله روی محور و تغییر جهت علامت هنگام تقسیم بر عدد منفی.',
    conceptNote: 'با ضرب یا تقسیم دو طرف نامعادله در یک عدد منفی، جهت نامساوی حتماً برعکس می‌شود.',
  },
  {
    id: 'g9-linear-function-table',
    title: 'جدول ارزش و نمودار خط y = mx + b',
    grade: 'پایه نهم',
    chapter: 'فصل ۶ نهم',
    domain: 'مختصات، بردار و خط',
    engine: 'linear-function-table',
    summary: 'ساخت خودکار جدول نقاط (x, y) و نمایش نقطه برخورد با محور x و محور y روی صفحه مختصات.',
    conceptNote: 'عرض از مبدأ در x = 0 و طول از مبدأ (ریشه خط) در y = 0 به دست می‌آید.',
  },
  {
    id: 'g7-triangle-inequality',
    title: 'نامساوی مثلثی و شرط تشکیل مثلث',
    grade: 'پایه هفتم',
    chapter: 'فصل ۴ هفتم',
    domain: 'هندسه مسطحه و دایره',
    engine: 'triangle-inequality',
    summary: 'تغییر طول سه پاره‌خط a، b و c و مشاهده لحظه‌ای اینکه چه زمانی دو ضلع به هم می‌رسند.',
    conceptNote: 'برای تشکیل مثلث، مجموع هر دو ضلع باید اکیداً بزرگ‌تر از ضلع سوم باشد.',
  },
  {
    id: 'g7-exterior-angle',
    title: 'قضیه زاویه خارجی مثلث',
    grade: 'پایه هفتم',
    chapter: 'فصل ۴ هفتم و ۳ هشتم',
    domain: 'هندسه مسطحه و دایره',
    engine: 'exterior-angle',
    summary: 'تغییر دو زاویه داخلی A و B و مشاهده برابری دقیق زاویه خارجی رأس C با A + B.',
    conceptNote: 'هر زاویه خارجی مثلث دقیقاً برابر مجموع دو زاویه داخلی غیرمجاور با آن است.',
  },
  {
    id: 'g7-composite-area',
    title: 'مساحت شکل‌های ترکیبی (مستطیل، مثلث، ذوزنقه)',
    grade: 'پایه هفتم',
    chapter: 'فصل ۶ هفتم',
    domain: 'هندسه مسطحه و دایره',
    engine: 'composite-area',
    summary: 'تجزیه شکل ترکیبی به زیرشکل‌های ساده و محاسبه لحظه‌ای مساحت کل و محیط بیرونی.',
    conceptNote: 'مساحت ذوزنقه برابر نصف مجموع دو قاعده ضربدر ارتفاع است: S = ((a + b)/2) × h.',
  },
  {
    id: 'g8-angle-bisector',
    title: 'نیم‌ساز زاویه و فاصله تا دو ضلع',
    grade: 'پایه هشتم',
    chapter: 'فصل ۶ هشتم',
    domain: 'هندسه مسطحه و دایره',
    engine: 'angle-bisector',
    summary: 'حرکت نقطه M روی نیم‌ساز و مشاهده برابری فاصله عمودی آن تا هر دو ضلع زاویه.',
    conceptNote: 'هر نقطه روی نیم‌ساز یک زاویه، از دو ضلع آن زاویه به یک فاصله است.',
  },
  {
    id: 'g8-regular-tessellation',
    title: 'کاشی‌کاری صفحه با چندضلعی‌های منتظم',
    grade: 'پایه هشتم',
    chapter: 'فصل ۳ هشتم',
    domain: 'هندسه مسطحه و دایره',
    engine: 'regular-tessellation',
    summary: 'بررسی شرط مقسوم‌علیه ۳۶۰ بودن زاویه داخلی برای کاشی‌کاری بدون شکاف (مثلث، مربع، شش‌ضلعی).',
    conceptNote: 'فقط مثلث متساوی‌الاضلاع (۶۰°)، مربع (۹۰°) و شش‌ضلعی منتظم (۱۲۰°) به‌تنهایی صفحه را کاشی‌کاری می‌کنند.',
  },
  {
    id: 'g9-circle-tangents',
    title: 'مماس‌های رسم‌شده از نقطه خارج دایره',
    grade: 'پایه نهم',
    chapter: 'فصل ۹ هشتم و ۳ نهم',
    domain: 'هندسه مسطحه و دایره',
    engine: 'circle-tangents',
    summary: 'تغییر فاصله نقطه P تا مرکز دایره و مشاهده زاویه ۹۰° شعاع با مماس و برابری دو مماس.',
    conceptNote: 'طول دو مماس رسم‌شده از یک نقطه خارج دایره با هم برابر است و با فیثاغورس محاسبه می‌شود.',
  },
  {
    id: 'g8-midpoint-segment',
    title: 'مختصات نقطه میانی پاره‌خط در صفحه',
    grade: 'پایه هشتم',
    chapter: 'فصل ۵ هشتم و ۶ نهم',
    domain: 'مختصات، بردار و خط',
    engine: 'midpoint-segment',
    summary: 'جابه‌جایی نقاط A و B در صفحه مختصات و محاسبه خودکار نقطه وسط M = ((x₁+x₂)/2, (y₁+y₂)/2).',
    conceptNote: 'طول و عرض نقطه وسط پاره‌خط دقیقاً میانگین طول‌ها و عرض‌های دو سر آن است.',
  },
  {
    id: 'g8-distance-formula',
    title: 'فاصله دو نقطه در صفحه با قضیه فیثاغورس',
    grade: 'پایه هشتم',
    chapter: 'فصل ۶ هشتم و ۶ نهم',
    domain: 'مختصات، بردار و خط',
    engine: 'distance-formula',
    summary: 'نمایش مثلث قائم‌الزاویه Δx و Δy بین دو نقطه A و B و محاسبه دقیق فاصله اقلیدسی.',
    conceptNote: 'فاصله دو نقطه در صفحه برابر √((x₂ - x₁)² + (y₂ - y₁)²) است.',
  },
  {
    id: 'g9-pyramid-net',
    title: 'گسترده، ارتفاع جانبی و مساحت کل هرم مربع‌القاعده',
    grade: 'پایه نهم',
    chapter: 'فصل ۸ نهم',
    domain: 'احجام، مجموعه‌ها و آمار',
    engine: 'pyramid-net',
    summary: 'نمایش بازشده (گسترده) یک مربع و چهار مثلث جانبی و محاسبه زنده مساحت کل و حجم هرم.',
    conceptNote: 'مساحت کل هرم برابر مساحت قاعده به علاوه مجموع مساحت مثلث‌های جانبی است.',
  },
  {
    id: 'g8-tree-probability',
    title: 'نمودار درختی احتمال دو مرحله‌ای',
    grade: 'پایه هشتم',
    chapter: 'فصل ۸ هشتم و ۱ نهم',
    domain: 'احجام، مجموعه‌ها و آمار',
    engine: 'tree-probability',
    summary: 'تنظیم احتمال شاخه‌های مرحله اول و دوم و محاسبه ضرب احتمال در مسیرهای درختی.',
    conceptNote: 'در آزمایش‌های مستقل دو مرحله‌ای، احتمال هر مسیر برابر حاصل‌ضرب احتمال شاخه‌های آن مسیر است.',
  },
  {
    id: 'g8-range-outliers',
    title: 'دامنه تغییرات، چارک‌ها و اثر داده پرت',
    grade: 'پایه هشتم',
    chapter: 'فصل ۸ هشتم',
    domain: 'احجام، مجموعه‌ها و آمار',
    engine: 'range-outliers',
    summary: 'تنظیم یک نمره پرت و مشاهده تغییر سریع دامنه تغییرات (بیشترین منهای کمترین) و میانگین.',
    conceptNote: 'دامنه تغییرات برابر تفاضل بزرگ‌ترین و کوچک‌ترین داده است و به داده پرت بسیار حساس است.',
  },
  {
    id: 'g9-venn-complement',
    title: 'مجموعه مرجع، متمم (A′) و قانون دمورگان',
    grade: 'پایه نهم',
    chapter: 'فصل ۱ نهم',
    domain: 'احجام، مجموعه‌ها و آمار',
    engine: 'venn-complement',
    summary: 'تغییر اعضای A و B داخل مجموعه مرجع U = {1..10} و بررسی زنده برابری (A∪B)′ = A′∩B′.',
    conceptNote: 'متمم مجموعه A شامل همه اعضای مجموعه مرجع U است که در A نیستند.',
  },
  // ==================== 7. بیست آزمایشگاه پیشرفته تکمیلی (66–85) ====================
  {
    id: 'g7-order-of-operations',
    title: 'درخت اولویت عملیات ریاضی (پرانتز، توان، ضرب و جمع)',
    grade: 'پایه هفتم',
    chapter: 'فصل ۲ و ۷ هفتم',
    domain: 'اعداد و محور',
    engine: 'order-of-operations',
    summary: 'تغییر اعداد یک عبارت ترکیبی و مشاهده گام‌به‌گام ترتیب صحیح محاسبه و مقایسه با خطای رایج.',
    conceptNote: 'اولویت عملیات: ۱) پرانتز، ۲) توان، ۳) ضرب و تقسیم از چپ به راست، ۴) جمع و تفریق از چپ به راست.',
  },
  {
    id: 'g7-fraction-multiply-grid',
    title: 'ضرب کسرها با شبکه مساحتی رنگی',
    grade: 'پایه هفتم',
    chapter: 'فصل ۱ و ۲ هفتم',
    domain: 'اعداد و محور',
    engine: 'fraction-multiply-grid',
    summary: 'نمایش مساحتی ضرب دو کسر با هم‌پوشانی سطر و ستون‌های رنگی در مربع واحد.',
    conceptNote: 'در ضرب دو کسر، ناحیه مشترک دو رنگ نشان‌دهنده صورت و کل خانه‌ها نشان‌دهنده مخرج است.',
  },
  {
    id: 'g7-decimal-place-value',
    title: 'ارزش مکانی اعشاری و گرد کردن روی خط عدد',
    grade: 'پایه هفتم',
    chapter: 'فصل ۱ هفتم',
    domain: 'اعداد و محور',
    engine: 'decimal-place-value',
    summary: 'تجزیه عدد اعشاری به یکان، دهم، صدم و هزارم همراه با نمایش دقیق گرد کردن به نزدیک‌ترین دهم.',
    conceptNote: 'اگر رقم سمت راست مرتبه گرد کردن ۵ یا بیشتر باشد، یک واحد به مرتبه مورد نظر اضافه می‌شود.',
  },
  {
    id: 'g7-unit-converter-metric',
    title: 'پلکان تبدیل واحدهای طول، مساحت و حجم',
    grade: 'پایه هفتم',
    chapter: 'فصل ۶ هفتم',
    domain: 'احجام، مجموعه‌ها و آمار',
    engine: 'unit-converter-metric',
    summary: 'مشاهده ضرب یا تقسیم بر ۱۰، ۱۰۰ و ۱۰۰۰ روی پلکان واحدهای متریک (میلی‌متر تا کیلومتر).',
    conceptNote: 'در هر پله طول ضربدر ۱۰، در مساحت ضربدر ۱۰۰ و در حجم ضربدر ۱۰۰۰ انجام می‌شود.',
  },
  {
    id: 'g7-circle-pi-unroll',
    title: 'باز شدن محیط دایره و کشف عدد پی (π)',
    grade: 'پایه هفتم',
    chapter: 'فصل ۶ هفتم و ۹ هشتم',
    domain: 'هندسه مسطحه و دایره',
    engine: 'circle-pi-unroll',
    summary: 'چرخاندن دایره روی خط راست و مشاهده نسبت ثابت محیط به قطر یعنی حدود ۳/۱۴۱۶ برای هر شعاع.',
    conceptNote: 'نسبت محیط هر دایره به قطر آن همواره عددی ثابت و گنگ به نام π است: C = 2πr.',
  },
  {
    id: 'g7-clock-angles',
    title: 'آزمایشگاه زاویه میان عقربه‌های ساعت',
    grade: 'پایه هفتم',
    chapter: 'فصل ۴ هفتم',
    domain: 'هندسه مسطحه و دایره',
    engine: 'clock-angles',
    summary: 'تنظیم ساعت و دقیقه و محاسبه لحظه‌ای زاویه حاده یا منفرجه بین عقربه ساعت‌شمار و دقیقه‌شمار.',
    conceptNote: 'زاویه بین دو عقربه برابر |30H - 5.5M| است و اگر بیش از ۱۸۰ درجه شد از ۳۶۰ کم می‌شود.',
  },
  {
    id: 'g7-bar-pie-chart',
    title: 'تبدیل جدول فراوانی به نمودار دایره‌ای و ستونی',
    grade: 'پایه هفتم',
    chapter: 'فصل ۹ هفتم',
    domain: 'احجام، مجموعه‌ها و آمار',
    engine: 'bar-pie-chart',
    summary: 'تغییر فراوانی چهار دسته و مشاهده هم‌زمان زاویه مرکزی هر قطاع در نمودار دایره‌ای و درصد فراوانی.',
    conceptNote: 'زاویه هر قطاع در نمودار دایره‌ای برابر (فراوانی دسته ÷ کل داده‌ها) × ۳۶۰ درجه است.',
  },
  {
    id: 'g8-repeating-decimal',
    title: 'تبدیل کسر به اعشار مختوم یا متناوب',
    grade: 'پایه هشتم',
    chapter: 'فصل ۱ هشتم',
    domain: 'اعداد و محور',
    engine: 'repeating-decimal',
    summary: 'تعیین صورت و مخرج کسر و تشخیص خودکار مختوم یا متناوب بودن اعشار بر اساس عوامل اول مخرج.',
    conceptNote: 'اگر مخرج کسر ساده‌شده فقط عوامل اول ۲ و ۵ داشته باشد، نمایش اعشاری آن مختوم است.',
  },
  {
    id: 'g8-scientific-ops',
    title: 'ضرب و تقسیم عددها با نماد علمی',
    grade: 'پایه هشتم',
    chapter: 'فصل ۷ هشتم',
    domain: 'نظریه اعداد و توان',
    engine: 'scientific-ops',
    summary: 'محاسبه ضرب و تقسیم دو عدد بزرگ یا بسیار کوچک در نماد علمی همراه با استانداردسازی ضریب.',
    conceptNote: 'در ضرب نماد علمی، ضرایب در هم ضرب و توان‌های ۱۰ با هم جمع می‌شوند، سپس ضریب بین ۱ تا ۱۰ تنظیم می‌شود.',
  },
  {
    id: 'g8-polynomial-tiles',
    title: 'کاشی‌های جبری (جمع و تفریق چندجمله‌ای‌ها)',
    grade: 'پایه هشتم',
    chapter: 'فصل ۴ هشتم',
    domain: 'جبر، معادله و اتحاد',
    engine: 'polynomial-tiles',
    summary: 'چیدن کاشی‌های x²، x و واحد برای درک بصری ساده‌سازی جملات متشابه در عبارات جبری.',
    conceptNote: 'فقط جملات متشابه (با قسمت حرفی یکسان) را می‌توان با هم جمع یا تفریق کرد.',
  },
  {
    id: 'g8-translation-rotation',
    title: 'انتقال و دوران شکل در صفحه مختصات',
    grade: 'پایه هشتم',
    chapter: 'فصل ۵ هشتم',
    domain: 'مختصات، بردار و خط',
    engine: 'translation-rotation',
    summary: 'اعمال بردار انتقال (dx, dy) و زاویه دوران حول مبدأ روی یک مثلث و مشاهده حفظ اندازه و شکل.',
    conceptNote: 'انتقال و دوران تبدیل‌های همنهشتی هستند و طول اضلاع و اندازه زوایا را دقیقاً حفظ می‌کنند.',
  },
  {
    id: 'g8-median-altitude',
    title: 'میانه، ارتفاع و مرکز ثقل مثلث',
    grade: 'پایه هشتم',
    chapter: 'فصل ۶ هشتم',
    domain: 'هندسه مسطحه و دایره',
    engine: 'median-altitude',
    summary: 'جابه‌جایی رأس بالای مثلث و رصد هم‌رس بودن میانه‌ها در مرکز ثقل (G) و موقعیت ارتفاع.',
    conceptNote: 'سه میانه هر مثلث در یک نقطه به نام مرکز ثقل هم‌رس‌اند که هر میانه را به نسبت ۲ به ۱ تقسیم می‌کند.',
  },
  {
    id: 'g8-inscribed-quad',
    title: 'چهارضلعی محاطی در دایره و زوایای روبه‌رو',
    grade: 'پایه هشتم',
    chapter: 'فصل ۹ هشتم',
    domain: 'هندسه مسطحه و دایره',
    engine: 'inscribed-quad',
    summary: 'جابه‌جایی رئوس چهارضلعی روی محیط دایره و مشاهده زنده مکمل بودن زوایای روبه‌رو (۱۸۰ درجه).',
    conceptNote: 'در هر چهارضلعی محاطی، مجموع هر جفت زاویه روبه‌رو همواره برابر ۱۸۰ درجه است.',
  },
  {
    id: 'g8-stem-leaf-plot',
    title: 'نمودار ساقه و برگ و میانه داده‌ها',
    grade: 'پایه هشتم',
    chapter: 'فصل ۸ هشتم',
    domain: 'احجام، مجموعه‌ها و آمار',
    engine: 'stem-leaf-plot',
    summary: 'مرتب‌سازی خودکار نمرات کلاس در جدول ساقه و برگ و محاسبه سریع میانه، مد و میانگین.',
    conceptNote: 'نمودار ساقه و برگ شکل توزیع داده‌ها را نشان می‌دهد بدون اینکه مقدار دقیق هیچ داده‌ای حذف شود.',
  },
  {
    id: 'g9-set-intervals-ops',
    title: 'اشتراک، اجتماع و تفاضل بازه‌های حقیقی',
    grade: 'پایه نهم',
    chapter: 'فصل ۲ نهم',
    domain: 'اعداد و محور',
    engine: 'set-intervals-ops',
    summary: 'تنظیم کران‌های باز یا بسته دو بازه A و B روی محور حقیقی و مشاهده زنده A∩B، A∪B و A-B.',
    conceptNote: 'دایره توپر یعنی کران عضو بازه است [ ] و دایره توخالی یعنی کران عضو بازه نیست ( ).',
  },
  {
    id: 'g9-common-term-identity',
    title: 'تجسم هندسی اتحاد جمله مشترک (x+a)(x+b)',
    grade: 'پایه نهم',
    chapter: 'فصل ۵ نهم',
    domain: 'جبر، معادله و اتحاد',
    engine: 'common-term-identity',
    summary: 'تقسیم مستطیل به ابعاد (x+a) و (x+b) به چهار قطعه برای اثبات بصری x² + (a+b)x + ab.',
    conceptNote: 'در اتحاد جمله مشترک، ضریب x برابر جمع دو عدد و جمله ثابت برابر حاصل‌ضرب دو عدد است.',
  },
  {
    id: 'g9-cube-sum-visual',
    title: 'آزمایشگاه اتحادهای مکعب و چاق و لاغر',
    grade: 'پایه نهم',
    chapter: 'فصل ۵ نهم',
    domain: 'جبر، معادله و اتحاد',
    engine: 'cube-sum-visual',
    summary: 'مقایسه عددی و جبری (a+b)³ با a³+b³ و بررسی تجزیه مجموع و تفاضل مکعب‌ها.',
    conceptNote: 'توجه کنید که (a+b)³ ≠ a³+b³ است؛ بلکه a³ + 3a²b + 3ab² + b³ می‌شود.',
  },
  {
    id: 'g9-trig-right-triangle',
    title: 'نسبت‌های مثلثاتی در مثلث قائم‌الزاویه (sin, cos, tan)',
    grade: 'پایه نهم',
    chapter: 'فصل ۳ و ۶ نهم (تکمیلی)',
    domain: 'هندسه مسطحه و دایره',
    engine: 'trig-right-triangle',
    summary: 'تغییر زاویه حاده و طول وتر و مشاهده ثابت ماندن نسبت‌های ضلع مقابل، مجاور و وتر در مثلث‌های متشابه.',
    conceptNote: 'به دلیل تشابه مثلث‌های قائم‌الزاویه با زاویه حاده برابر، نسبت‌های sin، cos و tan فقط به زاویه بستگی دارند.',
  },
  {
    id: 'g9-line-from-two-points',
    title: 'ساخت معادله خط از روی دو نقطه (y = mx + b)',
    grade: 'پایه نهم',
    chapter: 'فصل ۶ نهم',
    domain: 'مختصات، بردار و خط',
    engine: 'line-from-two-points',
    summary: 'تنظیم مختصات دو نقطه A و B و مشاهده محاسبه گام‌به‌گام شیب، عرض از مبدأ و رسم خط گذرنده.',
    conceptNote: 'ابتدا شیب m = (y₂ - y₁)/(x₂ - x₁) را می‌یابیم، سپس با جایگذاری یک نقطه عرض از مبدأ b به‌دست می‌آید.',
  },
  {
    id: 'g9-frustum-slice',
    title: 'مقطع مخروط و حجم مخروط ناقص',
    grade: 'پایه نهم',
    chapter: 'فصل ۸ نهم',
    domain: 'احجام، مجموعه‌ها و آمار',
    engine: 'frustum-slice',
    summary: 'برش افقی یک مخروط در ارتفاع دلخواه و مقایسه شعاع، مساحت مقطع و حجم مخروط بالایی و ناقص پایینی.',
    conceptNote: 'حجم مخروط ناقص از تفاضل حجم مخروط بزرگ و مخروط کوچک بریده‌شده به‌دست می‌آید.',
  },
];

// Map legacy lab IDs smoothly to our 85-lab catalog
const LEGACY_LAB_MAP: Record<string, string> = {
  lines: 'g9-linear-system',
  pythagoras: 'g8-pythagoras',
  vectors: 'g8-vectors-sum',
  venn: 'g9-venn-ops',
  'polygons-prob': 'g8-polygons-angles',
};

export function resolveLabId(input?: string): string {
  if (!input) return 'g8-pythagoras';
  const mapped = LEGACY_LAB_MAP[input] || input;
  return MATH_LABS_CATALOG.some((l) => l.id === mapped) ? mapped : MATH_LABS_CATALOG[0].id;
}
