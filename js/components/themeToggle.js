const THEME_KEY = "lia-theme";

/** Reads a valid explicit theme choice, or reports why one could not be read. */
function readStoredTheme() {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return { theme: value === "light" || value === "dark" ? value : null };
  } catch (error) {
    return { theme: null, error };
  }
}

/** Light/dark toggle. Follows the system setting until the user picks one explicitly. */
export function createThemeToggle(
  button,
  { onError = () => {}, onToggle = () => {} } = {},
) {
  const root = document.documentElement;
  const system = window.matchMedia("(prefers-color-scheme: dark)");

  // An explicit choice wins; otherwise the operating system's preference determines the theme.
  /** Uses the saved choice when present and otherwise follows the operating-system setting. */
  const isDark = () => (root.dataset.theme ? root.dataset.theme === "dark" : system.matches);
  /** Updates the button's ARIA state whenever the selected or system theme changes. */
  const sync = () => button.setAttribute("aria-pressed", String(isDark()));

  // The click handler saves the opposite theme, then updates state and notifies the app.
  button.addEventListener("click", () => {
    const next = isDark() ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (error) {
      onError(error);
    }
    sync();
    // Let the app record the feature event without coupling this component to GTM.
    onToggle();
  });
  system.addEventListener("change", sync);

  const stored = readStoredTheme();
  if (stored.theme) root.dataset.theme = stored.theme;
  else if (stored.error) onError(stored.error);
  sync();
}
