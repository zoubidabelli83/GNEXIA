import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { apiRouter } from './src/server/routes/index.ts';
import { apiErrorHandler } from './src/server/middleware/errorHandler.ts';
import {
  createCorsMiddleware,
  createHelmetMiddleware,
  generalApiRateLimiter,
} from './src/server/middleware/security.ts';
import { serverEnv } from './src/server/config/env.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(createHelmetMiddleware());
  app.use(createCorsMiddleware());
  app.use(express.json({ limit: '1mb' }));

  // Mount REST API routes before frontend middleware/static fallback
  app.use('/api', generalApiRateLimiter, apiRouter);
  app.use('/api', apiErrorHandler);

  if (serverEnv.nodeEnv !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number.isFinite(serverEnv.port) && serverEnv.port > 0 ? serverEnv.port : 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`GNEXIA server listening on http://0.0.0.0:${port} (${serverEnv.nodeEnv})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start GNEXIA server:', err);
  process.exit(1);
});
