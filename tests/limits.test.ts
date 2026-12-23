import { describe, expect, it } from 'vitest';
import { config } from '../src/config.js';
import { TaskModel } from '../src/models/Task.js';
import { UserModel } from '../src/models/User.js';
import { API, loggedInAgent } from './helpers.js';

describe('item limits', () => {
  it(`allows at most ${config.maxTodoListsPerUser} todo lists per user`, async () => {
    const agent = await loggedInAgent();
    for (let i = 1; i <= config.maxTodoListsPerUser; i++) {
      expect((await agent.post(`${API}/todo-lists`).send({ title: `L${i}` })).body.resultCode).toBe(0);
    }
    const res = await agent.post(`${API}/todo-lists`).send({ title: 'one too many' });
    expect(res.body).toMatchObject({ resultCode: 1, messages: ['Maximum number of todo lists (10) reached'] });
    expect((await agent.get(`${API}/todo-lists`)).body).toHaveLength(config.maxTodoListsPerUser);

    // The limit is per user, and deleting frees a slot.
    const other = await loggedInAgent('other@example.com');
    expect((await other.post(`${API}/todo-lists`).send({ title: 'mine' })).body.resultCode).toBe(0);
    const [first] = (await agent.get(`${API}/todo-lists`)).body;
    await agent.delete(`${API}/todo-lists/${first.id}`);
    expect((await agent.post(`${API}/todo-lists`).send({ title: 'fits again' })).body.resultCode).toBe(0);
  });

  it(`allows at most ${config.maxTasksPerTodoList} tasks per todo list`, async () => {
    const agent = await loggedInAgent();
    const todoListId = (await agent.post(`${API}/todo-lists`).send({ title: 'L' })).body.data.item.id;
    const otherListId = (await agent.post(`${API}/todo-lists`).send({ title: 'M' })).body.data.item.id;
    const user = await UserModel.findOne({ email: 'user@example.com' });

    // Fill up to one below the limit directly, then cross it through the API.
    await TaskModel.insertMany(Array.from({ length: config.maxTasksPerTodoList - 1 }, (_, i) => ({
      userId: user!._id, todoListId, title: `T${i}`, order: i,
    })));
    const url = `${API}/todo-lists/${todoListId}/tasks`;
    expect((await agent.post(url).send({ title: 'last one' })).body.resultCode).toBe(0);

    const res = await agent.post(url).send({ title: 'one too many' });
    expect(res.body).toMatchObject({
      resultCode: 1,
      messages: ['Maximum number of tasks in a todo list (100) reached'],
    });
    expect((await agent.get(`${url}?count=1`)).body.totalCount).toBe(config.maxTasksPerTodoList);

    // The limit is per list.
    expect((await agent.post(`${API}/todo-lists/${otherListId}/tasks`).send({ title: 'x' })).body.resultCode).toBe(0);
  });
});
