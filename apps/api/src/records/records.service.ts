import { randomUUID } from "node:crypto"
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common"
import {
  taskPriorities,
  taskStages,
  type DocumentInput,
  type DocumentPatch,
  type DocumentQuery,
  type DocumentRecord,
  type IssueInput,
  type IssuePatch,
  type IssueQuery,
  type IssueRecord,
  type Page,
  type ReportQuery,
  type ReportSummary,
  type TestInput,
  type TestPatch,
  type TestRecord,
  type TimeInput,
  type TimePatch,
  type TimeQuery,
  type TimeRecord,
  type TimerStart,
  type TimerStop,
} from "@trueteams/api-contracts"
import { defined } from "../common/patch.js"
import { WORK_REPOSITORY, type WorkRepository } from "../work/repository.js"
import type { Scope } from "../work/work.service.js"
import {
  RECORDS_REPOSITORY,
  type Records,
  type RecordsRepository,
} from "./repository.js"

function paginate<T>(
  all: T[],
  { page, pageSize }: { page: number; pageSize: number }
): Page<T> {
  const from = (page - 1) * pageSize
  return {
    items: all.slice(from, from + pageSize),
    page,
    pageSize,
    total: all.length,
  }
}
function requireVersion(current: number, expected: number) {
  if (current !== expected)
    throw new ConflictException(
      "This item changed since you opened it. Reload and try again."
    )
}

@Injectable()
export class RecordsService {
  constructor(
    @Inject(RECORDS_REPOSITORY) private readonly records: RecordsRepository,
    @Inject(WORK_REPOSITORY) private readonly work: WorkRepository
  ) {}

  async listDocuments(workspaceId: string, query: DocumentQuery) {
    const needle = query.query?.toLowerCase()
    const all = (await this.records.list("documents", workspaceId)).filter(
      (d) =>
        (!query.projectId || d.projectId === query.projectId) &&
        (!needle || (d.title + " " + d.body).toLowerCase().includes(needle))
    )
    return paginate(all, query)
  }
  async createDocument(workspaceId: string, input: DocumentInput) {
    await this.requireLinks(workspaceId, input.projectId)
    const document: DocumentRecord = {
      ...input,
      id: randomUUID(),
      workspaceId,
      updatedAt: new Date().toISOString(),
      version: 1,
    }
    await this.records.save("documents", document)
    return document
  }
  async updateDocument(
    workspaceId: string,
    id: string,
    { version, ...patch }: DocumentPatch
  ) {
    const previous = await this.find("documents", workspaceId, id)
    requireVersion(previous.version, version)
    const next: DocumentRecord = {
      ...previous,
      ...defined(patch),
      updatedAt: new Date().toISOString(),
      version: version + 1,
    }
    if (next.projectId !== previous.projectId)
      await this.requireLinks(workspaceId, next.projectId)
    await this.records.save("documents", next)
    return next
  }

  async listTime(workspaceId: string, query: TimeQuery) {
    const all = (await this.records.list("time", workspaceId)).filter(
      (e) =>
        (!query.taskId || e.taskId === query.taskId) &&
        (!query.userId || e.userId === query.userId) &&
        (!query.from || e.day >= query.from) &&
        (!query.to || e.day <= query.to)
    )
    return paginate(
      all.sort((a, b) => b.day.localeCompare(a.day)),
      query
    )
  }
  async createTime(scope: Scope, input: TimeInput) {
    await this.requireLinks(scope.workspaceId, null, input.taskId)
    const entry: TimeRecord = {
      ...input,
      id: randomUUID(),
      workspaceId: scope.workspaceId,
      userId: scope.userId,
    }
    await this.records.save("time", entry)
    return entry
  }
  async updateTime(scope: Scope, id: string, patch: TimePatch) {
    const previous = await this.ownTime(scope, id)
    const next: TimeRecord = { ...previous, ...defined(patch) }
    if (next.taskId !== previous.taskId)
      await this.requireLinks(scope.workspaceId, null, next.taskId)
    await this.records.save("time", next)
    return next
  }
  async deleteTime(scope: Scope, id: string) {
    await this.ownTime(scope, id)
    await this.records.remove("time", scope.workspaceId, id)
  }

  /** The caller's running timer in this workspace, or null. */
  async getTimer(scope: Scope) {
    const timer = await this.records.getTimer(scope.userId)
    return { timer: timer?.workspaceId === scope.workspaceId ? timer : null }
  }
  async startTimer(
    scope: Scope,
    { taskId }: TimerStart,
    workspaceName: (id: string) => Promise<string | undefined>
  ) {
    await this.requireLinks(scope.workspaceId, null, taskId)
    const timer = {
      userId: scope.userId,
      workspaceId: scope.workspaceId,
      taskId,
      startedAt: new Date().toISOString(),
    }
    if (await this.records.startTimer(timer)) return timer
    const running = await this.records.getTimer(scope.userId)
    if (running && running.workspaceId !== scope.workspaceId) {
      const name = await workspaceName(running.workspaceId)
      if (name)
        throw new ConflictException(
          'A timer is already running in the workspace "' +
            name +
            '". Switch to it to stop the timer.'
        )
      // The person can no longer open that workspace, so could never stop it.
      await this.records.takeTimer(scope.userId)
      if (await this.records.startTimer(timer)) return timer
    }
    throw new ConflictException("A timer is already running.")
  }
  async stopTimer(scope: Scope, { day }: TimerStop) {
    const timer = await this.takeTimer(scope)
    const elapsed = Math.round((Date.now() - Date.parse(timer.startedAt)) / 6e4)
    return this.createTime(scope, {
      taskId: timer.taskId,
      day: day ?? timer.startedAt.slice(0, 10),
      minutes: Math.min(1440, Math.max(1, elapsed)),
      note: "",
    })
  }
  async discardTimer(scope: Scope) {
    await this.takeTimer(scope)
  }

  async listIssues(workspaceId: string, query: IssueQuery) {
    const all = (await this.records.list("issues", workspaceId)).filter(
      (i) =>
        (!query.projectId || i.projectId === query.projectId) &&
        (!query.severity || i.severity === query.severity) &&
        (!query.status || i.status === query.status)
    )
    return paginate(all, query)
  }
  async createIssue(scope: Scope, input: IssueInput) {
    await this.requireLinks(scope.workspaceId, input.projectId, input.taskId)
    this.requireMember(scope, input.assigneeId)
    const issue: IssueRecord = {
      ...input,
      id: randomUUID(),
      workspaceId: scope.workspaceId,
      createdAt: new Date().toISOString(),
      version: 1,
    }
    await this.records.save("issues", issue)
    return issue
  }
  async updateIssue(
    scope: Scope,
    id: string,
    { version, ...patch }: IssuePatch
  ) {
    const previous = await this.find("issues", scope.workspaceId, id)
    requireVersion(previous.version, version)
    const next: IssueRecord = {
      ...previous,
      ...defined(patch),
      version: version + 1,
    }
    await this.requireLinks(
      scope.workspaceId,
      next.projectId === previous.projectId ? null : next.projectId,
      next.taskId === previous.taskId ? null : next.taskId
    )
    if (next.assigneeId !== previous.assigneeId)
      this.requireMember(scope, next.assigneeId)
    await this.records.save("issues", next)
    return next
  }

  async listTests(
    workspaceId: string,
    query: { page: number; pageSize: number }
  ) {
    return paginate(await this.records.list("tests", workspaceId), query)
  }
  async createTest(workspaceId: string, input: TestInput) {
    await this.requireLinks(workspaceId, input.projectId)
    const test: TestRecord = {
      ...input,
      id: randomUUID(),
      workspaceId,
      result: "Not run",
    }
    await this.records.save("tests", test)
    return test
  }
  async updateTest(workspaceId: string, id: string, patch: TestPatch) {
    const previous = await this.find("tests", workspaceId, id)
    const next: TestRecord = { ...previous, ...defined(patch) }
    if (next.projectId !== previous.projectId)
      await this.requireLinks(workspaceId, next.projectId)
    await this.records.save("tests", next)
    return next
  }

  async remove(
    kind: "documents" | "issues" | "tests",
    workspaceId: string,
    id: string
  ) {
    await this.find(kind, workspaceId, id)
    await this.records.remove(kind, workspaceId, id)
  }

  async report(scope: Scope, query: ReportQuery): Promise<ReportSummary> {
    const { workspaceId } = scope
    const [allTasks, projects, time] = await Promise.all([
      this.work.listTasks(workspaceId),
      this.work.listProjects(workspaceId),
      this.records.list("time", workspaceId),
    ])
    const tasks = allTasks.filter(
      (t) =>
        (!query.projectId || t.projectId === query.projectId) &&
        (!query.assigneeId || t.assigneeId === query.assigneeId)
    )
    const today = query.today ?? new Date().toISOString().slice(0, 10)
    const open = tasks.filter((t) => t.stage !== "Done")
    const logged = (list: typeof tasks) => {
      const ids = new Set(list.map((t) => t.id))
      return time
        .filter((e) => ids.has(e.taskId))
        .reduce((sum, e) => sum + e.minutes, 0)
    }
    const counts = <K extends string>(
      keys: readonly K[],
      of: (key: K) => number
    ) => Object.fromEntries(keys.map((k) => [k, of(k)])) as Record<K, number>
    return {
      total: tasks.length,
      completed: tasks.length - open.length,
      overdue: open.filter((t) => t.due < today).length,
      minutes: logged(tasks),
      byStage: counts(
        taskStages,
        (s) => tasks.filter((t) => t.stage === s).length
      ),
      openByPriority: counts(
        taskPriorities,
        (p) => open.filter((t) => t.priority === p).length
      ),
      projects: projects
        .filter((p) => !query.projectId || p.id === query.projectId)
        .map((p) => {
          const list = tasks.filter((t) => t.projectId === p.id)
          return {
            projectId: p.id,
            total: list.length,
            completed: list.filter((t) => t.stage === "Done").length,
            minutes: logged(list),
          }
        }),
      workload: [...scope.memberIds].map((userId) => ({
        userId,
        open: open.filter((t) => t.assigneeId === userId).length,
      })),
    }
  }

  private async find<K extends keyof Records>(
    kind: K,
    workspaceId: string,
    id: string
  ): Promise<Records[K]> {
    const record = (await this.records.list(kind, workspaceId)).find(
      (r) => r.id === id
    )
    if (!record) throw new NotFoundException("This item no longer exists.")
    return record
  }
  /** People change their own time; owners and admins may change anyone's. */
  private async ownTime(scope: Scope, id: string) {
    const entry = await this.find("time", scope.workspaceId, id)
    if (entry.userId !== scope.userId && !scope.manager)
      throw new ForbiddenException("You can only change your own time.")
    return entry
  }
  private async takeTimer(scope: Scope) {
    const timer = await this.records.getTimer(scope.userId)
    if (timer?.workspaceId !== scope.workspaceId)
      throw new NotFoundException("No timer is running.")
    const taken = await this.records.takeTimer(scope.userId)
    if (!taken) throw new NotFoundException("No timer is running.")
    return taken
  }
  /** Linked ids must belong to the same workspace. */
  private async requireLinks(
    workspaceId: string,
    projectId: string | null,
    taskId: string | null = null
  ) {
    if (projectId) {
      const projects = await this.work.listProjects(workspaceId)
      if (!projects.some((p) => p.id === projectId))
        throw new BadRequestException("Choose a project in this workspace.")
    }
    if (taskId) {
      const tasks = await this.work.listTasks(workspaceId)
      if (!tasks.some((t) => t.id === taskId))
        throw new BadRequestException("Choose a task in this workspace.")
    }
  }
  private requireMember(scope: Scope, userId: string) {
    if (!scope.memberIds.has(userId))
      throw new BadRequestException("Choose a member of this workspace.")
  }
}
