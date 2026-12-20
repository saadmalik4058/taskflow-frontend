// lib/dates.ts — due dates are date-only values stored as UTC midnight.
// We compare/format them by their YYYY-MM-DD key so they never shift by timezone.

const pad = (n: number) => String(n).padStart(2, "0");

export function dateKey(iso?: string | null): string | null {
  return iso ? iso.slice(0, 10) : null;
}

export function todayKey(now = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function keyToDate(key: string): Date {
  return new Date(`${key}T00:00:00Z`);
}

export function dateToKey(date: Date): string {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function addDays(key: string, days: number): string {
  const d = keyToDate(key);
  d.setUTCDate(d.getUTCDate() + days);
  return dateToKey(d);
}

export function formatKey(
  key: string,
  options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }
): string {
  return keyToDate(key).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });
}

export function isOverdueKey(due: string | null, today: string, completed: boolean): boolean {
  return Boolean(due && !completed && due < today);
}

/** "Today", "Tomorrow", "Dec 21" — or "Overdue · Dec 18" for late open tasks. */
export function dueLabel(due: string | null, today: string, completed: boolean): string {
  if (!due) return "No due date";
  if (isOverdueKey(due, today, completed)) return `Overdue · ${formatKey(due)}`;
  if (due === today) return "Today";
  if (due === addDays(today, 1)) return "Tomorrow";
  return formatKey(due);
}
