import { env } from './config/env.js';
import { initDatabase } from './config/db.js';
import { createApp } from './app.js';
import { startBackgroundJobs } from './jobs/scheduler.js';

async function bootstrap() {
  await initDatabase();
  const app = createApp();
  startBackgroundJobs();

  app.listen(env.port, () => {
    console.log(`[MUCARDI API] Running at http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('[MUCARDI API] Fatal startup error:', err);
  process.exit(1);
});
