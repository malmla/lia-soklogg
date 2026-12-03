import { cleanValues, FIELDS } from "./application.js";
import { normalizeName } from "../utils/text.js";

/** Compares two records' user-entered fields, excluding the company matching key. */
function isExactMatch(existing, row) {
  // Company name is used to find the match, but does not make otherwise identical rows differ.
  const existingValues = cleanValues(existing);
  const importedValues = cleanValues(row);
  return FIELDS
    .filter((field) => field !== "company")
    .every((field) => existingValues[field] === importedValues[field]);
}

/**
 * Splits imported rows into brand new companies and conflicts with existing ones.
 * Companies are matched by name, ignoring case and extra whitespace.
 */
export function planImport(existing, imported) {
  // The normalized-name map gives each imported row a quick match against existing rows.
  const byName = new Map();
  for (const app of existing) {
    const key = normalizeName(app.company);
    if (key && !byName.has(key)) byName.set(key, app);
  }
  const fresh = [];
  const conflicts = [];
  const unchanged = [];
  for (const row of imported) {
    const key = normalizeName(row.company);
    const match = byName.get(key);
    // Separate unchanged rows from conflicts so identical imports don't overwrite user data.
    if (match && isExactMatch(match, row)) unchanged.push({ existing: match, row });
    else if (match) conflicts.push({ existing: match, row });
    else {
      fresh.push(row);
      if (key) byName.set(key, row);
    }
  }
  return { fresh, conflicts, unchanged };
}
