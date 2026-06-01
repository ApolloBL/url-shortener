import type { Nova } from "@novats/core";
import { z } from "zod";

const healthResponseSchema = z.object({
  status: z.literal("ok"),
  uptime: z.number().nonnegative(),
});

export function registerHealthRoute(app: Nova): void {
  app.get(
    "/health",
    {
      responses: { 200: healthResponseSchema },
      openapi: {
        summary: "Liveness probe",
        description: "Returns 200 as long as the HTTP server can answer requests.",
        tags: ["meta"],
      },
    },
    () => ({ status: "ok" as const, uptime: process.uptime() }),
  );
}
