import type {
  ActivityRecord,
  CommentRecord,
  MessageRecord,
  ProjectRecord,
  SubtaskRecord,
  TaskAttachmentRecord,
  TaskRecord,
} from "@trueteams/api-contracts"

/**
 * Storage for projects and tasks. Every method is scoped by workspace, so one
 * tenant can never address another's rows. Category 11 adds the database.
 */
export interface WorkRepository {
  listProjects(workspaceId: string): Promise<ProjectRecord[]>
  saveProject(project: ProjectRecord): Promise<void>
  /** Saves the project and moves its cards from one column to another. */
  changeList(project: ProjectRecord, from: string, to: string): Promise<void>
  deleteProject(workspaceId: string, id: string): Promise<void>
  /** In board order. */
  listTasks(workspaceId: string): Promise<TaskRecord[]>
  /** Writes all the tasks or none. New tasks go to the top. */
  saveTasks(tasks: TaskRecord[]): Promise<void>
  /** Places an existing task before another, or at the end. */
  placeTask(task: TaskRecord, beforeId?: string): Promise<void>
  /**
   * Removes the task with everything kept on it, logged time and timers
   * included. Issues stay, without their link to it.
   */
  deleteTask(workspaceId: string, id: string): Promise<void>
  /** For one task, or for the whole workspace. */
  listComments(workspaceId: string, taskId?: string): Promise<CommentRecord[]>
  addComment(comment: CommentRecord): Promise<void>
  listSubtasks(workspaceId: string, taskId?: string): Promise<SubtaskRecord[]>
  saveSubtask(subtask: SubtaskRecord): Promise<void>
  deleteSubtask(workspaceId: string, id: string): Promise<void>
  listAttachments(
    workspaceId: string,
    taskId?: string
  ): Promise<TaskAttachmentRecord[]>
  addAttachment(record: TaskAttachmentRecord, data: Buffer): Promise<void>
  readAttachment(
    workspaceId: string,
    id: string
  ): Promise<Uint8Array | undefined>
  deleteAttachment(workspaceId: string, id: string): Promise<void>
  /** Newest first. */
  listActivity(workspaceId: string): Promise<ActivityRecord[]>
  addActivity(entries: ActivityRecord[]): Promise<void>
  /** Read state belongs to one user. */
  readActivityIds(workspaceId: string, userId: string): Promise<Set<string>>
  setActivityRead(
    workspaceId: string,
    userId: string,
    ids: string[],
    read: boolean
  ): Promise<void>
  /**
   * Oldest first, the latest MESSAGE_LIMIT. With partner: only what the two of
   * them sent each other. With project: its channel. Neither: the team channel.
   */
  listMessages(
    workspaceId: string,
    userId: string,
    partnerId?: string,
    projectId?: string
  ): Promise<MessageRecord[]>
  /** The newest message of every conversation the user can see. */
  listRecentMessages(
    workspaceId: string,
    userId: string
  ): Promise<MessageRecord[]>
  addMessage(message: MessageRecord, data?: Buffer): Promise<void>
  /** Fields left out keep their value. */
  saveChatState(
    workspaceId: string,
    userId: string,
    chat: string,
    state: { seenAt?: string; typingAt?: string | null }
  ): Promise<void>
  /** One conversation's rows, optionally one person's. */
  listChatStates(
    workspaceId: string,
    chat: string,
    userId?: string
  ): Promise<ChatState[]>
  /** Only from the team, a project, or a chat the user is one of. */
  getAttachment(
    workspaceId: string,
    userId: string,
    messageId: string
  ): Promise<{ name: string; type: string; data: Uint8Array } | undefined>
  purge(workspaceId: string): Promise<void>
}
export const MESSAGE_LIMIT = 200
export type ChatState = {
  userId: string
  seenAt: string | null
  typingAt: string | null
}
export const WORK_REPOSITORY = Symbol("WorkRepository")
