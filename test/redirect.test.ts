import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createUrl, startTestApp, type TestHarness } from "./helpers.js";

describe("GET /:shortCode", () => {
  let harness: TestHarness;

  beforeEach(async () => {
    harness = await startTestApp();
  });
  afterEach(() => harness.close());

  it("redirects to the original URL with 301", async () => {
    const created = await createUrl(harness, "https://example.com/destination");

    const res = await harness.request(`/${created.shortCode}`, { redirect: "manual" });

    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toBe("https://example.com/destination");
  });

  it("increments the click counter and stamps lastVisitedAt", async () => {
    const created = await createUrl(harness, "https://example.com/clicks");

    await harness.request(`/${created.shortCode}`, { redirect: "manual" });
    await harness.request(`/${created.shortCode}`, { redirect: "manual" });
    await harness.request(`/${created.shortCode}`, { redirect: "manual" });

    const statsRes = await harness.request(`/urls/${created.id}`);
    const stats = (await statsRes.json()) as { clicks: number; lastVisitedAt: string | null };

    expect(stats.clicks).toBe(3);
    expect(stats.lastVisitedAt).not.toBeNull();
    expect(new Date(stats.lastVisitedAt!).getTime()).not.toBeNaN();
  });

  it("returns 404 for unknown short codes", async () => {
    const res = await harness.request("/abcdefg", { redirect: "manual" });

    expect(res.status).toBe(404);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe("Not Found");
  });

  it("returns 422 for malformed short codes (route param schema rejects)", async () => {
    const res = await harness.request("/x", { redirect: "manual" });
    expect(res.status).toBe(422);
  });
});
