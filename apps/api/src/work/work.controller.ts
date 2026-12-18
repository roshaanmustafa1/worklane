import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common"
import {
  projectInputSchema,
  projectPatchSchema,
  taskBulkSchema,
  taskInputSchema,
  taskMoveSchema,
  taskPatchSchema,
  taskQuerySchema,
  type ProjectInput,
  type ProjectPatch,
  type TaskBulk,
  type TaskInput,
  type TaskMove,
  type TaskPatch,
  type TaskQuery,
} from "@worklane/api-contracts"
import { Allow, WorkspaceGuard, WorkspaceScope } from "../common/guards.js"
import { ZodPipe } from "../common/http.js"
import { WorkService, type Scope } from "./work.service.js"

@Controller("api/v1/workspaces/:workspaceId")
@UseGuards(WorkspaceGuard)
export class WorkController {
  constructor(@Inject(WorkService) private readonly work: WorkService) {}

  @Get("projects")
  @Allow("read")
  listProjects(@WorkspaceScope() scope: Scope) {
    return this.work.listProjects(scope.workspaceId)
  }
  @Post("projects")
  @Allow("manage")
  createProject(
    @WorkspaceScope() scope: Scope,
    @Body(new ZodPipe(projectInputSchema)) input: ProjectInput
  ) {
    return this.work.createProject(scope.workspaceId, input)
  }
  @Patch("projects/:id")
  @Allow("manage")
  updateProject(
    @WorkspaceScope() scope: Scope,
    @Param("id") id: string,
    @Body(new ZodPipe(projectPatchSchema)) patch: ProjectPatch
  ) {
    return this.work.updateProject(scope.workspaceId, id, patch)
  }
  @Delete("projects/:id")
  @Allow("manage")
  @HttpCode(204)
  deleteProject(@WorkspaceScope() scope: Scope, @Param("id") id: string) {
    return this.work.deleteProject(scope.workspaceId, id)
  }

  @Get("tasks")
  @Allow("read")
  listTasks(
    @WorkspaceScope() scope: Scope,
    @Query(new ZodPipe(taskQuerySchema)) query: TaskQuery
  ) {
    return this.work.listTasks(scope.workspaceId, query)
  }
  @Get("tasks/:id")
  @Allow("read")
  getTask(@WorkspaceScope() scope: Scope, @Param("id") id: string) {
    return this.work.getTask(scope.workspaceId, id)
  }
  @Post("tasks")
  @Allow("write")
  createTask(
    @WorkspaceScope() scope: Scope,
    @Body(new ZodPipe(taskInputSchema)) input: TaskInput
  ) {
    return this.work.createTask(scope, input)
  }
  @Post("tasks/bulk")
  @Allow("write")
  @HttpCode(200)
  bulkUpdate(
    @WorkspaceScope() scope: Scope,
    @Body(new ZodPipe(taskBulkSchema)) input: TaskBulk
  ) {
    return this.work.bulkUpdate(scope, input)
  }
  @Patch("tasks/:id")
  @Allow("write")
  updateTask(
    @WorkspaceScope() scope: Scope,
    @Param("id") id: string,
    @Body(new ZodPipe(taskPatchSchema)) patch: TaskPatch
  ) {
    return this.work.updateTask(scope, id, patch)
  }
  @Post("tasks/:id/move")
  @Allow("write")
  @HttpCode(200)
  moveTask(
    @WorkspaceScope() scope: Scope,
    @Param("id") id: string,
    @Body(new ZodPipe(taskMoveSchema)) move: TaskMove
  ) {
    return this.work.moveTask(scope, id, move)
  }
}
