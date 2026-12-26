import { currentLocale } from "@/lib/i18n"
// Dates typed into the new card editor. Days are "YYYY-MM-DD" strings, worked
// out in UTC so that a time zone can never move them.

const months = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ")
const weekdays =
  "sunday monday tuesday wednesday thursday friday saturday".split(" ")

const iso = (date: Date) => date.toISOString().slice(0, 10)
const read = (day: string) => new Date(day + "T00:00:00Z")

export function addDays(day: string, count: number) {
  const date = read(day)
  date.setUTCDate(date.getUTCDate() + count)
  return iso(date)
}

/** "Fri, Jan 1", with the year when it is not this one. */
export function dayLabel(day: string) {
  return read(day).toLocaleDateString(currentLocale(), {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(read(day).getUTCFullYear() !== new Date().getFullYear() && {
      year: "numeric",
    }),
    timeZone: "UTC",
  })
}

/** The next such weekday after today. */
function nextWeekday(today: string, weekday: number) {
  return addDays(today, ((weekday - read(today).getUTCDay() + 6) % 7) + 1)
}

/** Nothing for a date the calendar lacks, such as 31 April. */
function exact(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month, day))
  return date.getUTCMonth() === month && date.getUTCDate() === day
    ? iso(date)
    : null
}

/**
 * Without a year, a date up to 30 days gone is meant as typed, to record
 * something already late; anything older means the next one.
 */
function nearest(today: string, month: number, day: number, year?: number) {
  if (year) return exact(year, month, day)
  const now = read(today).getUTCFullYear()
  const earliest = addDays(today, -30)
  // Last year too: in early January, "28 dec" was last week.
  for (const candidate of [now - 1, now, now + 1]) {
    const date = exact(candidate, month, day)
    if (date && date >= earliest) return date
  }
  return null
}

/** "today", "+3", "friday", "28", "28 dec", "dec 28", "28/12" or ISO. */
export function parseDay(text: string, today: string): string | null {
  const value = text.trim().toLowerCase().replace(/\s+/g, " ")
  if (value === "today" || value === "aaj") return today
  if (value === "tomorrow" || value === "kal") return addDays(today, 1)

  const later = /^\+ ?(\d{1,3})$|^(\d{1,3}) ?days?$/.exec(value)
  if (later) return addDays(today, Number(later[1] ?? later[2]))

  const weekday = weekdays.findIndex(
    (name) => value.length >= 3 && name.startsWith(value)
  )
  if (weekday >= 0) return nextWeekday(today, weekday)

  const full = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value)
  if (full) return exact(+full[1]!, +full[2]! - 1, +full[3]!)

  // Day first, then month.
  const numbers = /^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{4}))?$/.exec(value)
  if (numbers)
    return nearest(
      today,
      +numbers[2]! - 1,
      +numbers[1]!,
      Number(numbers[3]) || undefined
    )

  const named =
    /^(?:(\d{1,2}) ?([a-z]{3,})|([a-z]{3,}) ?(\d{1,2}))(?: (\d{4}))?$/.exec(
      value
    )
  if (named) {
    const month = months.indexOf((named[2] ?? named[3])!.slice(0, 3))
    if (month < 0) return null
    return nearest(
      today,
      month,
      Number(named[1] ?? named[4]),
      Number(named[5]) || undefined
    )
  }

  // A day of the month on its own: this month, or the next one.
  if (/^\d{1,2}$/.test(value)) {
    const now = read(today)
    for (const ahead of [0, 1, 2]) {
      const date = exact(
        now.getUTCFullYear() + Math.floor((now.getUTCMonth() + ahead) / 12),
        (now.getUTCMonth() + ahead) % 12,
        Number(value)
      )
      if (date && date >= today) return date
    }
  }
  return null
}

/** What the list offers for a date: shortcuts, plus whatever was typed. */
export function dayChoices(query: string, today: string) {
  const value = query.trim().toLowerCase()
  const presets = [
    ["Today", today],
    ["Tomorrow", addDays(today, 1)],
    ["Friday", nextWeekday(today, 5)],
    ["Next week", addDays(today, 7)],
  ] as const
  const matching = presets
    .filter(([label]) => label.toLowerCase().startsWith(value))
    .map(([label, day]) => ({ day, label }))
  if (matching.length) return matching
  const typed = parseDay(value, today)
  return typed ? [{ day: typed, label: dayLabel(typed) }] : []
}
