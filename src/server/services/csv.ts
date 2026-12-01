export type CsvCell = string | number | boolean | null | undefined;

/**
 * Serialise rows to CSV. Text cells that start with = + - @ tab or CR are prefixed with an
 * apostrophe so spreadsheets never run them as formulas (CSV injection). Real numbers are untouched.
 */
function cell(v: CsvCell): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "";
  if (typeof v === "boolean") return String(v);
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export function toCsv(rows: CsvCell[][]): string {
  return rows.map((r) => r.map(cell).join(",")).join("\n");
}
