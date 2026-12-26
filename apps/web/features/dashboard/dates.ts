import { currentLocale } from "@/lib/i18n"
/** Calendar-day helpers. Days are local "YYYY-MM-DD" strings. */
export function toDate(day: string): Date {
  return new Date(day + "T12:00:00")
}
export function toDay(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-")
}
export function addDays(day: string, count: number): string {
  const date = toDate(day)
  date.setDate(date.getDate() + count)
  return toDay(date)
}
export function daysBetween(from: string, to: string): number {
  return Math.round(
    (toDate(to).getTime() - toDate(from).getTime()) / 86_400_000
  )
}
/** The Monday on or before the given day. */
export function weekStart(day: string): string {
  return addDays(day, -((toDate(day).getDay() + 6) % 7))
}
export function addMonths(day: string, count: number): string {
  const date = toDate(day)
  return toDay(new Date(date.getFullYear(), date.getMonth() + count, 1, 12))
}
export function formatDay(
  day: string,
  options: Intl.DateTimeFormatOptions
): string {
  return toDate(day).toLocaleDateString(currentLocale(), options)
}
