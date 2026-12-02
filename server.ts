import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { getDb, type DbClient } from './server/db/database';
import { createAuthRouter } from './server/routes/auth';
import { createClassesRouter } from './server/routes/classes';
import { createExamsRouter } from './server/routes/exams';
import { createEducationRouter } from './server/routes/education';
import { createSchoolRouter } from './server/routes/school';
import { createAiRouter } from './server/routes/ai';
import { createQuestionBankRouter } from './server/routes/questionBank';
import { buildProjectSourceZip } from './server/utils/zipExporter';

export function createApiApp(db: DbClient) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10mb' }));

  // Serve SVG favicon cleanly to eliminate browser /favicon.ico 404 errors
  app.get('/favicon.ico', (_req, res) => {
    const svgPath = path.resolve(process.cwd(), 'public', 'borhan-logo.svg');
    if (fs.existsSync(svgPath)) {
      res.type('image/svg+xml').sendFile(svgPath);
    } else {
      res.status(204).end();
    }
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'borhan-math-ecosystem' });
  });

  app.get('/api/config', (_req, res) => {
    res.json({
      sourceDownloadEnabled: process.env.HIDE_SOURCE_DOWNLOAD !== 'true',
    });
  });

  // Safe clean source-code ZIP archive download (excludes secrets, .env, DB, and node_modules)
  // Set HIDE_SOURCE_DOWNLOAD=true in production .env to disable this route before public launch.
  app.get('/api/export-source.zip', (_req, res) => {
    if (process.env.HIDE_SOURCE_DOWNLOAD === 'true') {
      res.status(404).json({ error: 'دانلود کد منبع در محیط انتشار غیرفعال شده است.' });
      return;
    }
    try {
      const zipBuffer = buildProjectSourceZip(process.cwd());
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="borhan-math-ecosystem.zip"');
      res.setHeader('Content-Length', String(zipBuffer.length));
      res.send(zipBuffer);
    } catch (err) {
      console.error('[ZIP Export Error]', err);
      res.status(500).json({ error: 'خطا در ساخت فایل فشرده پروژه.' });
    }
  });

  app.use('/api/auth', createAuthRouter(db));
  app.use('/api/classes', createClassesRouter(db));
  app.use('/api/exams', createExamsRouter(db));
  app.use('/api/education', createEducationRouter(db));
  app.use('/api/schools', createSchoolRouter(db));
  app.use('/api/ai', createAiRouter(db));
  app.use('/api/question-bank', createQuestionBankRouter(db));

  // Consistent JSON 404 for unknown API paths
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'مسیر API مورد نظر یافت نشد.' });
  });

  // Centralized error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message = err instanceof Error ? err.message : 'خطای غیرمنتظره در سرور رخ داد.';
    console.error('[Server Error]', err);
    res.status(500).json({ error: message });
  });

  return app;
}

async function startServer() {
  const db = getDb();
  const app = createApiApp(db);
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Borhan Math Ecosystem server running on http://0.0.0.0:${port}`);
  });
}

// Only start listening when executed directly (not when imported in tests)
const isDirectRun =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  path.resolve(process.argv[1]).endsWith('server.ts');

if (isDirectRun) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
