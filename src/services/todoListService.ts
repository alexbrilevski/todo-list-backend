import { isValidObjectId } from 'mongoose';
import { TodoListModel } from '../models/TodoList.js';
import { TaskModel } from '../models/Task.js';
import { NotFoundError } from '../utils/errors.js';

/** New items get an order below the current minimum so they sort first. */
const nextTopOrder = async (filter: Record<string, unknown>) => {
  const top = await TodoListModel.findOne(filter).sort({ order: 1 }).select('order').lean();
  return top ? top.order - 1 : 0;
};

export const findOwnedTodoList = async (userId: string, todoListId: string) => {
  if (!isValidObjectId(todoListId)) throw new NotFoundError('Todo list');
  const todoList = await TodoListModel.findOne({ _id: todoListId, userId });
  if (!todoList) throw new NotFoundError('Todo list');
  return todoList;
};

export const getTodoLists = (userId: string) =>
  TodoListModel.find({ userId }).sort({ order: 1, addedDate: -1 });

export const createTodoList = async (userId: string, title: string) => {
  const order = await nextTopOrder({ userId });
  return TodoListModel.create({ userId, title, order });
};

export const updateTodoListTitle = async (userId: string, todoListId: string, title: string) => {
  const todoList = await findOwnedTodoList(userId, todoListId);
  todoList.title = title;
  await todoList.save();
  return todoList;
};

export const deleteTodoList = async (userId: string, todoListId: string) => {
  const todoList = await findOwnedTodoList(userId, todoListId);
  await TaskModel.deleteMany({ todoListId: todoList._id, userId });
  await todoList.deleteOne();
};
