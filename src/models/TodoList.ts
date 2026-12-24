import { Schema, model, type InferSchemaType } from 'mongoose';
import { applyToJSON } from '../utils/toJSON.js';

const todoListSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 100 },
  order: { type: Number, required: true, default: 0 },
  addedDate: { type: Date, required: true, default: () => new Date() },
});

applyToJSON(todoListSchema, ['userId']);

export type TodoList = InferSchemaType<typeof todoListSchema>;
export const TodoListModel = model('TodoList', todoListSchema);
