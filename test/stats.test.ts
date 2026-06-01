import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createUrl, startTestApp, type TestHarness } from "./helpers.js";

describe("GET /urls/:id", () => {
  let harness: TestHarness;

  beforeEach(async () => {
    harness = await startTestApp();
  });
  afterEach(() => harness.close());

  it("returns the full record for a fresh URL", async () => {
    const created = await createUrl(harness, "https://example.com/stats");

    const res = await harness.request(`/urls/${created.id}`);
    expect(res.status).toBe(200);

    const body = (await res.json()) as {
      id: string;
      url: string;
      shortCode: string;
      shortUrl: string;
      clicks: number;
      createdAt: string;
      lastVisitedAt: string | null;
    };

    expect(body.id).toBe(created.id);
    expect(body.url).toBe("https://example.com/stats");
    expect(body.shortCode).toBe(created.shortCode);
    expect(body.shortUrl).toBe(`http://127.0.0.1/${created.shortCode}`);
    expect(body.clicks).toBe(0);
    expect(body.lastVisitedAt).toBeNull();
  });

  it("returns 404 for an unknown id", async () => {
    const res = await harness.request("/urls/00000000-0000-4000-8000-000000000000");
    expect(res.status).toBe(404);
  });

  it("returns 422 for a malformed UUID", async () => {
    const res = await harness.request("/urls/not-a-uuid");
    expect(res.status).toBe(422);
    const body = (await res.json()) as { error: string; issues: Array<{ source: string }> };
    expect(body.issues[0]?.source).toBe("params");
  });
});
