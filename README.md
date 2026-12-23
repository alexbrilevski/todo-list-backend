# ToDo List Backend

REST API for the [To Do List React app](../todo-list-react-ts) built with Node.js, Express 5, MongoDB (Mongoose) and TypeScript.

## Requirements

- Node.js 22+
- MongoDB running locally (e.g. the `mongo` Docker container on `127.0.0.1:27017`)

## Getting started

```bash
npm install
cp .env.example .env        # then set JWT_SECRET
npm run seed                # creates test@example.com / test
npm run dev                 # http://localhost:5000
```

| Script | Description |
|---|---|
| `npm run dev` | Start with auto-reload (tsx watch) |
| `npm run build` / `npm start` | Compile to `dist/` and run it |
| `npm run seed [email] [password]` | Create a user, or reset its password |
| `npm test` | Integration tests (in-memory MongoDB, the real DB is not touched) |
| `npm run lint` / `npm run typecheck` | ESLint / tsc |

## Configuration (`.env`)

| Variable | Default | Description |
|---|---|---|
| `PORT` | `5000` | HTTP port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/todo-list` | Connection string |
| `JWT_SECRET` | dev fallback (required in production) | Secret used to sign auth tokens |
| `CORS_ORIGIN` | `http://localhost:3000` | Allowed front-end origin(s), comma-separated |
| `COOKIE_SECURE` | `false` | `true` behind HTTPS (cookie becomes `Secure; SameSite=None`) |

## API

All endpoints are versioned under **`/api/v1`** (e.g. `http://localhost:5000/api/v1/todo-lists`); the paths below are relative to it.
`/health` is the exception: it is served at the root and is not versioned.

Responses use the envelope `{ data, resultCode, messages, fieldsErrors }`: `resultCode` `0` means success,
`1` means a business or validation error (sent with HTTP 200, the message is in `messages[0]`).
Unknown routes return 404 and server errors return 500, both with the same envelope.
Auth is a JWT in an httpOnly `token` cookie. The client must send requests with `withCredentials: true`.
The `API-KEY` header is accepted but ignored.

| Method | Path | Body | Response |
|---|---|---|---|
| GET | `/auth/me` | | `{ id, email, login }` (200 + resultCode 1 when logged out) |
| POST | `/auth/login` | `{ email, password, rememberMe? }` | `{ userId }` |
| DELETE | `/auth/login` | | `{}` |
| POST | `/auth/register` | `{ email, password, login? }` | `{ userId }`, logs the user in |
| GET | `/todo-lists` | | **plain array** of `TodoList` (no envelope) |
| POST | `/todo-lists` | `{ title }` | `{ item: TodoList }` |
| PUT | `/todo-lists/:id` | `{ title }` | `{}` |
| DELETE | `/todo-lists/:id` | | `{}`, also deletes its tasks |
| PUT | `/todo-lists/:id/reorder` | `{ putAfterItemId }` | `{}` |
| GET | `/todo-lists/:id/tasks?count=&page=` | | **`{ items, totalCount, error }`** (`count` defaults to 10, max 100; `page` defaults to 1) |
| POST | `/todo-lists/:id/tasks` | `{ title }` | `{ item: Task }` |
| PUT | `/todo-lists/:id/tasks/:taskId` | `{ title, description, status, priority, startDate, deadline }` (all required; description and dates may be `null`) | `{ item: Task }` |
| DELETE | `/todo-lists/:id/tasks/:taskId` | | `{}` |
| PUT | `/todo-lists/:id/tasks/:taskId/reorder` | `{ putAfterItemId }` | `{}` |
| GET | `/health` (root, unversioned) | | `{ status: "ok" }` |

Routes under `/api/v1/todo-lists` return **401** when not logged in. Users can only see and change their own data.
Titles are 1–100 characters. A user can have at most 10 todo lists, and a list at most 100 tasks (as in the original API). New lists and tasks get the lowest `order` value, so they sort first.
`reorder` moves the item directly after `putAfterItemId` (a list of the same user, or a task in the same list);
`null` or a missing value moves it to the top.

```ts
TodoList = { id, title, addedDate, order }
Task     = { id, todoListId, title, description, status /*0-3*/, priority /*0-4*/,
             startDate, deadline, addedDate, order }
```

`rememberMe` keeps the cookie for 30 days. Without it, the cookie lasts for the browser session (at most 12 hours).

## Project structure

```
src/
  server.ts          entry point (DB connection, listen, graceful shutdown)
  app.ts             Express app: CORS, JSON, cookies, routes, error handling
  config.ts, db.ts, validation.ts (zod schemas)
  models/            User, TodoList, Task (Mongoose)
  routes/            v1.ts mounts all routers under /api/v1
  routes/ → controllers/ → services/
  middleware/        auth, validate, errorHandler
  utils/             response envelope, errors, toJSON
scripts/seed.ts
tests/               Vitest + Supertest + mongodb-memory-server
```

## Connecting the front end

In `todo-list-react-ts/src/api/todoListsApi.ts` set `baseURL: 'http://localhost:5000/api/v1/'`.
Also update the Login page's text about samuraijs registration and test credentials.
