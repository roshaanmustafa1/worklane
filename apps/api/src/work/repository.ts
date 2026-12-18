import type {
  ActivityRecord,
  CommentRecord,
  ProjectRecord,
  SubtaskRecord,
  TaskRecord,
} from "@worklane/api-contracts"

/**
 * Storage for projects and tasks. Every method is scoped by workspace, so one
 * tenant can never address another's rows. Category 11 adds the database.
 */
export interface WorkRepository {
  listProjects(workspaceId: string): Promise<ProjectRecord[]>
  saveProject(project: ProjectRecord): Promise<void>
  deleteProject(workspaceId: string, id: string): Promise<void>
  /** In board order. */
  listTasks(workspaceId: string): Promise<TaskRecord[]>
  /** Writes all the tasks or none. New tasks go to the end. */
  saveTasks(tasks: TaskRecord[]): Promise<void>
  /** Places an existing task before another, or at the end. */
  placeTask(task: TaskRecord, beforeId?: string): Promise<void>
  /** For one task, or for the whole workspace. */
  listComments(workspaceId: string, taskId?: string): Promise<CommentRecord[]>
  addComment(comment: CommentRecord): Promise<void>
  listSubtasks(workspaceId: string, taskId?: string): Promise<SubtaskRecord[]>
  saveSubtask(subtask: SubtaskRecord): Promise<void>
  deleteSubtask(workspaceId: string, id: string): Promise<void>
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
  purge(workspaceId: string): Promise<void>
}
export const WORK_REPOSITORY = Symbol("WorkRepository")
