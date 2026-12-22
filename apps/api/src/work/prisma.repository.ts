import { ConflictException } from "@nestjs/common"
import type {
  ActivityRecord,
  CommentRecord,
  MessageRecord,
  ProjectRecord,
  SubtaskRecord,
  TaskRecord,
} from "@worklane/api-contracts"
import {
  fromDay,
  inWorkspace,
  toDay,
  type Database,
  type Transaction,
} from "../database/client.js"
import type { Task as TaskRow } from "../generated/prisma/client.js"
import { MESSAGE_LIMIT, type WorkRepository } from "./repository.js"

function toTask(row: TaskRow): TaskRecord {
  return {
    id: row.id,
    workspaceId: row.tenantId,
    projectId: row.projectId,
    assigneeId: row.assigneeId,
    title: row.title,
    description: row.description,
    start: toDay(row.startDay),
    due: toDay(row.dueDay),
    stage: row.stage as TaskRecord["stage"],
    priority: row.priority as TaskRecord["priority"],
    labels: row.labels,
    version: row.version,
  }
}
function fromTask({ workspaceId, start, due, ...task }: TaskRecord) {
  return {
    ...task,
    tenantId: workspaceId,
    startDay: fromDay(start),
    dueDay: fromDay(due),
  }
}
/** Writes an existing task only if nobody changed it since it was read. */
async function updateTask(tx: Transaction, task: TaskRecord) {
  const { id, tenantId, ...data } = fromTask(task)
  const { count } = await tx.task.updateMany({
    where: { id, tenantId, version: task.version - 1 },
    data,
  })
  if (!count)
    throw new ConflictException(
      "This task changed since you opened it. Reload and try again."
    )
}
/** Serialises changes to one workspace's board order. */
async function lockBoard(tx: Transaction, workspaceId: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${workspaceId}))`
}

export class PrismaWorkRepository implements WorkRepository {
  constructor(private readonly database: Database) {}

  private in<T>(workspaceId: string, run: (tx: Transaction) => Promise<T>) {
    return inWorkspace(this.database, workspaceId, run)
  }

  async listProjects(workspaceId: string): Promise<ProjectRecord[]> {
    const rows = await this.in(workspaceId, (tx) =>
      tx.project.findMany({
        where: { tenantId: workspaceId },
        orderBy: { seq: "asc" },
      })
    )
    return rows.map((row) => ({
      id: row.id,
      workspaceId: row.tenantId,
      name: row.name,
      description: row.description,
      accent: row.accent as ProjectRecord["accent"],
      archived: row.archived,
    }))
  }
  async saveProject({ id, workspaceId, ...data }: ProjectRecord) {
    await this.in(workspaceId, (tx) =>
      tx.project.upsert({
        where: { id, tenantId: workspaceId },
        create: { id, tenantId: workspaceId, ...data },
        update: data,
      })
    )
  }
  async deleteProject(workspaceId: string, id: string) {
    await this.in(workspaceId, (tx) =>
      tx.project.deleteMany({ where: { id, tenantId: workspaceId } })
    )
  }

  async listTasks(workspaceId: string) {
    const rows = await this.in(workspaceId, (tx) =>
      tx.task.findMany({
        where: { tenantId: workspaceId },
        orderBy: { position: "asc" },
      })
    )
    return rows.map(toTask)
  }
  async saveTasks(tasks: TaskRecord[]) {
    const workspaceId = tasks[0]?.workspaceId
    if (!workspaceId) return
    await this.in(workspaceId, async (tx) => {
      for (const task of tasks) {
        if (task.version > 1) {
          await updateTask(tx, task)
          continue
        }
        await lockBoard(tx, workspaceId)
        const last = await tx.task.aggregate({
          where: { tenantId: workspaceId },
          _max: { position: true },
        })
        await tx.task.create({
          data: { ...fromTask(task), position: (last._max.position ?? 0) + 1 },
        })
      }
    })
  }
  async placeTask(task: TaskRecord, beforeId?: string) {
    await this.in(task.workspaceId, async (tx) => {
      await lockBoard(tx, task.workspaceId)
      await updateTask(tx, task)
      const rows = await tx.task.findMany({
        where: { tenantId: task.workspaceId, id: { not: task.id } },
        orderBy: { position: "asc" },
        select: { id: true },
      })
      const ids = rows.map((row) => row.id)
      const index = beforeId ? ids.indexOf(beforeId) : -1
      ids.splice(index < 0 ? ids.length : index, 0, task.id)
      await tx.$executeRaw`
        UPDATE tasks SET position = ordered.position
        FROM unnest(${ids}::uuid[]) WITH ORDINALITY AS ordered(id, position)
        WHERE tasks.id = ordered.id`
    })
  }

  async listComments(
    workspaceId: string,
    taskId?: string
  ): Promise<CommentRecord[]> {
    const rows = await this.in(workspaceId, (tx) =>
      tx.comment.findMany({
        where: { tenantId: workspaceId, ...(taskId ? { taskId } : {}) },
        orderBy: { seq: "asc" },
      })
    )
    return rows.map((row) => ({
      id: row.id,
      workspaceId: row.tenantId,
      taskId: row.taskId,
      authorId: row.authorId,
      text: row.body,
      createdAt: row.createdAt.toISOString(),
    }))
  }
  async addComment({ workspaceId, text, ...comment }: CommentRecord) {
    await this.in(workspaceId, (tx) =>
      tx.comment.create({
        data: { ...comment, tenantId: workspaceId, body: text },
      })
    )
  }
  async listSubtasks(
    workspaceId: string,
    taskId?: string
  ): Promise<SubtaskRecord[]> {
    const rows = await this.in(workspaceId, (tx) =>
      tx.subtask.findMany({
        where: { tenantId: workspaceId, ...(taskId ? { taskId } : {}) },
        orderBy: { seq: "asc" },
      })
    )
    return rows.map((row) => ({
      id: row.id,
      workspaceId: row.tenantId,
      taskId: row.taskId,
      title: row.title,
      done: row.done,
    }))
  }
  async saveSubtask({ id, workspaceId, ...data }: SubtaskRecord) {
    await this.in(workspaceId, (tx) =>
      tx.subtask.upsert({
        where: { id, tenantId: workspaceId },
        create: { id, tenantId: workspaceId, ...data },
        update: data,
      })
    )
  }
  async deleteSubtask(workspaceId: string, id: string) {
    await this.in(workspaceId, (tx) =>
      tx.subtask.deleteMany({ where: { id, tenantId: workspaceId } })
    )
  }

  async listActivity(workspaceId: string): Promise<ActivityRecord[]> {
    const rows = await this.in(workspaceId, (tx) =>
      tx.activity.findMany({
        where: { tenantId: workspaceId },
        orderBy: { seq: "desc" },
      })
    )
    return rows.map((row) => ({
      id: row.id,
      workspaceId: row.tenantId,
      taskId: row.taskId,
      actorId: row.actorId,
      action: row.action as ActivityRecord["action"],
      createdAt: row.createdAt.toISOString(),
    }))
  }
  async addActivity(entries: ActivityRecord[]) {
    const workspaceId = entries[0]?.workspaceId
    if (!workspaceId) return
    await this.in(workspaceId, (tx) =>
      tx.activity.createMany({
        data: entries.map(({ workspaceId: tenantId, ...entry }) => ({
          ...entry,
          tenantId,
        })),
      })
    )
  }
  async readActivityIds(workspaceId: string, userId: string) {
    const rows = await this.in(workspaceId, (tx) =>
      tx.activityRead.findMany({
        where: { tenantId: workspaceId, userId },
        select: { activityId: true },
      })
    )
    return new Set(rows.map((row) => row.activityId))
  }
  async setActivityRead(
    workspaceId: string,
    userId: string,
    ids: string[],
    read: boolean
  ) {
    await this.in(workspaceId, async (tx) => {
      if (read)
        await tx.activityRead.createMany({
          data: ids.map((activityId) => ({
            tenantId: workspaceId,
            userId,
            activityId,
          })),
          skipDuplicates: true,
        })
      else
        await tx.activityRead.deleteMany({
          where: { tenantId: workspaceId, userId, activityId: { in: ids } },
        })
    })
  }

  async listMessages(
    workspaceId: string,
    userId: string,
    partnerId?: string,
    projectId?: string
  ): Promise<MessageRecord[]> {
    const rows = await this.in(workspaceId, (tx) =>
      tx.message.findMany({
        where: {
          tenantId: workspaceId,
          ...(partnerId
            ? {
                OR: [
                  { senderId: userId, recipientId: partnerId },
                  { senderId: partnerId, recipientId: userId },
                ],
              }
            : { recipientId: null, projectId: projectId ?? null }),
        },
        orderBy: { seq: "desc" },
        take: MESSAGE_LIMIT,
      })
    )
    return rows.reverse().map((row) => ({
      id: row.id,
      workspaceId: row.tenantId,
      senderId: row.senderId,
      recipientId: row.recipientId,
      projectId: row.projectId,
      text: row.body,
      createdAt: row.createdAt.toISOString(),
    }))
  }
  async listRecentMessages(
    workspaceId: string,
    userId: string
  ): Promise<MessageRecord[]> {
    // Row-level security already binds the workspace; the filter is explicit.
    const rows = await this.in(
      workspaceId,
      (tx) => tx.$queryRaw<Omit<MessageRecord, "workspaceId">[]>`
        SELECT DISTINCT ON (project_id, partner)
          id, sender_id AS "senderId", recipient_id AS "recipientId",
          project_id AS "projectId", body AS text, created_at AS "createdAt"
        FROM (
          SELECT *, CASE
            WHEN recipient_id IS NULL THEN NULL
            WHEN sender_id = ${userId}::uuid THEN recipient_id
            ELSE sender_id
          END AS partner
          FROM messages
          WHERE tenant_id = ${workspaceId}::uuid AND (
            recipient_id IS NULL
            OR sender_id = ${userId}::uuid
            OR recipient_id = ${userId}::uuid
          )
        ) visible
        ORDER BY project_id, partner, seq DESC`
    )
    return rows.map((row) => ({
      ...row,
      workspaceId,
      createdAt: new Date(row.createdAt).toISOString(),
    }))
  }
  async addMessage({ workspaceId, text, ...message }: MessageRecord) {
    await this.in(workspaceId, (tx) =>
      tx.message.create({
        data: { ...message, tenantId: workspaceId, body: text },
      })
    )
  }

  async purge(workspaceId: string) {
    // Deleting the workspace already cascades; this covers a direct call.
    await this.in(workspaceId, async (tx) => {
      const where = { tenantId: workspaceId }
      await tx.message.deleteMany({ where })
      await tx.issue.deleteMany({ where })
      await tx.testCase.deleteMany({ where })
      await tx.document.deleteMany({ where })
      await tx.task.deleteMany({ where })
      await tx.project.deleteMany({ where })
    })
  }
}
