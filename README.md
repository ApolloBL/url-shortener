# Nova URL Shortener

A small demo / showcase of the [Nova](https://www.npmjs.com/package/@novats/core)
framework. It's a little URL shortener — paste a long link, get a
short one back. Nothing fancy, just a clean example of Nova doing routing,
validation, plugins, OpenAPI and error handling in one real-ish app.

Plus a tiny frontend so there's something to click on.

## What's inside

- **Nova** (`@novats/core`) for the HTTP server + routing
- **Zod** for validation (types are inferred straight from the schemas)
- **Drizzle + libSQL** for SQLite storage
- **OpenAPI + Swagger UI** auto-generated from the routes
- **rate-limit** plugin, request logging, timing, request IDs


## Running it locally

You'll need Node 18+ and pnpm.

```bash
pnpm install     
pnpm db:migrate   
pnpm dev          
```

Then open **http://localhost:3000** and shorten something.

Other things you can poke at:

- **http://localhost:3000/docs** — Swagger UI
- **http://localhost:3000/openapi.json** — the raw spec


## The API

```
POST   /urls          shorten a URL        { "url": "https://…" }
GET    /urls          list (paginated)
GET    /urls/:id      stats for one URL
DELETE /urls/:id      delete one
GET    /:shortCode    301 redirect to the original
GET    /health        liveness check
```

Quick try with curl:

```bash
curl -X POST http://localhost:3000/urls \
  -H 'content-type: application/json' \
  -d '{"url":"https://example.com/some/really/long/link"}'
```
That's it. It's a demo — have a look around, take what's useful. MIT.
