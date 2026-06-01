import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startTestApp, type TestHarness } from "./helpers.js";

describe("OpenAPI integration", () => {
  let harness: TestHarness;

  beforeAll(async () => {
    harness = await startTestApp();
  });
  afterAll(() => harness.close());

  it("exposes a valid OpenAPI 3.1 document at /openapi.json", async () => {
    const res = await harness.request("/openapi.json");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/application\/json/);

    const doc = (await res.json()) as {
      openapi: string;
      info: { title: string; version: string };
      paths: Record<string, unknown>;
    };

    expect(doc.openapi).toBe("3.1.0");
    expect(doc.info.title).toBe("Nova URL Shortener");
    expect(Object.keys(doc.paths)).toEqual(
      expect.arrayContaining(["/urls", "/urls/{id}", "/{shortCode}", "/health"]),
    );
  });

  it("serves a Swagger UI HTML page at /docs", async () => {
    const res = await harness.request("/docs");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/text\/html/);
    const html = await res.text();
    expect(html).toMatch(/swagger-ui/i);
  });
});
