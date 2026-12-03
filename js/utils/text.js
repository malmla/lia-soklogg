const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Checks whether a value contains any non-whitespace text. */
export const isFilled = (value) => String(value ?? "").trim() !== "";

/** Performs a basic format check before the app accepts an email address. */
export const isValidEmail = (value) => EMAIL_PATTERN.test(value);

/** Case- and whitespace-insensitive key so "ikea" and " IKEA " match. */
export function normalizeName(name) {
  // Unicode normalization makes visually equivalent company names compare more reliably.
  return String(name ?? "").normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("sv");
}
