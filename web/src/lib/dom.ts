export type Child = Node | string | number | false | null | undefined | readonly Child[];

type EventHandlers = {
  [E in keyof HTMLElementEventMap]?: (event: HTMLElementEventMap[E]) => void;
};

export interface ElementOptions {
  class?: string;
  id?: string;
  style?: Partial<CSSStyleDeclaration>;
  dataset?: Record<string, string>;
  attrs?: Record<string, string | number | boolean>;
  on?: EventHandlers;
}

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  options: ElementOptions = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);

  if (options.class !== undefined) node.className = options.class;
  if (options.id !== undefined) node.id = options.id;
  if (options.style !== undefined) Object.assign(node.style, options.style);
  if (options.dataset !== undefined) Object.assign(node.dataset, options.dataset);

  if (options.attrs !== undefined) {
    for (const [name, value] of Object.entries(options.attrs)) {
      if (value === false) continue;
      node.setAttribute(name, value === true ? "" : String(value));
    }
  }

  if (options.on !== undefined) {
    for (const [type, handler] of Object.entries(options.on)) {
      if (handler !== undefined) {
        node.addEventListener(type, handler as EventListener);
      }
    }
  }

  appendChildren(node, children);
  return node;
}

function appendChildren(parent: Node, children: readonly Child[]): void {
  for (const child of children) {
    if (child === undefined || child === null || child === false) continue;
    if (Array.isArray(child)) {
      appendChildren(parent, child);
      continue;
    }
    parent.appendChild(
      child instanceof Node ? child : document.createTextNode(String(child)),
    );
  }
}

export function clear(node: Node): void {
  while (node.firstChild) node.removeChild(node.firstChild);
}
