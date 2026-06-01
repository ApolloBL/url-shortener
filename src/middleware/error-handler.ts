import { HttpError, STATUS_NAMES, type ErrorHandler } from "@novats/core";
export const errorHandler = (): ErrorHandler => (err, ctx) => {
  if (ctx.sent) return;

  const requestId = ctx.state.requestId;

  if (err instanceof HttpError) {
    if (err.status >= 500) {
      console.error(
        `[${requestId ?? "-"}] ${err.status} ${ctx.method} ${ctx.path} — ${err.message}`,
        err.cause ?? "",
      );
    }

    ctx.status(err.status);
    for (const [name, value] of Object.entries(err.headers)) {
      ctx.header(name, value);
    }

    if (err.body !== undefined) {
      ctx.json(err.body);
      return;
    }

    const body: { error: string; message?: string; requestId?: string } = {
      error: STATUS_NAMES[err.status] ?? "Error",
    };
    if (err.expose && err.message !== "") body.message = err.message;
    if (requestId !== undefined) body.requestId = requestId;
    ctx.json(body);
    return;
  }

  console.error(`[${requestId ?? "-"}] 500 ${ctx.method} ${ctx.path} — unhandled:`, err);
  ctx.status(500).json({
    error: "Internal Server Error",
    ...(requestId !== undefined ? { requestId } : {}),
  });
};
