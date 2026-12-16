import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { API, app, loggedInAgent } from './helpers.js';

describe('auth', () => {
  it('GET /auth/me without a cookie returns 200 + resultCode 1', async () => {
    const res = await request(app).get(`${API}/auth/me`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ resultCode: 1, messages: ['You are not authorized'] });
  });

  it('registers, logs in, reports me and logs out', async () => {
    await loggedInAgent('john@example.com', 'pass123');

    const agent = request.agent(app);
    const login = await agent.post(`${API}/auth/login`)
      .send({ email: 'John@Example.com', password: 'pass123', rememberMe: true });
    expect(login.body.resultCode).toBe(0);
    expect(typeof login.body.data.userId).toBe('string');
    const cookie = login.headers['set-cookie'][0];
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/Max-Age=/);

    const me = await agent.get(`${API}/auth/me`);
    expect(me.body).toEqual({
      resultCode: 0,
      messages: [],
      fieldsErrors: [],
      data: { id: login.body.data.userId, email: 'john@example.com', login: 'john' },
    });

    const logout = await agent.delete(`${API}/auth/login`);
    expect(logout.body.resultCode).toBe(0);
    expect((await agent.get(`${API}/auth/me`)).body.resultCode).toBe(1);
  });

  it('rejects wrong credentials with resultCode 1', async () => {
    await loggedInAgent('a@example.com', 'right');
    const res = await request(app).post(`${API}/auth/login`).send({ email: 'a@example.com', password: 'wrong' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ resultCode: 1, messages: ['Incorrect email or password'] });
  });

  it('validates login input', async () => {
    const res = await request(app).post(`${API}/auth/login`).send({ email: 'nope', password: '' });
    expect(res.body.resultCode).toBe(1);
    expect(res.body.fieldsErrors.map((e: { field: string }) => e.field)).toEqual(['email', 'password']);
  });

  it('rejects duplicate registration', async () => {
    await loggedInAgent('dup@example.com');
    const res = await request(app).post(`${API}/auth/register`).send({ email: 'dup@example.com', password: 'abc' });
    expect(res.body).toMatchObject({ resultCode: 1, messages: ['User with this email already exists'] });
  });

  it('treats a tampered token as logged out', async () => {
    const res = await request(app).get(`${API}/auth/me`).set('Cookie', 'token=garbage');
    expect(res.body.resultCode).toBe(1);
  });

  it('allows CORS with credentials from the front end origin', async () => {
    const res = await request(app).options(`${API}/auth/login`)
      .set('Origin', 'http://localhost:3000')
      .set('Access-Control-Request-Method', 'DELETE')
      .set('Access-Control-Request-Headers', 'api-key,content-type');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:3000');
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });
});
