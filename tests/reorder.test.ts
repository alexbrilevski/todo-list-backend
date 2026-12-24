import { describe, expect, it } from 'vitest';
import { moveAfter } from '../src/utils/ordering.js';
import { API, loggedInAgent } from './helpers.js';

type Agent = Awaited<ReturnType<typeof loggedInAgent>>;
const titles = (items: Array<{ title: string }>) => items.map(i => i.title);

describe('moveAfter', () => {
  const ids = ['a', 'b', 'c', 'd'];
  it('moves after another item, forwards and backwards', () => {
    expect(moveAfter(ids, 'a', 'c')).toEqual(['b', 'c', 'a', 'd']);
    expect(moveAfter(ids, 'd', 'a')).toEqual(['a', 'd', 'b', 'c']);
    expect(moveAfter(ids, 'a', 'd')).toEqual(['b', 'c', 'd', 'a']);
  });
  it('moves to the top when afterId is null; moving after itself is a no-op', () => {
    expect(moveAfter(ids, 'c', null)).toEqual(['c', 'a', 'b', 'd']);
    expect(moveAfter(ids, 'b', 'b')).toEqual(ids);
  });
});

describe('todo list reorder', () => {
  // Created a, b, c → listed newest first: c, b, a
  const setup = async () => {
    const agent = await loggedInAgent();
    const ids: Record<string, string> = {};
    for (const title of ['a', 'b', 'c']) {
      ids[title] = (await agent.post(`${API}/todo-lists`).send({ title })).body.data.item.id;
    }
    return { agent, ids };
  };
  const listTitles = async (agent: Agent) => titles((await agent.get(`${API}/todo-lists`)).body);

  it('moves a list after another one', async () => {
    const { agent, ids } = await setup();
    const res = await agent.put(`${API}/todo-lists/${ids.c}/reorder`).send({ putAfterItemId: ids.a });
    expect(res.body).toEqual({ data: {}, resultCode: 0, messages: [], fieldsErrors: [] });
    expect(await listTitles(agent)).toEqual(['b', 'a', 'c']);
  });

  it('moves a list to the top with null or a missing putAfterItemId', async () => {
    const { agent, ids } = await setup();
    await agent.put(`${API}/todo-lists/${ids.a}/reorder`).send({ putAfterItemId: null });
    expect(await listTitles(agent)).toEqual(['a', 'c', 'b']);
    await agent.put(`${API}/todo-lists/${ids.b}/reorder`).send({});
    expect(await listTitles(agent)).toEqual(['b', 'a', 'c']);
  });

  it('keeps new lists on top after a reorder', async () => {
    const { agent, ids } = await setup();
    await agent.put(`${API}/todo-lists/${ids.c}/reorder`).send({ putAfterItemId: ids.a });
    await agent.post(`${API}/todo-lists`).send({ title: 'd' });
    expect(await listTitles(agent)).toEqual(['d', 'b', 'a', 'c']);
  });

  it("rejects unknown or other users' ids", async () => {
    const { agent, ids } = await setup();
    const other = await loggedInAgent('other@example.com');
    const foreign = (await other.post(`${API}/todo-lists`).send({ title: 'x' })).body.data.item.id;

    for (const [id, after] of [[ids.a, foreign], [foreign, ids.a], [ids.a, 'bad-id']]) {
      const res = await agent.put(`${API}/todo-lists/${id}/reorder`).send({ putAfterItemId: after });
      expect(res.body).toMatchObject({ resultCode: 1, messages: ['Todo list not found'] });
    }
    expect(await listTitles(agent)).toEqual(['c', 'b', 'a']);
  });
});

describe('task reorder', () => {
  const setup = async () => {
    const agent = await loggedInAgent();
    const todoListId = (await agent.post(`${API}/todo-lists`).send({ title: 'L' })).body.data.item.id;
    const ids: Record<string, string> = {};
    for (const title of ['a', 'b', 'c']) {
      ids[title] = (await agent.post(`${API}/todo-lists/${todoListId}/tasks`).send({ title })).body.data.item.id;
    }
    return { agent, todoListId, ids };
  };
  const taskTitles = async (agent: Agent, todoListId: string) =>
    titles((await agent.get(`${API}/todo-lists/${todoListId}/tasks`)).body.items);

  it('moves a task after another one and to the top', async () => {
    const { agent, todoListId, ids } = await setup();
    const url = (id: string) => `${API}/todo-lists/${todoListId}/tasks/${id}/reorder`;

    expect((await agent.put(url(ids.c)).send({ putAfterItemId: ids.b })).body.resultCode).toBe(0);
    expect(await taskTitles(agent, todoListId)).toEqual(['b', 'c', 'a']);

    await agent.put(url(ids.a)).send({ putAfterItemId: null });
    expect(await taskTitles(agent, todoListId)).toEqual(['a', 'b', 'c']);
  });

  it('rejects a putAfterItemId from another list', async () => {
    const { agent, todoListId, ids } = await setup();
    const otherList = (await agent.post(`${API}/todo-lists`).send({ title: 'M' })).body.data.item.id;
    const otherTask = (await agent.post(`${API}/todo-lists/${otherList}/tasks`).send({ title: 'x' })).body.data.item.id;

    const res = await agent.put(`${API}/todo-lists/${todoListId}/tasks/${ids.a}/reorder`)
      .send({ putAfterItemId: otherTask });
    expect(res.body).toMatchObject({ resultCode: 1, messages: ['Task not found'] });
    expect(await taskTitles(agent, todoListId)).toEqual(['c', 'b', 'a']);
  });

  it("cannot reorder another user's tasks", async () => {
    const { todoListId, ids } = await setup();
    const other = await loggedInAgent('other@example.com');
    const res = await other.put(`${API}/todo-lists/${todoListId}/tasks/${ids.a}/reorder`).send({ putAfterItemId: null });
    expect(res.body.resultCode).toBe(1);
  });
});
