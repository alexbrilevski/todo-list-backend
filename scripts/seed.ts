/** Creates (or resets the password of) a test user. Usage: npm run seed [email] [password] */
import bcrypt from 'bcryptjs';
import { config } from '../src/config.js';
import { connectDb, disconnectDb } from '../src/db.js';
import { UserModel } from '../src/models/User.js';

const [email = 'test@example.com', password = 'test'] = process.argv.slice(2);

await connectDb(config.mongoUri);
const passwordHash = await bcrypt.hash(password, 10);
await UserModel.updateOne(
  { email: email.toLowerCase() },
  { $set: { passwordHash }, $setOnInsert: { email, login: email.split('@')[0] } },
  { upsert: true },
);
console.log(`Seeded user: ${email} / ${password}`);
await disconnectDb();
