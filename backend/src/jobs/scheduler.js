import cron from 'node-cron';
import { processOutboxQueue, releaseExpiredDepositHolds } from '../repositories/store.js';

let scheduledTask = null;

export function startBackgroundJobs() {
  if (scheduledTask) return scheduledTask;

  // Chạy mỗi 5 phút: nhả xe quá hạn Soft Hold 15p / Hard Hold 48h & gửi NotificationOutbox
  scheduledTask = cron.schedule('*/5 * * * *', async () => {
    try {
      const released = await releaseExpiredDepositHolds();
      const sent = await processOutboxQueue();
      if (released > 0 || sent > 0) {
        console.log(`[CRON] Released ${released} expired hold(s), dispatched ${sent} outbox message(s).`);
      }
    } catch (err) {
      console.error('[CRON] Error running scheduled maintenance:', err.message);
    }
  });

  return scheduledTask;
}
