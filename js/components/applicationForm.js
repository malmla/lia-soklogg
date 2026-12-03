import { FIELDS } from "../model/application.js";
import { todayIso } from "../utils/date.js";
import { prefersReducedMotion } from "../utils/dom.js";

/**
 * Create/edit form. Validation lives in the store; the form only reads values,
 * shows the errors it is given and manages create vs. edit mode.
 */
export function createApplicationForm({ form, title, submitButton, cancelButton, summary, onSubmit }) {
  let editingId = null;
  /** Finds a form control by its name so fields can be handled consistently. */
  const field = (name) => form.elements.namedItem(name);
  /** Finds the message element associated with one field's validation error. */
  const errorEl = (name) => form.querySelector(`[data-error-for="${name}"]`);

  /** Hides and clears every validation message before a new validation pass. */
  function clearErrors() {
    // Clear both the visible message and its ARIA marker so corrected fields are announced normally.
    summary.hidden = true;
    summary.textContent = "";
    for (const name of FIELDS) {
      field(name).removeAttribute("aria-invalid");
      const el = errorEl(name);
      el.hidden = true;
      el.textContent = "";
    }
  }

  /** Marks invalid controls, displays their messages, and focuses the first one. */
  function showErrors(errors) {
    clearErrors();
    let first = null;
    for (const [name, message] of Object.entries(errors)) {
      const input = field(name);
      if (!input) continue;
      input.setAttribute("aria-invalid", "true");
      const el = errorEl(name);
      el.textContent = message;
      el.hidden = false;
      first ??= input;
    }
    // Focus the first invalid input so keyboard and screen-reader users can fix it immediately.
    summary.textContent = errors._form ?? "Rätta de markerade fälten och försök igen.";
    summary.hidden = false;
    first?.focus();
  }

  /** Updates the form's heading and buttons to match add or edit mode. */
  function setMode(editing) {
    // The same form handles adding and editing; its labels reflect the current mode.
    title.textContent = editing ? "Redigera företag" : "Nytt företag";
    submitButton.textContent = editing ? "Uppdatera ansökan" : "Spara ansökan";
    cancelButton.hidden = !editing;
  }

  /** Clears the form and returns it to its default state for a new application. */
  function reset() {
    editingId = null;
    form.reset();
    field("date").value = todayIso();
    clearErrors();
    setMode(false);
  }

  /** Fills the form with an existing application and switches it into edit mode. */
  function edit(app) {
    clearErrors();
    editingId = app.id;
    for (const name of FIELDS) field(name).value = app[name] ?? "";
    setMode(true);
    form.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    field("company").focus({ preventScroll: true });
  }

  // Handles both adding and editing by sending the collected values to the app.
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    // Read named controls into a plain object before asking the store to validate and save them.
    const values = Object.fromEntries(FIELDS.map((name) => [name, field(name).value]));
    const result = onSubmit(values, editingId);
    if (result.ok) reset();
    else showErrors(result.errors);
  });

  // Clears the displayed error for a field as the user starts correcting it.
  form.addEventListener("input", (e) => {
    // Remove a field's error as soon as the user begins correcting that field.
    const name = e.target.name;
    if (!name || !e.target.hasAttribute("aria-invalid")) return;
    e.target.removeAttribute("aria-invalid");
    const el = errorEl(name);
    if (el) el.hidden = true;
  });

  cancelButton.addEventListener("click", reset);
  reset();

  /** Exposes only the actions needed by the rest of the app, not the form's internals. */
  return {
    edit,
    reset,
    /** Lets the app check whether a particular application is currently being edited. */
    getEditingId: () => editingId,
  };
}
