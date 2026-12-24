import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { API, app, loggedInAgent } from './helpers.js';

describe('todo lists', () => {
  it('requires auth', async () => {
    const res = await request(app).get(`${API}/todo-lists`);
    expect(res.status).toBe(401);
    expect(res.body.resultCode).toBe(1);
    const tampered = await request(app).get(`${API}/todo-lists`).set('Cookie', 'token=garbage');
    expect(tampered.status).toBe(401);
  });

  it('creates, lists (newest first), renames and deletes', async () => {
    const agent = await loggedInAgent();

    const first = await agent.post(`${API}/todo-lists`).send({ title: 'First' });
    expect(first.body.resultCode).toBe(0);
    const item = first.body.data.item;
    expect(Object.keys(item).sort()).toEqual(['addedDate', 'id', 'order', 'title']);
    expect(item.addedDate).toMatch(/^\d{4}-\d{2}-\d{2}T/);

    await agent.post(`${API}/todo-lists`).send({ title: 'Second' });

    const list = await agent.get(`${API}/todo-lists`);
    expect(Array.isArray(list.body)).toBe(true);
    expect(list.body.map((t: { title: string }) => t.title)).toEqual(['Second', 'First']);

    const rename = await agent.put(`${API}/todo-lists/${item.id}`).send({ title: 'Renamed' });
    expect(rename.body).toEqual({ data: {}, resultCode: 0, messages: [], fieldsErrors: [] });

    expect((await agent.delete(`${API}/todo-lists/${item.id}`)).body.resultCode).toBe(0);
    const after = await agent.get(`${API}/todo-lists`);
    expect(after.body.map((t: { title: string }) => t.title)).toEqual(['Second']);
  });

  it('validates the title', async () => {
    const agent = await loggedInAgent();
    const res = await agent.post(`${API}/todo-lists`).send({ title: '   ' });
    expect(res.body).toMatchObject({ resultCode: 1, messages: ['title: Title is required'] });
    const long = await agent.post(`${API}/todo-lists`).send({ title: 'x'.repeat(101) });
    expect(long.body.resultCode).toBe(1);
  });

  it('isolates users from each other', async () => {
    const alice = await loggedInAgent('alice@example.com');
    const bob = await loggedInAgent('bob@example.com');
    const { body } = await alice.post(`${API}/todo-lists`).send({ title: 'Private' });
    const id = body.data.item.id;

    expect((await bob.get(`${API}/todo-lists`)).body).toEqual([]);
    expect((await bob.put(`${API}/todo-lists/${id}`).send({ title: 'Hacked' })).body)
      .toMatchObject({ resultCode: 1, messages: ['Todo list not found'] });
    expect((await bob.delete(`${API}/todo-lists/${id}`)).body.resultCode).toBe(1);
    expect((await alice.get(`${API}/todo-lists`)).body[0].title).toBe('Private');
  });

  it('handles malformed ids and JSON', async () => {
    const agent = await loggedInAgent();
    expect((await agent.delete(`${API}/todo-lists/not-an-id`)).body.resultCode).toBe(1);
    const bad = await agent.post(`${API}/todo-lists`).set('Content-Type', 'application/json').send('{oops');
    expect(bad.status).toBe(400);
    expect(bad.body.resultCode).toBe(1);
  });
});
