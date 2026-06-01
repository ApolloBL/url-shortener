import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp, type BuiltApp } from "../src/app.js";

describe("Frontend static assets", () => {
  let built: BuiltApp;
  let baseUrl: string;

  beforeAll(async () => {
    built = await buildApp({
      databaseUrl: ":memory:",
      publicBaseUrl: "http://127.0.0.1",
      silent: true,
      serveFrontend: true,
      rateLimit: { max: 100_000, windowMs: 60_000 },
    });
    const { address, port } = await built.app.listen(0, "127.0.0.1");
    baseUrl = `http://${address}:${port}`;
  });

  afterAll(() => built.close());

  it("serves the SPA shell at /", async () => {
    const res = await fetch(`${baseUrl}/`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/text\/html/);
    const html = await res.text();
    expect(html).toContain('id="app"');
    expect(html).toContain('src="/static/main.js"');
    expect(html).toContain('href="/static/styles.css"');
  });

  it("serves styles.css with the css mime type", async () => {
    const res = await fetch(`${baseUrl}/static/styles.css`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/text\/css/);
    const text = await res.text();
    expect(text).toContain("--ink");
    expect(text).toContain(".wordmark");
  });

  it("serves the main entry as ES-module JavaScript", async () => {
    const res = await fetch(`${baseUrl}/static/main.js`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/javascript/);
    const text = await res.text();
    expect(text).toContain("import");
    expect(text).toContain("createShortUrl");
  });

  it("serves nested components under /static/components/", async () => {
    const res = await fetch(`${baseUrl}/static/components/UrlForm.js`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/javascript/);
    const text = await res.text();
    expect(text).toContain("export function UrlForm");
  });

  it("rejects unknown asset paths with 404", async () => {
    const res = await fetch(`${baseUrl}/static/nope.js`);
    expect(res.status).toBe(404);
  });

  it("rejects path-traversal attempts with 422", async () => {
    const res = await fetch(`${baseUrl}/static/${encodeURIComponent("../../etc/passwd")}`);
    expect(res.status).toBe(422);
  });
});
