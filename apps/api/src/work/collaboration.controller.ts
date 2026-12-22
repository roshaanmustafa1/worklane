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
  commentInputSchema,
  messageInputSchema,
  messageQuerySchema,
  pageQuerySchema,
  readSchema,
  subtaskInputSchema,
  subtaskPatchSchema,
  type CommentInput,
  type MessageInput,
  type MessageQuery,
  type SubtaskInput,
  type SubtaskPatch,
} from "@worklane/api-contracts"
import { Allow, WorkspaceGuard, WorkspaceScope } from "../common/guards.js"
import { ZodPipe } from "../common/http.js"
import { WorkService, type Scope } from "./work.service.js"

@Controller("api/v1/workspaces/:workspaceId")
@UseGuards(WorkspaceGuard)
export class CollaborationController {
  constructor(@Inject(WorkService) private readonly work: WorkService) {}

  // A private conversation is only ever read as one of its two people.
  @Get("messages")
  @Allow("read")
  listMessages(
    @WorkspaceScope() scope: Scope,
    @Query(new ZodPipe(messageQuerySchema)) query: MessageQuery
  ) {
    return this.work.listMessages(scope, query.with, query.project)
  }
  @Get("messages/recent")
  @Allow("read")
  listRecentMessages(@WorkspaceScope() scope: Scope) {
    return this.work.listRecentMessages(scope)
  }
  @Post("messages")
  @Allow("write")
  sendMessage(
    @WorkspaceScope() scope: Scope,
    @Body(new ZodPipe(messageInputSchema)) input: MessageInput
  ) {
    return this.work.sendMessage(scope, input)
  }
  @Get("tasks/:taskId/comments")
  @Allow("read")
  listComments(
    @WorkspaceScope() scope: Scope,
    @Param("taskId") taskId: string
  ) {
    return this.work.listComments(scope.workspaceId, taskId)
  }
  @Post("tasks/:taskId/comments")
  @Allow("write")
  addComment(
    @WorkspaceScope() scope: Scope,
    @Param("taskId") taskId: string,
    @Body(new ZodPipe(commentInputSchema)) input: CommentInput
  ) {
    return this.work.addComment(scope, taskId, input)
  }
  @Get("tasks/:taskId/subtasks")
  @Allow("read")
  listSubtasks(
    @WorkspaceScope() scope: Scope,
    @Param("taskId") taskId: string
  ) {
    return this.work.listSubtasks(scope.workspaceId, taskId)
  }
  @Post("tasks/:taskId/subtasks")
  @Allow("write")
  addSubtask(
    @WorkspaceScope() scope: Scope,
    @Param("taskId") taskId: string,
    @Body(new ZodPipe(subtaskInputSchema)) input: SubtaskInput
  ) {
    return this.work.addSubtask(scope, taskId, input)
  }
  @Patch("tasks/:taskId/subtasks/:id")
  @Allow("write")
  updateSubtask(
    @WorkspaceScope() scope: Scope,
    @Param("taskId") taskId: string,
    @Param("id") id: string,
    @Body(new ZodPipe(subtaskPatchSchema)) patch: SubtaskPatch
  ) {
    return this.work.updateSubtask(scope.workspaceId, taskId, id, patch)
  }
  @Delete("tasks/:taskId/subtasks/:id")
  @Allow("write")
  @HttpCode(204)
  deleteSubtask(
    @WorkspaceScope() scope: Scope,
    @Param("taskId") taskId: string,
    @Param("id") id: string
  ) {
    return this.work.deleteSubtask(scope.workspaceId, taskId, id)
  }

  // Read state is the caller's own, so viewers may change it.
  @Get("notifications")
  @Allow("read")
  listNotifications(
    @WorkspaceScope() scope: Scope,
    @Query(new ZodPipe(pageQuerySchema))
    query: { page: number; pageSize: number }
  ) {
    return this.work.listNotifications(scope, query)
  }
  @Post("notifications/read-all")
  @Allow("read")
  @HttpCode(204)
  readAll(@WorkspaceScope() scope: Scope) {
    return this.work.readAll(scope)
  }
  @Patch("notifications/:id")
  @Allow("read")
  setRead(
    @WorkspaceScope() scope: Scope,
    @Param("id") id: string,
    @Body(new ZodPipe(readSchema)) body: { read: boolean }
  ) {
    return this.work.setRead(scope, id, body.read)
  }
}
