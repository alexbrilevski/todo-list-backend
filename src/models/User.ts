import { Schema, model, type InferSchemaType } from 'mongoose';
import { applyToJSON } from '../utils/toJSON.js';

const userSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  login: { type: String, required: true, trim: true },
  passwordHash: { type: String, required: true },
}, { timestamps: true });

applyToJSON(userSchema, ['passwordHash']);

export type User = InferSchemaType<typeof userSchema>;
export const UserModel = model('User', userSchema);
