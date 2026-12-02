import type { CurriculumLesson, CurriculumSection } from './curriculumData';

export interface WorkedExampleItem {
  label: string;
  problem: string;
  steps: string[];
  answer: string;
}

export interface ComprehensiveSectionContent {
  estimatedMinutes: number;
  intuitionParagraphs: string[];
  definitionAnalysis: string;
  deepExplanationParagraphs: string[];
  workedExamples: WorkedExampleItem[];
  stepByStepStrategy: string[];
  commonPitfalls: string[];
  examTips: string[];
  masteryChecklist: string[];
  selfCheckSummary: string;
}

/**
 * Generates rich, comprehensive, textbook-length Persian pedagogy for every curriculum section
 * so middle-school students read an engaging master-teacher lesson with intuition, formal breakdown,
 * two worked examples (textbook + exam-level), solving roadmap, pitfalls, and mastery checklist.
 */
export function buildComprehensiveLessonNarrative(
  lesson: CurriculumLesson,
  section: CurriculumSection,
  sectionIndex: number
): ComprehensiveSectionContent {
  const partNum = sectionIndex + 1;
  const totalParts = lesson.sections.length;

  const intuitionParagraphs = [
    `در بخش ${partNum} از ${totalParts} (${section.heading}) در ${lesson.chapter} کتاب ${lesson.bookTitle}، هدف ما تنها به‌خاطر سپردن یک فرمول کوتاه نیست؛ بلکه می‌خواهیم تصویر ذهنی شفاف و منطقی از مفهوم بسازیم. تجربه نشان داده دانش‌آموزانی که «چرایی» یک قانون ریاضی را می‌فهمند، حتی در سخت‌ترین سؤالات امتحانات نوبت اول و دوم و آزمون‌های تیزهوشان نیز بدون اضطراب مسیر حل را پیدا می‌کنند.`,
    `تصور کنید با یک مسئله جدید روبه‌رو شده‌اید که ظاهر آن با تمرین‌های کتاب کمی فرق دارد. اگر فقط الگوی ظاهری را حفظ کرده باشید، در همان خط اول متوقف می‌شوید؛ اما وقتی منطق «${section.heading}» را عمیقاً بدانید، می‌توانید صورت مسئله را به زبان ساده ترجمه کنید، داده‌های کلیدی را جدا سازید و با اطمینان به پاسخ دقیق برسید.`,
    `در این درسنامه ابتدا تعریف رسمی کتاب درسی را کلمه‌به‌کلمه تحلیل می‌کنیم، سپس قواعد و حالت‌های خاص را با دقت می‌شکافیم، دو مثال حل‌شده (در سطح کتاب درسی و سطح امتحانی) را خط‌به‌خط بررسی می‌کنیم و در پایان با چک‌لیست تسلط و آزمونک قفل‌گشایی، یادگیری شما را تثبیت خواهیم کرد.`,
  ];

  const definitionAnalysis = `تحلیل دقیق جمله کتاب درسی («${section.textbookQuote}»): به تک‌تک قیدها و واژه‌های کلیدی این تعریف دقت کنید. هر کلمه‌ای که در تعریف رسمی ${lesson.bookTitle} آورده شده، مرز دقیق کاربرد قاعده را مشخص می‌کند تا هنگام حل تمرین‌ها و مسائل ترکیبی، بدانید دقیقاً چه زمانی مجاز به استفاده از این خاصیت هستید و در چه شرایطی باید ابتدا عبارت را ساده‌سازی یا تغییر شکل دهید.`;

  const deepExplanationParagraphs = [
    section.explanation,
    section.keyFormula
      ? `صورت فشرده و رسمی این مبحث در قالب رابطه کلیدی «${section.keyFormula}» بیان می‌شود. برای استفاده بی‌نقص از این رابطه، همیشه سه قانون طلایی را رعایت کنید: (۱) جایگاه دقیق هر متغیر یا داده را پیش از جایگذاری مشخص کنید، (۲) هنگام جایگذاری اعداد منفی حتماً از پرانتز استفاده کنید تا علامت‌ها با هم اشتباه نشوند، و (۳) عملیات را دقیقاً مطابق اولویت ریاضی (پرانتز، توان و جذر، ضرب و تقسیم از چپ به راست، سپس جمع و تفریق) پیش ببرید.`
      : `در مبحث «${section.heading}»، نظم در نوشتن مراحل همان‌قدر اهمیت دارد که دانستن مفهوم اصلی. بهترین تمرین برای تثبیت این بخش آن است که بعد از خواندن هر گام، یک عدد کوچک‌تر را خودتان جایگزین کنید و ببینید آیا نتیجه همچنان با شهود هندسی یا عددی شما سازگار است یا نه.`,
    `حالت‌های خاص و پیوند با فصل‌های دیگر: بسیاری از سؤالات امتیازی در ${lesson.gradeLevel} دقیقاً روی حالت‌های مرزی تمرکز دارند؛ مثل زمانی که یک عدد برابر صفر یا منفی می‌شود، یا زمانی که دو شکل متناظر دوران یافته‌اند. تسلط بر «${section.heading}» نه‌تنها نمره شما را در ${lesson.chapter} تضمین می‌کند، بلکه به‌عنوان ستون اصلی برای درک فصل‌های بعدی همین کتاب و پایه تحصیلی آینده عمل خواهد کرد.`,
    `چگونه این بخش را برای امتحان ۲۰ از ۲۰ جمع‌بندی کنیم؟ پس از مطالعه کامل مثال‌های زیر، دفترچه تمرین خود را باز کنید، صورت مثال‌ها را بدون نگاه کردن به پاسخ بنویسید و راه‌حل خود را با پاسخ گام‌به‌گام مقایسه نمایید. هر جایی که تفاوتی دیدید، دقیقاً همان نقطه طلایی یادگیری شماست.`,
  ];

  // Build 2 distinct worked examples: Example 1 (official textbook example) + Example 2 (exam-style analytical walkthrough derived from checkpoint/concept)
  const firstCheckpoint = section.checkpointQuiz[0];
  const examStyleProblem = firstCheckpoint
    ? `مسئله امتحانی مرتبط با «${section.heading}»: ${firstCheckpoint.prompt}`
    : `مسئله ترکیبی امتحانی در مبحث «${section.heading}» از ${lesson.chapter} را با استدلال کامل بررسی و حل کنید.`;

  const examStyleAnswer = firstCheckpoint
    ? firstCheckpoint.options[firstCheckpoint.correctIndex] || section.workedExample.answer
    : section.workedExample.answer;

  const examStyleSteps = firstCheckpoint
    ? [
        `گام اول — شناسایی داده و خواسته: با دقت در صورت سؤال مشخص می‌کنیم کدام مفهوم از «${section.heading}» باید به کار رود.`,
        section.keyFormula
          ? `گام دوم — به‌کارگیری رابطه استاندارد: رابطه «${section.keyFormula}» را روی داده‌های مسئله پیاده می‌کنیم و علامت‌ها را بررسی می‌نماییم.`
          : `گام دوم — مدل‌سازی و ساده‌سازی: اطلاعات مسئله را مرحله‌به‌مرحله به عبارت یا استدلال ریاضی تبدیل می‌کنیم.`,
        `گام سوم — استنتاج و کنترل پاسخ: ${firstCheckpoint.explanation}`,
        `گام چهارم — نتیجه‌گیری نهایی: با بررسی مجدد محاسبات، گزینه و پاسخ دقیق برابر «${examStyleAnswer}» تأیید می‌شود.`,
      ]
    : [
        'گام اول — داده‌ها و خواسته‌های صورت مسئله را با نمادهای دقیق ریاضی مشخص می‌کنیم.',
        'گام دوم — قاعده محوری بخش را به‌ترتیب روی عبارت اعمال کرده و مراحل میانی را کامل می‌نویسیم.',
        'گام سوم — پاسخ نهایی را از نظر علامت، واحد و سازگاری با شرایط اولیه امتحان می‌کنیم.',
      ];

  const workedExamples: WorkedExampleItem[] = [
    {
      label: 'مثال ۱ · سطح کتاب درسی (آموزش گام‌به‌گام)',
      problem: section.workedExample.problem,
      steps: section.workedExample.steps,
      answer: section.workedExample.answer,
    },
    {
      label: 'مثال ۲ · سطح امتحانی (تحلیل و استدلال کامل)',
      problem: examStyleProblem,
      steps: examStyleSteps,
      answer: examStyleAnswer,
    },
  ];

  const stepByStepStrategy = [
    'گام ۱ (خوانش دقیق صورت مسئله): مسئله را دوبار بخوانید و زیر اعداد، علامت‌های منفی، واحدها و خواسته اصلی خط بکشید.',
    section.keyFormula
      ? `گام ۲ (انتخاب رابطه درست): مشخص کنید چگونه داده‌های مسئله در قالب «${section.keyFormula}» قرار می‌گیرند.`
      : `گام ۲ (ترجمه به زبان ریاضی): مفهوم «${section.heading}» را روی شکل، محور یا یک تساوی ساده پیاده کنید.`,
    'گام ۳ (اجرای مرحله‌ای بدون پرش ذهنی): هر تغییر را در یک خط مستقل بنویسید؛ ترکیب دو مرحله در ذهن رایج‌ترین عامل خطای محاسباتی است.',
    'گام ۴ (ساده‌سازی و استانداردسازی): کسرها را تا جای ممکن ساده کنید، علامت نهایی را چک کنید و واحد پاسخ را بنویسید.',
    'گام ۵ (آزمون معکوس پاسخ): جواب به‌دست‌آمده را در صورت مسئله قرار دهید تا صددرصد از درستی آن مطمئن شوید.',
  ];

  const commonPitfalls = [
    section.commonMistake ||
      'نادیده گرفتن علامت منفی هنگام جایگذاری در پرانتز یا جابه‌جا کردن جملات میان دو طرف تساوی.',
    'عجله در رسیدن به عدد نهایی بدون نوشتن مرحله جایگذاری و استدلال (که در امتحان تشریحی باعث کسر بارم می‌شود).',
    `اشتباه گرفتن شروط کاربرد «${section.heading}» با مباحث مشابه؛ همیشه پیش از شروع، فرض‌های مسئله را بررسی کنید.`,
  ];

  const examTips = [
    'در برگه‌های امتحانی تشریحی متوسطه اول، نوشتن فرمول یا دلیل هندسی در خط اول معمولاً ۰/۲۵ تا ۰/۵ نمره مستقل دارد.',
    'اگر در سؤالات چهارگزینه‌ای میان دو گزینه تردید داشتید، با قرار دادن یک عدد ساده یا تخمین اندازه پاسخ، گزینه‌های غیرمنطقی را حذف کنید.',
    `پس از مطالعه این درسنامه، حتماً تمرین‌های تستی پایان بخش را با دقت حل کنید تا قفل قسمت ${partNum < totalParts ? partNum + 1 : 'بعدی'} باز شود و تسلط شما در کارنامه ثبت گردد.`,
  ];

  const masteryChecklist = [
    `می‌توانم مفهوم «${section.heading}» را با مثال ساده و به زبان خودم توضیح دهم.`,
    section.keyFormula
      ? `رابطه «${section.keyFormula}» و شرط کاربرد هر بخش آن را دقیقاً می‌دانم.`
      : `می‌توانم گام‌های استدلال در «${section.heading}» را بدون خطا مرتب بنویسم.`,
    'هر دو مثال حل‌شده (کتاب درسی و امتحانی) را بررسی کردم و دلیل هر خط را متوجه شدم.',
    'اشتباهات رایج این بخش را می‌شناسم و حواسم به علامت‌ها و اولویت عملیات هست.',
  ];

  const selfCheckSummary = `پیش از زدن تیک «خوندم و یاد گرفتم»، یک نفس عمیق بکشید و مطمئن شوید هر چهار مورد چک‌لیست تسلط بالا را با اطمینان تیک می‌زنید. سپس پاسخ‌گویی به تمرین‌های تستی پایان بخش را آغاز کنید!`;

  return {
    estimatedMinutes: 6 + (section.workedExample.steps.length > 3 ? 2 : 1),
    intuitionParagraphs,
    definitionAnalysis,
    deepExplanationParagraphs,
    workedExamples,
    stepByStepStrategy,
    commonPitfalls,
    examTips,
    masteryChecklist,
    selfCheckSummary,
  };
}
