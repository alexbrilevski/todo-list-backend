const required = (name: string, fallback?: string): string => {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
};

const isProduction = process.env.NODE_ENV === 'production';

export const config = {
  port: Number(process.env.PORT ?? 5000),
  mongoUri: required('MONGO_URI', 'mongodb://127.0.0.1:27017/todo-list'),
  // A dev fallback keeps `npm run dev` working without .env; production must set it.
  jwtSecret: required('JWT_SECRET', isProduction ? undefined : 'dev-only-insecure-secret'),
  corsOrigins: required('CORS_ORIGIN', 'http://localhost:3000').split(',').map(s => s.trim()),
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  authCookieName: 'token',
  sessionTtlMs: 12 * 60 * 60 * 1000, // without "remember me"
  rememberMeTtlMs: 30 * 24 * 60 * 60 * 1000,
  // Same limits as the original samuraijs API
  maxTodoListsPerUser: 10,
  maxTasksPerTodoList: 100,
};
