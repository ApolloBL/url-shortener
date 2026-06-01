import { z } from "zod";

export const urlIdSchema = z.string().uuid();
export const shortCodeSchema = z
  .string()
  .min(4)
  .max(16)
  .regex(/^[0-9A-Za-z]+$/, "shortCode must be alphanumeric");


export const urlCreatedResponseSchema = z.object({
  id: urlIdSchema,
  shortCode: shortCodeSchema,
  shortUrl: z.string().url(),
  createdAt: z.string().datetime(),
});

export const urlStatsResponseSchema = z.object({
  id: urlIdSchema,
  url: z.string().url(),
  shortCode: shortCodeSchema,
  shortUrl: z.string().url(),
  clicks: z.number().int().nonnegative(),
  createdAt: z.string().datetime(),
  lastVisitedAt: z.string().datetime().nullable(),
});

export const createUrlBodySchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, "url is required")
    .max(2048, "url must be 2048 characters or fewer"),
});

export const urlIdParamsSchema = z.object({
  id: urlIdSchema,
});

export const shortCodeParamsSchema = z.object({
  shortCode: shortCodeSchema,
});

export const listSortSchema = z.enum(["createdAt", "clicks", "lastVisitedAt"]).default("createdAt");
export const listOrderSchema = z.enum(["asc", "desc"]).default("desc");

export const listUrlsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sort: listSortSchema,
  order: listOrderSchema,
  search: z.string().trim().min(1).max(200).optional(),
});

export const paginationMetaSchema = z.object({
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});

export const listUrlsResponseSchema = z.object({
  data: z.array(urlStatsResponseSchema),
  pagination: paginationMetaSchema,
});


export const errorResponseSchema = z.object({
  error: z.string(),
  message: z.string().optional(),
  requestId: z.string().optional(),
});

export const validationErrorResponseSchema = z.object({
  error: z.literal("Unprocessable Entity"),
  issues: z.array(
    z.object({
      source: z.enum(["params", "query", "body"]),
      message: z.string(),
      path: z.array(z.union([z.string(), z.number()])).optional(),
    }),
  ),
});


export type CreateUrlBody = z.infer<typeof createUrlBodySchema>;
export type ListUrlsQuery = z.infer<typeof listUrlsQuerySchema>;
export type UrlCreatedResponse = z.infer<typeof urlCreatedResponseSchema>;
export type UrlStatsResponse = z.infer<typeof urlStatsResponseSchema>;
export type ListUrlsResponse = z.infer<typeof listUrlsResponseSchema>;
