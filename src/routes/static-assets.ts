import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { extname, join, posix, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { notFound, type Nova } from "@novats/core";
import { z } from "zod";


const WEB_DIR = resolve(fileURLToPath(new URL("../../dist/web", import.meta.url)));

const CONTENT_TYPES: Readonly<Record<string, string>> = Object.freeze({
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
});

const STATIC_CACHE_CONTROL = "public, max-age=60";
const SHELL_CACHE_CONTROL = "no-cache";
const EMPTY_BODY = new Uint8Array(0);

interface CachedAsset {
  readonly body: Uint8Array;
  readonly contentType: string;
  readonly etag: string;
}

interface AssetResponder {
  header(name: string, value: string): unknown;
  status(code: number): unknown;
  binary(body: Uint8Array, contentType?: string): void;
  readonly raw: { readonly req: { readonly headers: Record<string, string | string[] | undefined> } };
}

const fileParam = z.object({
  file: z
    .string()
    .min(1)
    .max(200)
    .regex(/^[A-Za-z0-9_.\-]+$/)
    .refine((v) => !v.includes(".."), "path traversal not allowed"),
});

export function registerStaticRoutes(app: Nova): void {
  const assets = loadAssets(WEB_DIR);

  const indexHtml = assets.get("index.html");
  if (indexHtml === undefined) {
    throw new Error(
      `[nova] Frontend not built — ${join(WEB_DIR, "index.html")} is missing. ` +
        `Run \`pnpm build:web\` (or \`pnpm dev\`, which builds it first).`,
    );
  }

  app.get(
    "/",
    {
      openapi: {
        summary: "Web frontend",
        description: "Serves the URL shortener single-page app.",
        tags: ["frontend"],
      },
    },
    (ctx) => {
      respond(ctx, indexHtml, SHELL_CACHE_CONTROL);
    },
  );

  app.get("/favicon.ico", (ctx) => {
    ctx.noContent();
  });

  const directories = new Set<string>();
  for (const key of assets.keys()) {
    const lastSlash = key.lastIndexOf("/");
    if (lastSlash !== -1) directories.add(key.slice(0, lastSlash));
  }

  app.get(
    "/static/:file",
    {
      params: fileParam,
      openapi: { summary: "Frontend asset", tags: ["frontend"] },
    },
    (ctx) => {
      respond(ctx, lookup(assets, ctx.params.file), STATIC_CACHE_CONTROL);
    },
  );

  for (const dir of directories) {
    app.get(
      `/static/${dir}/:file`,
      {
        params: fileParam,
        openapi: { summary: "Frontend asset", tags: ["frontend"] },
      },
      (ctx) => {
        respond(ctx, lookup(assets, `${dir}/${ctx.params.file}`), STATIC_CACHE_CONTROL);
      },
    );
  }
}

function lookup(assets: Map<string, CachedAsset>, key: string): CachedAsset {
  const asset = assets.get(key);
  if (asset === undefined) throw notFound(`Asset not found: ${key}`);
  return asset;
}

function respond(ctx: AssetResponder, asset: CachedAsset, cacheControl: string): void {
  ctx.header("etag", asset.etag);
  ctx.header("cache-control", cacheControl);

  const inm = ctx.raw.req.headers["if-none-match"];
  if (typeof inm === "string" && inm === asset.etag) {
    ctx.status(304);
    ctx.binary(EMPTY_BODY, asset.contentType);
    return;
  }

  ctx.binary(asset.body, asset.contentType);
}

function loadAssets(dir: string): Map<string, CachedAsset> {
  const out = new Map<string, CachedAsset>();

  const walk = (current: string): void => {
    let entries;
    try {
      entries = readdirSync(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const absolute = join(current, entry.name);
      if (entry.isDirectory()) {
        walk(absolute);
        continue;
      }
      const body = readFileSync(absolute);
      const key = relative(dir, absolute).split(sep).join(posix.sep);
      out.set(key, {
        body,
        contentType:
          CONTENT_TYPES[extname(entry.name).toLowerCase()] ?? "application/octet-stream",
        etag: `"${createHash("sha1").update(body).digest("base64url")}"`,
      });
    }
  };

  walk(dir);
  return out;
}
