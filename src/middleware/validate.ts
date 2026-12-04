import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AppError } from '../utils/errors.js';

/** Validates and replaces req.body; unknown keys are stripped. */
export const validateBody = (schema: z.ZodType) =>
  (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const fieldsErrors = result.error.issues.map(issue => ({
        field: issue.path.join('.'),
        error: issue.message,
      }));
      const first = fieldsErrors[0];
      throw new AppError(first.field ? `${first.field}: ${first.error}` : first.error, fieldsErrors);
    }
    req.body = result.data;
    next();
  };
