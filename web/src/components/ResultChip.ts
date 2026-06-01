import { el } from "../lib/dom.js";
import type { ResultChipHandle } from "../types.js";
import { CopyButton } from "./CopyButton.js";

export interface ResultChipProps {
  initialUrl?: string;
  ariaLabel?: string;
}

export function ResultChip({
  initialUrl = "",
  ariaLabel = "Shortened URL",
}: ResultChipProps = {}): ResultChipHandle {
  const link = el("a", {
    class: "result-chip__link",
    attrs: { href: initialUrl, target: "_blank", rel: "noopener noreferrer" },
  });
  link.textContent = displayText(initialUrl);

  const copy = CopyButton({
    getText: () => link.href,
    ariaLabel: "Copy shortened URL to clipboard",
  });

  const root = el(
    "div",
    {
      class: "result-chip",
      attrs: {
        role: "status",
        "aria-live": "polite",
        "aria-label": ariaLabel,
      },
    },
    link,
    copy.el,
  );
  root.hidden = initialUrl === "";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  return {
    el: root,
    setUrl(url) {
      link.href = url;
      link.textContent = displayText(url);
      root.hidden = url === "";

      if (url !== "" && !reduceMotion.matches) {
        root.animate(
          [
            { opacity: 0, transform: "translateY(4px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 240, easing: "ease" },
        );
      }
    },
    hide() {
      root.hidden = true;
    },
    destroy() {
      copy.destroy();
    },
  };
}

function displayText(url: string): string {
  if (url === "") return "";
  return url.replace(/^https?:\/\//, "");
}
