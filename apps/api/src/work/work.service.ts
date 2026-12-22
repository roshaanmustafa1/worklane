import { randomUUID } from "node:crypto"
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common"
import type {
  ActivityRecord,
  CommentInput,
  CommentRecord,
  MessageInput,
  MessageRecord,
  NotificationRecord,
  SubtaskInput,
  SubtaskPatch,
  SubtaskRecord,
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
} from "@worklane/api-contracts"
import { defined } from "../common/patch.js"
import {
  RECORDS_REPOSITORY,
  type RecordsRepository,
} from "../records/repository.js"
import { WORK_REPOSITORY, type WorkRepository } from "./repository.js"

type PageQuery = { page: number; pageSize: number }

/** The workspace and its member ids, resolved from the caller's membership. */
export type Scope = {
  workspaceId: string
  userId: string
  memberIds: ReadonlySet<string>
  /** Owner or admin. */
  manager: boolean
}

function change(previous: TaskRecord, next: TaskRecord) {
  if (previous.stage === next.stage) return "updated"
  if (next.stage === "Done") return "completed"
  return previous.stage === "Done" ? "reopened" : "updated"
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
    workspaceId: string,
    input: ProjectInput
  ): Promise<ProjectRecord> {
    await this.requireFreeName(workspaceId, input.name)
    const project = {
      ...input,
      id: randomUUID(),
      workspaceId,
      archived: false,
    }
    await this.repository.saveProject(project)
    return project
  }
  async updateProject(workspaceId: string, id: string, patch: ProjectPatch) {
    const project = await this.requireProject(workspaceId, id)
    if (patch.name !== undefined)
      await this.requireFreeName(workspaceId, patch.name, id)
    const next: ProjectRecord = { ...project, ...defined(patch) }
    await this.repository.saveProject(next)
    return next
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
        (!query.assigneeId || t.assigneeId === query.assigneeId) &&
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
  async createTask(scope: Scope, input: TaskInput): Promise<TaskRecord> {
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
    await this.record(scope, [task.id], "created")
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
    await this.record(scope, [id], change(previous, next))
    return next
  }
  async moveTask(scope: Scope, id: string, move: TaskMove) {
    const previous = await this.getTask(scope.workspaceId, id)
    if (move.beforeId) {
      const anchor = await this.getTask(scope.workspaceId, move.beforeId)
      if (anchor.id === id || anchor.stage !== move.stage)
        throw new BadRequestException("Choose a task in the target column.")
    }
    const next = {
      ...previous,
      stage: move.stage,
      version: previous.version + 1,
    }
    await this.repository.placeTask(next, move.beforeId)
    // Reordering within a column is not news.
    if (next.stage !== previous.stage)
      await this.record(scope, [id], change(previous, next))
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
      await this.record(scope, [task.id], change(previous, task))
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
  async sendMessage(scope: Scope, { to, projectId, text }: MessageInput) {
    if (to && (to === scope.userId || !scope.memberIds.has(to)))
      throw new BadRequestException("Choose another member of this workspace.")
    if (projectId) await this.requireProject(scope.workspaceId, projectId)
    const message: MessageRecord = {
      id: randomUUID(),
      workspaceId: scope.workspaceId,
      senderId: scope.userId,
      recipientId: to ?? null,
      projectId: projectId ?? null,
      text,
      createdAt: new Date().toISOString(),
    }
    await this.repository.addMessage(message)
    return message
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
    action: ActivityRecord["action"]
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
    // A former member may stay on a task, but cannot be newly assigned.
    if (
      task.assigneeId !== previous?.assigneeId &&
      !scope.memberIds.has(task.assigneeId)
    )
      throw new BadRequestException("Choose a member of this workspace.")
    if (task.start > task.due)
      throw new BadRequestException(
        "The start date must be on or before the due date."
      )
  }
}
