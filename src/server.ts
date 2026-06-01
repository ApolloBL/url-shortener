import { buildApp } from "./app.js";

const PORT = Number(process.env["PORT"] ?? 3000);
const HOST = process.env["HOST"] ?? "127.0.0.1";
const DATABASE_URL = process.env["DATABASE_URL"] ?? "./data/urls.db";
const PUBLIC_BASE_URL = process.env["PUBLIC_BASE_URL"] ?? `http://${HOST}:${PORT}`;

const { app, close } = await buildApp({
  databaseUrl: DATABASE_URL,
  publicBaseUrl: PUBLIC_BASE_URL,
});

const { address, port } = await app.listen(PORT, HOST);

const banner = `
┌──────────────────────────────────────────────────────────┐
│  Nova URL Shortener                                      │
│  Listening on http://${address}:${port}${" ".repeat(Math.max(0, 24 - String(port).length - address.length))}│
│  Database     ${DATABASE_URL}${" ".repeat(Math.max(0, 43 - DATABASE_URL.length))}│
│  Swagger UI   ${PUBLIC_BASE_URL}/docs${" ".repeat(Math.max(0, 38 - PUBLIC_BASE_URL.length))}│
│  OpenAPI doc  ${PUBLIC_BASE_URL}/openapi.json${" ".repeat(Math.max(0, 30 - PUBLIC_BASE_URL.length))}│
└──────────────────────────────────────────────────────────┘
`;
process.stdout.write(banner);

const shutdown = (signal: NodeJS.Signals): void => {
  process.stdout.write(`\n[server] received ${signal}, draining...\n`);
  close()
    .then(() => {
      process.stdout.write("[server] shutdown complete\n");
      process.exit(0);
    })
    .catch((err: unknown) => {
      console.error("[server] shutdown error:", err);
      process.exit(1);
    });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
