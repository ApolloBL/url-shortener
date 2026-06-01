import { buildApp, type BuiltApp } from "../src/app.js";


export interface TestHarness {
  readonly built: BuiltApp;
  readonly baseUrl: string;
  request(path: string, init?: RequestInit): Promise<Response>;
  close(): Promise<void>;
}

export async function startTestApp(
  overrides: { readonly rateLimitMax?: number } = {},
): Promise<TestHarness> {
  const built = await buildApp({
    databaseUrl: ":memory:",
    publicBaseUrl: "http://127.0.0.1",
    silent: true,
    serveFrontend: false,
    rateLimit: {
      
      max: overrides.rateLimitMax ?? 100_000,
      windowMs: 60_000,
    },
  });

  const { address, port } = await built.app.listen(0, "127.0.0.1");
  const baseUrl = `http://${address}:${port}`;

  return {
    built,
    baseUrl,
    request: (path, init) => fetch(`${baseUrl}${path}`, init),
    close: () => built.close(),
  };
}


export async function createUrl(
  harness: TestHarness,
  url: string,
): Promise<{ id: string; shortCode: string; shortUrl: string; createdAt: string }> {
  const res = await harness.request("/urls", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url }),
  });
  if (res.status !== 201) {
    throw new Error(`expected 201, got ${res.status}: ${await res.text()}`);
  }
  return res.json() as Promise<{
    id: string;
    shortCode: string;
    shortUrl: string;
    createdAt: string;
  }>;
}
