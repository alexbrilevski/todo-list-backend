import type { Request, Response } from 'express';
import { currentUserId } from '../middleware/auth.js';
import * as taskService from '../services/taskService.js';
import { AppError } from '../utils/errors.js';
import { ok } from '../utils/response.js';

type ListParams = { todoListId: string };
type TaskParams = ListParams & { taskId: string };

const MAX_COUNT = 100;

const positiveInt = (value: unknown, fallback: number) => {
  const n = Number(value ?? fallback);
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

// Envelope `{ items, totalCount, error }`, like the original API.
export const list = async (req: Request<ListParams>, res: Response) => {
  // No `count` → all tasks (the front end never paginates); otherwise page through.
  const count = req.query.count === undefined ? undefined : Math.min(positiveInt(req.query.count, 10), MAX_COUNT);
  const page = positiveInt(req.query.page, 1);
  try {
    const { items, totalCount } = await taskService.getTasks(currentUserId(req), req.params.todoListId, page, count);
    res.json({ items, totalCount, error: null });
  } catch (err) {
    if (err instanceof AppError) {
      res.json({ items: [], totalCount: 0, error: err.message });
      return;
    }
    throw err;
  }
};

export const create = async (req: Request<ListParams>, res: Response) => {
  const item = await taskService.createTask(currentUserId(req), req.params.todoListId, req.body.title);
  res.json(ok({ item }));
};

export const update = async (req: Request<TaskParams>, res: Response) => {
  const { todoListId, taskId } = req.params;
  const item = await taskService.updateTask(currentUserId(req), todoListId, taskId, req.body);
  res.json(ok({ item }));
};

export const remove = async (req: Request<TaskParams>, res: Response) => {
  await taskService.deleteTask(currentUserId(req), req.params.todoListId, req.params.taskId);
  res.json(ok());
};

export const reorder = async (req: Request<TaskParams>, res: Response) => {
  const { todoListId, taskId } = req.params;
  await taskService.reorderTask(currentUserId(req), todoListId, taskId, req.body.putAfterItemId);
  res.json(ok());
};
