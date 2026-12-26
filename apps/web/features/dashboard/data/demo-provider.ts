import { changeTask } from "./task-fields"
import { changeCollaboration } from "../../tasks/data/collaboration"
import { changeProject } from "./projects"
import { changeModule, isModuleChange } from "./modules"
import { canManage } from "../modules"
import { ValidationError } from "./errors"
import { makeDemo } from "./fixtures"
import {
  REGISTRY_KEY,
  addWorkspace,
  dropWorkspace,
  listWorkspaces,
  setWorkspaceName,
} from "./workspaces"
import { normalize } from "./storage"
import type { Dashboard, DashboardProvider, Change } from "../model"

const ACTIVITY_LIMIT = 500
const key = (id: string) => "worklane:demo:v1:" + id
function hasTimer(id: string) {
  try {
    return Boolean(JSON.parse(localStorage.getItem(key(id)) ?? "{}").timer)
  } catch {
    return false
  }
}
function read(id: string) {
  const workspace = listWorkspaces().find((w) => w.id === id)
  if (!workspace) throw new Error("Unknown workspace")
  const saved = localStorage.getItem(key(id))
  if (!saved) {
    const data = makeDemo(workspace)
    localStorage.setItem(key(id), JSON.stringify(data))
    return data
  }
  return normalize(JSON.parse(saved), workspace)
}
function apply(data: Dashboard, change: Change): Dashboard {
  // All selected tasks change in one write; any invalid one rejects them all.
  if (change.type === "bulk")
    return change.ids.reduce((next, id) => {
      const task = next.tasks.find((t) => t.id === id)
      if (!task) return next
      const fields = { ...task, ...change.fields }
      const changed =
        fields.stage !== task.stage ||
        fields.owner !== task.owner ||
        fields.priority !== task.priority
      return changed ? apply(next, { type: "edit", id, fields }) : next
    }, data)
  if (isModuleChange(change)) return changeModule(data, change)
  if (change.type === "delete-task") return deleteTask(data, change.id)
  if (change.type === "layout") return { ...data, hidden: change.hidden }
  if (change.type === "read")
    return {
      ...data,
      activity: data.activity.map((entry) => ({ ...entry, read: true })),
    }
  if (
    change.type === "add-list" ||
    change.type === "rename-list" ||
    change.type === "delete-list" ||
    change.type === "create-project" ||
    change.type === "edit-project" ||
    change.type === "archive-project" ||
    change.type === "delete-project"
  )
    return changeProject(data, change)
  const { task, tasks, action } =
    change.type === "description" ||
    change.type === "comment" ||
    change.type === "add-subtask" ||
    change.type === "toggle-subtask" ||
    change.type === "remove-subtask" ||
    change.type === "attach" ||
    change.type === "detach"
      ? changeCollaboration(data, change)
      : changeTask(data, change)
  const entry = {
    id: crypto.randomUUID(),
    actor: data.viewer.id,
    task: task.id,
    action,
    time: Date.now(),
    read: true,
  }
  return {
    ...data,
    tasks,
    activity: [entry, ...data.activity].slice(0, ACTIVITY_LIMIT),
  }
}
/** What the server removes with a task; issues stay, without their link. */
function deleteTask(data: Dashboard, id: string): Dashboard {
  if (!canManage(data.viewer.role))
    throw new ValidationError("Your role does not allow this.")
  if (!data.tasks.some((task) => task.id === id))
    throw new ValidationError("This task no longer exists.")
  return {
    ...data,
    tasks: data.tasks.filter((task) => task.id !== id),
    activity: data.activity.filter((entry) => entry.task !== id),
    timeEntries: data.timeEntries.filter((entry) => entry.task !== id),
    timer: data.timer?.task === id ? null : data.timer,
    issues: data.issues.map((issue) =>
      issue.task === id ? { ...issue, task: "" } : issue
    ),
  }
}
export const demoProvider: DashboardProvider = {
  listWorkspaces,
  async createWorkspace(name) {
    return addWorkspace(name)
  },
  async renameWorkspace(id, name) {
    setWorkspaceName(id, name)
  },
  async deleteWorkspace(id) {
    dropWorkspace(id)
    localStorage.removeItem(key(id))
    localStorage.removeItem(key(id) + ":backup")
  },
  async load(id) {
    return read(id)
  },
  async update(id, change) {
    if (
      change.type === "start-timer" &&
      listWorkspaces().some((w) => w.id !== id && hasTimer(w.id))
    )
      throw new ValidationError("A timer is running in another workspace.")
    const next = apply(read(id), change)
    localStorage.setItem(key(id), JSON.stringify(next))
    return read(id)
  },
  async reset(id) {
    const saved = localStorage.getItem(key(id))
    localStorage.removeItem(key(id))
    // Keep the unreadable value for manual recovery, if there is room for it.
    if (saved)
      try {
        localStorage.setItem(key(id) + ":backup", saved)
      } catch {}
  },
  subscribe(id, onChange) {
    function listener(event: StorageEvent) {
      if (event.key === key(id) || event.key === REGISTRY_KEY) onChange()
    }
    window.addEventListener("storage", listener)
    return () => window.removeEventListener("storage", listener)
  },
}
