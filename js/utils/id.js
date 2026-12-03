/** Generates a RFC 4122 v4 UUID, with a fallback for non-secure contexts. */
export function newId() {
  // Prefer the browser's built-in UUID generator when the page is in a secure context.
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // Otherwise set the UUID version and variant bits on cryptographically random bytes.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
