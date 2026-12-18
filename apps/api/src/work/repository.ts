import type { ProjectRecord, TaskRecord } from "@worklane/api-contracts"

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
  purge(workspaceId: string): Promise<void>
}
export const WORK_REPOSITORY = Symbol("WorkRepository")
