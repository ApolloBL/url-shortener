import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const urls = sqliteTable(
  "urls",
  {
    id: text("id").primaryKey(),
    originalUrl: text("original_url").notNull(),
    shortCode: text("short_code").notNull(),
    clicks: integer("clicks").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch('subsec') * 1000)`),
    lastVisitedAt: integer("last_visited_at", { mode: "timestamp_ms" }),
  },
  (table) => ({
    shortCodeIdx: uniqueIndex("urls_short_code_idx").on(table.shortCode),
    createdAtIdx: index("urls_created_at_idx").on(table.createdAt),
  }),
);

export type UrlRow = typeof urls.$inferSelect;
export type NewUrlRow = typeof urls.$inferInsert;
