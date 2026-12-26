import type { TaskAttachmentRecord } from "@trueteams/api-contracts"
import type { ChatState } from "./repository.js"
import type {
  ActivityRecord,
  CommentRecord,
  MessageRecord,
  ProjectRecord,
  SubtaskRecord,
  TaskRecord,
} from "@trueteams/api-contracts"
import { MESSAGE_LIMIT, type WorkRepository } from "./repository.js"
import type { MemoryRecordsRepository } from "../records/memory.repository.js"

/** For development and tests only: data is lost when the process stops. */
export class MemoryWorkRepository implements WorkRepository {
  private projects: ProjectRecord[] = []
  private tasks: TaskRecord[] = []
  private comments: CommentRecord[] = []
  private subtasks: SubtaskRecord[] = []
  private attachments: (TaskAttachmentRecord & { data: Buffer })[] = []
  /** Records hang off tasks, as the database's foreign keys do. */
  constructor(private readonly records: MemoryRecordsRepository) {}
  async deleteTask(workspaceId: string, id: string) {
    const kept = (row: { workspaceId: string; taskId: string }) =>
      row.workspaceId !== workspaceId || row.taskId !== id
    this.tasks = this.tasks.filter(
      (t) => t.workspaceId !== workspaceId || t.id !== id
    )
    this.comments = this.comments.filter(kept)
    this.subtasks = this.subtasks.filter(kept)
    this.attachments = this.attachments.filter(kept)
    this.activity = this.activity.filter(kept)
    await this.records.forgetTask(workspaceId, id)
  }
  async listAttachments(workspaceId: string, taskId?: string) {
    return this.attachments
      .filter((a) => a.workspaceId === workspaceId)
      .filter((a) => !taskId || a.taskId === taskId)
      .map(({ data, ...record }) => ({ ...record, size: data.length }))
  }
  async addAttachment(record: TaskAttachmentRecord, data: Buffer) {
    this.attachments.push({ ...record, data })
  }
  async readAttachment(workspaceId: string, id: string) {
    return this.attachments.find(
      (a) => a.id === id && a.workspaceId === workspaceId
    )?.data
  }
  async deleteAttachment(workspaceId: string, id: string) {
    this.attachments = this.attachments.filter(
      (a) => a.id !== id || a.workspaceId !== workspaceId
    )
  }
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
  async changeList(project: ProjectRecord, from: string, to: string) {
    await this.saveProject(project)
    this.tasks = this.tasks.map((task) =>
      task.projectId === project.id && task.stage === from
        ? { ...task, stage: to, version: task.version + 1 }
        : task
    )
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
      if (index < 0) this.tasks.unshift(task)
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
  private states = new Map<string, ChatState & { key: string }>()
  async saveChatState(
    workspaceId: string,
    userId: string,
    chat: string,
    state: { seenAt?: string; typingAt?: string | null }
  ) {
    const key = workspaceId + "|" + chat
    const old = this.states.get(key + "|" + userId)
    this.states.set(key + "|" + userId, {
      seenAt: null,
      typingAt: null,
      ...old,
      ...state,
      key,
      userId,
    })
  }
  async listChatStates(workspaceId: string, chat: string, userId?: string) {
    return [...this.states.values()]
      .filter((s) => s.key === workspaceId + "|" + chat)
      .filter((s) => !userId || s.userId === userId)
      .map(({ userId, seenAt, typingAt }) => ({ userId, seenAt, typingAt }))
  }
  private files = new Map<string, Buffer>()
  async addMessage(message: MessageRecord, data?: Buffer) {
    this.messages.push(structuredClone(message))
    if (data) this.files.set(message.id, data)
  }
  async getAttachment(workspaceId: string, userId: string, messageId: string) {
    const m = this.messages.find(
      (m) =>
        m.id === messageId &&
        m.workspaceId === workspaceId &&
        (!m.recipientId || m.senderId === userId || m.recipientId === userId)
    )
    const data = this.files.get(messageId)
    return m?.attachment && data
      ? { name: m.attachment.name, type: m.attachment.type, data }
      : undefined
  }

  async purge(workspaceId: string) {
    this.messages = this.messages.filter((m) => m.workspaceId !== workspaceId)
    for (const key of this.states.keys())
      if (key.startsWith(workspaceId + "|")) this.states.delete(key)
    this.comments = this.comments.filter((c) => c.workspaceId !== workspaceId)
    this.subtasks = this.subtasks.filter((s) => s.workspaceId !== workspaceId)
    this.attachments = this.attachments.filter(
      (a) => a.workspaceId !== workspaceId
    )
    this.activity = this.activity.filter((a) => a.workspaceId !== workspaceId)
    for (const key of this.reads.keys())
      if (key.startsWith(workspaceId + ":")) this.reads.delete(key)
    this.projects = this.projects.filter((p) => p.workspaceId !== workspaceId)
    this.tasks = this.tasks.filter((t) => t.workspaceId !== workspaceId)
  }
}
