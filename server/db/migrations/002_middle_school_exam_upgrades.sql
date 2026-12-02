-- Migration 002: Middle-School (Grades 7, 8, 9) Exam Metadata Upgrades
ALTER TABLE exams ADD COLUMN grade_level TEXT NOT NULL DEFAULT 'پایه هفتم';
ALTER TABLE exams ADD COLUMN difficulty TEXT NOT NULL DEFAULT 'متوسط';
ALTER TABLE exams ADD COLUMN show_solutions INTEGER NOT NULL DEFAULT 1;
