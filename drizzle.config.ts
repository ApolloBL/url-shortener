import type { Config } from "drizzle-kit";

const rawUrl = process.env["DATABASE_URL"] ?? "./data/urls.db";
const url = rawUrl.startsWith("file:") ? rawUrl : `file:${rawUrl}`;

export default {
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "sqlite",
  dbCredentials: { url },
  strict: true,
} satisfies Config;
