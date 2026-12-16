import request from 'supertest';
import { createApp } from '../src/app.js';

export const app = createApp();

/** Prefix for versioned API routes. */
export const API = '/api/v1';

/** Registers a user and returns a supertest agent that keeps the auth cookie. */
export const loggedInAgent = async (email = 'user@example.com', password = 'secret') => {
  const agent = request.agent(app);
  const res = await agent.post(`${API}/auth/register`).send({ email, password });
  if (res.body.resultCode !== 0) throw new Error(`register failed: ${JSON.stringify(res.body)}`);
  return agent;
};
