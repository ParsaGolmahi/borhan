-- Question Bank shared across teachers and students (excluding school admins)
CREATE TABLE IF NOT EXISTS question_bank (
  id TEXT PRIMARY KEY,
  author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  grade_level TEXT NOT NULL,
  chapter_topic TEXT NOT NULL,
  difficulty TEXT NOT NULL DEFAULT 'متوسط',
  question_type TEXT NOT NULL DEFAULT 'mcq' CHECK (question_type IN ('mcq', 'numeric', 'descriptive')),
  prompt TEXT NOT NULL,
  options_json TEXT NOT NULL DEFAULT '[]',
  correct_answer TEXT NOT NULL DEFAULT '',
  solution_explanation TEXT NOT NULL DEFAULT '',
  points REAL NOT NULL DEFAULT 2,
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'teachers_only')),
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'ai')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_question_bank_grade ON question_bank(grade_level);
CREATE INDEX IF NOT EXISTS idx_question_bank_visibility ON question_bank(visibility);
CREATE INDEX IF NOT EXISTS idx_question_bank_author ON question_bank(author_id);

-- Classroom Messages (teacher & student discussion feed per class)
CREATE TABLE IF NOT EXISTS class_messages (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_class_messages_class ON class_messages(class_id, created_at);

-- Classroom Educational Videos (Aparat & YouTube validated embeds)
CREATE TABLE IF NOT EXISTS class_videos (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  platform TEXT NOT NULL CHECK (platform IN ('aparat', 'youtube')),
  video_url TEXT NOT NULL,
  embed_url TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_class_videos_class ON class_videos(class_id, created_at);

-- Student Assignment File Upload metadata
ALTER TABLE assignment_submissions ADD COLUMN attachment_name TEXT NOT NULL DEFAULT '';
ALTER TABLE assignment_submissions ADD COLUMN attachment_path TEXT NOT NULL DEFAULT '';
ALTER TABLE assignment_submissions ADD COLUMN attachment_mime TEXT NOT NULL DEFAULT '';
