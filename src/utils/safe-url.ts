const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);

export type UrlValidationFailure =
  | { ok: false; reason: "malformed" }
  | { ok: false; reason: "unsupported-protocol"; protocol: string }
  | { ok: false; reason: "no-host" }
  | { ok: false; reason: "credentialed" };

export type UrlValidationResult = { ok: true; normalized: string } | UrlValidationFailure;

export function validateTargetUrl(raw: string): UrlValidationResult {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return { ok: false, reason: "malformed" };
  }

  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
    return { ok: false, reason: "unsupported-protocol", protocol: parsed.protocol };
  }

  if (parsed.hostname === "") {
    return { ok: false, reason: "no-host" };
  }

  if (parsed.username !== "" || parsed.password !== "") {
    return { ok: false, reason: "credentialed" };
  }

  return { ok: true, normalized: parsed.toString() };
}

export function explainFailure(failure: UrlValidationFailure): string {
  switch (failure.reason) {
    case "malformed":
      return "URL is not a valid absolute URL";
    case "unsupported-protocol":
      return `URL protocol "${failure.protocol}" is not allowed — use http or https`;
    case "no-host":
      return "URL must include a host";
    case "credentialed":
      return "URL must not include embedded credentials";
  }
}
