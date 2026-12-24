import { z } from 'zod';
import { TaskPriorities, TaskStatuses } from './models/Task.js';

// Readable message for missing fields instead of "expected string, received undefined".
z.config({ customError: issue => (issue.input === undefined ? 'Required' : undefined) });

const title = z.string().trim().min(1, 'Title is required').max(100, 'Title must be at most 100 characters');

/** Required key; `null` or `""` means "no date", otherwise a parsable date string. */
const nullableDate = z.string().nullable().transform((value, ctx) => {
  if (value === null || value === '') return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    ctx.addIssue({ code: 'custom', message: 'Invalid date' });
    return z.NEVER;
  }
  return date;
});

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
 * Complete UpdateTaskModel, as in the original API: every field is required
 * (description and dates may be null). Unknown keys, such as the front end's
 * id, entityStatus or the original's `completed`, are stripped.
 */
export const updateTaskSchema = z.object({
  title,
  description: z.string().max(1000).nullable(),
  status: oneOf(Object.values(TaskStatuses), 'status'),
  priority: oneOf(Object.values(TaskPriorities), 'priority'),
  startDate: nullableDate,
  deadline: nullableDate,
});
