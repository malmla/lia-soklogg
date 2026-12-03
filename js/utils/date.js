/** Today as YYYY-MM-DD in the user's local time zone. */
export function todayIso(now = new Date()) {
  // Use local date parts so "today" matches the user's calendar rather than UTC.
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

const DAY_MS = 86_400_000;

/** Whole days from one YYYY-MM-DD date to another (negative when `to` is earlier). */
export function daysBetween(from, to) {
  // Midnight UTC avoids daylight-saving changes affecting the day count.
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}
