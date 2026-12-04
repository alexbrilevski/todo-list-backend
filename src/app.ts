import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { config } from './config.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { authRouter } from './routes/authRoutes.js';
import { todoListRouter } from './routes/todoListRoutes.js';

export const createApp = () => {
  const app = express();

  app.disable('x-powered-by');
  app.use(cors({
    origin: config.corsOrigins,
    credentials: true,
    allowedHeaders: ['Content-Type', 'API-KEY'],
  }));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/auth', authRouter);
  app.use('/todo-lists', todoListRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
