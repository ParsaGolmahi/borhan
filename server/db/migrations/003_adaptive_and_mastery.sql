-- Upgrade lesson_progress with mastery tracking (completed reading + passed checkpoint quiz)
ALTER TABLE lesson_progress ADD COLUMN mastered_sections_json TEXT NOT NULL DEFAULT '[]';

-- Adaptive placement exam attempts (previous grade diagnostic -> current grade prerequisite map)
CREATE TABLE IF NOT EXISTS placement_attempts (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_grade TEXT NOT NULL,
  source_grade TEXT NOT NULL,
  score_out_of_20 REAL NOT NULL DEFAULT 0,
  percent INTEGER NOT NULL DEFAULT 0,
  ability_theta REAL NOT NULL DEFAULT 0,
  difficulty_breakdown_json TEXT NOT NULL DEFAULT '{}',
  prerequisite_map_json TEXT NOT NULL DEFAULT '[]',
  diagnostics_json TEXT NOT NULL DEFAULT '[]',
  answers_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_placement_student ON placement_attempts(student_id);
