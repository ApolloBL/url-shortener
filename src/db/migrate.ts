import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Client } from "@libsql/client";

const MIGRATIONS_DIR = fileURLToPath(new URL("../../drizzle", import.meta.url));

export async function runMigrations(client: Client): Promise<void> {
  await client.execute(`
    CREATE TABLE IF NOT EXISTS __migrations (
      name TEXT PRIMARY KEY NOT NULL,
      applied_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
    )
  `);

  const result = await client.execute("SELECT name FROM __migrations");
  const applied = new Set(result.rows.map((row) => String(row["name"])));

  const files = readdirSync(MIGRATIONS_DIR)
    .filter((name) => name.endsWith(".sql"))
    .sort();

  for (const file of files) {
    if (applied.has(file)) continue;

    const sql = readFileSync(join(MIGRATIONS_DIR, file), "utf8");
    const statements = sql
      .split("--> statement-breakpoint")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    await client.batch(
      [
        ...statements.map((s) => ({ sql: s, args: [] as [] })),
        { sql: "INSERT INTO __migrations (name) VALUES (?)", args: [file] },
      ],
      "write",
    );
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { createDb } = await import("./client.js");
  const path = process.env["DATABASE_URL"] ?? "./data/urls.db";
  const handle = createDb(path);
  try {
    await runMigrations(handle.client);
    console.log(`[migrate] migrations applied to ${path}`);
  } finally {
    handle.close();
  }
}
