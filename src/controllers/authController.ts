import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { readUserId, type AuthPayload } from '../middleware/auth.js';
import * as authService from '../services/authService.js';
import { fail, ok } from '../utils/response.js';

const cookieOptions = () => ({
  httpOnly: true,
  secure: config.cookieSecure,
  sameSite: config.cookieSecure ? 'none' as const : 'lax' as const,
  path: '/',
});

const setAuthCookie = (res: Response, userId: string, rememberMe: boolean) => {
  const ttlMs = rememberMe ? config.rememberMeTtlMs : config.sessionTtlMs;
  const payload: AuthPayload = { userId };
  const token = jwt.sign(payload, config.jwtSecret, { expiresIn: Math.floor(ttlMs / 1000) });
  // Without "remember me" it is a session cookie (cleared when the browser closes).
  res.cookie(config.authCookieName, token, rememberMe ? { ...cookieOptions(), maxAge: ttlMs } : cookieOptions());
};

export const me = async (req: Request, res: Response) => {
  const userId = readUserId(req);
  const user = userId ? await authService.getUser(userId) : null;
  // HTTP 200 on purpose: the app's initialization treats non-2xx as a crash.
  if (!user) {
    res.json(fail('You are not authorized'));
    return;
  }
  res.json(ok({ id: user.id, email: user.email, login: user.login }));
};

export const login = async (req: Request, res: Response) => {
  const { email, password, rememberMe } = req.body;
  const user = await authService.verifyCredentials(email, password);
  setAuthCookie(res, user.id, rememberMe);
  res.json(ok({ userId: user.id }));
};

export const logout = (_req: Request, res: Response) => {
  res.clearCookie(config.authCookieName, cookieOptions());
  res.json(ok());
};

export const register = async (req: Request, res: Response) => {
  const { email, password, login } = req.body;
  const user = await authService.register(email, password, login ?? email.split('@')[0]);
  setAuthCookie(res, user.id, false);
  res.json(ok({ userId: user.id }));
};
