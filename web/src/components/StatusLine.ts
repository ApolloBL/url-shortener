import { el } from "../lib/dom.js";
import type { StatusLineHandle } from "../types.js";

export function StatusLine(): StatusLineHandle {
  const root = el("p", {
    id: "nova-status-line",
    class: "status-line",
    attrs: { role: "status", "aria-live": "polite", "aria-atomic": "true" },
  });

  return {
    el: root,
    setBusy(text = "Shortening") {
      root.textContent = text;
      root.classList.remove("status-line--error");
      root.classList.add("status-line--busy");
    },
    setError(text) {
      root.textContent = text;
      root.classList.remove("status-line--busy");
      root.classList.add("status-line--error");
    },
    clear() {
      root.textContent = "";
      root.classList.remove("status-line--busy", "status-line--error");
    },
  };
}
