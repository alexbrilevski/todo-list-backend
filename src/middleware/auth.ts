import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { fail } from '../utils/response.js';

export type AuthPayload = { userId: string };

declare module 'express-serve-static-core' {
  interface Request {
    userId?: string;
  }
}

export const readUserId = (req: Request): string | null => {
  const token: unknown = req.cookies?.[config.authCookieName];
  if (typeof token !== 'string' || !token) return null;
  try {
    const payload = jwt.verify(token, config.jwtSecret) as AuthPayload;
    return typeof payload.userId === 'string' ? payload.userId : null;
  } catch {
    return null;
  }
};

/** Protects resource routes: 401 with the usual envelope when not logged in. */
export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  const userId = readUserId(req);
  if (!userId) {
    res.status(401).json(fail('You are not authorized'));
    return;
  }
  req.userId = userId;
  next();
};

/** Only call after requireAuth. */
export const currentUserId = (req: Request): string => {
  if (!req.userId) throw new Error('currentUserId() used on a route without requireAuth');
  return req.userId;
};
