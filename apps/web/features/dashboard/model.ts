import { translate } from "@/lib/i18n"
import { currentLocale } from "@/lib/i18n"
import type { ModuleChange, ModuleData } from "./modules"

export type Member = {
  id: string
  name: string
  role: string
  /** A small data URL. */
  image?: string
}
export const accents = ["success", "info", "warning"] as const
export type ProjectFields = {
  name: string
  description: string
  accent: (typeof accents)[number]
  /** Ids of the people put on the project. Omitted keeps them as they are. */
  members?: string[]
}
export type Project = ProjectFields & {
  id: string
  archived: boolean
  /** Its own board columns, after the default ones. */
  lists?: string[]
  /** Who made each list: its name to a member id. */
  listOwners?: Record<string, string>
}
export type ProjectChange =
  | { type: "add-list"; id: string; name: string }
  | { type: "rename-list"; id: string; name: string; newName: string }
  | { type: "delete-list"; id: string; name: string }
  | { type: "create-project"; fields: ProjectFields }
  | { type: "edit-project"; id: string; fields: ProjectFields }
  | { type: "archive-project"; id: string; archived: boolean }
  | { type: "delete-project"; id: string }
export const stages = ["To do", "In progress", "In review", "Done"] as const
/** One of the default columns, or a project's own list. */
export type Stage = string
/** The default columns, then the lists of these projects. */
export function stagesOf(...projects: (Project | undefined)[]): Stage[] {
  return [
    ...new Set<string>([
      ...stages,
      ...projects.flatMap((project) => project?.lists ?? []),
    ]),
  ]
}
/** A project's own list is changed by whoever made it, or the owner. */
export function canChangeList(viewer: Member, project: Project, name: string) {
  return viewer.role === "Owner" || project.listOwners?.[name] === viewer.id
}
export const priorities = ["High", "Medium", "Low"] as const
export type Priority = (typeof priorities)[number]
export type TaskFields = {
  title: string
  project: string
  owner: string
  due: string
  /** No due date was picked, so the form filled one in. */
  dueDefaulted?: boolean
  stage: Stage
  priority: Priority
  labels: string[]
  /** People on the task besides the owner. */
  helpers?: string[]
  start?: string
  description?: string
  /** Titles of checklist items to create with a new task. */
  checklist?: string[]
  /** Images and documents to keep with a new task. */
  files?: NewFile[]
}
/** Everyone assigned to a task, the primary assignee first. */
export function assigneesOf(task: { owner: string; helpers?: string[] }) {
  return [...new Set([task.owner, ...(task.helpers ?? [])])]
}
/** Those added to a project, plus anyone with a task in it. */
export function projectMembers(data: Dashboard, projectId: string) {
  const added = data.projects.find((p) => p.id === projectId)?.members ?? []
  const busy = new Set(
    data.tasks.filter((t) => t.project === projectId).flatMap(assigneesOf)
  )
  return data.members.filter((m) => added.includes(m.id) || busy.has(m.id))
}
export type Task = Omit<
  TaskFields,
  "start" | "description" | "checklist" | "files"
> & {
  attachments?: TaskFile[]
  id: string
  /** First planned day, never after due. */
  start: string
  done: boolean
  description: string
  subtasks: Subtask[]
  comments: TaskComment[]
}
export type Subtask = { id: string; title: string; done: boolean }
/** url is a data address; the API serves a saved file's bytes separately. */
export type NewFile = {
  name: string
  type: string
  size: number
  url: string
}
export type TaskFile = Omit<NewFile, "url"> & { id: string; url?: string }
export type TaskComment = {
  id: string
  author: string
  body: string
  time: number
}
export type CollaborationChange =
  | { type: "description"; id: string; description: string }
  | { type: "comment"; id: string; body: string }
  | { type: "add-subtask"; id: string; title: string }
  | { type: "attach"; id: string; files: NewFile[] }
  | { type: "detach"; id: string; attachment: string }
  | { type: "toggle-subtask"; id: string; subtask: string }
  | { type: "remove-subtask"; id: string; subtask: string }
export type Activity = {
  id: string
  actor: string
  action: string
  task: string
  time: number
  read: boolean
}
export type Workspace = { id: string; name: string }
export type Widget =
  "Projects" | "My tasks" | "Upcoming deadlines" | "Recent activity" | "Team"
export const widgets: Widget[] = [
  "Projects",
  "My tasks",
  "Upcoming deadlines",
  "Recent activity",
  "Team",
]
export type Dashboard = ModuleData & {
  workspace: Workspace
  members: Member[]
  viewer: Member
  projects: Project[]
  tasks: Task[]
  activity: Activity[]
  hidden: Widget[]
}
export type BulkFields = Partial<
  Pick<TaskFields, "stage" | "owner" | "priority">
>
export type Change =
  | ModuleChange
  | { type: "schedule"; id: string; due: string; start?: string }
  | { type: "bulk"; ids: string[]; fields: BulkFields }
  | CollaborationChange
  | ProjectChange
  | { type: "delete-task"; id: string }
  | { type: "toggle"; id: string }
  | { type: "create"; fields: TaskFields }
  | { type: "edit"; id: string; fields: TaskFields }
  | { type: "move"; id: string; stage: Stage; anchor?: string; after?: boolean }
  | { type: "read" }
  | { type: "layout"; hidden: Widget[] }
export interface DashboardProvider {
  /** Signs in the data source and fetches the workspace list, if remote. */
  connect?(): Promise<void>
  listWorkspaces(): Workspace[]
  createWorkspace(name: string): Promise<Workspace>
  renameWorkspace(id: string, name: string): Promise<void>
  /** Removes a user-created workspace and its data. */
  deleteWorkspace(id: string): Promise<void>
  load(id: string): Promise<Dashboard>
  update(workspace: string, change: Change): Promise<Dashboard>
  /** Discards saved data so the next load starts from the demo seed. */
  reset(workspace: string): Promise<void>
  /** Reports changes made elsewhere, such as another tab. */
  subscribe(workspace: string, onChange: () => void): () => void
}
export function localDay(offset = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-")
}
export function dueLabel(day: string) {
  if (day === localDay()) return translate("Today")
  if (day === localDay(1)) return translate("Tomorrow")
  const date = new Date(day + "T12:00:00")
  return date.toLocaleDateString(currentLocale(), {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() !== new Date().getFullYear()
      ? { year: "numeric" }
      : {}),
  })
}
