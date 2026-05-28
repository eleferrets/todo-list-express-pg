# Todo List Application

Mono-repo scaffold for a React + Express + Postgres todo app.

## Layout

- `apps/web` - React UI built with VITE
- `apps/api` - Express API backed by Postgres
- `packages/shared` - Shared types and validation schemas
- `db/migrations` - Postgres schema

## Commands

- `npm install`
- `npm run dev`
- `npm run test`

## Local development with Docker

This repo includes a `docker-compose.yml` that launches a Postgres instance and mounts the repository into the container at `/workspace` so migrations can be applied from the host.

Start Postgres:

```bash
npm run db:up
```

Apply the initial migration (runs the SQL in `db/migrations/001_init.sql`):

```bash
npm run db:psql-init
```

Stop Postgres:

```bash
npm run db:down
```

## Environment

Copy `.env.example` to `.env` and edit if you need custom credentials. The default `DATABASE_URL` assumes Postgres running on localhost.

Note: this repo links the shared package locally using file-based linking (`file:../../packages/shared`) to avoid workspace protocol differences across NPM versions. The workspace tests are run from the root with `npm test`.

Access the application on http://localhost:3000/