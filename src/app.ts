import { Nova, type StandardSchemaV1 } from "@novats/core";
import { openapi, type SchemaConverter } from "@novats/openapi";
import { rateLimit } from "@novats/plugins";
import type { z } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";
import { createDb, runMigrations, type DbHandle } from "./db/index.js";
import { errorHandler, logger, requestId, timing } from "./middleware/index.js";
import {
  registerHealthRoute,
  registerRedirectRoute,
  registerStaticRoutes,
  registerUrlRoutes,
} from "./routes/index.js";
import { UrlService } from "./services/url-service.js";
import "./types/state.js";

export interface AppConfig {
  readonly databaseUrl: string;
  readonly publicBaseUrl: string;
  readonly bodyLimit?: number;
  readonly rateLimit?: { readonly max: number; readonly windowMs: number };
  readonly silent?: boolean;
  readonly skipMigrations?: boolean;
  readonly serveFrontend?: boolean;
}

export interface BuiltApp {
  readonly app: Nova;
  readonly db: DbHandle;
  close(): Promise<void>;
}

export async function buildApp(config: AppConfig): Promise<BuiltApp> {
  const dbHandle = createDb(config.databaseUrl);
  if (config.skipMigrations !== true) {
    await runMigrations(dbHandle.client);
  }

  const service = new UrlService(dbHandle.db);
  const app = new Nova({
    bodyLimit: config.bodyLimit ?? 16 * 1024,
  });

  app.use(requestId());
  app.use(timing());
  if (config.silent !== true) {
    app.use(logger());
  }

  app.onError(errorHandler());

  await app.register(
    rateLimit({
      max: config.rateLimit?.max ?? 100,
      windowMs: config.rateLimit?.windowMs ?? 60_000,
    
      skip: (ctx) => ctx.path === "/health",
    }),
  );

  app.onClose(() => {
    dbHandle.close();
  });

  registerHealthRoute(app);
  registerUrlRoutes(app, { service, publicBaseUrl: config.publicBaseUrl });
  if (config.serveFrontend !== false) {
    registerStaticRoutes(app);
  }

  await app.register(
    openapi({
      info: {
        title: "Nova URL Shortener",
        version: "1.0.0",
        description:
          "A production-quality URL shortener built on the Nova framework. Demonstrates " +
          "routing, Zod validation, plugins (rate-limit, OpenAPI), Drizzle-backed SQLite " +
          "storage, and structured error handling.",
      },
      servers: [{ url: config.publicBaseUrl, description: "Public base URL" }],
      schemaConverter: zodSchemaConverter,
      ui: { title: "Nova URL Shortener — Swagger UI" },
    }),
  );

  registerRedirectRoute(app, { service });

  return {
    app,
    db: dbHandle,
    close: () => app.close(),
  };
}

const zodSchemaConverter: SchemaConverter = (schema: StandardSchemaV1): unknown =>
  zodToJsonSchema(schema as unknown as z.ZodTypeAny, { target: "openApi3" });
