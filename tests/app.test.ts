import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from './helpers.js';

describe('app', () => {
  it('GET /health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('unknown routes return 404 with the envelope', async () => {
    const res = await request(app).get('/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ data: {}, resultCode: 1, messages: ['Endpoint not found'], fieldsErrors: [] });
  });

  it('serializes models with string ids and ISO dates', async () => {
    const { TodoListModel } = await import('../src/models/TodoList.js');
    const { Types } = await import('mongoose');
    const doc = await TodoListModel.create({ userId: new Types.ObjectId(), title: 'x' });
    const json = doc.toJSON() as Record<string, unknown>;
    expect(Object.keys(json).sort()).toEqual(['addedDate', 'id', 'order', 'title']);
    expect(typeof json.id).toBe('string');
    expect(json.addedDate).toBe(doc.addedDate.toISOString());
  });
});
