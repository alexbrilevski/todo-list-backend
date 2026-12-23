import { Router } from 'express';
import * as todoLists from '../controllers/todoListController.js';
import * as tasks from '../controllers/taskController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { reorderSchema, titleSchema, updateTaskSchema } from '../validation.js';

export const todoListRouter = Router();

todoListRouter.use(requireAuth);

todoListRouter.get('/', todoLists.list);
todoListRouter.post('/', validateBody(titleSchema), todoLists.create);
todoListRouter.put('/:todoListId', validateBody(titleSchema), todoLists.updateTitle);
todoListRouter.delete('/:todoListId', todoLists.remove);
todoListRouter.put('/:todoListId/reorder', validateBody(reorderSchema), todoLists.reorder);

todoListRouter.get('/:todoListId/tasks', tasks.list);
todoListRouter.post('/:todoListId/tasks', validateBody(titleSchema), tasks.create);
todoListRouter.put('/:todoListId/tasks/:taskId', validateBody(updateTaskSchema), tasks.update);
todoListRouter.delete('/:todoListId/tasks/:taskId', tasks.remove);
todoListRouter.put('/:todoListId/tasks/:taskId/reorder', validateBody(reorderSchema), tasks.reorder);
