import { randomUUID } from "node:crypto"
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common"
import type {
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
import { WORK_REPOSITORY, type WorkRepository } from "./repository.js"

/** The workspace and its member ids, resolved from the caller's membership. */
export type Scope = { workspaceId: string; memberIds: ReadonlySet<string> }

/** Drops keys whose value is undefined, so they do not overwrite. */
function defined<T extends object>(value: T) {
  return Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined)
  ) as { [K in keyof T]?: Exclude<T[K], undefined> }
}

@Injectable()
export class WorkService {
  constructor(
    @Inject(WORK_REPOSITORY) private readonly repository: WorkRepository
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
    return next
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
