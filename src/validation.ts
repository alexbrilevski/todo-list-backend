import { z } from 'zod';

export const loginSchema = z.object({
  email: z.email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional().default(false),
  captcha: z.string().optional(),
});

export const registerSchema = z.object({
  email: z.email('Invalid email address'),
  password: z.string().min(3, 'Password must be at least 3 characters').max(128),
  login: z.string().trim().min(1).max(50).optional(),
});
