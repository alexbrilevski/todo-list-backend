import { Schema, model, type InferSchemaType } from 'mongoose';
import { applyToJSON } from '../utils/toJSON.js';

export const TaskStatuses = { New: 0, InProgress: 1, Completed: 2, Draft: 3 } as const;
export const TaskPriorities = { Low: 0, Middle: 1, High: 2, Urgent: 3, Later: 4 } as const;

const taskSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  todoListId: { type: Schema.Types.ObjectId, ref: 'TodoList', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, default: null },
  status: { type: Number, enum: Object.values(TaskStatuses), default: TaskStatuses.New },
  priority: { type: Number, enum: Object.values(TaskPriorities), default: TaskPriorities.Low },
  startDate: { type: Date, default: null },
  deadline: { type: Date, default: null },
  order: { type: Number, required: true, default: 0 },
  addedDate: { type: Date, required: true, default: () => new Date() },
});

applyToJSON(taskSchema, ['userId']);

export type Task = InferSchemaType<typeof taskSchema>;
export const TaskModel = model('Task', taskSchema);
