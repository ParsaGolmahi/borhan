import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateExpression,
  symbolicDifferentiate,
  numericalDerivative,
  simpsonIntegral,
  riemannSum,
  exploreLimit,
  findRealRoots,
} from './expression';
import {
  solveQuadratic,
  solveGeneralEquation,
  matrixAdd,
  matrixMultiply,
  matrixDeterminant,
  matrixInverse,
  solveLinearSystem,
  eigen2x2,
  computeStatistics,
  linearRegression,
  binomialPMF,
  normalCDF,
  gcdWithSteps,
  primeFactorization,
  eulerTotient,
  modPow,
} from './solvers';
import {
  simplifyFraction,
  solveLinearEquation,
  solveSystem2x2,
  solvePythagoras,
  polygonAngles,
  solidGeometry,
  computeSetOperations,
  expandIdentity,
} from './middleSchoolSolvers';
import {
  generatePracticeProblem,
  generateChapterQuiz,
  getTopicsForGrade,
  checkPracticeAnswer,
  PRACTICE_TOPICS,
} from './practiceGenerator';
import { CURRICULUM_LESSONS, MIDDLE_SCHOOL_GRADES } from './curriculumData';

test('expression evaluator handles precedence, implicit multiplication, and functions', () => {
  assert.equal(evaluateExpression('2 + 3 * 4'), 14);
  assert.equal(evaluateExpression('2x^2 - 3x + 1', { x: 4 }), 21);
  assert.ok(Math.abs(evaluateExpression('sin(pi / 2) + cos(0)') - 2) < 1e-9);
  assert.ok(Math.abs(evaluateExpression('2(3 + 4)(5 - 2)') - 42) < 1e-9);
  assert.ok(Math.abs(evaluateExpression('ln(e^3)') - 3) < 1e-9);
});

test('symbolic differentiation matches numerical derivative accurately', () => {
  const poly = symbolicDifferentiate('3x^3 - 2x^2 + 5x - 7');
  const expectedAt2 = 9 * 4 - 4 * 2 + 5; // 33
  assert.ok(Math.abs(poly.evaluateDerivativeAt(2) - expectedAt2) < 1e-9);
  assert.ok(Math.abs(numericalDerivative('3x^3 - 2x^2 + 5x - 7', 2) - expectedAt2) < 1e-6);

  const trigChain = symbolicDifferentiate('sin(2x^2 + 1)');
  const x0 = 0.7;
  const analytic = 4 * x0 * Math.cos(2 * x0 * x0 + 1);
  assert.ok(Math.abs(trigChain.evaluateDerivativeAt(x0) - analytic) < 1e-9);
});

test('numerical integration, Riemann sums, limits, and root finding work accurately', () => {
  assert.ok(Math.abs(simpsonIntegral('x^2', 0, 3, 100) - 9) < 1e-7);
  assert.ok(Math.abs(riemannSum('x^2', 0, 3, 200, 'midpoint') - 9) < 1e-3);

  const lim = exploreLimit('(x^2 - 9)/(x - 3)', 3);
  assert.equal(lim.exists, true);
  assert.ok(lim.value !== null && Math.abs(lim.value - 6) < 1e-3);

  const roots = findRealRoots('x^2 - 5x + 6', -10, 10);
  assert.equal(roots.length, 2);
  assert.ok(Math.abs(roots[0] - 2) < 1e-4);
  assert.ok(Math.abs(roots[1] - 3) < 1e-4);
});

test('quadratic, matrix, statistics, and number theory solvers remain accurate', () => {
  const q1 = solveQuadratic(1, -5, 6);
  assert.equal(q1.nature, 'two_real');
  assert.equal(q1.discriminant, 1);
  assert.deepEqual(q1.roots, ['3', '2']);

  const gen = solveGeneralEquation('x^3 - 8 = 0', -5, 5);
  assert.equal(gen.roots.length, 1);
  assert.ok(Math.abs(gen.roots[0] - 2) < 1e-4);

  const A = [
    [4, 7],
    [2, 6],
  ];
  const B = [
    [1, 2],
    [3, 4],
  ];
  assert.deepEqual(matrixAdd(A, B), [
    [5, 9],
    [5, 10],
  ]);
  assert.ok(Math.abs(matrixDeterminant(A) - 10) < 1e-9);
  const { inverse } = matrixInverse(A);
  const prod = matrixMultiply(A, inverse);
  assert.ok(Math.abs(prod[0][0] - 1) < 1e-9);

  const sys = solveLinearSystem(
    [
      [2, 1],
      [1, -1],
    ],
    [5, 1]
  );
  assert.equal(sys.status, 'unique');
  assert.ok(sys.solution && Math.abs(sys.solution[0] - 2) < 1e-9);
  assert.deepEqual(eigen2x2(3, 0, 0, 5).realEigenvalues, [5, 3]);

  const stats = computeStatistics([2, 4, 4, 4, 5, 5, 7, 9]);
  assert.equal(stats.mean, 5);
  assert.equal(stats.median, 4.5);
  const reg = linearRegression([
    { x: 1, y: 3 },
    { x: 2, y: 5 },
    { x: 3, y: 7 },
  ]);
  assert.ok(Math.abs(reg.slope - 2) < 1e-9);
  assert.ok(Math.abs(binomialPMF(4, 2, 0.5) - 0.375) < 1e-9);
  assert.ok(Math.abs(normalCDF(0, 0, 1) - 0.5) < 1e-6);

  const g = gcdWithSteps(48, 18);
  assert.equal(g.gcd, 6);
  assert.equal(g.lcm, 144);
  assert.deepEqual(primeFactorization(360).factors, [
    { prime: 2, power: 3 },
    { prime: 3, power: 2 },
    { prime: 5, power: 1 },
  ]);
  assert.equal(eulerTotient(12), 4);
  assert.equal(modPow(2, 10, 1000), 24);
});

test('middle-school pure math solvers (Grades 7-9) return exact results', () => {
  const f = simplifyFraction(-18, 24);
  assert.equal(f.simplifiedText, '-3/4');
  assert.equal(f.gcdValue, 6);

  // 5x - 8 = 2x + 13 => x = 7
  const lin = solveLinearEquation(5, -8, 2, 13);
  assert.equal(lin.status, 'unique');
  assert.equal(lin.x, 7);
  assert.equal(lin.fractionText, '7');

  // x + y = 7, 2x - y = 5 => (4, 3)
  const sys = solveSystem2x2(1, 1, 7, 2, -1, 5);
  assert.equal(sys.status, 'unique');
  assert.equal(sys.x, 4);
  assert.equal(sys.y, 3);

  // Pythagoras 5-12-13
  const p1 = solvePythagoras({ a: 5, b: 12 });
  assert.equal(p1.c, 13);
  assert.equal(p1.area, 30);

  const p2 = solvePythagoras({ a: 5, c: 13 });
  assert.equal(p2.b, 12);

  // Octagon angles
  const oct = polygonAngles(8);
  assert.equal(oct.interiorSum, 1080);
  assert.equal(oct.eachInterior, 135);
  assert.equal(oct.eachExterior, 45);

  // Cylinder r=3, h=10
  const cyl = solidGeometry('cylinder', 3, 10);
  assert.ok(Math.abs(cyl.volume - Math.PI * 90) < 1e-9);

  // Set operations
  const sets = computeSetOperations(['1', '2', '3', '5'], ['2', '4', '5']);
  assert.deepEqual(sets.intersection, ['2', '5']);
  assert.deepEqual(sets.aMinusB, ['1', '3']);
  assert.equal(sets.subsetCountA, 16);

  // Identity expansion
  const id1 = expandIdentity('square_diff', 2, 3);
  assert.equal(id1.expanded, '4x² - 12x + 9');
  const id2 = expandIdentity('conjugate', 3, 5);
  assert.equal(id2.expanded, '9x² - 25');
});

test('middle-school curriculum and practice/quiz generators cover Grades 7, 8, and 9', () => {
  for (const grade of MIDDLE_SCHOOL_GRADES) {
    const gradeLessons = CURRICULUM_LESSONS.filter((l) => l.gradeLevel === grade);
    assert.ok(gradeLessons.length >= 3, `Expected at least 3 lessons for ${grade}`);

    const gradeTopics = getTopicsForGrade(grade);
    assert.ok(gradeTopics.length >= 3, `Expected at least 3 topics for ${grade}`);

    const quiz = generateChapterQuiz(grade, 5);
    assert.equal(quiz.length, 5);
    assert.ok(quiz.every((q) => q.gradeLevel === grade));
  }

  for (const t of PRACTICE_TOPICS) {
    for (const diff of ['basic', 'intermediate', 'advanced'] as const) {
      const problem = generatePracticeProblem(t.id, diff);
      assert.ok(problem.prompt.length > 0);
      assert.equal(checkPracticeAnswer(problem.expectedAnswer, problem.expectedAnswer, problem.tolerance), true);
      assert.equal(checkPracticeAnswer('9999999', problem.expectedAnswer, problem.tolerance), false);
    }
  }
  assert.equal(checkPracticeAnswer('۰.۵', '0.5'), true);
  assert.equal(checkPracticeAnswer('1/2', '0.5'), true);
});

test('complete 26-chapter curriculum (9+9+8) has 2-3 sections and checkpoint MCQs per section', () => {
  const g7 = CURRICULUM_LESSONS.filter((l) => l.gradeLevel === 'پایه هفتم');
  const g8 = CURRICULUM_LESSONS.filter((l) => l.gradeLevel === 'پایه هشتم');
  const g9 = CURRICULUM_LESSONS.filter((l) => l.gradeLevel === 'پایه نهم');
  assert.equal(g7.length, 9);
  assert.equal(g8.length, 9);
  assert.equal(g9.length, 8);
  assert.equal(CURRICULUM_LESSONS.length, 26);

  for (const les of CURRICULUM_LESSONS) {
    assert.ok(les.sections.length >= 2 && les.sections.length <= 3, `Lesson ${les.id} must have 2-3 sections`);
    for (const sec of les.sections) {
      assert.ok(sec.checkpointQuiz.length >= 2, `Section ${sec.id} must have >= 2 checkpoint MCQs`);
      for (const q of sec.checkpointQuiz) {
        assert.ok(q.options.length === 4, `Quiz ${q.id} must have 4 options`);
        assert.ok(q.correctIndex >= 0 && q.correctIndex < 4);
      }
    }
  }
});

test('interactive middle-school labs catalog contains 85 distinct modules across Grades 7-9', async () => {
  const { MATH_LABS_CATALOG, resolveLabId } = await import('./labsCatalog');
  assert.equal(MATH_LABS_CATALOG.length, 85);
  const ids = new Set(MATH_LABS_CATALOG.map((l) => l.id));
  assert.equal(ids.size, 85);
  assert.equal(resolveLabId('pythagoras'), 'g8-pythagoras');
  assert.equal(resolveLabId('venn'), 'g9-venn-ops');
});

test('standard curriculum question bank has 72 verified questions (24 per grade) and filters cleanly', async () => {
  const { STANDARD_QUESTION_BANK, filterStandardQuestionBank } = await import('./standardQuestionBank');
  assert.equal(STANDARD_QUESTION_BANK.length, 72);
  const ids = new Set(STANDARD_QUESTION_BANK.map((q) => q.id));
  assert.equal(ids.size, 72);
  for (const grade of MIDDLE_SCHOOL_GRADES) {
    const items = filterStandardQuestionBank({ gradeLevel: grade });
    assert.equal(items.length, 24, `Expected 24 standard questions for ${grade}`);
  }
  const hardGrade9 = filterStandardQuestionBank({ gradeLevel: 'پایه نهم', difficulty: 'سخت' });
  assert.ok(hardGrade9.length >= 6);
  assert.ok(hardGrade9.every((q) => q.grade_level === 'پایه نهم' && q.difficulty === 'سخت'));
});

test('strict student grade scoping returns current + previous grade only, and lesson narratives are rich', async () => {
  const { getAllowedGradesForStudent } = await import('./curriculumData');
  const { buildComprehensiveLessonNarrative } = await import('./lessonDepth');

  assert.deepEqual(getAllowedGradesForStudent('پایه هفتم'), ['پایه هفتم']);
  assert.deepEqual(getAllowedGradesForStudent('پایه هشتم'), ['پایه هشتم', 'پایه هفتم']);
  assert.deepEqual(getAllowedGradesForStudent('پایه نهم'), ['پایه نهم', 'پایه هشتم']);

  const sampleLesson = CURRICULUM_LESSONS[0];
  const sampleSection = sampleLesson.sections[0];
  const narrative = buildComprehensiveLessonNarrative(sampleLesson, sampleSection, 0);
  assert.ok(narrative.intuitionParagraphs.length >= 3);
  assert.ok(narrative.deepExplanationParagraphs.length >= 4);
  assert.equal(narrative.workedExamples.length, 2);
  assert.ok(narrative.stepByStepStrategy.length >= 5);
  assert.ok(narrative.commonPitfalls.length >= 3);
  assert.ok(narrative.masteryChecklist.length >= 4);
});

test('adaptive CAT placement engine escalates difficulty, detects careless errors, and maps prerequisites', async () => {
  const {
    createAdaptivePlacementSession,
    submitAdaptiveAnswer,
    computePlacementReport,
    stepDifficulty,
    buildDifficultyInsights,
  } = await import('./adaptiveEngine');
  const { getPlacementPoolForGrade } = await import('./placementBank');

  assert.equal(stepDifficulty('easy', true), 'medium');
  assert.equal(stepDifficulty('medium', true), 'hard');
  assert.equal(stepDifficulty('hard', false), 'medium');
  assert.equal(stepDifficulty('medium', false), 'easy');

  // Run full 12-question adaptive session for Grade 9 (tested on Grade 8)
  let state = createAdaptivePlacementSession('پایه نهم', 12);
  assert.equal(state.sourceGrade, 'ریاضی پایه هشتم');
  assert.ok(state.currentQuestion);

  let step = 0;
  while (!state.finished && state.currentQuestion) {
    const q = state.currentQuestion;
    // Alternate correct on even steps so adaptive engine explores multiple difficulties
    const pick = step % 2 === 0 ? q.correctIndex : (q.correctIndex + 1) % 4;
    state = submitAdaptiveAnswer(state, pick);
    step++;
  }
  assert.equal(state.responses.length, 12);
  const report = computePlacementReport('پایه نهم', state.responses, state.abilityTheta);
  assert.ok(report.scoreOutOf20 >= 0 && report.scoreOutOf20 <= 20);
  assert.ok(report.prerequisiteMap.length >= 6, 'Should cover broad previous-grade chapters');
  assert.ok(report.prerequisiteMap.every((p) => p.targetGradeChapters.length >= 1));

  // Verify careless-error anomaly detection: hard 100% correct vs easy 25% correct
  const pool9 = getPlacementPoolForGrade('پایه نهم');
  const hardQs = pool9.filter((q) => q.difficulty === 'hard').slice(0, 4);
  const easyQs = pool9.filter((q) => q.difficulty === 'easy').slice(0, 4);
  const synthetic = [
    ...hardQs.map((q) => ({ question: q, selectedIndex: q.correctIndex, isCorrect: true })),
    ...easyQs.map((q, idx) => ({
      question: q,
      selectedIndex: idx === 0 ? q.correctIndex : (q.correctIndex + 1) % 4,
      isCorrect: idx === 0,
    })),
  ];
  const anomalyReport = computePlacementReport('پایه نهم', synthetic, 0.5);
  assert.ok(
    anomalyReport.diagnostics.some((d) => d.id === 'diag-careless-pattern'),
    'Must flag careless error pattern when hard accuracy significantly beats easy accuracy'
  );

  const practiceInsights = buildDifficultyInsights([
    { difficulty: 'basic', total: 5, correct: 1 },
    { difficulty: 'advanced', total: 4, correct: 4 },
  ]);
  assert.ok(practiceInsights.some((i) => i.id === 'analytics-careless'));
});

test('middle-school calculator engine evaluates expressions, exact fractions, GCD/LCM, and linear equations accurately', async () => {
  const {
    evaluateMiddleSchoolExpression,
    simplifyFraction: calcSimplify,
    decimalToFraction,
    gcd,
    lcm,
    primeFactorization: calcPrimes,
    solveLinearAxPlusB,
  } = await import('./calculatorEngine');

  const r1 = evaluateMiddleSchoolExpression('√(144) + 3/4');
  assert.equal(r1.value, 12.75);
  assert.equal(r1.fraction?.formatted, '51/4');
  assert.equal(r1.fraction?.mixed, '12 و 3/4');

  const r2 = evaluateMiddleSchoolExpression('2^3 + abs(-5) * 2');
  assert.equal(r2.value, 18);

  const r3 = evaluateMiddleSchoolExpression('Ans + 2', 10);
  assert.equal(r3.value, 12);

  assert.throws(() => evaluateMiddleSchoolExpression('5 / 0'));
  assert.throws(() => evaluateMiddleSchoolExpression('√(-9)'));

  assert.equal(calcSimplify(24, 36)?.formatted, '2/3');
  assert.equal(decimalToFraction(0.75)?.formatted, '3/4');
  assert.equal(gcd(18, 24), 6);
  assert.equal(lcm(18, 24), 72);
  assert.deepEqual(calcPrimes(60), [2, 2, 3, 5]);

  const lin = solveLinearAxPlusB(3, -7, 1, 9);
  assert.equal(lin.status, 'unique');
  assert.equal(lin.x, 8);
});

test('math games catalog contains 24 distinct Grades 7-9 games across all 6 interactive engines with valid generators', async () => {
  const {
    MATH_GAMES_CATALOG,
    generateSpeedRound,
    generateMemoryDeck,
    generateGridHunt,
    generateTargetPuzzle,
    generateVisualSniperRound,
    generateLogicDefuserRound,
    isPrimeNumber,
  } = await import('./gamesCatalog');

  assert.equal(MATH_GAMES_CATALOG.length, 24);
  const ids = new Set(MATH_GAMES_CATALOG.map((g) => g.id));
  assert.equal(ids.size, 24);

  for (const grade of MIDDLE_SCHOOL_GRADES) {
    const gradeGames = MATH_GAMES_CATALOG.filter((g) => g.gradeLevel === grade);
    assert.equal(gradeGames.length, 8, `Expected 8 games for ${grade}`);
  }

  const engines = new Set(MATH_GAMES_CATALOG.map((g) => g.engine));
  assert.equal(engines.size, 6);

  for (const game of MATH_GAMES_CATALOG) {
    if (game.engine === 'speed_arena') {
      const r = generateSpeedRound(game.id);
      assert.ok(r.prompt.length > 0);
      assert.equal(r.options.length, 4);
      assert.ok(r.correctIndex >= 0 && r.correctIndex < 4);
    } else if (game.engine === 'memory_match') {
      const deck = generateMemoryDeck(game.id);
      assert.equal(deck.length, 12);
      const pairCounts = new Map<string, number>();
      for (const c of deck) {
        pairCounts.set(c.pairId, (pairCounts.get(c.pairId) || 0) + 1);
      }
      assert.equal(pairCounts.size, 6);
      assert.ok([...pairCounts.values()].every((cnt) => cnt === 2));
    } else if (game.engine === 'grid_hunter') {
      const g = generateGridHunt(game.id);
      assert.equal(g.cells.length, 16);
      const targets = g.cells.filter((c) => c.isTarget);
      assert.ok(targets.length >= 4 && targets.length <= 12);
    } else if (game.engine === 'target_builder') {
      const t = generateTargetPuzzle(game.id);
      assert.ok(t.tiles.length >= 5);
      assert.ok(Number.isFinite(t.targetValue));
    } else if (game.engine === 'visual_sniper') {
      const v = generateVisualSniperRound(game.id);
      assert.ok(v.prompt.length > 0);
      assert.ok(['coord_point', 'angle_laser', 'area_rect', 'slope_line'].includes(v.mode));
    } else if (game.engine === 'logic_defuser') {
      const d = generateLogicDefuserRound(game.id, 1);
      assert.equal(d.options.length, 4);
      assert.ok(d.correctIndex >= 0 && d.correctIndex < 4);
    }
  }

  assert.equal(isPrimeNumber(2), true);
  assert.equal(isPrimeNumber(29), true);
  assert.equal(isPrimeNumber(1), false);
  assert.equal(isPrimeNumber(51), false);
});


