import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { STANDARD_QUESTION_BANK } from '../../src/math/standardQuestionBank';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const SYSTEM_BANK_AUTHOR_ID = 'system-borhan-bank';

/**
 * Relational database abstraction layer.
 * Currently backed by SQLite (better-sqlite3) for rapid local/single-node deployment.
 * All application routes interact only with these parameterized helpers so switching to
 * PostgreSQL (node-postgres / pg) only requires replacing this adapter module.
 */
export interface DbClient {
  queryAll<T = Record<string, unknown>>(sql: string, params?: unknown[]): T[];
  queryOne<T = Record<string, unknown>>(sql: string, params?: unknown[]): T | undefined;
  execute(sql: string, params?: unknown[]): { changes: number };
  transaction<T>(fn: () => T): T;
  close(): void;
}

export function createDatabase(dbPath?: string): DbClient {
  const resolvedPath =
    dbPath || process.env.DATABASE_PATH || path.resolve(process.cwd(), 'data', 'borhan.sqlite');

  if (resolvedPath !== ':memory:') {
    const dir = path.dirname(resolvedPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const sqlite = new Database(resolvedPath);
  sqlite.pragma('foreign_keys = ON');
  if (resolvedPath !== ':memory:') {
    sqlite.pragma('journal_mode = WAL');
  }

  runMigrations(sqlite);
  seedUnifiedQuestionBank(sqlite);

  return {
    queryAll<T>(sql: string, params: unknown[] = []): T[] {
      return sqlite.prepare(sql).all(...params) as T[];
    },
    queryOne<T>(sql: string, params: unknown[] = []): T | undefined {
      return sqlite.prepare(sql).get(...params) as T | undefined;
    },
    execute(sql: string, params: unknown[] = []): { changes: number } {
      const info = sqlite.prepare(sql).run(...params);
      return { changes: info.changes };
    },
    transaction<T>(fn: () => T): T {
      const wrapped = sqlite.transaction(fn);
      return wrapped();
    },
    close(): void {
      sqlite.close();
    },
  };
}

function seedUnifiedQuestionBank(sqlite: Database.Database): void {
  const seedTx = sqlite.transaction(() => {
    // Non-loginable system author for official Borhan curriculum & auto-generated public bank items
    sqlite
      .prepare(
        `INSERT OR IGNORE INTO users (id, email, password_hash, full_name, role, grade_level, bio)
         VALUES (?, ?, ?, ?, 'teacher', '', ?)`
      )
      .run(
        SYSTEM_BANK_AUTHOR_ID,
        'bank@borhan.internal',
        'locked-system-account-no-login',
        'بانک جامع برهان',
        'مخزن واحد سؤالات استاندارد و هوشمند ریاضی متوسطه اول'
      );

    const insertQ = sqlite.prepare(
      `INSERT OR IGNORE INTO question_bank
       (id, author_id, grade_level, chapter_topic, difficulty, question_type, prompt, options_json, correct_answer, solution_explanation, points, visibility, source)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'public', 'manual')`
    );

    for (const q of STANDARD_QUESTION_BANK) {
      insertQ.run(
        q.id,
        SYSTEM_BANK_AUTHOR_ID,
        q.grade_level,
        q.chapter_topic,
        q.difficulty,
        q.question_type,
        q.prompt,
        JSON.stringify(q.options),
        q.correct_answer,
        q.solution_explanation,
        q.points
      );
    }
  });

  seedTx();
}

function runMigrations(sqlite: Database.Database): void {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const migrationsDir = path.resolve(__dirname, 'migrations');
  if (!fs.existsSync(migrationsDir)) return;

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const appliedRows = sqlite
    .prepare('SELECT version FROM schema_migrations')
    .all() as { version: string }[];
  const applied = new Set(appliedRows.map((r) => r.version));

  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
    const apply = sqlite.transaction(() => {
      sqlite.exec(sql);
      sqlite.prepare('INSERT INTO schema_migrations (version) VALUES (?)').run(file);
    });
    apply();
  }
}

let singletonDb: DbClient | null = null;

export function getDb(): DbClient {
  if (!singletonDb) {
    singletonDb = createDatabase();
  }
  return singletonDb;
}
