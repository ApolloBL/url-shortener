import { notFound, type Nova } from "@novats/core";
import { errorResponseSchema, shortCodeParamsSchema } from "../schemas/url.js";
import type { UrlService } from "../services/url-service.js";

export interface RedirectRouteOptions {
  readonly service: UrlService;
}

export function registerRedirectRoute(app: Nova, options: RedirectRouteOptions): void {
  const { service } = options;

  app.get(
    "/:shortCode",
    {
      params: shortCodeParamsSchema,
      responses: {
        404: errorResponseSchema,
        422: errorResponseSchema,
      },
      openapi: {
        summary: "Redirect to original URL",
        description:
          "Resolves the short code, increments its click counter, and responds with " +
          "`301 Moved Permanently` to the original URL.",
        tags: ["redirect"],
      },
    },
    async (ctx) => {
      const target = await service.recordVisit(ctx.params.shortCode);
      if (target === undefined) {
        throw notFound(`No URL registered for code "${ctx.params.shortCode}"`);
      }
      ctx.status(301).header("location", target);
      ctx.text(`Redirecting to ${target}\n`);
    },
  );
}
