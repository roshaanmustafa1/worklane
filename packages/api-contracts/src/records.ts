import { z } from "zod"
import { calendarDaySchema, nonEmptyStringSchema } from "@trueteams/validation"
import { pageQuerySchema, taskPriorities, taskStages } from "./work.js"

/** Documents, time, issues, test cases and reports under /api/v1. */
export const issueSeverities = ["Critical", "High", "Medium", "Low"] as const
export const issueStatuses = [
  "Open",
  "In progress",
  "Resolved",
  "Closed",
] as const
export const testResults = ["Not run", "Passed", "Failed"] as const

const id = nonEmptyStringSchema.max(100)
/** Null means "not linked". */
const link = id.nullable()
const title = nonEmptyStringSchema.max(120)
const longText = z.string().trim().max(5000)
const minutes = z.int().min(1).max(1440)
const note = z.string().trim().max(200)

export const documentInputSchema = z.strictObject({
  title,
  body: z.string().max(20000).default(""),
  projectId: link.default(null),
})
export const documentPatchSchema = z.strictObject({
  version: z.int().positive(),
  title: title.optional(),
  body: z.string().max(20000).optional(),
  projectId: link.optional(),
})
export const documentQuerySchema = pageQuerySchema.extend({
  projectId: id.optional(),
  query: z.string().trim().max(120).optional(),
})
export const timeInputSchema = z.strictObject({
  taskId: id,
  day: calendarDaySchema,
  minutes,
  note: note.default(""),
})
export const timePatchSchema = z.strictObject({
  taskId: id.optional(),
  day: calendarDaySchema.optional(),
  minutes: minutes.optional(),
  note: note.optional(),
})
export const timeQuerySchema = pageQuerySchema.extend({
  taskId: id.optional(),
  userId: id.optional(),
  from: calendarDaySchema.optional(),
  to: calendarDaySchema.optional(),
})
export const timerStartSchema = z.strictObject({ taskId: id })
/** The caller's local day, since the server may be in another timezone. */
export const timerStopSchema = z.strictObject({
  day: calendarDaySchema.optional(),
})
export const issueInputSchema = z.strictObject({
  title,
  description: longText.default(""),
  severity: z.enum(issueSeverities).default("Medium"),
  status: z.enum(issueStatuses).default("Open"),
  assigneeId: id,
  projectId: link.default(null),
  taskId: link.default(null),
})
export const issuePatchSchema = z.strictObject({
  version: z.int().positive(),
  title: title.optional(),
  description: longText.optional(),
  severity: z.enum(issueSeverities).optional(),
  status: z.enum(issueStatuses).optional(),
  assigneeId: id.optional(),
  projectId: link.optional(),
  taskId: link.optional(),
})
export const issueQuerySchema = pageQuerySchema.extend({
  projectId: id.optional(),
  severity: z.enum(issueSeverities).optional(),
  status: z.enum(issueStatuses).optional(),
})
export const testInputSchema = z.strictObject({
  title,
  steps: longText.default(""),
  projectId: link.default(null),
})
export const testPatchSchema = z.strictObject({
  title: title.optional(),
  steps: longText.optional(),
  projectId: link.optional(),
  result: z.enum(testResults).optional(),
})
export const reportQuerySchema = z.object({
  projectId: id.optional(),
  assigneeId: id.optional(),
  /** Used for "overdue"; defaults to the server's UTC day. */
  today: calendarDaySchema.optional(),
})

export type DocumentInput = z.infer<typeof documentInputSchema>
export type DocumentPatch = z.infer<typeof documentPatchSchema>
export type DocumentQuery = z.infer<typeof documentQuerySchema>
export type TimeInput = z.infer<typeof timeInputSchema>
export type TimePatch = z.infer<typeof timePatchSchema>
export type TimeQuery = z.infer<typeof timeQuerySchema>
export type TimerStart = z.infer<typeof timerStartSchema>
export type TimerStop = z.infer<typeof timerStopSchema>
export type IssueInput = z.infer<typeof issueInputSchema>
export type IssuePatch = z.infer<typeof issuePatchSchema>
export type IssueQuery = z.infer<typeof issueQuerySchema>
export type TestInput = z.infer<typeof testInputSchema>
export type TestPatch = z.infer<typeof testPatchSchema>
export type ReportQuery = z.infer<typeof reportQuerySchema>

type Owned = { id: string; workspaceId: string }
export type DocumentRecord = Owned & {
  title: string
  body: string
  projectId: string | null
  updatedAt: string
  version: number
}
export type TimeRecord = Owned & {
  userId: string
  taskId: string
  day: string
  minutes: number
  note: string
}
export type IssueRecord = Owned & {
  title: string
  description: string
  severity: (typeof issueSeverities)[number]
  status: (typeof issueStatuses)[number]
  assigneeId: string
  projectId: string | null
  taskId: string | null
  createdAt: string
  version: number
}
export type TestRecord = Owned & {
  title: string
  steps: string
  projectId: string | null
  result: (typeof testResults)[number]
}
export type TimerRecord = {
  userId: string
  workspaceId: string
  taskId: string
  startedAt: string
}
export type ReportSummary = {
  total: number
  completed: number
  overdue: number
  minutes: number
  byStage: Record<(typeof taskStages)[number], number>
  openByPriority: Record<(typeof taskPriorities)[number], number>
  projects: {
    projectId: string
    total: number
    completed: number
    minutes: number
  }[]
  workload: { userId: string; open: number }[]
}
