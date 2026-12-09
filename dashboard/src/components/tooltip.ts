// Keyboard-accessible & hover-accessible tooltip using Tabler `info-circle`.
// Strict CSP compliant (zero inline styles; visibility via CSS :hover / :focus-within).

import { h } from "../util/dom";
import { tablerIcon } from "./icon";

let tipCounter = 0;

export function infoTooltip(text: string, label = "More information"): HTMLElement {
  const id = `tip-${++tipCounter}`;
  return h("span", { class: "tip-wrap" },
    h("button", {
      type: "button",
      class: "tip-btn",
      "aria-label": label,
      "aria-describedby": id,
    }, tablerIcon("info-circle", 16)),
    h("span", { id, class: "tip-bubble", role: "tooltip" }, text));
}
