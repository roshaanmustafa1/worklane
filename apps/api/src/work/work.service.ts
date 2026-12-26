import { randomUUID } from "node:crypto"
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common"
import type {
  ActivityRecord,
  PerformanceQuery,
  CommentInput,
  CommentRecord,
  MessageInput,
  MessageRecord,
  NotificationRecord,
  SubtaskInput,
  SubtaskPatch,
  SubtaskRecord,
  TaskAttachmentRecord,
  AttachmentInput,
  Page,
  ProjectInput,
  ProjectPatch,
  ProjectRecord,
  TaskBulk,
  TaskInput,
  TaskMove,
  TaskPatch,
  TaskQuery,
  TaskRecord,
} from "@trueteams/api-contracts"
import { measurePerformance } from "@trueteams/api-contracts"
import {
  ATTACHMENT_BYTES,
  taskStages,
  type ChatStatus,
  type ChatStatusInput,
} from "@trueteams/api-contracts"
import { defined } from "../common/patch.js"
import {
  RECORDS_REPOSITORY,
  type RecordsRepository,
} from "../records/repository.js"
import { WORK_REPOSITORY, type WorkRepository } from "./repository.js"

const MAX_LISTS = 12

/** A card can only sit in a column its project has. */
function requireStage(project: ProjectRecord, stage: string) {
  if (![...taskStages, ...project.lists].includes(stage))
    throw new BadRequestException(
      "This project has no list named " + stage + "."
    )
}

type PageQuery = { page: number; pageSize: number }

/** The workspace and its member ids, resolved from the caller's membership. */
export type Scope = {
  workspaceId: string
  userId: string
  memberIds: ReadonlySet<string>
  /** Owner or admin. */
  manager: boolean
  owner: boolean
}

/** Clients report every 20 seconds; a background tab may manage one a minute. */
const ONLINE_MS = 90_000
const TYPING_MS = 8_000

/** Images are recognised by their first bytes; anything else is just a file. */
function fileType(data: Buffer) {
  const head = data.subarray(0, 12).toString("latin1")
  if (head.startsWith("\x89PNG")) return "image/png"
  if (head.startsWith("\xff\xd8\xff")) return "image/jpeg"
  if (head.startsWith("GIF8")) return "image/gif"
  if (head.startsWith("RIFF") && head.endsWith("WEBP")) return "image/webp"
  return "application/octet-stream"
}

function change(previous: TaskRecord, next: TaskRecord) {
  if (previous.stage === next.stage) return "updated"
  if (next.stage === "Done") return "completed"
  return previous.stage === "Done" ? "reopened" : "updated"
}

function history(previous: TaskRecord, next: TaskRecord) {
  return {
    ...(previous.stage !== next.stage && {
      fromStage: previous.stage,
      toStage: next.stage,
    }),
    ...(previous.due !== next.due && {
      fromDue: previous.due,
      toDue: next.due,
    }),
  }
}

@Injectable()
export class WorkService {
  constructor(
    @Inject(WORK_REPOSITORY) private readonly repository: WorkRepository,
    @Inject(RECORDS_REPOSITORY) private readonly records: RecordsRepository
  ) {}

  listProjects(workspaceId: string) {
    return this.repository.listProjects(workspaceId)
  }
  async createProject(
    { workspaceId, memberIds }: Scope,
    input: ProjectInput
  ): Promise<ProjectRecord> {
    await this.requireFreeName(workspaceId, input.name)
    const project = {
      ...input,
      memberIds: this.requireMembers(memberIds, input.memberIds),
      id: randomUUID(),
      workspaceId,
      archived: false,
      lists: [],
      listOwners: {},
    }
    await this.repository.saveProject(project)
    return project
  }
  async updateProject(
    { workspaceId, memberIds }: Scope,
    id: string,
    patch: ProjectPatch
  ) {
    const project = await this.requireProject(workspaceId, id)
    if (patch.name !== undefined)
      await this.requireFreeName(workspaceId, patch.name, id)
    const next: ProjectRecord = { ...project, ...defined(patch) }
    if (patch.memberIds)
      next.memberIds = this.requireMembers(memberIds, patch.memberIds)
    await this.repository.saveProject(next)
    return next
  }
  async addList({ workspaceId, userId }: Scope, id: string, name: string) {
    const project = await this.requireProject(workspaceId, id)
    const taken = [...taskStages, ...project.lists]
    if (taken.some((list) => list.toLowerCase() === name.toLowerCase()))
      throw new ConflictException("This board already has that list.")
    if (project.lists.length >= MAX_LISTS)
      throw new BadRequestException(
        "A project can have up to " + MAX_LISTS + " lists of its own."
      )
    const next = {
      ...project,
      lists: [...project.lists, name],
      listOwners: { ...project.listOwners, [name]: userId },
    }
    await this.repository.saveProject(next)
    return next
  }
  async renameList(scope: Scope, id: string, name: string, newName: string) {
    const project = await this.requireList(scope, id, name)
    const taken = [...taskStages, ...project.lists.filter((l) => l !== name)]
    if (taken.some((list) => list.toLowerCase() === newName.toLowerCase()))
      throw new ConflictException("This board already has that list.")
    const { [name]: creator, ...others } = project.listOwners
    const next = {
      ...project,
      lists: project.lists.map((list) => (list === name ? newName : list)),
      listOwners: { ...others, ...(creator && { [newName]: creator }) },
    }
    await this.repository.changeList(next, name, newName)
    return next
  }
  /** Its cards are kept: they go back to the first column. */
  async deleteList(scope: Scope, id: string, name: string) {
    const project = await this.requireList(scope, id, name)
    const listOwners = { ...project.listOwners }
    delete listOwners[name]
    const next = {
      ...project,
      lists: project.lists.filter((list) => list !== name),
      listOwners,
    }
    await this.repository.changeList(next, name, taskStages[0])
    return next
  }
  /** Only whoever made a list, or the workspace owner, may change it. */
  private async requireList(scope: Scope, id: string, name: string) {
    const project = await this.requireProject(scope.workspaceId, id)
    if (!project.lists.includes(name))
      throw new NotFoundException("This list no longer exists.")
    if (!scope.owner && project.listOwners[name] !== scope.userId)
      throw new ForbiddenException(
        "Only the person who made this list, or the owner, can change it."
      )
    return project
  }
  /** Without repeats; everyone listed must belong to the workspace. */
  private requireMembers(allowed: ReadonlySet<string>, ids: string[]) {
    if (ids.some((id) => !allowed.has(id)))
      throw new BadRequestException("Choose members of this workspace.")
    return [...new Set(ids)]
  }
  async deleteProject(workspaceId: string, id: string) {
    await this.requireProject(workspaceId, id)
    const tasks = await this.repository.listTasks(workspaceId)
    if (tasks.some((t) => t.projectId === id))
      throw new ConflictException(
        "Only a project without tasks can be deleted. Archive it instead."
      )
    const linked = await Promise.all([
      this.records.list("documents", workspaceId),
      this.records.list("issues", workspaceId),
      this.records.list("tests", workspaceId),
    ])
    if (linked.flat().some((item) => item.projectId === id))
      throw new ConflictException(
        "Documents, issues or test cases still use this project. Move or delete them, or archive the project."
      )
    await this.repository.deleteProject(workspaceId, id)
  }

  async listTasks(
    workspaceId: string,
    query: TaskQuery
  ): Promise<Page<TaskRecord>> {
    const needle = query.query?.toLowerCase()
    const all = (await this.repository.listTasks(workspaceId)).filter(
      (t) =>
        (!query.projectId || t.projectId === query.projectId) &&
        (!query.assigneeId ||
          t.assigneeId === query.assigneeId ||
          t.coAssigneeIds.includes(query.assigneeId)) &&
        (!query.stage || t.stage === query.stage) &&
        (!query.priority || t.priority === query.priority) &&
        (!needle || t.title.toLowerCase().includes(needle))
    )
    const from = (query.page - 1) * query.pageSize
    return {
      items: all.slice(from, from + query.pageSize),
      page: query.page,
      pageSize: query.pageSize,
      total: all.length,
    }
  }
  async getTask(workspaceId: string, id: string): Promise<TaskRecord> {
    const task = (await this.repository.listTasks(workspaceId)).find(
      (t) => t.id === id
    )
    if (!task) throw new NotFoundException("This task no longer exists.")
    return task
  }
  async deleteTask(workspaceId: string, id: string) {
    await this.getTask(workspaceId, id)
    await this.repository.deleteTask(workspaceId, id)
  }
  /** Owners and admins see anyone; everyone else sees only themselves. */
  async performance(scope: Scope, userId: string, query: PerformanceQuery) {
    if (!scope.manager && userId !== scope.userId)
      throw new ForbiddenException("You can see only your own performance.")
    if (!scope.memberIds.has(userId))
      throw new NotFoundException("This member is not in the workspace.")
    const [tasks, activity, time] = await Promise.all([
      this.repository.listTasks(scope.workspaceId),
      this.repository.listActivity(scope.workspaceId),
      this.records.list("time", scope.workspaceId),
    ])
    return measurePerformance({
      ...query,
      userId,
      tasks: tasks.map((t) => ({
        id: t.id,
        assignees: [t.assigneeId, ...t.coAssigneeIds],
        due: t.due,
        done: t.stage === "Done",
      })),
      activity: activity.map((a) => ({
        taskId: a.taskId,
        action: a.action,
        at: a.createdAt,
        toStage: a.toStage,
        toDue: a.toDue,
      })),
      time,
    })
  }
  async createTask(
    scope: Scope,
    { dueDefaulted, ...input }: TaskInput
  ): Promise<TaskRecord> {
    const task: TaskRecord = {
      ...input,
      start: input.start ?? input.due,
      labels: [...new Set(input.labels)],
      id: randomUUID(),
      workspaceId: scope.workspaceId,
      version: 1,
    }
    await this.validate(scope, task)
    await this.repository.saveTasks([task])
    await this.record(scope, [task.id], "created", {
      toStage: task.stage,
      ...(!dueDefaulted && { toDue: task.due }),
    })
    return task
  }
  async updateTask(
    scope: Scope,
    id: string,
    { version, ...patch }: TaskPatch
  ): Promise<TaskRecord> {
    const previous = await this.getTask(scope.workspaceId, id)
    if (previous.version !== version)
      throw new ConflictException(
        "This task changed since you opened it. Reload and try again."
      )
    const next: TaskRecord = {
      ...previous,
      ...defined(patch),
      version: version + 1,
    }
    next.labels = [...new Set(next.labels)]
    // Moving the due date earlier carries an untouched start date with it.
    if (patch.start === undefined && next.start > next.due)
      next.start = next.due
    await this.validate(scope, next, previous)
    if (next.stage === previous.stage) await this.repository.saveTasks([next])
    else await this.repository.placeTask(next)
    await this.record(
      scope,
      [id],
      change(previous, next),
      history(previous, next)
    )
    return next
  }
  async moveTask(scope: Scope, id: string, move: TaskMove) {
    const previous = await this.getTask(scope.workspaceId, id)
    if (move.beforeId) {
      const anchor = await this.getTask(scope.workspaceId, move.beforeId)
      if (anchor.id === id || anchor.stage !== move.stage)
        throw new BadRequestException("Choose a task in the target column.")
    }
    requireStage(
      await this.requireProject(scope.workspaceId, previous.projectId),
      move.stage
    )
    const next = {
      ...previous,
      stage: move.stage,
      version: previous.version + 1,
    }
    await this.repository.placeTask(next, move.beforeId)
    // Reordering within a column is not news.
    if (next.stage !== previous.stage)
      await this.record(
        scope,
        [id],
        change(previous, next),
        history(previous, next)
      )
    return next
  }
  /** Every task is checked before any is written. */
  async bulkUpdate(scope: Scope, { ids, ...fields }: TaskBulk) {
    const tasks = await this.repository.listTasks(scope.workspaceId)
    const next: TaskRecord[] = []
    for (const id of new Set(ids)) {
      const previous = tasks.find((t) => t.id === id)
      if (!previous) throw new NotFoundException("A selected task is missing.")
      const task = {
        ...previous,
        ...defined(fields),
        version: previous.version + 1,
      }
      await this.validate(scope, task, previous)
      next.push(task)
    }
    await this.repository.saveTasks(next)
    for (const task of next) {
      const previous = tasks.find((t) => t.id === task.id)!
      await this.record(
        scope,
        [task.id],
        change(previous, task),
        history(previous, task)
      )
    }
    return next
  }

  async listMessages(scope: Scope, partnerId?: string, projectId?: string) {
    if (projectId) await this.requireProject(scope.workspaceId, projectId)
    return this.repository.listMessages(
      scope.workspaceId,
      scope.userId,
      partnerId,
      projectId
    )
  }
  listRecentMessages(scope: Scope) {
    return this.repository.listRecentMessages(scope.workspaceId, scope.userId)
  }
  async getAttachment(scope: Scope, messageId: string) {
    const file = await this.repository.getAttachment(
      scope.workspaceId,
      scope.userId,
      messageId
    )
    if (!file) throw new NotFoundException("This file no longer exists.")
    return file
  }
  async sendMessage(
    scope: Scope,
    { to, projectId, text, attachment }: MessageInput
  ) {
    if (to && (to === scope.userId || !scope.memberIds.has(to)))
      throw new BadRequestException("Choose another member of this workspace.")
    if (projectId) await this.requireProject(scope.workspaceId, projectId)
    const data = attachment && Buffer.from(attachment.data, "base64")
    if (data && (!data.length || data.length > ATTACHMENT_BYTES))
      throw new BadRequestException("Attach a file of up to 2 MB.")
    const message: MessageRecord = {
      id: randomUUID(),
      workspaceId: scope.workspaceId,
      senderId: scope.userId,
      recipientId: to ?? null,
      projectId: projectId ?? null,
      // A file sent on its own is listed by its name.
      text: text || attachment!.name,
      createdAt: new Date().toISOString(),
      attachment: data
        ? { name: attachment.name, type: fileType(data), size: data.length }
        : null,
    }
    await this.repository.addMessage(message, data)
    return message
  }
  async chatStatus(
    scope: Scope,
    { chat, typing, readAt }: ChatStatusInput
  ): Promise<ChatStatus> {
    const { workspaceId: ws, userId: me } = scope
    const now = Date.now()
    const at = new Date(now).toISOString()
    await this.repository.saveChatState(ws, me, "", { seenAt: at })
    const presence: ChatStatus["presence"] = {}
    for (const row of await this.repository.listChatStates(ws, ""))
      if (row.seenAt && scope.memberIds.has(row.userId))
        presence[row.userId] = {
          online: now - Date.parse(row.seenAt) < ONLINE_MS,
          lastActiveAt: row.seenAt,
        }
    if (!chat) return { presence, typing: [], readAt: null }

    const { to, projectId } = chat
    if (to && (to === me || !scope.memberIds.has(to)))
      throw new BadRequestException("Choose another member of this workspace.")
    if (projectId) await this.requireProject(ws, projectId)
    // My row is filed under the chat I see; theirs under the one they see.
    const shared = projectId ? "project:" + projectId : "team"
    await this.repository.saveChatState(ws, me, to ? "member:" + to : shared, {
      typingAt: typing ? at : null,
      // A time from the future would mark messages not yet written as read.
      ...(readAt && {
        seenAt: new Date(Math.min(Date.parse(readAt), now)).toISOString(),
      }),
    })
    const others = (
      await this.repository.listChatStates(ws, to ? "member:" + me : shared, to)
    ).filter((s) => s.userId !== me && scope.memberIds.has(s.userId))
    return {
      presence,
      typing: others
        .filter((s) => s.typingAt && now - Date.parse(s.typingAt) < TYPING_MS)
        .map((s) => s.userId),
      readAt: to ? (others[0]?.seenAt ?? null) : null,
    }
  }
  async listComments(workspaceId: string, taskId: string) {
    await this.getTask(workspaceId, taskId)
    return this.repository.listComments(workspaceId, taskId)
  }
  async addComment(scope: Scope, taskId: string, { text }: CommentInput) {
    await this.getTask(scope.workspaceId, taskId)
    const comment: CommentRecord = {
      id: randomUUID(),
      workspaceId: scope.workspaceId,
      taskId,
      authorId: scope.userId,
      text,
      createdAt: new Date().toISOString(),
    }
    await this.repository.addComment(comment)
    await this.record(scope, [taskId], "commented")
    return comment
  }
  async listSubtasks(workspaceId: string, taskId: string) {
    await this.getTask(workspaceId, taskId)
    return this.repository.listSubtasks(workspaceId, taskId)
  }
  async addSubtask(scope: Scope, taskId: string, { title }: SubtaskInput) {
    const existing = await this.listSubtasks(scope.workspaceId, taskId)
    if (existing.length >= 100)
      throw new BadRequestException("A task can have up to 100 subtasks.")
    const subtask: SubtaskRecord = {
      id: randomUUID(),
      workspaceId: scope.workspaceId,
      taskId,
      title,
      done: false,
    }
    await this.repository.saveSubtask(subtask)
    return subtask
  }
  async updateSubtask(
    workspaceId: string,
    taskId: string,
    id: string,
    patch: SubtaskPatch
  ) {
    const subtask = await this.requireSubtask(workspaceId, taskId, id)
    const next: SubtaskRecord = { ...subtask, ...defined(patch) }
    await this.repository.saveSubtask(next)
    return next
  }
  async deleteSubtask(workspaceId: string, taskId: string, id: string) {
    await this.requireSubtask(workspaceId, taskId, id)
    await this.repository.deleteSubtask(workspaceId, id)
  }

  async addAttachment(
    scope: Scope,
    taskId: string,
    { name, data }: AttachmentInput
  ) {
    await this.getTask(scope.workspaceId, taskId)
    const existing = await this.repository.listAttachments(
      scope.workspaceId,
      taskId
    )
    if (existing.length >= 10)
      throw new BadRequestException("A task can have up to 10 files.")
    const bytes = Buffer.from(data, "base64")
    if (!bytes.length || bytes.length > ATTACHMENT_BYTES)
      throw new BadRequestException("Attach a file of up to 2 MB.")
    const record: TaskAttachmentRecord = {
      id: randomUUID(),
      workspaceId: scope.workspaceId,
      taskId,
      name,
      type: fileType(bytes),
      size: bytes.length,
      createdAt: new Date().toISOString(),
    }
    await this.repository.addAttachment(record, bytes)
    return record
  }
  async getTaskFile(workspaceId: string, taskId: string, id: string) {
    const record = await this.requireAttachment(workspaceId, taskId, id)
    const data = await this.repository.readAttachment(workspaceId, id)
    if (!data) throw new NotFoundException("This file no longer exists.")
    return { name: record.name, type: record.type, data }
  }
  async deleteAttachment(workspaceId: string, taskId: string, id: string) {
    await this.requireAttachment(workspaceId, taskId, id)
    await this.repository.deleteAttachment(workspaceId, id)
  }
  private async requireAttachment(
    workspaceId: string,
    taskId: string,
    id: string
  ) {
    await this.getTask(workspaceId, taskId)
    const record = (
      await this.repository.listAttachments(workspaceId, taskId)
    ).find((a) => a.id === id)
    if (!record) throw new NotFoundException("This file no longer exists.")
    return record
  }

  async listNotifications(
    scope: Scope,
    { page, pageSize }: PageQuery
  ): Promise<Page<NotificationRecord>> {
    const all = await this.notifications(scope)
    const from = (page - 1) * pageSize
    return {
      items: all.slice(from, from + pageSize),
      page,
      pageSize,
      total: all.length,
    }
  }
  async setRead(scope: Scope, id: string, read: boolean) {
    const found = (await this.notifications(scope)).find((n) => n.id === id)
    if (!found) throw new NotFoundException("Notification not found.")
    await this.repository.setActivityRead(
      scope.workspaceId,
      scope.userId,
      [id],
      read
    )
    return { ...found, read }
  }
  async readAll(scope: Scope) {
    const ids = (await this.notifications(scope)).map((n) => n.id)
    await this.repository.setActivityRead(
      scope.workspaceId,
      scope.userId,
      ids,
      true
    )
  }

  private async notifications(scope: Scope): Promise<NotificationRecord[]> {
    const [activity, read] = await Promise.all([
      this.repository.listActivity(scope.workspaceId),
      this.repository.readActivityIds(scope.workspaceId, scope.userId),
    ])
    return activity
      .filter((a) => a.actorId !== scope.userId)
      .map((a) => ({ ...a, read: read.has(a.id) }))
  }
  private record(
    scope: Scope,
    taskIds: string[],
    action: ActivityRecord["action"],
    moved: Pick<
      ActivityRecord,
      "fromStage" | "toStage" | "fromDue" | "toDue"
    > = {}
  ) {
    const createdAt = new Date().toISOString()
    return this.repository.addActivity(
      taskIds.map((taskId) => ({
        id: randomUUID(),
        workspaceId: scope.workspaceId,
        taskId,
        actorId: scope.userId,
        action,
        createdAt,
        ...moved,
      }))
    )
  }
  private async requireSubtask(
    workspaceId: string,
    taskId: string,
    id: string
  ) {
    const subtask = (
      await this.repository.listSubtasks(workspaceId, taskId)
    ).find((s) => s.id === id)
    if (!subtask) throw new NotFoundException("This subtask no longer exists.")
    return subtask
  }
  private async requireProject(workspaceId: string, id: string) {
    const project = (await this.repository.listProjects(workspaceId)).find(
      (p) => p.id === id
    )
    if (!project) throw new NotFoundException("This project no longer exists.")
    return project
  }
  private async requireFreeName(
    workspaceId: string,
    name: string,
    except?: string
  ) {
    const projects = await this.repository.listProjects(workspaceId)
    if (
      projects.some(
        (p) => p.id !== except && p.name.toLowerCase() === name.toLowerCase()
      )
    )
      throw new ConflictException("A project with this name already exists.")
  }
  private async validate(
    scope: Scope,
    task: TaskRecord,
    previous?: TaskRecord
  ) {
    const project = await this.requireProject(scope.workspaceId, task.projectId)
    if (project.archived && project.id !== previous?.projectId)
      throw new BadRequestException("This project is archived.")
    requireStage(project, task.stage)
    // A former member may stay on a task, but cannot be newly assigned.
    if (
      task.assigneeId !== previous?.assigneeId &&
      !scope.memberIds.has(task.assigneeId)
    )
      throw new BadRequestException("Choose a member of this workspace.")
    task.coAssigneeIds = [...new Set(task.coAssigneeIds)].filter(
      (id) => id !== task.assigneeId
    )
    const kept = new Set(previous?.coAssigneeIds)
    if (
      task.coAssigneeIds.some((id) => !kept.has(id) && !scope.memberIds.has(id))
    )
      throw new BadRequestException("Choose a member of this workspace.")
    if (task.start > task.due)
      throw new BadRequestException(
        "The start date must be on or before the due date."
      )
  }
}
