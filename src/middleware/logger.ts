import type { Middleware } from "@novats/core";

export const logger = (): Middleware => async (ctx, next) => {
  const start = process.hrtime.bigint();
  try {
    await next();
  } finally {
    const elapsedMs = Number(process.hrtime.bigint() - start) / 1_000_000;
    const status = ctx.raw.res.statusCode;
    const line = {
      ts: new Date().toISOString(),
      requestId: ctx.state.requestId,
      method: ctx.method,
      path: ctx.path,
      status,
      durationMs: Number(elapsedMs.toFixed(3)),
      ip: ctx.raw.req.socket.remoteAddress ?? null,
    };
    const stream = status >= 500 ? process.stderr : process.stdout;
    stream.write(`${JSON.stringify(line)}\n`);
  }
};
