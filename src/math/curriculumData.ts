import type { MathToolId } from '../components/math/MathToolsSuite';
import { GRADE_7_LESSONS } from './curriculumGrade7';
import { GRADE_8_LESSONS } from './curriculumGrade8';
import { GRADE_9_LESSONS } from './curriculumGrade9';

export type MiddleSchoolGrade = 'پایه هفتم' | 'پایه هشتم' | 'پایه نهم';

export const MIDDLE_SCHOOL_GRADES: MiddleSchoolGrade[] = [
  'پایه هفتم',
  'پایه هشتم',
  'پایه نهم',
];

export interface SectionQuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CurriculumSection {
  id: string;
  heading: string;
  textbookQuote: string;
  explanation: string;
  keyFormula?: string;
  workedExample: {
    problem: string;
    steps: string[];
    answer: string;
  };
  commonMistake?: string;
  checkpointQuiz: SectionQuizQuestion[];
}

export interface CurriculumLesson {
  id: string;
  gradeLevel: MiddleSchoolGrade;
  chapterNumber: number;
  bookTitle: string;
  chapter: string;
  title: string;
  summary: string;
  linkedLab?: string;
  linkedTool?: MathToolId;
  sections: CurriculumSection[];
}

export const CURRICULUM_LESSONS: CurriculumLesson[] = [
  ...GRADE_7_LESSONS,
  ...GRADE_8_LESSONS,
  ...GRADE_9_LESSONS,
];

export function normalizeMiddleSchoolGrade(grade?: string): MiddleSchoolGrade | null {
  if (!grade) return null;
  if (grade.includes('هفتم') || grade === '7') return 'پایه هفتم';
  if (grade.includes('هشتم') || grade === '8') return 'پایه هشتم';
  if (grade.includes('نهم') || grade === '9') return 'پایه نهم';
  return null;
}

export function getLessonsForGrade(grade: MiddleSchoolGrade): CurriculumLesson[] {
  return CURRICULUM_LESSONS.filter((l) => l.gradeLevel === grade);
}

/**
 * Strict lesson grade visibility rule for students:
 * - Grade 7 -> only Grade 7
 * - Grade 8 -> Grade 8 + previous grade (Grade 7)
 * - Grade 9 -> Grade 9 + previous grade (Grade 8)
 */
export function getAllowedGradesForStudent(grade?: string): MiddleSchoolGrade[] {
  const norm = normalizeMiddleSchoolGrade(grade);
  if (norm === 'پایه هفتم') return ['پایه هفتم'];
  if (norm === 'پایه هشتم') return ['پایه هشتم', 'پایه هفتم'];
  if (norm === 'پایه نهم') return ['پایه نهم', 'پایه هشتم'];
  return ['پایه هفتم', 'پایه هشتم', 'پایه نهم'];
}

