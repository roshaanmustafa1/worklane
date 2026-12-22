import type {
  ActivityRecord,
  CommentRecord,
  MessageRecord,
  ProjectRecord,
  SubtaskRecord,
  TaskRecord,
} from "@worklane/api-contracts"
import { MESSAGE_LIMIT, type WorkRepository } from "./repository.js"

/** For development and tests only: data is lost when the process stops. */
export class MemoryWorkRepository implements WorkRepository {
  private projects: ProjectRecord[] = []
  private tasks: TaskRecord[] = []
  private comments: CommentRecord[] = []
  private subtasks: SubtaskRecord[] = []
  private activity: ActivityRecord[] = []
  private reads = new Map<string, Set<string>>()
  private messages: MessageRecord[] = []

  async listProjects(workspaceId: string) {
    return structuredClone(
      this.projects.filter((p) => p.workspaceId === workspaceId)
    )
  }
  async saveProject(project: ProjectRecord) {
    const index = this.projects.findIndex((p) => p.id === project.id)
    if (index < 0) this.projects.push(structuredClone(project))
    else this.projects[index] = structuredClone(project)
  }
  async deleteProject(workspaceId: string, id: string) {
    this.messages = this.messages.filter((m) => m.projectId !== id)
    this.projects = this.projects.filter(
      (p) => p.workspaceId !== workspaceId || p.id !== id
    )
  }
  async listTasks(workspaceId: string) {
    return structuredClone(
      this.tasks.filter((t) => t.workspaceId === workspaceId)
    )
  }
  async saveTasks(tasks: TaskRecord[]) {
    for (const task of structuredClone(tasks)) {
      const index = this.tasks.findIndex((t) => t.id === task.id)
      if (index < 0) this.tasks.push(task)
      else this.tasks[index] = task
    }
  }
  async placeTask(task: TaskRecord, beforeId?: string) {
    this.tasks = this.tasks.filter((t) => t.id !== task.id)
    const index = this.tasks.findIndex(
      (t) => t.id === beforeId && t.workspaceId === task.workspaceId
    )
    this.tasks.splice(
      index < 0 ? this.tasks.length : index,
      0,
      structuredClone(task)
    )
  }
  async listComments(workspaceId: string, taskId?: string) {
    return structuredClone(
      this.comments.filter(
        (c) => c.workspaceId === workspaceId && (!taskId || c.taskId === taskId)
      )
    )
  }
  async addComment(comment: CommentRecord) {
    this.comments.push(structuredClone(comment))
  }
  async listSubtasks(workspaceId: string, taskId?: string) {
    return structuredClone(
      this.subtasks.filter(
        (s) => s.workspaceId === workspaceId && (!taskId || s.taskId === taskId)
      )
    )
  }
  async saveSubtask(subtask: SubtaskRecord) {
    const index = this.subtasks.findIndex((s) => s.id === subtask.id)
    if (index < 0) this.subtasks.push(structuredClone(subtask))
    else this.subtasks[index] = structuredClone(subtask)
  }
  async deleteSubtask(workspaceId: string, id: string) {
    this.subtasks = this.subtasks.filter(
      (s) => s.workspaceId !== workspaceId || s.id !== id
    )
  }
  async listActivity(workspaceId: string) {
    return structuredClone(
      this.activity.filter((a) => a.workspaceId === workspaceId)
    )
  }
  async addActivity(entries: ActivityRecord[]) {
    this.activity.unshift(...structuredClone(entries))
  }
  async readActivityIds(workspaceId: string, userId: string) {
    return new Set(this.reads.get(workspaceId + ":" + userId))
  }
  async setActivityRead(
    workspaceId: string,
    userId: string,
    ids: string[],
    read: boolean
  ) {
    const key = workspaceId + ":" + userId
    const set = this.reads.get(key) ?? new Set<string>()
    for (const id of ids) {
      if (read) set.add(id)
      else set.delete(id)
    }
    this.reads.set(key, set)
  }
  async listMessages(
    workspaceId: string,
    userId: string,
    partnerId?: string,
    projectId?: string
  ) {
    const between = (m: MessageRecord) =>
      partnerId
        ? (m.senderId === userId && m.recipientId === partnerId) ||
          (m.senderId === partnerId && m.recipientId === userId)
        : m.recipientId === null && m.projectId === (projectId ?? null)
    return structuredClone(
      this.messages
        .filter((m) => m.workspaceId === workspaceId && between(m))
        .slice(-MESSAGE_LIMIT)
    )
  }
  async listRecentMessages(workspaceId: string, userId: string) {
    const latest = new Map<string, MessageRecord>()
    for (const m of this.messages) {
      const mine = m.senderId === userId || m.recipientId === userId
      if (m.workspaceId !== workspaceId || (m.recipientId && !mine)) continue
      const partner =
        m.recipientId && (m.senderId === userId ? m.recipientId : m.senderId)
      latest.set(m.projectId + ":" + partner, m)
    }
    return structuredClone([...latest.values()])
  }
  async addMessage(message: MessageRecord) {
    this.messages.push(structuredClone(message))
  }

  async purge(workspaceId: string) {
    this.messages = this.messages.filter((m) => m.workspaceId !== workspaceId)
    this.comments = this.comments.filter((c) => c.workspaceId !== workspaceId)
    this.subtasks = this.subtasks.filter((s) => s.workspaceId !== workspaceId)
    this.activity = this.activity.filter((a) => a.workspaceId !== workspaceId)
    for (const key of this.reads.keys())
      if (key.startsWith(workspaceId + ":")) this.reads.delete(key)
    this.projects = this.projects.filter((p) => p.workspaceId !== workspaceId)
    this.tasks = this.tasks.filter((t) => t.workspaceId !== workspaceId)
  }
}
