import type { FieldError } from './response.js';

/** Business error: reported to the client as HTTP 200 + resultCode 1. */
export class AppError extends Error {
  constructor(message: string, public fieldsErrors: FieldError[] = []) {
    super(message);
    this.name = 'AppError';
  }
}

/** Resource missing or not owned by the current user. */
export class NotFoundError extends AppError {
  constructor(what: string) {
    super(`${what} not found`);
    this.name = 'NotFoundError';
  }
}
