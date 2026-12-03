import { h } from "../utils/dom.js";

/** Visible message area. Errors are announced assertively, everything else politely. */
export function createStatus(root) {
  return {
    /** Shows one or more status lines, choosing an announcement role by severity. */
    show(lines, type = "info") {
      // ARIA roles tell assistive technology whether this message needs immediate attention.
      const role = type === "error" ? "alert" : "status";
      root.className = `status status-${type}`;
      root.replaceChildren(...lines.map((line) => h("div", { role }, line)));
      root.hidden = lines.length === 0;
    },
    /** Removes the current message and hides the status region. */
    clear() {
      root.replaceChildren();
      root.hidden = true;
    },
  };
}

/** Screen reader announcements through a visually hidden live region. */
export function createAnnouncer(region) {
  let timer = null;
  /** Announces a short message after a brief delay so repeated updates are spoken. */
  return (message) => {
    // Clearing first makes repeated identical messages announce again in screen readers.
    region.textContent = "";
    clearTimeout(timer);
    timer = setTimeout(() => (region.textContent = message), 50);
  };
}
