import { Router } from 'express';
import { authRouter } from './authRoutes.js';
import { todoListRouter } from './todoListRoutes.js';

export const v1Router = Router();

v1Router.use('/auth', authRouter);
v1Router.use('/todo-lists', todoListRouter);
