import { randomUUID } from "node:crypto";
import { conflict, internalServerError, notFound } from "@novats/core";
import { asc, desc, eq, like, sql, type SQL } from "drizzle-orm";
import type { Db } from "../db/client.js";
import { urls, type UrlRow } from "../db/schema.js";
import type { ListUrlsQuery } from "../schemas/url.js";
import { generateShortCode } from "../utils/short-code.js";

const MAX_INSERT_ATTEMPTS = 5;

function isUniqueViolation(err: unknown): boolean {
  if (typeof err !== "object" || err === null) return false;
  const msg = (err as { message?: unknown }).message;
  return typeof msg === "string" && msg.includes("UNIQUE constraint failed");
}

export interface CreateUrlInput {
  readonly url: string;
}

export class UrlService {
  constructor(private readonly db: Db) {}

  async create(input: CreateUrlInput): Promise<UrlRow> {
    let lastError: unknown;

    for (let attempt = 0; attempt < MAX_INSERT_ATTEMPTS; attempt++) {
      const row: UrlRow = {
        id: randomUUID(),
        originalUrl: input.url,
        shortCode: generateShortCode(),
        clicks: 0,
        createdAt: new Date(),
        lastVisitedAt: null,
      };

      try {
        const inserted = await this.db.insert(urls).values(row).returning();
        const created = inserted[0];
        if (created === undefined) throw internalServerError("Insert returned no rows");
        return created;
      } catch (err) {
        if (!isUniqueViolation(err)) throw err;
        lastError = err;
      }
    }

    throw conflict("Could not allocate a unique short code after several attempts", {
      cause: lastError,
    });
  }

  async getById(id: string): Promise<UrlRow> {
    const row = await this.db.select().from(urls).where(eq(urls.id, id)).get();
    if (row === undefined) throw notFound(`URL ${id} not found`);
    return row;
  }

  async recordVisit(shortCode: string): Promise<string | undefined> {
    const updated = await this.db
      .update(urls)
      .set({ clicks: sql`${urls.clicks} + 1`, lastVisitedAt: new Date() })
      .where(eq(urls.shortCode, shortCode))
      .returning({ originalUrl: urls.originalUrl });

    return updated[0]?.originalUrl;
  }

  async list(query: ListUrlsQuery): Promise<{ rows: UrlRow[]; total: number }> {
    const filter: SQL | undefined =
      query.search === undefined ? undefined : like(urls.originalUrl, `%${query.search}%`);

    const sortColumn =
      query.sort === "clicks"
        ? urls.clicks
        : query.sort === "lastVisitedAt"
          ? urls.lastVisitedAt
          : urls.createdAt;
    const orderFn = query.order === "asc" ? asc : desc;

    const [totalRow, rows] = await Promise.all([
      this.db.select({ count: sql<number>`count(*)` }).from(urls).where(filter).get(),
      this.db
        .select()
        .from(urls)
        .where(filter)
        .orderBy(orderFn(sortColumn))
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize)
        .all(),
    ]);

    return { rows, total: totalRow?.count ?? 0 };
  }

  async delete(id: string): Promise<void> {
    const result = await this.db.delete(urls).where(eq(urls.id, id)).run();
    if (result.rowsAffected === 0) throw notFound(`URL ${id} not found`);
  }
}
