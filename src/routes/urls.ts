import { badRequest, type Nova } from "@novats/core";
import {
  createUrlBodySchema,
  errorResponseSchema,
  listUrlsQuerySchema,
  listUrlsResponseSchema,
  urlCreatedResponseSchema,
  urlIdParamsSchema,
  urlStatsResponseSchema,
  validationErrorResponseSchema,
  type UrlCreatedResponse,
  type UrlStatsResponse,
} from "../schemas/url.js";
import type { UrlService } from "../services/url-service.js";
import type { UrlRow } from "../db/schema.js";
import { explainFailure, validateTargetUrl } from "../utils/safe-url.js";

export interface UrlRoutesOptions {
  readonly service: UrlService;
  readonly publicBaseUrl: string;
}

export function registerUrlRoutes(app: Nova, options: UrlRoutesOptions): void {
  const { service, publicBaseUrl } = options;
  const baseUrl = publicBaseUrl.replace(/\/$/, "");

  app.post(
    "/urls",
    {
      body: createUrlBodySchema,
      responses: {
        201: urlCreatedResponseSchema,
        400: errorResponseSchema,
        422: validationErrorResponseSchema,
      },
      openapi: {
        summary: "Shorten a URL",
        description:
          "Creates a new short code for the supplied URL. The URL must be an absolute `http://` or " +
          "`https://` URL without embedded credentials. Collisions on the generated short code are " +
          "retried transparently.",
        tags: ["urls"],
      },
    },
    (ctx) => {
      const validation = validateTargetUrl(ctx.body.url);
      if (!validation.ok) {
        throw badRequest(explainFailure(validation));
      }

      return service.create({ url: validation.normalized }).then((row) => {
        ctx.status(201);
        return toCreatedResponse(row, baseUrl);
      });
    },
  );

  app.get(
    "/urls",
    {
      query: listUrlsQuerySchema,
      responses: {
        200: listUrlsResponseSchema,
        422: validationErrorResponseSchema,
      },
      openapi: {
        summary: "List URLs",
        description:
          "Paginated listing of all shortened URLs. Supports sorting by `createdAt`, `clicks`, or " +
          "`lastVisitedAt` (in either direction) and substring filtering against the original URL " +
          "via `search`.",
        tags: ["urls"],
      },
    },
    async (ctx) => {
      const { rows, total } = await service.list(ctx.query);
      const totalPages = ctx.query.pageSize === 0 ? 0 : Math.ceil(total / ctx.query.pageSize);
      return {
        data: rows.map((row) => toStatsResponse(row, baseUrl)),
        pagination: {
          page: ctx.query.page,
          pageSize: ctx.query.pageSize,
          total,
          totalPages,
        },
      };
    },
  );

  app.get(
    "/urls/:id",
    {
      params: urlIdParamsSchema,
      responses: {
        200: urlStatsResponseSchema,
        404: errorResponseSchema,
        422: validationErrorResponseSchema,
      },
      openapi: {
        summary: "Get URL statistics",
        description: "Returns the full record (clicks, last visit, etc.) for the given URL id.",
        tags: ["urls"],
      },
    },
    async (ctx) => {
      const row = await service.getById(ctx.params.id);
      return toStatsResponse(row, baseUrl);
    },
  );

  
  app.delete(
    "/urls/:id",
    {
      params: urlIdParamsSchema,
      responses: {
        404: errorResponseSchema,
        422: validationErrorResponseSchema,
      },
      openapi: {
        summary: "Delete a URL",
        description:
          "Permanently removes the URL record and its short code. Responds with `204 No Content` " +
          "on success.",
        tags: ["urls"],
      },
    },
    async (ctx) => {
      await service.delete(ctx.params.id);
      ctx.noContent();
    },
  );
}

function toCreatedResponse(row: UrlRow, baseUrl: string): UrlCreatedResponse {
  return {
    id: row.id,
    shortCode: row.shortCode,
    shortUrl: `${baseUrl}/${row.shortCode}`,
    createdAt: row.createdAt.toISOString(),
  };
}

function toStatsResponse(row: UrlRow, baseUrl: string): UrlStatsResponse {
  return {
    id: row.id,
    url: row.originalUrl,
    shortCode: row.shortCode,
    shortUrl: `${baseUrl}/${row.shortCode}`,
    clicks: row.clicks,
    createdAt: row.createdAt.toISOString(),
    lastVisitedAt: row.lastVisitedAt === null ? null : row.lastVisitedAt.toISOString(),
  };
}
