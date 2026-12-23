import { isValidObjectId } from 'mongoose';
import { TaskModel } from '../models/Task.js';
import { config } from '../config.js';
import { AppError, NotFoundError } from '../utils/errors.js';
import { moveAfter, orderUpdates } from '../utils/ordering.js';
import { findOwnedTodoList } from './todoListService.js';

export type TaskUpdate = {
  title: string,
  description: string | null,
  status: number,
  priority: number,
  startDate: Date | null,
  deadline: Date | null,
};

export const getTasks = async (userId: string, todoListId: string, page: number, count?: number) => {
  const todoList = await findOwnedTodoList(userId, todoListId);
  const filter = { todoListId: todoList._id, userId };
  const [items, totalCount] = await Promise.all([
    count === undefined
      ? TaskModel.find(filter).sort({ order: 1, addedDate: -1 })
      : TaskModel.find(filter).sort({ order: 1, addedDate: -1 }).skip((page - 1) * count).limit(count),
    TaskModel.countDocuments(filter),
  ]);
  return { items, totalCount };
};

export const createTask = async (userId: string, todoListId: string, title: string) => {
  const todoList = await findOwnedTodoList(userId, todoListId);
  const count = await TaskModel.countDocuments({ todoListId: todoList._id });
  if (count >= config.maxTasksPerTodoList) {
    throw new AppError(`Maximum number of tasks in a todo list (${config.maxTasksPerTodoList}) reached`);
  }
  const top = await TaskModel.findOne({ todoListId: todoList._id }).sort({ order: 1 }).select('order').lean();
  return TaskModel.create({
    userId,
    todoListId: todoList._id,
    title,
    order: top ? top.order - 1 : 0,
  });
};

const findOwnedTask = async (userId: string, todoListId: string, taskId: string) => {
  if (!isValidObjectId(todoListId) || !isValidObjectId(taskId)) throw new NotFoundError('Task');
  const task = await TaskModel.findOne({ _id: taskId, todoListId, userId });
  if (!task) throw new NotFoundError('Task');
  return task;
};

export const updateTask = async (userId: string, todoListId: string, taskId: string, update: TaskUpdate) => {
  const task = await findOwnedTask(userId, todoListId, taskId);
  task.set(update);
  await task.save();
  return task;
};

export const deleteTask = async (userId: string, todoListId: string, taskId: string) => {
  const task = await findOwnedTask(userId, todoListId, taskId);
  await task.deleteOne();
};

/** Moves a task right after `putAfterItemId` (same list), or to the top when it is null. */
export const reorderTask = async (userId: string, todoListId: string, taskId: string, putAfterItemId: string | null) => {
  const task = await findOwnedTask(userId, todoListId, taskId);
  if (putAfterItemId !== null) await findOwnedTask(userId, todoListId, putAfterItemId);
  const ids = (await TaskModel.find({ todoListId: task.todoListId, userId })
    .sort({ order: 1, addedDate: -1 }).select('_id').lean()).map(t => String(t._id));
  const reordered = moveAfter(ids, String(task._id), putAfterItemId);
  await TaskModel.bulkWrite(orderUpdates(reordered));
};
