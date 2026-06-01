import { el } from "../lib/dom.js";
import type { UrlFormHandle } from "../types.js";

export interface UrlFormProps {
  onSubmit: (url: string) => void;
  labelText?: string;
  placeholder?: string;
  submitText?: string;
  submitBusyText?: string;
}

export function UrlForm({
  onSubmit,
  labelText = "URL ▸",
  placeholder = "example.com/the-long-way…",
  submitText = "Shorten URL →",
  submitBusyText = "Shortening…",
}: UrlFormProps): UrlFormHandle {
  const input = el("input", {
    class: "url-form__input",
    attrs: {
      type: "url",
      name: "url",
      id: "nova-url-input",
      placeholder,
      autocomplete: "off",
      autocapitalize: "off",
      autocorrect: "off",
      spellcheck: "false",
      inputmode: "url",
      required: true,
      "aria-describedby": "nova-status-line",
    },
  });

  const submit = el("button", { class: "url-form__submit", attrs: { type: "submit" } }, submitText);

  const form = el(
    "form",
    {
      class: "url-form",
      attrs: { novalidate: true, "aria-label": "Shorten a URL" },
      on: {
        submit: (event) => {
          event.preventDefault();
          const value = input.value.trim();
          if (value === "") {
            input.focus();
            return;
          }
          onSubmit(value);
        },
      },
    },
    el(
      "label",
      { class: "url-form__field", attrs: { for: "nova-url-input" } },
      el("span", { class: "url-form__label" }, labelText),
      input,
    ),
    submit,
  );

  return {
    el: form,
    focus() {
      input.focus();
    },
    setValue(value) {
      input.value = value;
    },
    reset() {
      input.value = "";
    },
    setBusy(busy) {
      submit.disabled = busy;
      submit.textContent = busy ? submitBusyText : submitText;
      input.readOnly = busy;
    },
    setError(message) {
      if (message !== null && message !== "") {
        form.classList.add("url-form--error");
        input.setAttribute("aria-invalid", "true");
      } else {
        form.classList.remove("url-form--error");
        input.removeAttribute("aria-invalid");
      }
    },
  };
}
