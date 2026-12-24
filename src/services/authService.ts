import bcrypt from 'bcryptjs';
import { UserModel } from '../models/User.js';
import { AppError } from '../utils/errors.js';

const SALT_ROUNDS = 10;

export const register = async (email: string, password: string, login: string) => {
  const exists = await UserModel.exists({ email: email.toLowerCase() });
  if (exists) throw new AppError('User with this email already exists');
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await UserModel.create({ email, login, passwordHash });
  return user;
};

export const verifyCredentials = async (email: string, password: string) => {
  const user = await UserModel.findOne({ email: email.toLowerCase() });
  const valid = user && await bcrypt.compare(password, user.passwordHash);
  if (!user || !valid) throw new AppError('Incorrect email or password');
  return user;
};

export const getUser = (userId: string) => UserModel.findById(userId);
