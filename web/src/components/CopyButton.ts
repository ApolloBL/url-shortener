import { el } from "../lib/dom.js";
import type { CopyButtonHandle } from "../types.js";

export interface CopyButtonProps {
  getText: () => string;
  label?: string;
  doneLabel?: string;
  doneMs?: number;
  ariaLabel?: string;
}

export function CopyButton({
  getText,
  label = "Copy",
  doneLabel = "Copied ✓",
  doneMs = 1400,
  ariaLabel = "Copy to clipboard",
}: CopyButtonProps): CopyButtonHandle {
  let resetHandle: ReturnType<typeof setTimeout> | undefined;

  const button = el("button", {
    class: "copy-btn",
    attrs: { type: "button", "aria-label": ariaLabel },
    on: {
      click: () => {
        void handleClick();
      },
    },
  });
  button.textContent = label;

  async function handleClick(): Promise<void> {
    const text = getText();
    if (text === "") return;

    const copied = await writeToClipboard(text);
    if (!copied) {
      button.textContent = "Copy failed";
      scheduleReset();
      return;
    }

    button.textContent = doneLabel;
    button.classList.add("copy-btn--done");
    scheduleReset();
  }

  function scheduleReset(): void {
    if (resetHandle !== undefined) clearTimeout(resetHandle);
    resetHandle = setTimeout(() => {
      button.textContent = label;
      button.classList.remove("copy-btn--done");
      resetHandle = undefined;
    }, doneMs);
  }

  return {
    el: button,
    destroy() {
      if (resetHandle !== undefined) clearTimeout(resetHandle);
    },
  };
}


async function writeToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText === undefined) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
