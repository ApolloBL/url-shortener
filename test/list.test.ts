import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createUrl, startTestApp, type TestHarness } from "./helpers.js";

describe("GET /urls", () => {
  let harness: TestHarness;

  beforeEach(async () => {
    harness = await startTestApp();
  });
  afterEach(() => harness.close());

  async function seed(count: number, prefix = "https://example.com/page"): Promise<void> {
    for (let i = 0; i < count; i++) {
      await createUrl(harness, `${prefix}-${i}`);
      await new Promise((resolve) => setTimeout(resolve, 2));
    }
  }

  it("returns an empty page when no URLs exist", async () => {
    const res = await harness.request("/urls");
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      data: unknown[];
      pagination: { page: number; pageSize: number; total: number; totalPages: number };
    };
    expect(body.data).toEqual([]);
    expect(body.pagination).toEqual({ page: 1, pageSize: 20, total: 0, totalPages: 0 });
  });

  it("paginates with explicit page and pageSize", async () => {
    await seed(7);

    const first = await harness.request("/urls?page=1&pageSize=3");
    const firstBody = (await first.json()) as {
      data: Array<{ id: string }>;
      pagination: { total: number; totalPages: number };
    };
    expect(firstBody.data.length).toBe(3);
    expect(firstBody.pagination.total).toBe(7);
    expect(firstBody.pagination.totalPages).toBe(3);

    const last = await harness.request("/urls?page=3&pageSize=3");
    const lastBody = (await last.json()) as { data: unknown[] };
    expect(lastBody.data.length).toBe(1);

    const overflow = await harness.request("/urls?page=99&pageSize=3");
    const overflowBody = (await overflow.json()) as { data: unknown[] };
    expect(overflowBody.data).toEqual([]);
  });

  it("sorts by createdAt desc by default (newest first)", async () => {
    await seed(3);
    const res = await harness.request("/urls");
    const body = (await res.json()) as { data: Array<{ url: string }> };
    expect(body.data.map((row) => row.url)).toEqual([
      "https://example.com/page-2",
      "https://example.com/page-1",
      "https://example.com/page-0",
    ]);
  });

  it("respects order=asc", async () => {
    await seed(3);
    const res = await harness.request("/urls?order=asc");
    const body = (await res.json()) as { data: Array<{ url: string }> };
    expect(body.data.map((row) => row.url)).toEqual([
      "https://example.com/page-0",
      "https://example.com/page-1",
      "https://example.com/page-2",
    ]);
  });

  it("filters with search (case-insensitive substring on the original URL)", async () => {
    await createUrl(harness, "https://example.com/alpha");
    await createUrl(harness, "https://example.com/beta");
    await createUrl(harness, "https://other.com/alpha");

    const res = await harness.request("/urls?search=example.com");
    const body = (await res.json()) as { data: Array<{ url: string }>; pagination: { total: number } };

    expect(body.pagination.total).toBe(2);
    expect(body.data.every((r) => r.url.includes("example.com"))).toBe(true);
  });

  it("returns 422 for invalid query parameters", async () => {
    const res = await harness.request("/urls?page=0");
    expect(res.status).toBe(422);
  });
});
