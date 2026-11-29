export const DAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

const pad = (n: number) => String(n).padStart(2, "0");

/** Local calendar date as YYYY-MM-DD (never UTC, so late workouts stay on the right day). */
export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function isDateKey(value: string | null): value is string {
  return (
    value !== null &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    toDateKey(fromDateKey(value)) === value
  );
}

/** 0 = Monday … 6 = Sunday */
export function weekdayOf(key: string): number {
  return (fromDateKey(key).getDay() + 6) % 7;
}

/** The seven date keys, Monday to Sunday, of the week containing `key`. */
export function weekOf(key: string): string[] {
  const date = fromDateKey(key);
  const monday = date.getDate() - weekdayOf(key);
  return DAY_NAMES.map((_, i) =>
    toDateKey(new Date(date.getFullYear(), date.getMonth(), monday + i)),
  );
}

export function addDays(key: string, days: number): string {
  const date = fromDateKey(key);
  return toDateKey(
    new Date(date.getFullYear(), date.getMonth(), date.getDate() + days),
  );
}

export function formatLongDate(key: string): string {
  return fromDateKey(key).toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}
