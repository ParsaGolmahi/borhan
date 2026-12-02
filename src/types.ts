export type UserRole = 'student' | 'teacher' | 'admin';

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  grade_level: string;
  bio: string;
  created_at: string;
}

export interface ClassItem {
  id: string;
  teacher_id?: string;
  school_id?: string | null;
  title: string;
  subject: string;
  grade_level: string;
  description: string;
  invite_code: string;
  created_at: string;
  teacher_name?: string;
  teacher_email?: string;
  school_name?: string | null;
  student_count?: number;
  exam_count?: number;
  assignment_count?: number;
  joined_at?: string;
}

export interface ClassMember {
  id: string;
  full_name: string;
  email: string;
  grade_level: string;
  joined_at: string;
}

export interface AssignmentItem {
  id: string;
  class_id: string;
  teacher_id: string;
  title: string;
  instructions: string;
  due_date: string;
  max_points: number;
  created_at: string;
  submission_count?: number;
}

export interface AssignmentSubmission {
  id: string;
  assignment_id: string;
  student_id: string;
  student_name?: string;
  student_email?: string;
  content: string;
  grade: number | null;
  feedback: string;
  submitted_at: string;
  graded_at: string | null;
  attachment_name?: string;
  attachment_mime?: string;
}

export interface ClassMessage {
  id: string;
  class_id: string;
  author_id: string;
  author_name: string;
  author_role: UserRole;
  body: string;
  created_at: string;
}

export interface ClassVideo {
  id: string;
  class_id: string;
  teacher_id: string;
  teacher_name?: string;
  title: string;
  description: string;
  platform: 'aparat' | 'youtube';
  video_url: string;
  embed_url: string;
  created_at: string;
}

export interface QuestionBankItem {
  id: string;
  author_id: string;
  author_name: string;
  grade_level: string;
  chapter_topic: string;
  difficulty: string;
  question_type: 'mcq' | 'numeric' | 'descriptive';
  prompt: string;
  options: string[];
  correct_answer: string;
  solution_explanation: string;
  points: number;
  visibility: 'public' | 'teachers_only';
  source: 'manual' | 'ai';
  created_at: string;
}

export interface AnnouncementItem {
  id: string;
  school_id?: string | null;
  class_id?: string | null;
  author_id: string;
  author_name?: string;
  class_title?: string | null;
  school_name?: string | null;
  title: string;
  body: string;
  target_role: string;
  created_at: string;
}

export interface ExamItem {
  id: string;
  creator_id?: string;
  class_id: string | null;
  class_title?: string | null;
  teacher_name?: string;
  title: string;
  description: string;
  topic: string;
  grade_level?: string;
  difficulty?: string;
  show_solutions?: number;
  duration_minutes: number;
  is_published?: number;
  is_public_practice?: number;
  created_at: string;
  question_count?: number;
  total_points?: number;
  submission_count?: number;
  pending_grading_count?: number;
  submission_id?: string | null;
  submission_status?: 'submitted' | 'graded' | null;
  auto_score?: number | null;
  manual_score?: number | null;
  submission_total_points?: number | null;
  submitted_at?: string | null;
}

export interface ExamQuestion {
  id: string;
  order_index: number;
  question_type: 'mcq' | 'numeric' | 'descriptive';
  prompt: string;
  options: string[];
  points: number;
  correct_answer?: string;
  solution_explanation?: string;
}

export interface ExamAnswerRecord {
  id: string;
  submission_id: string;
  question_id: string;
  answer_text: string;
  is_correct: number | null;
  awarded_points: number;
  feedback: string;
}

export interface ExamSubmissionRecord {
  id: string;
  exam_id: string;
  student_id: string;
  student_name?: string;
  student_email?: string;
  status: 'submitted' | 'graded';
  auto_score: number;
  manual_score: number;
  total_points: number;
  teacher_feedback: string;
  submitted_at: string;
  graded_at: string | null;
  answers?: ExamAnswerRecord[];
}

export interface CustomLesson {
  id: string;
  teacher_id: string;
  teacher_name?: string;
  class_id: string | null;
  class_title?: string | null;
  grade_level: string;
  topic: string;
  title: string;
  summary: string;
  content: string;
  created_at: string;
}

export interface LessonProgressRecord {
  lessonId: string;
  completedSections: string[];
  masteredSections: string[];
  totalSections: number;
  updatedAt: string;
}

export interface DifficultyStat {
  correct: number;
  total: number;
  percent: number;
}

export interface DifficultyBreakdown {
  easy: DifficultyStat;
  medium: DifficultyStat;
  hard: DifficultyStat;
}

export interface PrerequisiteChapterReport {
  sourceChapter: string;
  sourceTitle: string;
  correct: number;
  total: number;
  percent: number;
  status: 'strong' | 'review' | 'critical';
  targetGradeChapters: string[];
  connectionReason: string;
  linkedLessonId?: string;
  linkedLabId?: string;
}

export interface DiagnosticInsight {
  id: string;
  severity: 'info' | 'warning' | 'critical' | 'positive';
  title: string;
  description: string;
  actionLabel?: string;
  linkedLessonId?: string;
}

export interface PlacementAttemptRecord {
  id: string;
  targetGrade: string;
  sourceGrade: string;
  scoreOutOf20: number;
  percent: number;
  abilityTheta: number;
  difficultyBreakdown: DifficultyBreakdown;
  prerequisiteMap: PrerequisiteChapterReport[];
  diagnostics: DiagnosticInsight[];
  createdAt: string;
}

export interface StudentAnalytics {
  enrolledClassesCount: number;
  practiceTotal: number;
  practiceCorrect: number;
  practiceByTopic: { topic: string; total: number; correct: number }[];
  practiceByDifficulty: { difficulty: string; total: number; correct: number }[];
  examHistory: {
    submission_id: string;
    exam_id: string;
    exam_title: string;
    topic: string;
    status: string;
    score: number;
    total_points: number;
    submitted_at: string;
  }[];
  placementHistory: PlacementAttemptRecord[];
  completedSectionsCount: number;
  masteredSectionsCount: number;
  fullyCompletedLessons: number;
  recentAnnouncements: AnnouncementItem[];
}

export interface TeacherAnalytics {
  summary: {
    class_count: number;
    unique_students: number;
    exam_count: number;
    published_exams: number;
    pending_grading: number;
    custom_lessons_count: number;
  };
  examPerformance: {
    exam_id: string;
    title: string;
    topic: string;
    class_title: string | null;
    submissions: number;
    avg_percentage: number | null;
  }[];
}

export interface SchoolItem {
  id: string;
  name: string;
  code: string;
  city: string;
  education_level: string;
  description: string;
  admin_id?: string;
  admin_name?: string;
  teacher_count?: number;
  student_count?: number;
  class_count?: number;
  member_role?: string;
  department?: string;
  created_at?: string;
}

export interface SchoolMember {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  grade_level: string;
  member_role: 'teacher' | 'student';
  department: string;
  joined_at: string;
}

export interface AIConversation {
  id: string;
  assistant_type: 'student_tutor' | 'teacher_copilot';
  topic: string;
  title: string;
  message_count?: number;
  created_at: string;
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  provider?: string;
  model?: string;
  created_at?: string;
}

export interface GeneratedQuestionDraft {
  question_type: 'mcq' | 'numeric' | 'descriptive';
  prompt: string;
  options: string[];
  correct_answer: string;
  points: number;
  solution_explanation: string;
}
