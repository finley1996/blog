# Blog

A full-stack personal blog built with React, Express, TypeScript, and SQLite for local development.

## Quick Start

```bash
npm install
copy server\.env.example server\.env
npm run db:push
npm run db:seed
npm run dev
```

Client: http://localhost:5173

API: http://localhost:4000/api

Admin: http://localhost:5173/admin

Local admin password:

```text
admin123456
```

Change `ADMIN_PASSWORD` and `ADMIN_TOKEN` in `server/.env` before deploying.

The admin page supports Markdown writing preview and cover image uploads. Uploaded files are stored in `server/uploads` and served from `/uploads/...`.
