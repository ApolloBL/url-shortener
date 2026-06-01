import type { ApiErrorBody, CreatedUrl } from "../types.js";

export class ApiError extends Error {
  override readonly name = "ApiError";
  readonly status: number;
  readonly code: string | undefined;
  readonly details: unknown;

  constructor(status: number, message: string, extra: { code?: string; details?: unknown } = {}) {
    super(message);
    this.status = status;
    this.code = extra.code;
    this.details = extra.details;
  }
}


export async function createShortUrl(url: string): Promise<CreatedUrl> {
  let res: Response;
  try {
    res = await fetch("/urls", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ url }),
    });
  } catch (err) {
    throw new ApiError(0, "Network error — check your connection.", {
      details: err instanceof Error ? err.message : String(err),
    });
  }

  const payload = await readJsonSafely(res);

  if (res.status === 201) {
    return payload as CreatedUrl;
  }

  throw mapErrorResponse(res.status, payload);
}

async function readJsonSafely(res: Response): Promise<unknown> {
  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return null;
  try {
    return (await res.json()) as unknown;
  } catch {
    return null;
  }
}

function mapErrorResponse(status: number, payload: unknown): ApiError {
  const body: ApiErrorBody =
    typeof payload === "object" && payload !== null ? (payload as ApiErrorBody) : {};

  switch (status) {
    case 400:
      return new ApiError(400, body.message ?? "That URL isn't accepted.");
    case 422:
      return new ApiError(422, "URL didn't pass validation. Try a valid http(s) link.", {
        details: body.issues,
      });
    case 413:
      return new ApiError(413, "URL is too long for this service.");
    case 429:
      return new ApiError(429, "Too many requests — slow down for a moment.");
    default:
      if (status >= 500) {
        return new ApiError(status, "Something broke on our end. Try again shortly.");
      }
      return new ApiError(status, body.message ?? body.error ?? `Request failed (${status}).`);
  }
}
