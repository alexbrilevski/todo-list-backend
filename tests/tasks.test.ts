import { describe, expect, it } from 'vitest';
import { TaskModel } from '../src/models/Task.js';
import { UserModel } from '../src/models/User.js';
import { API, loggedInAgent } from './helpers.js';

/** A complete UpdateTaskModel, as the front end sends it. */
const fullModel = (overrides: Record<string, unknown> = {}) => ({
  title: 'T',
  description: null,
  status: 0,
  priority: 0,
  startDate: null,
  deadline: null,
  ...overrides,
});

const setup = async () => {
  const agent = await loggedInAgent();
  const { body } = await agent.post(`${API}/todo-lists`).send({ title: 'List' });
  return { agent, todoListId: body.data.item.id as string };
};

describe('tasks', () => {
  it('creates a task with the shape the front end expects', async () => {
    const { agent, todoListId } = await setup();
    const res = await agent.post(`${API}/todo-lists/${todoListId}/tasks`).send({ title: 'Buy milk' });
    expect(res.body.resultCode).toBe(0);
    expect(res.body.data.item).toMatchObject({
      todoListId,
      title: 'Buy milk',
      description: null,
      status: 0,
      priority: 0,
      startDate: null,
      deadline: null,
    });
    expect(Object.keys(res.body.data.item).sort()).toEqual(
      ['addedDate', 'deadline', 'description', 'id', 'order', 'priority', 'startDate', 'status', 'title', 'todoListId'],
    );
  });

  it('lists tasks newest first, with totalCount and paging', async () => {
    const { agent, todoListId } = await setup();
    for (const title of ['a', 'b', 'c']) {
      await agent.post(`${API}/todo-lists/${todoListId}/tasks`).send({ title });
    }
    const all = await agent.get(`${API}/todo-lists/${todoListId}/tasks`);
    expect(all.body.error).toBeNull();
    expect(all.body.totalCount).toBe(3);
    expect(all.body.items.map((t: { title: string }) => t.title)).toEqual(['c', 'b', 'a']);

    const page2 = await agent.get(`${API}/todo-lists/${todoListId}/tasks?count=2&page=2`);
    expect(page2.body.items.map((t: { title: string }) => t.title)).toEqual(['a']);
    expect(page2.body.totalCount).toBe(3);
  });

  it('uses the original paging defaults: count 10, max 100, page 1', async () => {
    const { agent, todoListId } = await setup();
    const user = await UserModel.findOne({ email: 'user@example.com' });
    await TaskModel.insertMany(Array.from({ length: 100 }, (_, i) => ({
      userId: user!._id, todoListId, title: `T${i}`, order: i,
    })));
    const url = `${API}/todo-lists/${todoListId}/tasks`;
    const titlesOf = (body: { items: Array<{ title: string }> }) => body.items.map(t => t.title);

    const byDefault = (await agent.get(url)).body;
    expect(byDefault.totalCount).toBe(100);
    expect(titlesOf(byDefault)).toEqual(Array.from({ length: 10 }, (_, i) => `T${i}`));

    expect(titlesOf((await agent.get(`${url}?page=3`)).body)[0]).toBe('T20');
    expect((await agent.get(`${url}?count=100`)).body.items).toHaveLength(100);
    expect((await agent.get(`${url}?count=500`)).body.items).toHaveLength(100);
    expect((await agent.get(`${url}?count=0&page=abc`)).body.items).toHaveLength(10);
    expect((await agent.get(`${url}?page=11`)).body).toMatchObject({ items: [], totalCount: 100 });
  });

  it('updates a task from the full front-end model, ignoring extra fields', async () => {
    const { agent, todoListId } = await setup();
    const created = (await agent.post(`${API}/todo-lists/${todoListId}/tasks`).send({ title: 'T' })).body.data.item;

    const res = await agent.put(`${API}/todo-lists/${todoListId}/tasks/${created.id}`).send({
      ...created,
      entityStatus: 'idle',
      todoListId: 'something-else',
      title: 'Updated',
      status: 2,
      priority: 3,
      deadline: '2027-01-15T10:00:00.000Z',
      startDate: '',
    });
    expect(res.body.resultCode).toBe(0);
    expect(res.body.data.item).toMatchObject({
      id: created.id,
      todoListId,
      title: 'Updated',
      status: 2,
      priority: 3,
      deadline: '2027-01-15T10:00:00.000Z',
      startDate: null,
    });
  });

  it('rejects invalid status / priority / date', async () => {
    const { agent, todoListId } = await setup();
    const { id } = (await agent.post(`${API}/todo-lists/${todoListId}/tasks`).send({ title: 'T' })).body.data.item;
    for (const bad of [{ status: 9 }, { priority: -1 }, { deadline: 'not a date' }, { title: '' }]) {
      const res = await agent.put(`${API}/todo-lists/${todoListId}/tasks/${id}`).send(fullModel(bad));
      expect(res.body.resultCode, JSON.stringify(bad)).toBe(1);
    }
  });

  it('requires the complete update model', async () => {
    const { agent, todoListId } = await setup();
    const { id } = (await agent.post(`${API}/todo-lists/${todoListId}/tasks`).send({ title: 'T' })).body.data.item;
    const url = `${API}/todo-lists/${todoListId}/tasks/${id}`;

    for (const field of ['title', 'description', 'status', 'priority', 'startDate', 'deadline']) {
      const model: Record<string, unknown> = fullModel();
      delete model[field];
      const res = await agent.put(url).send(model);
      expect(res.body.resultCode, field).toBe(1);
      expect(res.body.fieldsErrors).toEqual([{ field, error: 'Required' }]);
      expect(res.body.messages).toEqual([`${field}: Required`]);
    }

    // The original's `completed` is not required and is ignored when sent.
    const res = await agent.put(url).send(fullModel({ title: 'ok', completed: true }));
    expect(res.body.resultCode).toBe(0);
    expect(res.body.data.item).not.toHaveProperty('completed');
  });

  it('deletes a task, and deleting a list removes its tasks', async () => {
    const { agent, todoListId } = await setup();
    const { id } = (await agent.post(`${API}/todo-lists/${todoListId}/tasks`).send({ title: 'T' })).body.data.item;
    expect((await agent.delete(`${API}/todo-lists/${todoListId}/tasks/${id}`)).body.resultCode).toBe(0);
    expect((await agent.delete(`${API}/todo-lists/${todoListId}/tasks/${id}`)).body.resultCode).toBe(1);

    await agent.post(`${API}/todo-lists/${todoListId}/tasks`).send({ title: 'orphan?' });
    await agent.delete(`${API}/todo-lists/${todoListId}`);
    const res = await agent.get(`${API}/todo-lists/${todoListId}/tasks`);
    expect(res.body).toEqual({ items: [], totalCount: 0, error: 'Todo list not found' });
  });

  it("cannot touch another user's tasks", async () => {
    const { agent, todoListId } = await setup();
    const { id } = (await agent.post(`${API}/todo-lists/${todoListId}/tasks`).send({ title: 'mine' })).body.data.item;
    const other = await loggedInAgent('other@example.com');
    expect((await other.get(`${API}/todo-lists/${todoListId}/tasks`)).body.items).toEqual([]);
    expect((await other.post(`${API}/todo-lists/${todoListId}/tasks`).send({ title: 'x' })).body.resultCode).toBe(1);
    expect((await other.put(`${API}/todo-lists/${todoListId}/tasks/${id}`).send(fullModel())).body)
      .toMatchObject({ resultCode: 1, messages: ['Task not found'] });
    expect((await other.delete(`${API}/todo-lists/${todoListId}/tasks/${id}`)).body.resultCode).toBe(1);
  });
});
