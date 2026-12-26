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
  performanceQuerySchema,
  projectInputSchema,
  projectListRenameSchema,
  projectListSchema,
  projectPatchSchema,
  taskBulkSchema,
  taskInputSchema,
  taskMoveSchema,
  taskPatchSchema,
  taskQuerySchema,
  type PerformanceQuery,
  type ProjectInput,
  type ProjectListInput,
  type ProjectListRename,
  type ProjectPatch,
  type TaskBulk,
  type TaskInput,
  type TaskMove,
  type TaskPatch,
  type TaskQuery,
} from "@trueteams/api-contracts"
import { Allow, WorkspaceGuard, WorkspaceScope } from "../common/guards.js"
import { ZodPipe } from "../common/http.js"
import { WorkService, type Scope } from "./work.service.js"

@Controller("api/v1/workspaces/:workspaceId")
@UseGuards(WorkspaceGuard)
export class WorkController {
  constructor(@Inject(WorkService) private readonly work: WorkService) {}

  @Get("performance/:userId")
  @Allow("read")
  performance(
    @WorkspaceScope() scope: Scope,
    @Param("userId") userId: string,
    @Query(new ZodPipe(performanceQuerySchema)) query: PerformanceQuery
  ) {
    return this.work.performance(scope, userId, query)
  }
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
    return this.work.createProject(scope, input)
  }
  @Post("projects/:id/lists")
  @Allow("manage")
  addList(
    @WorkspaceScope() scope: Scope,
    @Param("id") id: string,
    @Body(new ZodPipe(projectListSchema)) input: ProjectListInput
  ) {
    return this.work.addList(scope, id, input.name)
  }
  @Patch("projects/:id/lists")
  @Allow("manage")
  renameList(
    @WorkspaceScope() scope: Scope,
    @Param("id") id: string,
    @Body(new ZodPipe(projectListRenameSchema)) input: ProjectListRename
  ) {
    return this.work.renameList(scope, id, input.name, input.newName)
  }
  @Post("projects/:id/lists/delete")
  @Allow("manage")
  @HttpCode(200)
  deleteList(
    @WorkspaceScope() scope: Scope,
    @Param("id") id: string,
    @Body(new ZodPipe(projectListSchema)) input: ProjectListInput
  ) {
    return this.work.deleteList(scope, id, input.name)
  }
  @Patch("projects/:id")
  @Allow("manage")
  updateProject(
    @WorkspaceScope() scope: Scope,
    @Param("id") id: string,
    @Body(new ZodPipe(projectPatchSchema)) patch: ProjectPatch
  ) {
    return this.work.updateProject(scope, id, patch)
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
  @Delete("tasks/:id")
  @Allow("manage")
  @HttpCode(204)
  deleteTask(@WorkspaceScope() scope: Scope, @Param("id") id: string) {
    return this.work.deleteTask(scope.workspaceId, id)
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
