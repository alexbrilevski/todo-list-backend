import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/errors.js';
import { fail } from '../utils/response.js';

export const notFoundHandler = (_req: Request, res: Response) => {
  res.status(404).json(fail('Endpoint not found'));
};

export const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AppError) {
    // Business errors: HTTP 200 + resultCode 1, as the front end expects.
    res.status(200).json(fail(err.message, err.fieldsErrors));
    return;
  }
  // body-parser errors (malformed JSON, payload too large) carry a 4xx status.
  const status = (err as { status?: number }).status;
  if (typeof status === 'number' && status >= 400 && status < 500) {
    res.status(status).json(fail((err as Error).message));
    return;
  }
  console.error(err);
  res.status(500).json(fail('Internal server error'));
};
