import cookieParser from 'cookie-parser';
import cors from 'cors';
import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { connectDB } from './database/connection.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import activityRoutes from './modules/activities/activity.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import employeeRoutes from './modules/employees/employee.routes.js';
import importRoutes from './modules/imports/import.routes.js';
import leadRoutes from './modules/leads/lead.routes.js';
import noteRoutes from './modules/notes/note.routes.js';
import stageRoutes from './modules/pipeline/stage.routes.js';
import tagRoutes from './modules/tags/tag.routes.js';

const app = express();

app.set('trust proxy', 1);

const allowedOrigins = [
  ...env.FRONTEND_URL.split(',').map((o) => o.trim().replace(/\/+$/, '')).filter(Boolean),
  'https://crmplus.web.app',
];

app.use(helmet());
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'crm-api' });
});

app.use('/api/v1', apiLimiter);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/employees', employeeRoutes);
app.use('/api/v1/activities', activityRoutes);
app.use('/api/v1/leads', leadRoutes);
app.use('/api/v1/leads', noteRoutes);
app.use('/api/v1/leads', activityRoutes);
app.use('/api/v1/stages', stageRoutes);
app.use('/api/v1/tags', tagRoutes);
app.use('/api/v1/imports', importRoutes);

app.use(errorHandler);

async function start() {
  await connectDB();
  app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`CRM API listening on port ${env.PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

export default app;
