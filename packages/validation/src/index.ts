import { z } from "zod"

export const idSchema = z.uuid()
export const nonEmptyStringSchema = z.string().trim().min(1)
/** A real calendar day written as YYYY-MM-DD. */
export const calendarDaySchema = z.iso.date()

export type Id = z.infer<typeof idSchema>
