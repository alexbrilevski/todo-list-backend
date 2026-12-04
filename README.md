# ToDo List Backend

REST API for the [To Do List React app](../todo-list-react-ts) built with Node.js, Express 5, MongoDB (Mongoose) and TypeScript.

## Requirements

- Node.js 22+
- MongoDB running locally (e.g. the `mongo` Docker container on `127.0.0.1:27017`)

## Getting started

```bash
npm install
cp .env.example .env        # then set JWT_SECRET
npm run dev                 # http://localhost:5000
```

| Script | Description |
|---|---|
| `npm run dev` | Start with auto-reload (tsx watch) |
| `npm run build` / `npm start` | Compile to `dist/` and run it |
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

Responses use the envelope `{ data, resultCode, messages, fieldsErrors }`: `resultCode` `0` means success,
`1` means a business or validation error (sent with HTTP 200, the message is in `messages[0]`).
Unknown routes return 404 and server errors return 500, both with the same envelope.

| Method | Path | Body | Response |
|---|---|---|---|
| GET | `/health` | | `{ status: "ok" }` |

## Project structure

```
src/
  server.ts          entry point (DB connection, listen, graceful shutdown)
  app.ts             Express app: CORS, JSON, cookies, routes, error handling
  config.ts, db.ts
  models/            User, TodoList, Task (Mongoose)
  middleware/        errorHandler
  utils/             response envelope, errors, toJSON
tests/               Vitest + Supertest + mongodb-memory-server
```
