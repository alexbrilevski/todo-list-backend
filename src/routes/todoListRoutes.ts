import { Router } from 'express';
import * as todoLists from '../controllers/todoListController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { titleSchema } from '../validation.js';

export const todoListRouter = Router();

todoListRouter.use(requireAuth);

todoListRouter.get('/', todoLists.list);
todoListRouter.post('/', validateBody(titleSchema), todoLists.create);
todoListRouter.put('/:todoListId', validateBody(titleSchema), todoLists.updateTitle);
todoListRouter.delete('/:todoListId', todoLists.remove);
