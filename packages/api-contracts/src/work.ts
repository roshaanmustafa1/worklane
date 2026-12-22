import { z } from "zod"
import { calendarDaySchema, nonEmptyStringSchema } from "@worklane/validation"

/** Request and response shapes of /api/v1. */
export const taskStages = ["To do", "In progress", "In review", "Done"] as const
export const taskPriorities = ["High", "Medium", "Low"] as const
export const projectAccents = ["success", "info", "warning"] as const
export const workspaceRoles = ["owner", "admin", "member", "viewer"] as const
export type WorkspaceRole = (typeof workspaceRoles)[number]

const id = nonEmptyStringSchema.max(100)
const stage = z.enum(taskStages)
const priority = z.enum(taskPriorities)
const labels = z
  .array(nonEmptyStringSchema.max(60))
  .max(20)
  .refine((list) => list.join(", ").length <= 180, "Labels are too long")

export const projectInputSchema = z.strictObject({
  name: nonEmptyStringSchema.max(60),
  description: z.string().trim().max(500).default(""),
  accent: z.enum(projectAccents).default("info"),
})
export const projectPatchSchema = z.strictObject({
  name: nonEmptyStringSchema.max(60).optional(),
  description: z.string().trim().max(500).optional(),
  accent: z.enum(projectAccents).optional(),
  archived: z.boolean().optional(),
})
export const taskInputSchema = z.strictObject({
  title: nonEmptyStringSchema.max(120),
  projectId: id,
  assigneeId: id,
  due: calendarDaySchema,
  start: calendarDaySchema.optional(),
  stage: stage.default("To do"),
  priority: priority.default("Medium"),
  labels: labels.default([]),
  description: z.string().trim().max(10000).default(""),
})
export const taskPatchSchema = z.strictObject({
  /** The version the client last read; a stale one is rejected. */
  version: z.int().positive(),
  title: nonEmptyStringSchema.max(120).optional(),
  projectId: id.optional(),
  assigneeId: id.optional(),
  due: calendarDaySchema.optional(),
  start: calendarDaySchema.optional(),
  stage: stage.optional(),
  priority: priority.optional(),
  labels: labels.optional(),
  description: z.string().trim().max(10000).optional(),
})
export const taskMoveSchema = z.strictObject({
  stage,
  /** Place before this task; omit to move to the end of the column. */
  beforeId: id.optional(),
})
export const taskBulkSchema = z.strictObject({
  ids: z.array(id).min(1).max(100),
  stage: stage.optional(),
  assigneeId: id.optional(),
  priority: priority.optional(),
})
export const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
})
export const taskQuerySchema = pageQuerySchema.extend({
  projectId: id.optional(),
  assigneeId: id.optional(),
  stage: stage.optional(),
  priority: priority.optional(),
  query: z.string().trim().max(120).optional(),
})

export type ProjectInput = z.infer<typeof projectInputSchema>
export type ProjectPatch = z.infer<typeof projectPatchSchema>
export type TaskInput = z.infer<typeof taskInputSchema>
export type TaskPatch = z.infer<typeof taskPatchSchema>
export type TaskMove = z.infer<typeof taskMoveSchema>
export type TaskBulk = z.infer<typeof taskBulkSchema>
export type TaskQuery = z.infer<typeof taskQuerySchema>

export type ProjectRecord = {
  id: string
  workspaceId: string
  name: string
  description: string
  accent: (typeof projectAccents)[number]
  archived: boolean
}
export type TaskRecord = {
  id: string
  workspaceId: string
  projectId: string
  assigneeId: string
  title: string
  description: string
  start: string
  due: string
  stage: (typeof taskStages)[number]
  priority: (typeof taskPriorities)[number]
  labels: string[]
  version: number
}
export type Page<T> = {
  items: T[]
  page: number
  pageSize: number
  total: number
}

export const commentInputSchema = z.strictObject({
  text: nonEmptyStringSchema.max(4000),
})
export const subtaskInputSchema = z.strictObject({
  title: nonEmptyStringSchema.max(120),
})
export const subtaskPatchSchema = z.strictObject({
  title: nonEmptyStringSchema.max(120).optional(),
  done: z.boolean().optional(),
})
export const readSchema = z.strictObject({ read: z.boolean() })
export const activityActions = [
  "created",
  "updated",
  "completed",
  "reopened",
  "commented",
] as const

export type CommentInput = z.infer<typeof commentInputSchema>
export type SubtaskInput = z.infer<typeof subtaskInputSchema>
export type SubtaskPatch = z.infer<typeof subtaskPatchSchema>
export type CommentRecord = {
  id: string
  workspaceId: string
  taskId: string
  authorId: string
  text: string
  createdAt: string
}
export type SubtaskRecord = {
  id: string
  workspaceId: string
  taskId: string
  title: string
  done: boolean
}
export type ActivityRecord = {
  id: string
  workspaceId: string
  taskId: string
  actorId: string
  action: (typeof activityActions)[number]
  createdAt: string
}
/** Activity by someone else, with the caller's own read state. */
export type NotificationRecord = ActivityRecord & { read: boolean }

/** Neither: the whole team. `to`: a private message. `projectId`: its channel. */
export const messageInputSchema = z
  .strictObject({
    to: id.optional(),
    projectId: id.optional(),
    text: nonEmptyStringSchema.max(4000),
  })
  .refine((m) => !(m.to && m.projectId), "Choose a person or a project.")
export const messageQuerySchema = z
  .strictObject({ with: id.optional(), project: id.optional() })
  .refine((q) => !(q.with && q.project), "Choose a person or a project.")
export type MessageInput = z.infer<typeof messageInputSchema>
export type MessageQuery = z.infer<typeof messageQuerySchema>
export type MessageRecord = {
  id: string
  workspaceId: string
  senderId: string
  recipientId: string | null
  projectId: string | null
  text: string
  createdAt: string
}
