import { Router } from 'express';
import * as auth from '../controllers/authController.js';
import { validateBody } from '../middleware/validate.js';
import { loginSchema, registerSchema } from '../validation.js';

export const authRouter = Router();

authRouter.get('/me', auth.me);
authRouter.post('/login', validateBody(loginSchema), auth.login);
authRouter.delete('/login', auth.logout);
authRouter.post('/register', validateBody(registerSchema), auth.register);
