import { ApiError, createShortUrl } from "./lib/api.js";
import { clear } from "./lib/dom.js";
import { ResultChip } from "./components/ResultChip.js";
import { StatusLine } from "./components/StatusLine.js";
import { UrlForm } from "./components/UrlForm.js";
import { Wordmark } from "./components/Wordmark.js";

function bootstrap(): void {
  const root = document.getElementById("app");
  if (root === null) {
    console.error("[nova] #app mount point missing — was index.html modified?");
    return;
  }

  const wordmark = Wordmark({ text: "NOVA" });
  const result = ResultChip();
  const status = StatusLine();
  const form = UrlForm({ onSubmit: handleSubmit });

  clear(root);
  root.append(wordmark.el, form.el, status.el, result.el);

  let inflight: AbortController | null = null;

  async function handleSubmit(url: string): Promise<void> {

    if (inflight !== null) inflight.abort();
    const token = new AbortController();
    inflight = token;

    form.setError(null);
    form.setBusy(true);
    status.setBusy("Shortening");

    try {
      const created = await createShortUrl(url);
      if (token.signal.aborted) return;

      result.setUrl(created.shortUrl);
      status.clear();
      form.focus();
    } catch (err) {
      if (token.signal.aborted) return;
      handleError(err);
    } finally {
      if (inflight === token) inflight = null;
      form.setBusy(false);
    }
  }

  function handleError(err: unknown): void {
    const message = err instanceof ApiError ? err.message : "Unexpected error. Try again.";
    status.setError(message);
    form.setError(message);
    if (err instanceof ApiError) {
      console.warn(`[nova] ${err.status} ${err.message}`, err.details ?? "");
    } else {
      console.error("[nova] unhandled error", err);
    }
  }

  form.focus();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
} else {
  bootstrap();
}
