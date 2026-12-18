import type { ProjectRecord, TaskRecord } from "@worklane/api-contracts"
import type { WorkRepository } from "./repository.js"

/** For development and tests only: data is lost when the process stops. */
export class MemoryWorkRepository implements WorkRepository {
  private projects: ProjectRecord[] = []
  private tasks: TaskRecord[] = []

  async listProjects(workspaceId: string) {
    return structuredClone(
      this.projects.filter((p) => p.workspaceId === workspaceId)
    )
  }
  async saveProject(project: ProjectRecord) {
    const index = this.projects.findIndex((p) => p.id === project.id)
    if (index < 0) this.projects.push(structuredClone(project))
    else this.projects[index] = structuredClone(project)
  }
  async deleteProject(workspaceId: string, id: string) {
    this.projects = this.projects.filter(
      (p) => p.workspaceId !== workspaceId || p.id !== id
    )
  }
  async listTasks(workspaceId: string) {
    return structuredClone(
      this.tasks.filter((t) => t.workspaceId === workspaceId)
    )
  }
  async saveTasks(tasks: TaskRecord[]) {
    for (const task of structuredClone(tasks)) {
      const index = this.tasks.findIndex((t) => t.id === task.id)
      if (index < 0) this.tasks.push(task)
      else this.tasks[index] = task
    }
  }
  async placeTask(task: TaskRecord, beforeId?: string) {
    this.tasks = this.tasks.filter((t) => t.id !== task.id)
    const index = this.tasks.findIndex(
      (t) => t.id === beforeId && t.workspaceId === task.workspaceId
    )
    this.tasks.splice(
      index < 0 ? this.tasks.length : index,
      0,
      structuredClone(task)
    )
  }
  async purge(workspaceId: string) {
    this.projects = this.projects.filter((p) => p.workspaceId !== workspaceId)
    this.tasks = this.tasks.filter((t) => t.workspaceId !== workspaceId)
  }
}
