import type { MiddleSchoolGrade } from './curriculumData';

export type GameEngineType =
  | 'speed_arena'
  | 'memory_match'
  | 'grid_hunter'
  | 'target_builder'
  | 'visual_sniper'
  | 'logic_defuser';

export interface MathGameMeta {
  id: string;
  title: string;
  subtitle: string;
  gradeLevel: MiddleSchoolGrade;
  chapter: string;
  engine: GameEngineType;
  engineLabel: string;
  accent: 'blue' | 'emerald' | 'amber' | 'violet' | 'rose' | 'cyan';
  durationSec: number;
  howToPlay: string;
}

export const ENGINE_LABELS: Record<GameEngineType, string> = {
  speed_arena: 'میدان سرعت',
  memory_match: 'کارت‌های حافظه',
  grid_hunter: 'جدول شکارچی ۴×۴',
  target_builder: 'کارگاه عدد هدف',
  visual_sniper: 'شکار تصویری SVG',
  logic_defuser: 'خنثی‌سازی رمز',
};

export const MATH_GAMES_CATALOG: MathGameMeta[] = [
  // ==================== GRADE 7 (8 GAMES) ====================
  {
    id: 'g7-integer-blitz',
    title: 'نبرد عددهای صحیح',
    subtitle: 'جمع، تفریق و ضرب اعداد مثبت و منفی با سرعت بالا',
    gradeLevel: 'پایه هفتم',
    chapter: 'فصل ۲: عددهای صحیح',
    engine: 'speed_arena',
    engineLabel: ENGINE_LABELS.speed_arena,
    accent: 'blue',
    durationSec: 60,
    howToPlay: 'در ۶۰ ثانیه تا می‌توانید عبارت‌های عددهای صحیح را سریع و دقیق حل کنید و ضریب امتیاز (کمبو) بسازید.',
  },
  {
    id: 'g7-linear-eq-rush',
    title: 'شکار معادله خطی',
    subtitle: 'یافتن مقدار x در معادلات یک‌مجهولی پایه هفتم',
    gradeLevel: 'پایه هفتم',
    chapter: 'فصل ۳: جبر و معادله',
    engine: 'speed_arena',
    engineLabel: ENGINE_LABELS.speed_arena,
    accent: 'violet',
    durationSec: 60,
    howToPlay: 'مقدار مجهول x را در هر معادله پیدا کرده و روی گزینه درست کلیک کنید.',
  },
  {
    id: 'g7-fraction-memory',
    title: 'کارت‌های کسر هم‌ارز',
    subtitle: 'جفت‌کردن کسرها، اعداد اعشاری و درصدهای برابر',
    gradeLevel: 'پایه هفتم',
    chapter: 'فصل ۲ و ۵: کسر و تناسب',
    engine: 'memory_match',
    engineLabel: ENGINE_LABELS.memory_match,
    accent: 'emerald',
    durationSec: 90,
    howToPlay: 'کارت‌ها را برگردانید و هر کسر را با مقدار هم‌ارز (ساده‌شده یا اعشاری) آن جفت کنید.',
  },
  {
    id: 'g7-angle-memory',
    title: 'حافظه زاویه‌های هندسی',
    subtitle: 'جفت‌یابی زاویه‌های متمم، مکمل و متقابل به رأس',
    gradeLevel: 'پایه هفتم',
    chapter: 'فصل ۴: هندسه و استدلال',
    engine: 'memory_match',
    engineLabel: ENGINE_LABELS.memory_match,
    accent: 'amber',
    durationSec: 90,
    howToPlay: 'هر توصیف هندسی (مثل متمم ۳۵°) را با اندازه زاویه متناظر آن جفت کنید.',
  },
  {
    id: 'g7-prime-hunter',
    title: 'شکارچی اعداد اول',
    subtitle: 'یافتن همه اعداد اول در جدول ۴×۴ بدون کلیک روی عدد مرکب',
    gradeLevel: 'پایه هفتم',
    chapter: 'فصل ۵: شمارنده‌ها و اعداد اول',
    engine: 'grid_hunter',
    engineLabel: ENGINE_LABELS.grid_hunter,
    accent: 'rose',
    durationSec: 75,
    howToPlay: 'روی همه خانه‌هایی که عدد اول هستند کلیک کنید. از اعداد مرکب و عدد ۱ دوری کنید!',
  },
  {
    id: 'g7-divisibility-farm',
    title: 'مزرعه مضرب‌ها و بخش‌پذیری',
    subtitle: 'شکار سریع مضرب‌های ۳، ۴، ۵ و ۹ در جدول تعاملی',
    gradeLevel: 'پایه هفتم',
    chapter: 'فصل ۵: بخش‌پذیری و شمارنده‌ها',
    engine: 'grid_hunter',
    engineLabel: ENGINE_LABELS.grid_hunter,
    accent: 'cyan',
    durationSec: 75,
    howToPlay: 'قاعده بخش‌پذیری بالای صفحه را بخوانید و همه مضرب‌های درست داخل جدول را پیدا کنید.',
  },
  {
    id: 'g7-target-sum',
    title: 'کارگاه عدد هدف صحیح',
    subtitle: 'انتخاب ترکیب درست از کارت‌های مثبت و منفی برای رسیدن به هدف',
    gradeLevel: 'پایه هفتم',
    chapter: 'فصل ۲: عددهای صحیح',
    engine: 'target_builder',
    engineLabel: ENGINE_LABELS.target_builder,
    accent: 'blue',
    durationSec: 90,
    howToPlay: 'با انتخاب چند کاشی عددی، مجموع آن‌ها را دقیقاً برابر عدد هدف بالای صفحه بسازید.',
  },
  {
    id: 'g7-coord-sniper',
    title: 'مختصات‌یاب فضایی',
    subtitle: 'نشانه‌گیری مستقیم نقطه (x , y) روی صفحه مختصات دکارتی',
    gradeLevel: 'پایه هفتم',
    chapter: 'فصل ۷: بردار و مختصات',
    engine: 'visual_sniper',
    engineLabel: ENGINE_LABELS.visual_sniper,
    accent: 'emerald',
    durationSec: 75,
    howToPlay: 'مختصات خواسته شده (x , y) را بخوانید و دقیقاً روی همان تقاطع در صفحه مختصات کلیک کنید.',
  },

  // ==================== GRADE 8 (8 GAMES) ====================
  {
    id: 'g8-power-root-blitz',
    title: 'مسابقه توان و رادیکال',
    subtitle: 'محاسبه سریع توان‌ها و جذرهای کامل پایه هشتم',
    gradeLevel: 'پایه هشتم',
    chapter: 'فصل ۷: توان و جذر',
    engine: 'speed_arena',
    engineLabel: ENGINE_LABELS.speed_arena,
    accent: 'amber',
    durationSec: 60,
    howToPlay: 'حاصل عبارات توانی و رادیکالی را پیش از پایان زمان انتخاب کنید و رکورد بزنید.',
  },
  {
    id: 'g8-pythagoras-memory',
    title: 'حافظه فیثاغورس',
    subtitle: 'جفت‌کردن اضلاع قائمه مثلث قائم‌الزاویه با وتر متناظر',
    gradeLevel: 'پایه هشتم',
    chapter: 'فصل ۶: مثلث و قضیه فیثاغورس',
    engine: 'memory_match',
    engineLabel: ENGINE_LABELS.memory_match,
    accent: 'blue',
    durationSec: 90,
    howToPlay: 'هر جفت ضلع قائمه (مانند ۶ و ۸) را با وتر درست آن (۱۰) جفت کنید.',
  },
  {
    id: 'g8-rational-hunter',
    title: 'شکار عددهای گویا و کامل',
    subtitle: 'تشخیص اعداد گویا و مجذورهای کامل در جدول ۴×۴',
    gradeLevel: 'پایه هشتم',
    chapter: 'فصل ۱ و ۷: عددهای گویا و جذر',
    engine: 'grid_hunter',
    engineLabel: ENGINE_LABELS.grid_hunter,
    accent: 'violet',
    durationSec: 75,
    howToPlay: 'در هر مرحله دقیقاً خانه‌هایی را انتخاب کنید که با شرط عددی (گویا یا مجذور کامل) مطابقت دارند.',
  },
  {
    id: 'g8-fraction-balance',
    title: 'ترازوی کسرها و گویاها',
    subtitle: 'ساختن عدد هدف با جمع دقیق کسرهای هم‌مخرج و ناهم‌مخرج',
    gradeLevel: 'پایه هشتم',
    chapter: 'فصل ۱: عددهای گویا',
    engine: 'target_builder',
    engineLabel: ENGINE_LABELS.target_builder,
    accent: 'emerald',
    durationSec: 90,
    howToPlay: 'کاشی‌های کسری را طوری انتخاب کنید که مجموع آن‌ها دقیقاً برابر عدد هدف شود.',
  },
  {
    id: 'g8-gcd-lcm-tower',
    title: 'برج ب.م.م و ک.م.م',
    subtitle: 'ساختن مضرب یا شمارنده مشترک هدف با انتخاب کاشی‌های درست',
    gradeLevel: 'پایه هشتم',
    chapter: 'فصل ۱ و مرور هفتم: شمارنده‌ها',
    engine: 'target_builder',
    engineLabel: ENGINE_LABELS.target_builder,
    accent: 'cyan',
    durationSec: 90,
    howToPlay: 'دو یا سه کاشی عددی را انتخاب کنید که حاصل‌جمع یا مقدار آن‌ها دقیقاً پاسخ مسئله باشد.',
  },
  {
    id: 'g8-laser-protractor',
    title: 'زاویه‌سنج لیزری',
    subtitle: 'تنظیم دقیق پرتو لیزر روی نقاله تعاملی برای ساخت زاویه هدف',
    gradeLevel: 'پایه هشتم',
    chapter: 'فصل ۳ و ۹: چندضلعی‌ها و دایره',
    engine: 'visual_sniper',
    engineLabel: ENGINE_LABELS.visual_sniper,
    accent: 'rose',
    durationSec: 75,
    howToPlay: 'اسلایدر زاویه را حرکت دهید تا پرتو لیزر دقیقاً روی زاویه خواسته‌شده قرار بگیرد و شلیک کنید!',
  },
  {
    id: 'g8-polygon-area-sniper',
    title: 'مساحت‌ساز چندضلعی‌ها',
    subtitle: 'ساخت مستطیل و مثلث روی شبکه شطرنجی با مساحت دقیق هدف',
    gradeLevel: 'پایه هشتم',
    chapter: 'فصل ۳ و ۶: مساحت و هندسه',
    engine: 'visual_sniper',
    engineLabel: ENGINE_LABELS.visual_sniper,
    accent: 'amber',
    durationSec: 80,
    howToPlay: 'با تنظیم طول و عرض شکل روی صفحه شطرنجی، دقیقاً مساحت هدف را بسازید و ثبت کنید.',
  },
  {
    id: 'g8-probability-vault',
    title: 'گردونه احتمال و تاس',
    subtitle: 'خنثی‌سازی گاوصندوق ۵ مرحله‌ای با محاسبه دقیق احتمال‌ها',
    gradeLevel: 'پایه هشتم',
    chapter: 'فصل ۸: آمار و احتمال',
    engine: 'logic_defuser',
    engineLabel: ENGINE_LABELS.logic_defuser,
    accent: 'violet',
    durationSec: 90,
    howToPlay: 'شما ۳ جان دارید! احتمال رخداد تاس، سکه و کیسه مهره‌ها را حساب کنید و ۵ قفل را باز کنید.',
  },

  // ==================== GRADE 9 (8 GAMES) ====================
  {
    id: 'g9-identities-blitz',
    title: 'چالش اتحادهای جبری',
    subtitle: 'گسترش و تجزیه سریع اتحاد مربع، مزدوج و جمله مشترک',
    gradeLevel: 'پایه نهم',
    chapter: 'فصل ۵: عبارت‌های جبری و اتحادها',
    engine: 'speed_arena',
    engineLabel: ENGINE_LABELS.speed_arena,
    accent: 'rose',
    durationSec: 60,
    howToPlay: 'در ۶۰ ثانیه حاصل اتحادها و تجزیه‌های پایه نهم را سریع و بی‌غلط تشخیص دهید.',
  },
  {
    id: 'g9-sets-memory',
    title: 'جفت‌یابی مجموعه‌ها',
    subtitle: 'جفت‌کردن عملیات اجتماع، اشتراک و تفاضل مجموعه‌ها با حاصلشان',
    gradeLevel: 'پایه نهم',
    chapter: 'فصل ۱: مجموعه‌ها',
    engine: 'memory_match',
    engineLabel: ENGINE_LABELS.memory_match,
    accent: 'cyan',
    durationSec: 90,
    howToPlay: 'هر عملیات مجموعه‌ای (مثل A ∩ B) را با مجموعه پاسخ دقیق آن جفت کنید.',
  },
  {
    id: 'g9-scientific-hunter',
    title: 'تله توان منفی و نماد علمی',
    subtitle: 'شکار عبارات هم‌ارز توان منفی و نماد علمی استاندارد در جدول ۴×۴',
    gradeLevel: 'پایه نهم',
    chapter: 'فصل ۴: توان و ریشه',
    engine: 'grid_hunter',
    engineLabel: ENGINE_LABELS.grid_hunter,
    accent: 'blue',
    durationSec: 75,
    howToPlay: 'همه خانه‌هایی را پیدا کنید که با نماد علمی استاندارد یا شرط توانی داده‌شده مطابقت دارند.',
  },
  {
    id: 'g9-abs-value-builder',
    title: 'رمزگشای قدر مطلق',
    subtitle: 'ترکیب عبارات قدر مطلقی و حقیقی برای رسیدن به عدد هدف',
    gradeLevel: 'پایه نهم',
    chapter: 'فصل ۲: عددهای حقیقی',
    engine: 'target_builder',
    engineLabel: ENGINE_LABELS.target_builder,
    accent: 'violet',
    durationSec: 90,
    howToPlay: 'کاشی‌های قدرمطلقی را انتخاب کنید که مجموع مقادیرشان دقیقاً برابر هدف شود.',
  },
  {
    id: 'g9-slope-line-sniper',
    title: 'شکارچی شیب و خط',
    subtitle: 'انتخاب نقطه دوم روی خط با شیب و عرض از مبدأ داده‌شده در صفحه مختصات',
    gradeLevel: 'پایه نهم',
    chapter: 'فصل ۶: خط و معادلات خطی',
    engine: 'visual_sniper',
    engineLabel: ENGINE_LABELS.visual_sniper,
    accent: 'blue',
    durationSec: 80,
    howToPlay: 'معادله خط y = mx + b را ببینید و نقطه‌ای روی محور مختصات کلیک کنید که دقیقاً روی این خط قرار دارد!',
  },
  {
    id: 'g9-pattern-defuser',
    title: 'رمزگشای الگوها و دنباله‌ها',
    subtitle: 'پیدا کردن جمله گمشده الگوهای خطی و درجه دوم برای باز کردن قفل',
    gradeLevel: 'پایه نهم',
    chapter: 'فصل ۱ و مرور جبر: الگوهای عددی',
    engine: 'logic_defuser',
    engineLabel: ENGINE_LABELS.logic_defuser,
    accent: 'emerald',
    durationSec: 90,
    howToPlay: 'الگوی اعداد را کشف کنید و رمز ۵ مرحله‌ای گاوصندوق را بدون از دست دادن جان‌ها باز کنید.',
  },
  {
    id: 'g9-thales-defuser',
    title: 'نبرد تالس و تشابه',
    subtitle: 'محاسبه اضلاع مجهول و نسبت مساحت مثلث‌های متشابه',
    gradeLevel: 'پایه نهم',
    chapter: 'فصل ۳: استدلال و اثبات در هندسه',
    engine: 'logic_defuser',
    engineLabel: ENGINE_LABELS.logic_defuser,
    accent: 'amber',
    durationSec: 90,
    howToPlay: 'با کمک قضیه تالس و نسبت تشابه، طول ضلع مجهول را در ۵ مأموریت هندسی پیدا کنید.',
  },
  {
    id: 'g9-volume-engineer',
    title: 'مهندس احجام هندسی',
    subtitle: 'محاسبه حجم و مساحت کره، مخروط، هرم و استوانه در مأموریت مهندسی',
    gradeLevel: 'پایه نهم',
    chapter: 'فصل ۸: حجم و مساحت',
    engine: 'logic_defuser',
    engineLabel: ENGINE_LABELS.logic_defuser,
    accent: 'cyan',
    durationSec: 90,
    howToPlay: 'با فرمول‌های حجم کره، استوانه و مخروط ۵ مرحله مهندسی را با دقت حل کنید.',
  },
];

// ==================== ENGINE ROUND TYPES ====================

export interface SpeedRound {
  prompt: string;
  mathExpr?: string;
  options: string[];
  correctIndex: number;
  hint: string;
}

export interface MemoryCard {
  uid: string;
  pairId: string;
  label: string;
}

export interface GridHuntRound {
  ruleTitle: string;
  ruleHint: string;
  cells: Array<{ id: string; label: string; isTarget: boolean }>;
  targetCount: number;
}

export interface TargetBuilderRound {
  prompt: string;
  targetLabel: string;
  targetValue: number;
  tiles: Array<{ id: string; label: string; value: number }>;
  solutionHint: string;
}

export interface VisualSniperRound {
  mode: 'coord_point' | 'angle_laser' | 'area_rect' | 'slope_line';
  prompt: string;
  hint: string;
  // coord_point / slope_line
  targetX?: number;
  targetY?: number;
  lineM?: number;
  lineB?: number;
  // angle_laser
  targetAngle?: number;
  toleranceDeg?: number;
  // area_rect
  targetArea?: number;
  areaShape?: 'rect' | 'triangle';
}

export interface LogicDefuserRound {
  stageBadge: string;
  prompt: string;
  formulaHint: string;
  options: string[];
  correctIndex: number;
}

// ==================== DETERMINISTIC HELPERS ====================

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeNumericOptions(correct: number, step = 1): { options: string[]; correctIndex: number } {
  const set = new Set<number>([correct]);
  const deltas = [step, -step, step * 2, -step * 2, step * 3, -step * 3, 4, -4, 5, -5];
  for (const d of shuffle(deltas)) {
    if (set.size >= 4) break;
    set.add(correct + d);
  }
  const sorted = shuffle(Array.from(set)).map(String);
  return { options: sorted, correctIndex: sorted.indexOf(String(correct)) };
}

function isPrime(n: number): boolean {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i += 1) {
    if (n % i === 0) return false;
  }
  return true;
}

// ==================== 1. SPEED ARENA GENERATOR ====================

export function generateSpeedRound(gameId: string, level = 1): SpeedRound {
  if (gameId === 'g7-integer-blitz') {
    const a = randInt(-12 - level * 2, 12 + level * 2);
    const b = randInt(-10 - level, 10 + level);
    const opRoll = randInt(0, 2);
    if (opRoll === 0) {
      const ans = a + b;
      const { options, correctIndex } = makeNumericOptions(ans, 1);
      return {
        prompt: 'حاصل جمع عددهای صحیح را بیابید:',
        mathExpr: `(${a}) + (${b}) = ?`,
        options,
        correctIndex,
        hint: 'در جمع هم‌علامت‌ها جمع و در مختلف‌العلامت‌ها تفاضل می‌گیریم.',
      };
    }
    if (opRoll === 1) {
      const ans = a - b;
      const { options, correctIndex } = makeNumericOptions(ans, 2);
      return {
        prompt: 'حاصل تفریق عددهای صحیح را بیابید:',
        mathExpr: `(${a}) - (${b}) = ?`,
        options,
        correctIndex,
        hint: 'تفریق را به جمع با قرینه عدد دوم تبدیل کنید.',
      };
    }
    const x = randInt(-9, 9);
    const y = randInt(-8, 8);
    const ans = x * y;
    const { options, correctIndex } = makeNumericOptions(ans, Math.max(2, Math.abs(x) || 2));
    return {
      prompt: 'حاصل ضرب عددهای صحیح را بیابید:',
      mathExpr: `(${x}) × (${y}) = ?`,
      options,
      correctIndex,
      hint: 'ضرب دو عدد هم‌علامت مثبت و مختلف‌العلامت منفی است.',
    };
  }

  if (gameId === 'g7-linear-eq-rush') {
    const x = randInt(-8, 12);
    const a = randInt(2, 6);
    const b = randInt(-12, 12);
    const rhs = a * x + b;
    const signB = b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`;
    const { options, correctIndex } = makeNumericOptions(x, 1);
    return {
      prompt: 'مقدار مجهول x در معادله زیر چیست؟',
      mathExpr: `${a}x ${signB} = ${rhs}`,
      options,
      correctIndex,
      hint: `ابتدا ${b >= 0 ? b : Math.abs(b)} را به طرف دیگر ببرید و سپس بر ${a} تقسیم کنید.`,
    };
  }

  if (gameId === 'g8-power-root-blitz') {
    const roll = randInt(0, 2);
    if (roll === 0) {
      const base = randInt(2, 5);
      const exp = base <= 3 ? randInt(2, 4) : randInt(2, 3);
      const ans = base ** exp;
      const { options, correctIndex } = makeNumericOptions(ans, base);
      return {
        prompt: 'مقدار عبارت توانی زیر چند است؟',
        mathExpr: `${base}^${exp} = ?`,
        options,
        correctIndex,
        hint: `عدد ${base} را ${exp} بار در خودش ضرب کنید.`,
      };
    }
    if (roll === 1) {
      const r = randInt(3, 15);
      const sq = r * r;
      const { options, correctIndex } = makeNumericOptions(r, 1);
      return {
        prompt: 'حاصل جذر دقیق زیر چند است؟',
        mathExpr: `√${sq} = ?`,
        options,
        correctIndex,
        hint: `چه عدد مثبتی به توان ۲ برابر ${sq} می‌شود؟`,
      };
    }
    const r1 = randInt(2, 9);
    const r2 = randInt(2, 9);
    const ans = r1 + r2;
    const { options, correctIndex } = makeNumericOptions(ans, 1);
    return {
      prompt: 'حاصل مجموع دو رادیکال را محاسبه کنید:',
      mathExpr: `√${r1 * r1} + √${r2 * r2} = ?`,
      options,
      correctIndex,
      hint: 'ابتدا جذر هر عدد را جداگانه حساب کرده و سپس جمع کنید.',
    };
  }

  // g9-identities-blitz (default for speed_arena)
  const type = randInt(0, 2);
  if (type === 0) {
    const k = randInt(2, 8);
    const correct = `x² + ${2 * k}x + ${k * k}`;
    const opts = shuffle([
      correct,
      `x² + ${k}x + ${k * k}`,
      `x² + ${2 * k}x + ${2 * k}`,
      `x² - ${2 * k}x + ${k * k}`,
    ]);
    return {
      prompt: 'گسترش اتحاد مربع مجموع زیر کدام است؟',
      mathExpr: `(x + ${k})² = ?`,
      options: opts,
      correctIndex: opts.indexOf(correct),
      hint: '(a + b)² = a² + 2ab + b²',
    };
  }
  if (type === 1) {
    const k = randInt(2, 9);
    const correct = `x² - ${k * k}`;
    const opts = shuffle([correct, `x² + ${k * k}`, `x² - ${2 * k}`, `x² - ${2 * k}x + ${k * k}`]);
    return {
      prompt: 'حاصل اتحاد مزدوج زیر کدام است؟',
      mathExpr: `(x - ${k})(x + ${k}) = ?`,
      options: opts,
      correctIndex: opts.indexOf(correct),
      hint: '(a - b)(a + b) = a² - b²',
    };
  }
  const p = randInt(2, 6);
  const q = randInt(1, 5);
  const correct = `x² + ${p + q}x + ${p * q}`;
  const opts = shuffle([
    correct,
    `x² + ${p * q}x + ${p + q}`,
    `x² + ${p + q}x + ${p + q}`,
    `x² - ${p + q}x + ${p * q}`,
  ]);
  return {
    prompt: 'حاصل اتحاد جمله مشترک زیر کدام است؟',
    mathExpr: `(x + ${p})(x + ${q}) = ?`,
    options: opts,
    correctIndex: opts.indexOf(correct),
    hint: '(x + a)(x + b) = x² + (a + b)x + ab',
  };
}

// ==================== 2. MEMORY MATCH DECK GENERATOR ====================

export function generateMemoryDeck(gameId: string): MemoryCard[] {
  let pairs: Array<[string, string]> = [];

  if (gameId === 'g7-fraction-memory') {
    pairs = [
      ['1/2', '0.5'],
      ['3/4', '0.75'],
      ['1/4', '25%'],
      ['2/5', '0.4'],
      ['3/5', '60%'],
      ['6/8', '3/4 = 75%'],
    ];
    // Avoid collision on 3/4 label: use clean distinct pairs
    pairs = [
      ['1/2', '0.5'],
      ['3/4', '75%'],
      ['1/4', '0.25'],
      ['2/5', '40%'],
      ['3/5', '0.6'],
      ['9/12', '3/4'],
    ];
  } else if (gameId === 'g7-angle-memory') {
    pairs = [
      ['متمم 30°', '60°'],
      ['متمم 45°', '45°'],
      ['مکمل 110°', '70°'],
      ['مکمل 65°', '115°'],
      ['زاویه قائمه', '90°'],
      ['نیم‌صفحه', '180°'],
    ];
  } else if (gameId === 'g8-pythagoras-memory') {
    pairs = [
      ['قائمه 3 و 4', 'وتر = 5'],
      ['قائمه 6 و 8', 'وتر = 10'],
      ['قائمه 5 و 12', 'وتر = 13'],
      ['قائمه 8 و 15', 'وتر = 17'],
      ['قائمه 9 و 12', 'وتر = 15'],
      ['قائمه 7 و 24', 'وتر = 25'],
    ];
  } else {
    // g9-sets-memory
    pairs = [
      ['{1,2} ∪ {2,3}', '{1, 2, 3}'],
      ['{1,2,4} ∩ {2,4,5}', '{2, 4}'],
      ['{1,3,5} - {3}', '{1, 5}'],
      ['تعداد زیرمجموعه {a,b,c}', '8'],
      ['A ∩ ∅', '∅'],
      ['{2,4} ∪ ∅', '{2, 4}'],
    ];
  }

  const cards: MemoryCard[] = [];
  pairs.forEach(([a, b], idx) => {
    const pairId = `p-${idx}`;
    cards.push({ uid: `${pairId}-a`, pairId, label: a });
    cards.push({ uid: `${pairId}-b`, pairId, label: b });
  });
  return shuffle(cards);
}

// ==================== 3. GRID HUNTER 4×4 GENERATOR ====================

export function generateGridHunt(gameId: string): GridHuntRound {
  if (gameId === 'g7-prime-hunter') {
    const primes = shuffle([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43]).slice(0, 6);
    const nonPrimes = shuffle([1, 4, 6, 8, 9, 12, 14, 15, 16, 18, 21, 25, 27, 33, 35, 39]).slice(
      0,
      10
    );
    const cells = shuffle([
      ...primes.map((n, i) => ({ id: `p-${i}-${n}`, label: String(n), isTarget: true })),
      ...nonPrimes.map((n, i) => ({ id: `c-${i}-${n}`, label: String(n), isTarget: false })),
    ]);
    return {
      ruleTitle: 'همه ۶ عدد اول جدول را شکار کنید!',
      ruleHint: 'عدد اول دقیقاً ۲ شمارنده دارد (۱ و خودش). عدد ۱ اول نیست!',
      cells,
      targetCount: primes.length,
    };
  }

  if (gameId === 'g7-divisibility-farm') {
    const divisor = shuffle([3, 4, 5, 9])[0];
    const targets: number[] = [];
    const decoys: number[] = [];
    const pool = shuffle(Array.from({ length: 75 }, (_, i) => i + 12));
    for (const n of pool) {
      if (n % divisor === 0 && targets.length < 6) targets.push(n);
      else if (n % divisor !== 0 && decoys.length < 10) decoys.push(n);
      if (targets.length === 6 && decoys.length === 10) break;
    }
    const cells = shuffle([
      ...targets.map((n, i) => ({ id: `t-${i}-${n}`, label: String(n), isTarget: true })),
      ...decoys.map((n, i) => ({ id: `d-${i}-${n}`, label: String(n), isTarget: false })),
    ]);
    return {
      ruleTitle: `همه ۶ عدد بخش‌پذیر بر ${divisor} را انتخاب کنید!`,
      ruleHint:
        divisor === 3 || divisor === 9
          ? `مجموع ارقام باید بر ${divisor} بخش‌پذیر باشد.`
          : divisor === 5
          ? 'رقم یکان باید ۰ یا ۵ باشد.'
          : 'دو رقم سمت راست باید بر ۴ بخش‌پذیر باشد.',
      cells,
      targetCount: targets.length,
    };
  }

  if (gameId === 'g8-rational-hunter') {
    const targets = shuffle(['√9', '√16', '√25', '√49', '-3/4', '0.25', '√81', '5/2']).slice(0, 6);
    const decoys = shuffle([
      '√2',
      '√3',
      '√5',
      '√7',
      '√10',
      '√11',
      'π',
      '√15',
      '√19',
      '√21',
      '√23',
      '√29',
    ]).slice(0, 10);
    const cells = shuffle([
      ...targets.map((label, i) => ({ id: `r-${i}`, label, isTarget: true })),
      ...decoys.map((label, i) => ({ id: `ir-${i}`, label, isTarget: false })),
    ]);
    return {
      ruleTitle: 'همه ۶ عدد گویا (Rational) را شکار کنید!',
      ruleHint: 'کسرها، اعشاری‌های متناهی و جذرهای کامل عدد گویا هستند؛ √2 و π گنگ‌اند.',
      cells,
      targetCount: targets.length,
    };
  }

  // g9-scientific-hunter
  const targets = shuffle([
    '2.5 × 10⁴',
    '1.2 × 10⁻³',
    '9.9 × 10⁶',
    '4 × 10⁻⁵',
    '7.1 × 10²',
    '3.05 × 10⁸',
    '1 × 10⁻²',
  ]).slice(0, 6);
  const decoys = shuffle([
    '12 × 10³',
    '0.4 × 10⁵',
    '25 × 10⁻²',
    '0.08 × 10⁴',
    '10 × 10²',
    '15.2 × 10⁶',
    '0.9 × 10⁻³',
    '100 × 10¹',
    '0.5 × 10⁻⁴',
    '11.4 × 10⁵',
  ]);
  const cells = shuffle([
    ...targets.map((label, i) => ({ id: `sci-${i}`, label, isTarget: true })),
    ...decoys.map((label, i) => ({ id: `bad-${i}`, label, isTarget: false })),
  ]);
  return {
    ruleTitle: 'همه ۶ نماد علمی استاندارد (a × 10ⁿ) را پیدا کنید!',
    ruleHint: 'در نماد علمی استاندارد حتماً باید شرط 1 ≤ a < 10 برقرار باشد.',
    cells,
    targetCount: targets.length,
  };
}

// ==================== 4. TARGET BUILDER GENERATOR ====================

export function generateTargetPuzzle(gameId: string): TargetBuilderRound {
  if (gameId === 'g7-target-sum') {
    const solutionVals = [randInt(-9, 12), randInt(-8, 11), randInt(-7, 10)];
    const target = solutionVals.reduce((s, v) => s + v, 0);
    const distractors = [randInt(-10, 10), randInt(-9, 12), randInt(-6, 9)];
    const tiles = shuffle([...solutionVals, ...distractors]).map((v, i) => ({
      id: `tile-${i}-${v}`,
      label: v > 0 ? `+${v}` : String(v),
      value: v,
    }));
    return {
      prompt: 'چند کاشی صحیح انتخاب کنید تا مجموع آن‌ها دقیقاً برابر هدف شود:',
      targetLabel: String(target),
      targetValue: target,
      tiles,
      solutionHint: `یک ترکیب درست: ${solutionVals.join(' و ')}`,
    };
  }

  if (gameId === 'g8-fraction-balance') {
    const sets: Array<{ target: number; targetLabel: string; sol: Array<[string, number]>; extra: Array<[string, number]> }> = [
      {
        target: 1.5,
        targetLabel: '3/2  (1.5)',
        sol: [
          ['1/2', 0.5],
          ['3/4', 0.75],
          ['1/4', 0.25],
        ],
        extra: [
          ['2/3', 0.667],
          ['1/5', 0.2],
          ['-1/4', -0.25],
        ],
      },
      {
        target: 1,
        targetLabel: '1  (یک واحد)',
        sol: [
          ['2/5', 0.4],
          ['1/2', 0.5],
          ['1/10', 0.1],
        ],
        extra: [
          ['3/4', 0.75],
          ['1/5', 0.2],
          ['3/10', 0.3],
        ],
      },
      {
        target: 2,
        targetLabel: '2  (دو واحد)',
        sol: [
          ['5/4', 1.25],
          ['1/2', 0.5],
          ['1/4', 0.25],
        ],
        extra: [
          ['3/5', 0.6],
          ['3/4', 0.75],
          ['-1/2', -0.5],
        ],
      },
    ];
    const picked = sets[randInt(0, sets.length - 1)];
    const tiles = shuffle([...picked.sol, ...picked.extra]).map(([label, value], i) => ({
      id: `fr-${i}`,
      label,
      value,
    }));
    return {
      prompt: 'کاشی‌های کسری را طوری انتخاب کنید که مجموعشان دقیقاً برابر هدف شود:',
      targetLabel: picked.targetLabel,
      targetValue: picked.target,
      tiles,
      solutionHint: `ترکیب پیشنهادی: ${picked.sol.map((x) => x[0]).join(' + ')}`,
    };
  }

  if (gameId === 'g8-gcd-lcm-tower') {
    const presets = [
      {
        prompt: 'کاشی‌هایی را انتخاب کنید که مجموعشان برابر ک.م.م (۱۲ و ۱۸) شود:',
        target: 36,
        targetLabel: 'ک.م.م(12, 18) = ?',
        sol: [18, 12, 6],
        extra: [9, 15, 4],
      },
      {
        prompt: 'کاشی‌هایی را انتخاب کنید که مجموعشان برابر ک.م.م (۸ و ۱۰) شود:',
        target: 40,
        targetLabel: 'ک.م.م(8, 10) = ?',
        sol: [24, 16],
        extra: [12, 10, 8, 5],
      },
      {
        prompt: 'کاشی‌هایی را انتخاب کنید که مجموعشان برابر ب.م.م (۳۶ و ۵۴) شود:',
        target: 18,
        targetLabel: 'ب.م.م(36, 54) = ?',
        sol: [11, 7],
        extra: [9, 6, 4, 13],
      },
    ];
    const p = presets[randInt(0, presets.length - 1)];
    const tiles = shuffle([...p.sol, ...p.extra]).map((v, i) => ({
      id: `gl-${i}-${v}`,
      label: String(v),
      value: v,
    }));
    return {
      prompt: p.prompt,
      targetLabel: p.targetLabel,
      targetValue: p.target,
      tiles,
      solutionHint: `مقدار هدف ${p.target} است (مثلاً ${p.sol.join(' + ')}).`,
    };
  }

  // g9-abs-value-builder
  const presets = [
    {
      target: 14,
      sol: [
        ['|-6|', 6],
        ['|3 - 8|', 5],
        ['|-3|', 3],
      ],
      extra: [
        ['|-2|', 2],
        ['|4 - 11|', 7],
        ['|-1|', 1],
      ],
    },
    {
      target: 17,
      sol: [
        ['|-9|', 9],
        ['|2 - 10|', 8],
      ],
      extra: [
        ['|-5|', 5],
        ['|1 - 5|', 4],
        ['|-3|', 3],
        ['|-6|', 6],
      ],
    },
    {
      target: 12,
      sol: [
        ['|-7|', 7],
        ['|4 - 9|', 5],
      ],
      extra: [
        ['|-4|', 4],
        ['|-2|', 2],
        ['|3 - 12|', 9],
        ['|-1|', 1],
      ],
    },
  ];
  const p = presets[randInt(0, presets.length - 1)];
  const tiles = shuffle([...p.sol, ...p.extra]).map(([label, value], i) => ({
    id: `abs-${i}`,
    label: String(label),
    value: Number(value),
  }));
  return {
    prompt: 'کاشی‌های قدرمطلقی را انتخاب کنید که مجموع مقادیرشان دقیقاً برابر هدف شود:',
    targetLabel: String(p.target),
    targetValue: p.target,
    tiles,
    solutionHint: `قدر مطلق هر عدد غیرمنفی است؛ مثلاً ${p.sol.map((x) => x[0]).join(' + ')} = ${p.target}.`,
  };
}

// ==================== 5. VISUAL SNIPER (INTERACTIVE SVG) GENERATOR ====================

export function generateVisualSniperRound(gameId: string): VisualSniperRound {
  if (gameId === 'g7-coord-sniper') {
    let tx = randInt(-4, 4);
    let ty = randInt(-4, 4);
    if (tx === 0 && ty === 0) tx = 3;
    return {
      mode: 'coord_point',
      prompt: `روی نقطه مختصات (${tx} , ${ty}) در صفحه دکارتی کلیک کنید!`,
      hint: `ابتدا روی محور افقی x به عدد ${tx} و سپس عمودی به y = ${ty} بروید.`,
      targetX: tx,
      targetY: ty,
    };
  }

  if (gameId === 'g8-laser-protractor') {
    const angles = [30, 45, 60, 75, 90, 105, 120, 135, 150];
    const targetAngle = angles[randInt(0, angles.length - 1)];
    return {
      mode: 'angle_laser',
      prompt: `پرتو لیزر را دقیقاً روی زاویه ${targetAngle}° تنظیم و شلیک کنید!`,
      hint: 'زاویه ۹۰° دقیقاً عمود است؛ زاویه‌های کمتر تند و بیشتر از ۹۰° باز هستند.',
      targetAngle,
      toleranceDeg: 5,
    };
  }

  if (gameId === 'g8-polygon-area-sniper') {
    const isTri = randInt(0, 1) === 1;
    if (isTri) {
      const b = randInt(2, 6);
      const h = randInt(2, 5);
      const area = (b * h) / 2;
      return {
        mode: 'area_rect',
        areaShape: 'triangle',
        targetArea: area,
        prompt: `مثلثی بسازید که مساحت آن دقیقاً برابر ${area} واحد مربع باشد!`,
        hint: 'مساحت مثلث = (قاعده × ارتفاع) ÷ ۲',
      };
    }
    const w = randInt(2, 6);
    const h = randInt(2, 5);
    const area = w * h;
    return {
      mode: 'area_rect',
      areaShape: 'rect',
      targetArea: area,
      prompt: `مستطیلی بسازید که مساحت آن دقیقاً برابر ${area} واحد مربع باشد!`,
      hint: 'مساحت مستطیل = طول × عرض',
    };
  }

  // g9-slope-line-sniper
  const m = shuffle([-2, -1, 1, 2])[0];
  const b = randInt(-2, 2);
  const signB = b === 0 ? '' : b > 0 ? ` + ${b}` : ` - ${Math.abs(b)}`;
  const mStr = m === 1 ? 'x' : m === -1 ? '-x' : `${m}x`;
  return {
    mode: 'slope_line',
    lineM: m,
    lineB: b,
    prompt: `یک نقطه (به‌جز عرض از مبدأ) انتخاب کنید که روی خط y = ${mStr}${signB} قرار دارد!`,
    hint: `مقدار دلخواه x (مثلاً x = 1 یا x = -1) را در معادله y = ${m}x + (${b}) قرار دهید.`,
  };
}

// ==================== 6. LOGIC DEFUSER (VAULT / 5-STAGE) GENERATOR ====================

export function generateLogicDefuserRound(gameId: string, stage: number): LogicDefuserRound {
  if (gameId === 'g8-probability-vault') {
    const bank: LogicDefuserRound[] = [
      {
        stageBadge: `قفل ${stage} · تاس ۶ وجهی`,
        prompt: 'در پرتاب یک تاس سالم، احتمال آمدن عدد زوج کدام است؟',
        formulaHint: 'حالت‌های مطلوب (۲، ۴، ۶) تقسیم بر کل ۶ حالت',
        options: ['1/2', '1/3', '2/3', '1/6'],
        correctIndex: 0,
      },
      {
        stageBadge: `قفل ${stage} · کیسه مهره`,
        prompt: 'در کیسه‌ای ۳ مهره آبی و ۵ مهره قرمز هست. احتمال خروج مهره آبی چیست؟',
        formulaHint: 'تعداد مهره‌های آبی تقسیم بر مجموع کل مهره‌ها',
        options: ['3/8', '3/5', '5/8', '1/3'],
        correctIndex: 0,
      },
      {
        stageBadge: `قفل ${stage} · تاس و عدد اول`,
        prompt: 'در پرتاب یک تاس، احتمال آمدن عدد اول (۲، ۳ یا ۵) کدام است؟',
        formulaHint: 'اعداد اول تاس: {2, 3, 5}',
        options: ['1/2', '1/3', '2/3', '5/6'],
        correctIndex: 0,
      },
      {
        stageBadge: `قفل ${stage} · دو سکه هم‌زمان`,
        prompt: 'در پرتاب دو سکه سالم، احتمال اینکه هر دو «رو» بیایند چند است؟',
        formulaHint: 'فضای نمونه ۴ حالت دارد: (رو،رو)، (رو،پشت)، (پشت،رو)، (پشت،پشت)',
        options: ['1/4', '1/2', '3/4', '1/3'],
        correctIndex: 0,
      },
      {
        stageBadge: `قفل ${stage} · پیشامد حتمی و ناممکن`,
        prompt: 'در پرتاب یک تاس، احتمال آمدن عددی کوچک‌تر از ۵ چند است؟',
        formulaHint: 'اعداد کوچک‌تر از ۵: {1, 2, 3, 4}',
        options: ['2/3', '1/2', '5/6', '1/3'],
        correctIndex: 0,
      },
    ];
    const item = bank[(stage - 1) % bank.length];
    const correctText = item.options[item.correctIndex];
    const shuffled = shuffle(item.options);
    return { ...item, options: shuffled, correctIndex: shuffled.indexOf(correctText) };
  }

  if (gameId === 'g9-pattern-defuser') {
    const start = randInt(2, 9);
    const diff = randInt(3, 7);
    const seq = [start, start + diff, start + 2 * diff, start + 3 * diff];
    const ans = start + 4 * diff;
    const { options, correctIndex } = makeNumericOptions(ans, 2);
    return {
      stageBadge: `قفل ${stage} · الگوی عددی`,
      prompt: `عدد بعدی در الگوی زیر کدام است؟  ${seq.join(' , ')} , ؟`,
      formulaHint: `اختلاف هر دو جمله متوالی برابر ${diff}+ است.`,
      options,
      correctIndex,
    };
  }

  if (gameId === 'g9-thales-defuser') {
    const k = randInt(2, 4);
    const a = randInt(3, 7);
    const b = randInt(4, 8);
    if (stage % 2 === 1) {
      const ans = b * k;
      const { options, correctIndex } = makeNumericOptions(ans, 2);
      return {
        stageBadge: `قفل ${stage} · قضیه تالس`,
        prompt: `در دو مثلث متشابه، ضلع متناظر با ضلع ${a} برابر ${a * k} شده است. ضلع متناظر با ضلع ${b} چند است؟`,
        formulaHint: `نسبت تشابه k = ${k} است؛ همه اضلاع در ${k} ضرب می‌شوند.`,
        options,
        correctIndex,
      };
    }
    const ans = k * k;
    const { options, correctIndex } = makeNumericOptions(ans, 1);
    return {
      stageBadge: `قفل ${stage} · نسبت مساحت`,
      prompt: `اگر نسبت تشابه دو مثلث برابر ${k} باشد، مساحت مثلث بزرگ‌تر چند برابر مثلث کوچک‌تر است؟`,
      formulaHint: 'نسبت مساحت دو شکل متشابه برابر مجذور نسبت تشابه (k²) است.',
      options,
      correctIndex,
    };
  }

  // g9-volume-engineer
  const r = randInt(2, 5);
  const h = randInt(3, 8);
  const presets: Array<{ badge: string; prompt: string; hint: string; ans: string; distractors: string[] }> = [
    {
      badge: `مرحله ${stage} · استوانه`,
      prompt: `حجم استوانه‌ای به شعاع ${r} و ارتفاع ${h} برحسب π کدام است؟`,
      hint: 'V = π × r² × h',
      ans: `${r * r * h}π`,
      distractors: [`${r * h}π`, `${2 * r * h}π`, `${r * r * h + r}π`],
    },
    {
      badge: `مرحله ${stage} · مخروط`,
      prompt: `حجم مخروطی با شعاع ${r} و ارتفاع ${h * 3} برحسب π کدام است؟`,
      hint: 'V = (1/3) × π × r² × h',
      ans: `${r * r * h}π`,
      distractors: [`${r * r * h * 3}π`, `${2 * r * h}π`, `${r * h}π`],
    },
    {
      badge: `مرحله ${stage} · مساحت کره`,
      prompt: `مساحت رویه کره‌ای به شعاع ${r} برحسب π کدام است؟`,
      hint: 'S = 4πr²',
      ans: `${4 * r * r}π`,
      distractors: [`${2 * r * r}π`, `${r * r}π`, `${4 * r}π`],
    },
    {
      badge: `مرحله ${stage} · حجم کره`,
      prompt: `حجم کره‌ای به شعاع 3 واحد برحسب π کدام است؟`,
      hint: 'V = (4/3)πr³',
      ans: '36π',
      distractors: ['27π', '12π', '48π'],
    },
    {
      badge: `مرحله ${stage} · هرم مربع‌القاعده`,
      prompt: `حجم هرمی با قاعده مربعی به ضلع ${r} و ارتفاع 6 چند واحد مکعب است؟`,
      hint: 'V = (1/3) × مساحت قاعده × ارتفاع',
      ans: String(r * r * 2),
      distractors: [String(r * r * 6), String(r * 6), String(r * r * 3)],
    },
  ];
  const p = presets[(stage - 1) % presets.length];
  const opts = shuffle([p.ans, ...p.distractors]);
  return {
    stageBadge: p.badge,
    prompt: p.prompt,
    formulaHint: p.hint,
    options: opts,
    correctIndex: opts.indexOf(p.ans),
  };
}

export function isPrimeNumber(n: number): boolean {
  return isPrime(n);
}
