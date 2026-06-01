import type { Middleware } from "@novats/core";
export const timing = (): Middleware => async (ctx, next) => {
  const start = process.hrtime.bigint();
  await next();
  const elapsedMs = Number(process.hrtime.bigint() - start) / 1_000_000;
  const fixed = elapsedMs.toFixed(3);
  ctx.header("server-timing", `app;dur=${fixed}`);
  ctx.header("x-response-time-ms", fixed);
};
