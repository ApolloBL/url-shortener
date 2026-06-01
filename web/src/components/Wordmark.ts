import { el } from "../lib/dom.js";
import type { Component } from "../types.js";

export function Wordmark({
  text = "NOVA",
  ariaLabel,
}: { text?: string; ariaLabel?: string } = {}): Component<HTMLHeadingElement> {
  const root = el(
    "h1",
    { class: "wordmark expanded", attrs: { "aria-label": ariaLabel ?? text } },
    text,
  );
  return { el: root };
}
