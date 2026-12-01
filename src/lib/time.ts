const IST_OFFSET = "+05:30";
const DAY_MS = 86_400_000;

/**
 * Convert IST calendar days ("YYYY-MM-DD") to a UTC range: from is inclusive, to is exclusive
 * (the start of the day after `toYmd`). Use with `$gte: from, $lt: to`.
 */
export function istDayRange(fromYmd: string, toYmd: string): { from: Date; to: Date } {
  const from = new Date(`${fromYmd}T00:00:00${IST_OFFSET}`);
  const to = new Date(new Date(`${toYmd}T00:00:00${IST_OFFSET}`).getTime() + DAY_MS);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) throw new Error("Invalid IST date");
  return { from, to };
}

/** "2026-01-02" for the IST calendar day containing this instant. */
export function istDay(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}
