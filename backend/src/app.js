import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { fileURLToPath } from 'url';
import { env } from './config/env.js';
import { getDbMode } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import catalogRoutes from './routes/catalogRoutes.js';
import financeRoutes from './routes/financeRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import fileRoutes from './routes/fileRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import seoRoutes from './routes/seoRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..');

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' }
    })
  );
  app.use(
    cors({
      origin: [env.frontendUrl, 'http://localhost:5173', 'http://localhost:4173'],
      credentials: true
    })
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Chỉ phục vụ công khai ảnh Trade-in; ảnh GPLX nằm ở private_uploads (bắt buộc qua /api/files/license/:name)
  app.use('/uploads/tradein', express.static(path.join(backendRoot, 'uploads', 'tradein')));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'AutoLux Việt Nam API',
      dbMode: getDbMode(),
      timestamp: new Date().toISOString()
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api', catalogRoutes);
  app.use('/api/finance', financeRoutes);
  app.use('/api', bookingRoutes);
  app.use('/api/files', fileRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/', seoRoutes);

  // Global error handler
  app.use((err, _req, res, _next) => {
    console.error('[API Error]', err);
    const status = err.statusCode || 500;
    res.status(status).json({
      error: err.message || 'Lỗi máy chủ nội bộ.'
    });
  });

  return app;
}
