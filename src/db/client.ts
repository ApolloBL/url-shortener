import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema.js";

export type Db = LibSQLDatabase<typeof schema>;

export interface DbHandle {
  readonly db: Db;
  readonly client: Client;
  close(): void;
}
export function createDb(path: string): DbHandle {
  const url = path === ":memory:" ? ":memory:" : `file:${path}`;

  if (path !== ":memory:") {
    mkdirSync(dirname(path), { recursive: true });
  }

  const client = createClient({ url });
  const db = drizzle(client, { schema });

  return {
    db,
    client,
    close: () => client.close(),
  };
}
