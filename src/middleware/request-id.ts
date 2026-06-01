import { randomUUID } from "node:crypto";
import type { Middleware } from "@novats/core";

const REQUEST_ID_HEADER = "x-request-id";
const ACCEPT_PATTERN = /^[a-zA-Z0-9_.\-:/=+]{1,128}$/;

export const requestId = (): Middleware => async (ctx, next) => {
  const inbound = ctx.raw.req.headers["x-request-id"];
  const candidate = typeof inbound === "string" ? inbound : undefined;

  const id = candidate !== undefined && ACCEPT_PATTERN.test(candidate) ? candidate : randomUUID();

  ctx.state.requestId = id;
  ctx.header(REQUEST_ID_HEADER, id);

  await next();
};
