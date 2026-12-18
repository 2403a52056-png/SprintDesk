import cors from 'cors';
import express from 'express';
import { getDbMode } from './config/db.js';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import bugRoutes from './routes/bugRoutes.js';
import commentRoutes from './routes/commentRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import userRoutes from './routes/userRoutes.js';

const buildAllowedOrigins = () => {
  const origins = new Set([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]);
  if (env.clientUrl) origins.add(env.clientUrl);
  if (env.appUrl) origins.add(env.appUrl);
  return origins;
};

export const mountApiApp = (app) => {
  const allowedOrigins = buildAllowedOrigins();

  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          return callback(null, true);
        }
        if (allowedOrigins.has(origin) || /^https:\/\/[a-z0-9-]+\.run\.app$/i.test(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin not permitted by CORS policy'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      success: true,
      service: 'SprintDesk API',
      databaseMode: getDbMode(),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/projects', projectRoutes);
  app.use('/api/tasks', taskRoutes);
  app.use('/api/bugs', bugRoutes);
  app.use('/api/comments', commentRoutes);
  app.use('/api/dashboard', dashboardRoutes);

  // Scope API 404 and error handling strictly to /api/* when mounted alongside Vite SPA
  app.use('/api', notFoundHandler);
  app.use('/api', errorHandler);
};

export const createStandaloneApp = () => {
  const app = express();
  mountApiApp(app);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
};
