import { z } from 'zod';
import { TaskPriorities, TaskStatuses } from './models/Task.js';

const title = z.string().trim().min(1, 'Title is required').max(100, 'Title must be at most 100 characters');

const nullableDate = z.preprocess(
  value => (value === '' || value === undefined ? null : value),
  z.union([z.null(), z.coerce.date().refine(d => !Number.isNaN(d.getTime()), 'Invalid date')]),
);

const oneOf = (values: readonly number[], name: string) =>
  z.number().int().refine(v => values.includes(v), `Invalid ${name}`);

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

export const titleSchema = z.object({ title });

/** Missing or null `putAfterItemId` moves the item to the top. */
export const reorderSchema = z.object({
  putAfterItemId: z.string().nullable().optional().transform(v => v ?? null),
});

/**
 * The front end sends the whole task (incl. id, entityStatus, ...);
 * unknown keys are stripped and missing ones left unchanged.
 */
export const updateTaskSchema = z.object({
  title,
  description: z.string().max(1000).nullable(),
  status: oneOf(Object.values(TaskStatuses), 'status'),
  priority: oneOf(Object.values(TaskPriorities), 'priority'),
  startDate: nullableDate,
  deadline: nullableDate,
}).partial();
