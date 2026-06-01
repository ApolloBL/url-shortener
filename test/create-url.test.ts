import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createUrl, startTestApp, type TestHarness } from "./helpers.js";

describe("POST /urls", () => {
  let harness: TestHarness;

  beforeEach(async () => {
    harness = await startTestApp();
  });
  afterEach(() => harness.close());

  it("creates a URL with a fresh short code", async () => {
    const body = await createUrl(harness, "https://example.com/some/path");

    expect(body.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(body.shortCode).toMatch(/^[0-9A-Za-z]{7}$/);
    expect(body.shortUrl).toBe(`http://127.0.0.1/${body.shortCode}`);
    expect(new Date(body.createdAt).getTime()).not.toBeNaN();
  });

  it("issues distinct short codes for distinct URLs", async () => {
    const a = await createUrl(harness, "https://example.com/a");
    const b = await createUrl(harness, "https://example.com/b");

    expect(a.shortCode).not.toBe(b.shortCode);
    expect(a.id).not.toBe(b.id);
  });

  it("stamps the response with an X-Request-Id header", async () => {
    const res = await harness.request("/urls", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url: "https://example.com" }),
    });

    expect(res.status).toBe(201);
    expect(res.headers.get("x-request-id")).toMatch(/.+/);
    expect(res.headers.get("server-timing")).toMatch(/^app;dur=/);
  });

  describe("rejects invalid URLs", () => {
    const cases: Array<{ name: string; payload: unknown; status: number }> = [
      { name: "missing body", payload: undefined, status: 422 },
      { name: "empty url", payload: { url: "" }, status: 422 },
      { name: "non-URL text", payload: { url: "not a url" }, status: 400 },
      { name: "ftp protocol", payload: { url: "ftp://example.com/file" }, status: 400 },
      { name: "javascript: scheme", payload: { url: "javascript:alert(1)" }, status: 400 },
      { name: "data: scheme", payload: { url: "data:text/html,<h1>x</h1>" }, status: 400 },
      { name: "credentialed URL", payload: { url: "https://user:pw@evil.com" }, status: 400 },
      { name: "wrong type", payload: { url: 42 }, status: 422 },
      { name: "over-length URL", payload: { url: `https://example.com/${"a".repeat(2100)}` }, status: 422 },
    ];

    for (const { name, payload, status } of cases) {
      it(`returns ${status} for ${name}`, async () => {
        const init: RequestInit = {
          method: "POST",
          headers: { "content-type": "application/json" },
        };
        if (payload !== undefined) init.body = JSON.stringify(payload);
        const res = await harness.request("/urls", init);
        expect(res.status).toBe(status);
        const body = (await res.json()) as { error: string };
        expect(typeof body.error).toBe("string");
      });
    }
  });

  it("returns 422 with structured issues when validation fails", async () => {
    const res = await harness.request("/urls", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url: 42 }),
    });

    expect(res.status).toBe(422);
    const body = (await res.json()) as { error: string; issues: Array<{ source: string }> };
    expect(body.error).toBe("Unprocessable Entity");
    expect(body.issues.length).toBeGreaterThan(0);
    expect(body.issues[0]?.source).toBe("body");
  });

  it("trims whitespace from the inbound URL", async () => {
    const body = await createUrl(harness, "  https://example.com/trim  ");
    const res = await harness.request(`/urls/${body.id}`);
    const stats = (await res.json()) as { url: string };
    expect(stats.url).toBe("https://example.com/trim");
  });
});
