import type {
  DifficultyBreakdown,
  DiagnosticInsight,
  PrerequisiteChapterReport,
} from '../types';
import type { MiddleSchoolGrade } from './curriculumData';
import {
  PLACEMENT_SOURCE_LABEL,
  getPlacementPoolForGrade,
  type AdaptiveDifficulty,
  type PlacementQuestion,
} from './placementBank';

export interface AdaptiveResponse {
  question: PlacementQuestion;
  selectedIndex: number | null;
  isCorrect: boolean;
}

export interface AdaptiveSessionState {
  targetGrade: MiddleSchoolGrade;
  sourceGrade: string;
  targetQuestionCount: number;
  currentDifficulty: AdaptiveDifficulty;
  abilityTheta: number; // range [-2, +2]
  askedIds: string[];
  responses: AdaptiveResponse[];
  currentQuestion: PlacementQuestion | null;
  finished: boolean;
}

export interface PlacementReport {
  targetGrade: MiddleSchoolGrade;
  sourceGrade: string;
  scoreOutOf20: number;
  percent: number;
  abilityTheta: number;
  readinessLabel: string;
  difficultyBreakdown: DifficultyBreakdown;
  prerequisiteMap: PrerequisiteChapterReport[];
  diagnostics: DiagnosticInsight[];
  responses: AdaptiveResponse[];
}

const DIFFICULTY_WEIGHT: Record<AdaptiveDifficulty, number> = {
  easy: 1.0,
  medium: 1.35,
  hard: 1.75,
};

export function stepDifficulty(
  current: AdaptiveDifficulty,
  isCorrect: boolean
): AdaptiveDifficulty {
  if (isCorrect) {
    if (current === 'easy') return 'medium';
    return 'hard';
  }
  if (current === 'hard') return 'medium';
  return 'easy';
}

/**
 * Pure Computerized Adaptive Testing (CAT) selector:
 * 1. Prioritizes uncovered previous-grade chapters so the entire previous year is diagnosed.
 * 2. Matches the student's live adaptive difficulty tier (falls back to nearest tier if exhausted).
 * 3. Once all chapters have been probed once, probes weak chapters at adjusted difficulty to verify mastery vs careless slip.
 */
export function selectNextAdaptiveQuestion(
  pool: PlacementQuestion[],
  askedIds: string[],
  desiredDifficulty: AdaptiveDifficulty,
  responses: AdaptiveResponse[]
): PlacementQuestion | null {
  const askedSet = new Set(askedIds);
  const remaining = pool.filter((q) => !askedSet.has(q.id));
  if (remaining.length === 0) return null;

  const chapterStats = new Map<string, { asked: number; missed: number }>();
  for (const q of pool) {
    if (!chapterStats.has(q.sourceChapter)) {
      chapterStats.set(q.sourceChapter, { asked: 0, missed: 0 });
    }
  }
  for (const r of responses) {
    const stat = chapterStats.get(r.question.sourceChapter) || { asked: 0, missed: 0 };
    stat.asked += 1;
    if (!r.isCorrect) stat.missed += 1;
    chapterStats.set(r.question.sourceChapter, stat);
  }

  // Tier 1: Chapters not yet asked at all (guarantee full previous-grade coverage!)
  const uncovered = remaining.filter((q) => (chapterStats.get(q.sourceChapter)?.asked || 0) === 0);
  // Tier 2: Chapters with a missed question (diagnostic follow-up!)
  const weakFollowUp = remaining.filter((q) => (chapterStats.get(q.sourceChapter)?.missed || 0) > 0);
  const candidatePool =
    uncovered.length > 0 ? uncovered : weakFollowUp.length > 0 ? weakFollowUp : remaining;

  const difficultyPreference: AdaptiveDifficulty[] =
    desiredDifficulty === 'hard'
      ? ['hard', 'medium', 'easy']
      : desiredDifficulty === 'easy'
      ? ['easy', 'medium', 'hard']
      : ['medium', 'hard', 'easy'];

  for (const diff of difficultyPreference) {
    const match = candidatePool.find((q) => q.difficulty === diff);
    if (match) return match;
  }

  return candidatePool[0] || null;
}

export function createAdaptivePlacementSession(
  targetGrade: MiddleSchoolGrade,
  targetQuestionCount = 12
): AdaptiveSessionState {
  const pool = getPlacementPoolForGrade(targetGrade);
  const cappedCount = Math.min(targetQuestionCount, pool.length);
  const firstQuestion = selectNextAdaptiveQuestion(pool, [], 'medium', []);

  return {
    targetGrade,
    sourceGrade: PLACEMENT_SOURCE_LABEL[targetGrade],
    targetQuestionCount: cappedCount,
    currentDifficulty: 'medium',
    abilityTheta: 0,
    askedIds: firstQuestion ? [firstQuestion.id] : [],
    responses: [],
    currentQuestion: firstQuestion,
    finished: !firstQuestion,
  };
}

export function submitAdaptiveAnswer(
  state: AdaptiveSessionState,
  selectedIndex: number | null
): AdaptiveSessionState {
  if (state.finished || !state.currentQuestion) return state;

  const q = state.currentQuestion;
  const isCorrect = selectedIndex !== null && selectedIndex === q.correctIndex;
  const nextResponses: AdaptiveResponse[] = [
    ...state.responses,
    { question: q, selectedIndex, isCorrect },
  ];

  // Update IRT-inspired theta ability score
  const delta = isCorrect
    ? q.difficulty === 'hard'
      ? 0.45
      : q.difficulty === 'medium'
      ? 0.3
      : 0.18
    : q.difficulty === 'easy'
    ? -0.45
    : q.difficulty === 'medium'
    ? -0.3
    : -0.18;
  const nextTheta = Math.max(-2, Math.min(2, Number((state.abilityTheta + delta).toFixed(2))));
  const nextDiff = stepDifficulty(q.difficulty, isCorrect);

  if (nextResponses.length >= state.targetQuestionCount) {
    return {
      ...state,
      currentDifficulty: nextDiff,
      abilityTheta: nextTheta,
      responses: nextResponses,
      currentQuestion: null,
      finished: true,
    };
  }

  const pool = getPlacementPoolForGrade(state.targetGrade);
  const nextQuestion = selectNextAdaptiveQuestion(pool, state.askedIds, nextDiff, nextResponses);

  return {
    ...state,
    currentDifficulty: nextDiff,
    abilityTheta: nextTheta,
    askedIds: nextQuestion ? [...state.askedIds, nextQuestion.id] : state.askedIds,
    responses: nextResponses,
    currentQuestion: nextQuestion,
    finished: !nextQuestion,
  };
}

export function computePlacementReport(
  targetGrade: MiddleSchoolGrade,
  responses: AdaptiveResponse[],
  abilityTheta = 0
): PlacementReport {
  const sourceGrade = PLACEMENT_SOURCE_LABEL[targetGrade];

  // 1. Weighted score out of 20 (rounded to nearest 0.25 like Iranian school report cards!)
  let earnedWeight = 0;
  let totalWeight = 0;
  let totalCorrect = 0;

  const diffCounts: Record<AdaptiveDifficulty, { correct: number; total: number }> = {
    easy: { correct: 0, total: 0 },
    medium: { correct: 0, total: 0 },
    hard: { correct: 0, total: 0 },
  };

  const chapterMap = new Map<
    string,
    {
      sourceChapter: string;
      sourceTitle: string;
      correct: number;
      total: number;
      targetGradeChapters: string[];
      connectionReason: string;
      linkedLessonId: string;
      linkedLabId?: string;
    }
  >();

  for (const r of responses) {
    const w = DIFFICULTY_WEIGHT[r.question.difficulty];
    totalWeight += w;
    diffCounts[r.question.difficulty].total += 1;

    if (r.isCorrect) {
      earnedWeight += w;
      totalCorrect += 1;
      diffCounts[r.question.difficulty].correct += 1;
    }

    const existing = chapterMap.get(r.question.sourceChapter);
    if (existing) {
      existing.total += 1;
      if (r.isCorrect) existing.correct += 1;
    } else {
      chapterMap.set(r.question.sourceChapter, {
        sourceChapter: r.question.sourceChapter,
        sourceTitle: r.question.sourceTitle,
        correct: r.isCorrect ? 1 : 0,
        total: 1,
        targetGradeChapters: r.question.targetGradeChapters,
        connectionReason: r.question.connectionReason,
        linkedLessonId: r.question.linkedLessonId,
        linkedLabId: r.question.linkedLabId,
      });
    }
  }

  const rawRatio = totalWeight > 0 ? earnedWeight / totalWeight : 0;
  const scoreOutOf20 = Math.round(rawRatio * 20 * 4) / 4; // quarter-point Iranian grading scale
  const percent = responses.length > 0 ? Math.round((totalCorrect / responses.length) * 100) : 0;

  const difficultyBreakdown: DifficultyBreakdown = {
    easy: {
      ...diffCounts.easy,
      percent:
        diffCounts.easy.total > 0
          ? Math.round((diffCounts.easy.correct / diffCounts.easy.total) * 100)
          : 0,
    },
    medium: {
      ...diffCounts.medium,
      percent:
        diffCounts.medium.total > 0
          ? Math.round((diffCounts.medium.correct / diffCounts.medium.total) * 100)
          : 0,
    },
    hard: {
      ...diffCounts.hard,
      percent:
        diffCounts.hard.total > 0
          ? Math.round((diffCounts.hard.correct / diffCounts.hard.total) * 100)
          : 0,
    },
  };

  const prerequisiteMap: PrerequisiteChapterReport[] = Array.from(chapterMap.values())
    .map((c) => {
      const pct = c.total > 0 ? Math.round((c.correct / c.total) * 100) : 0;
      const status: PrerequisiteChapterReport['status'] =
        pct >= 75 ? 'strong' : pct >= 45 ? 'review' : 'critical';
      return {
        ...c,
        percent: pct,
        status,
      };
    })
    .sort((a, b) => a.percent - b.percent);

  // 2. Intelligent Adaptive Diagnostic Insights (Careless Error Detection + Prerequisite Warnings!)
  const diagnostics: DiagnosticInsight[] = [];

  if (
    difficultyBreakdown.hard.total > 0 &&
    difficultyBreakdown.easy.total > 0 &&
    difficultyBreakdown.hard.percent >= difficultyBreakdown.easy.percent + 15
  ) {
    diagnostics.push({
      id: 'diag-careless-pattern',
      severity: 'warning',
      title: 'الگوی بی‌دقتی در سؤالات ساده با وجود توانایی بالا در سؤالات سخت',
      description: `شما به ${difficultyBreakdown.hard.correct} از ${difficultyBreakdown.hard.total} سؤال سخت پاسخ صحیح دادید (${difficultyBreakdown.hard.percent}٪)، اما در سؤالات ساده ${difficultyBreakdown.easy.total - difficultyBreakdown.easy.correct} خطا داشتید. این الگو نشان می‌دهد مفاهیم را عمیقاً می‌فهمید و با خواندن دقیق‌تر صورت سؤال و کنترل علامت‌ها نمره شما جهش چشمگیری خواهد کرد.`,
    });
  } else if (
    difficultyBreakdown.easy.total > 0 &&
    difficultyBreakdown.hard.total > 0 &&
    difficultyBreakdown.easy.percent >= 70 &&
    difficultyBreakdown.hard.percent <= 40
  ) {
    diagnostics.push({
      id: 'diag-depth-ceiling',
      severity: 'info',
      title: 'پایه مفهومی مناسب — نیاز به تمرین مسائل ترکیبی و سخت‌تر',
      description: `در سؤالات ساده تسلط خوبی (${difficultyBreakdown.easy.percent}٪) دارید اما در سؤالات سطح سخت (${difficultyBreakdown.hard.percent}٪) به چالش برخوردید. حل تمرین‌های سطح متوسط و پیشرفته و کار با آزمایشگاه‌های تعاملی تسلط شما را تثبیت می‌کند.`,
    });
  }

  const criticalChapters = prerequisiteMap.filter((c) => c.status === 'critical');
  for (const ch of criticalChapters.slice(0, 3)) {
    diagnostics.push({
      id: `diag-prereq-${ch.sourceChapter}`,
      severity: 'critical',
      title: `هشدار پیش‌نیاز برای ${ch.targetGradeChapters[0]}`,
      description: `ضعف در «${ch.sourceChapter}: ${ch.sourceTitle}» مستقیماً روی یادگیری ${ch.targetGradeChapters.join(' و ')} اثر می‌گذارد. ${ch.connectionReason}`,
      actionLabel: `مطالعه درسنامه مرتبط در ${targetGrade}`,
      linkedLessonId: ch.linkedLessonId,
    });
  }

  if (criticalChapters.length === 0 && scoreOutOf20 >= 16) {
    diagnostics.push({
      id: 'diag-ready-strong',
      severity: 'positive',
      title: `آمادگی علمی عالی برای ورود به ${targetGrade}`,
      description: `پیش‌نیازهای کلیدی ${sourceGrade} را با نمره ${scoreOutOf20} از ۲۰ پشت سر گذاشتید. می‌توانید مستقیماً مطالعه فصل‌به‌فصل ${targetGrade} را با چالش‌های سطح پیشرفته شروع کنید.`,
    });
  }

  const readinessLabel =
    scoreOutOf20 >= 17
      ? 'آمادگی عالی و مستحکم'
      : scoreOutOf20 >= 13
      ? 'آماده با نیاز به مرور هدفمند چند پیش‌نیاز'
      : 'نیازمند تقویت پایه‌ای پیش‌نیازهای سال قبل';

  return {
    targetGrade,
    sourceGrade,
    scoreOutOf20,
    percent,
    abilityTheta,
    readinessLabel,
    difficultyBreakdown,
    prerequisiteMap,
    diagnostics,
    responses,
  };
}

/**
 * Pure adaptive analytics synthesizer for the Student Analytics dashboard (across all practice + placement data).
 */
export function buildDifficultyInsights(
  byDifficulty: { difficulty: string; total: number; correct: number }[]
): DiagnosticInsight[] {
  const getStat = (keys: string[]) => {
    const matched = byDifficulty.filter((d) => keys.includes(d.difficulty.toLowerCase()));
    const total = matched.reduce((s, m) => s + m.total, 0);
    const correct = matched.reduce((s, m) => s + m.correct, 0);
    return { total, correct, pct: total > 0 ? Math.round((correct / total) * 100) : 0 };
  };

  const easy = getStat(['basic', 'easy', 'ساده']);
  const medium = getStat(['intermediate', 'medium', 'متوسط']);
  const hard = getStat(['advanced', 'hard', 'سخت']);

  const insights: DiagnosticInsight[] = [];
  if (hard.total >= 2 && easy.total >= 2 && hard.pct >= easy.pct + 15) {
    insights.push({
      id: 'analytics-careless',
      severity: 'warning',
      title: 'تشخیص خطای بی‌دقتی در تمرین‌های ساده',
      description: `دقت شما در سؤالات سخت (${hard.pct}٪) بالاتر از سؤالات ساده (${easy.pct}٪) است؛ پیش از ثبت پاسخ سؤالات ساده یک‌بار دیگر علامت و واحد پاسخ را بازبینی کنید.`,
    });
  }
  if (easy.total >= 2 && hard.total >= 2 && easy.pct >= 75 && hard.pct < 50) {
    insights.push({
      id: 'analytics-challenge',
      severity: 'info',
      title: 'آماده ارتقا به سطح سؤالات چالشی',
      description: `در سطح ساده تسلط ${easy.pct}٪ دارید. تمرکز روی سؤالات سطح متوسط (${medium.pct}٪) و سخت (${hard.pct}٪) شما را به تسلط کامل می‌رساند.`,
    });
  }
  return insights;
}
