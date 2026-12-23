import type { Request, Response } from 'express';
import { currentUserId } from '../middleware/auth.js';
import * as todoListService from '../services/todoListService.js';
import { ok } from '../utils/response.js';

type IdParams = { todoListId: string };

// Plain array, no envelope: mirrors what the front end expects.
export const list = async (req: Request, res: Response) => {
  res.json(await todoListService.getTodoLists(currentUserId(req)));
};

export const create = async (req: Request, res: Response) => {
  const item = await todoListService.createTodoList(currentUserId(req), req.body.title);
  res.json(ok({ item }));
};

export const updateTitle = async (req: Request<IdParams>, res: Response) => {
  await todoListService.updateTodoListTitle(currentUserId(req), req.params.todoListId, req.body.title);
  res.json(ok());
};

export const remove = async (req: Request<IdParams>, res: Response) => {
  await todoListService.deleteTodoList(currentUserId(req), req.params.todoListId);
  res.json(ok());
};

export const reorder = async (req: Request<IdParams>, res: Response) => {
  await todoListService.reorderTodoList(currentUserId(req), req.params.todoListId, req.body.putAfterItemId);
  res.json(ok());
};
