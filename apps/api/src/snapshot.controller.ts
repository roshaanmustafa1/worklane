import { Controller, Get, Inject, Req, UseGuards } from "@nestjs/common"
import type { WorkspaceRole, WorkspaceSnapshot } from "@trueteams/api-contracts"
import { fromNodeHeaders } from "better-auth/node"
import type { Auth } from "./auth/auth.js"
import { Allow, AUTH, WorkspaceGuard, WorkspaceScope } from "./common/guards.js"
import type { ApiRequest } from "./common/http.js"
import {
  RECORDS_REPOSITORY,
  type RecordsRepository,
} from "./records/repository.js"
import { WORK_REPOSITORY, type WorkRepository } from "./work/repository.js"
import type { Scope } from "./work/work.service.js"

const ACTIVITY_LIMIT = 500

@Controller("api/v1/workspaces/:workspaceId")
@UseGuards(WorkspaceGuard)
export class SnapshotController {
  constructor(
    @Inject(AUTH) private readonly auth: Auth,
    @Inject(WORK_REPOSITORY) private readonly work: WorkRepository,
    @Inject(RECORDS_REPOSITORY) private readonly records: RecordsRepository
  ) {}

  @Get("snapshot")
  @Allow("read")
  async snapshot(
    @WorkspaceScope() scope: Scope,
    @Req() request: ApiRequest
  ): Promise<WorkspaceSnapshot> {
    const { workspaceId: id, userId } = scope
    const [
      { members },
      projects,
      tasks,
      subtasks,
      comments,
      attachments,
      activity,
      read,
      documents,
      time,
      issues,
      tests,
      timer,
    ] = await Promise.all([
      this.auth.api.listMembers({
        headers: fromNodeHeaders(request.headers),
        query: { organizationId: id },
      }),
      this.work.listProjects(id),
      this.work.listTasks(id),
      this.work.listSubtasks(id),
      this.work.listComments(id),
      this.work.listAttachments(id),
      this.work.listActivity(id),
      this.work.readActivityIds(id, userId),
      this.records.list("documents", id),
      this.records.list("time", id),
      this.records.list("issues", id),
      this.records.list("tests", id),
      this.records.getTimer(userId),
    ])
    return {
      viewerId: userId,
      members: members.map((m) => ({
        userId: m.userId,
        name: m.user.name,
        image: m.user.image ?? null,
        role: m.role as WorkspaceRole,
      })),
      projects,
      tasks,
      subtasks,
      comments,
      attachments,
      activity: activity.slice(0, ACTIVITY_LIMIT).map((a) => ({
        ...a,
        // What you did yourself is never unread.
        read: a.actorId === userId || read.has(a.id),
      })),
      documents,
      time,
      issues,
      tests,
      timer: timer?.workspaceId === id ? timer : null,
    }
  }
}
