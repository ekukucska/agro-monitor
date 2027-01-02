// Dates are plain YYYY-MM-DD text, which also sorts and compares correctly.

export const TIME_ZONE = "Europe/Bucharest";

export function todayInRomania() {
  // The Swedish locale writes dates as YYYY-MM-DD.
  return new Date().toLocaleDateString("sv-SE", { timeZone: TIME_ZONE });
}

// "Today" for a field. Demo fields have a fixed one, so their advice never
// changes. Use this instead of todayInRomania() for anything about a field.
export function getToday(field: { demoToday: string | null }) {
  return field.demoToday ?? todayInRomania();
}

export const toDate = (date: string) => new Date(`${date}T00:00:00Z`);
export const toText = (date: Date) => date.toISOString().slice(0, 10);

export function addDays(date: string, days: number) {
  const result = toDate(date);
  result.setUTCDate(result.getUTCDate() + days);
  return toText(result);
}

// Every date from start to end, both included.
export function dateRange(start: string, end: string) {
  const dates: string[] = [];
  for (let date = start; date <= end; date = addDays(date, 1)) dates.push(date);
  return dates;
}

// Accepts only real dates written as YYYY-MM-DD, so 2026-02-30 is refused.
export function parseDate(text: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const date = toDate(text);
  const isReal = !Number.isNaN(date.getTime()) && toText(date) === text;
  return isReal ? date : null;
}
