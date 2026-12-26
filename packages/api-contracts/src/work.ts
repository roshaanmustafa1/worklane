import { z } from "zod"
import { calendarDaySchema, nonEmptyStringSchema } from "@trueteams/validation"

/** Request and response shapes of /api/v1. */
export const taskStages = ["To do", "In progress", "In review", "Done"] as const
export const taskPriorities = ["High", "Medium", "Low"] as const
export const projectAccents = ["success", "info", "warning"] as const
export const workspaceRoles = ["owner", "admin", "member", "viewer"] as const
export type WorkspaceRole = (typeof workspaceRoles)[number]

const id = nonEmptyStringSchema.max(100)
/** A default column or one of the project's own lists; the server checks which. */
const stage = nonEmptyStringSchema.max(40)
export const projectListSchema = z.strictObject({ name: stage })
const priority = z.enum(taskPriorities)
const labels = z
  .array(nonEmptyStringSchema.max(60))
  .max(20)
  .refine((list) => list.join(", ").length <= 180, "Labels are too long")

export const projectInputSchema = z.strictObject({
  name: nonEmptyStringSchema.max(60),
  description: z.string().trim().max(500).default(""),
  accent: z.enum(projectAccents).default("info"),
  memberIds: z.array(id).max(200).default([]),
})
export const projectPatchSchema = z.strictObject({
  name: nonEmptyStringSchema.max(60).optional(),
  description: z.string().trim().max(500).optional(),
  accent: z.enum(projectAccents).optional(),
  archived: z.boolean().optional(),
  memberIds: z.array(id).max(200).optional(),
})
export const taskInputSchema = z.strictObject({
  title: nonEmptyStringSchema.max(120),
  projectId: id,
  assigneeId: id,
  coAssigneeIds: z.array(id).max(50).default([]),
  due: calendarDaySchema,
  /** The person picked no due date; the app filled one in. */
  dueDefaulted: z.boolean().optional(),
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
  coAssigneeIds: z.array(id).max(50).optional(),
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

export const projectListRenameSchema = projectListSchema.extend({
  newName: projectListSchema.shape.name,
})

export type ProjectListInput = z.infer<typeof projectListSchema>
export type ProjectListRename = z.infer<typeof projectListRenameSchema>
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
  memberIds: string[]
  /** Its own board columns, after the default ones. */
  lists: string[]
  /** Who made each of those lists: its name to a member id. */
  listOwners: Record<string, string>
}
export type TaskRecord = {
  id: string
  workspaceId: string
  projectId: string
  assigneeId: string
  coAssigneeIds: string[]
  title: string
  description: string
  start: string
  due: string
  stage: string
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
  /** Kept when a change moved a task between lists or changed its due date. */
  fromStage?: string
  toStage?: string
  fromDue?: string
  toDue?: string
}
/** Activity by someone else, with the caller's own read state. */
export type NotificationRecord = ActivityRecord & { read: boolean }

export const ATTACHMENT_BYTES = 2 * 1024 * 1024
export const attachmentSchema = z.strictObject({
  name: nonEmptyStringSchema.max(200),
  /** The file, base64. The server decides its type. */
  data: z
    .base64()
    .min(4)
    .max(Math.ceil(ATTACHMENT_BYTES / 3) * 4),
})

/** Neither: the whole team. `to`: a private message. `projectId`: its channel. */
export const messageInputSchema = z
  .strictObject({
    to: id.optional(),
    projectId: id.optional(),
    text: z.string().trim().max(4000).default(""),
    attachment: attachmentSchema.optional(),
  })
  .refine((m) => !(m.to && m.projectId), "Choose a person or a project.")
  .refine((m) => m.text || m.attachment, "Write a message or attach a file.")
export const messageQuerySchema = z
  .strictObject({ with: id.optional(), project: id.optional() })
  .refine((q) => !(q.with && q.project), "Choose a person or a project.")
/** A heartbeat; with a chat open, also how far it is read and typing. */
export const chatStatusSchema = z.strictObject({
  chat: z
    .strictObject({ to: id.optional(), projectId: id.optional() })
    .refine((c) => !(c.to && c.projectId), "Choose a person or a project.")
    .optional(),
  typing: z.boolean().default(false),
  /** The time of the newest message on screen. */
  readAt: z.iso.datetime().optional(),
})
export type ChatStatusInput = z.infer<typeof chatStatusSchema>
export type ChatStatus = {
  /** Members who have ever been active, by id. */
  presence: Record<string, { online: boolean; lastActiveAt: string }>
  /** Who else is typing in the open chat. */
  typing: string[]
  /** How far the other person has read a private chat. */
  readAt: string | null
}
export type AttachmentInput = z.infer<typeof attachmentSchema>
/** A file kept with a task; its bytes are fetched separately. */
export type TaskAttachmentRecord = {
  id: string
  workspaceId: string
  taskId: string
  name: string
  type: string
  size: number
  createdAt: string
}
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
  /** Its bytes are fetched separately. */
  attachment: { name: string; type: string; size: number } | null
}
