import {
  accents,
  localDay,
  priorities,
  stagesOf,
  widgets,
  type Activity,
  type Dashboard,
  type Member,
  type Project,
  type Task,
  type Workspace,
} from "../model"
import { makeDemo } from "./fixtures"
import { boardDefaults } from "./task-fields"
import { normalizeModules } from "./module-storage"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}
function records(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.filter(isRecord) : []
}
function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback
}
function time(value: unknown): number {
  return typeof value === "number" && Number.isFinite(new Date(value).getTime())
    ? value
    : 0
}

const RECOVERED: Project = {
  id: "recovered",
  name: "Recovered tasks",
  description: "",
  accent: "warning",
  archived: false,
}

function normalizeProjects(saved: unknown, fallback: Project[]): Project[] {
  if (!Array.isArray(saved)) return fallback
  const seen = new Set<string>()
  return records(saved).flatMap((item) => {
    const id = text(item.id)
    const name = text(item.name).trim()
    if (!id || !name || seen.has(id)) return []
    seen.add(id)
    return [
      {
        id,
        name,
        description: text(item.description),
        accent: accents.find((a) => a === item.accent) ?? "info",
        archived: item.archived === true,
        ...(Array.isArray(item.members) && {
          members: item.members.filter((m) => typeof m === "string"),
        }),
        ...(Array.isArray(item.lists) && {
          lists: item.lists.filter((l): l is string => typeof l === "string"),
        }),
        ...(typeof item.listOwners === "object" &&
          item.listOwners !== null && {
            listOwners: Object.fromEntries(
              Object.entries(item.listOwners).filter(
                (entry): entry is [string, string] =>
                  typeof entry[1] === "string"
              )
            ),
          }),
      },
    ]
  })
}

function isDay(day: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(new Date(day + "T12:00:00").getTime())
  )
}

function normalizeTask(
  saved: Record<string, unknown>,
  index: number,
  demo: Dashboard
): Task | null {
  const id = text(saved.id)
  if (!id) return null
  const title = text(saved.title).trim() || "Untitled task"
  const owning = demo.projects.find((p) => p.id === saved.project)
  const stage = stagesOf(owning).find((s) => s === saved.stage)
  const done = stage ? stage === "Done" : saved.done === true
  const defaults = boardDefaults(done, title, index)
  const savedDue = text(saved.due)
  const due = isDay(savedDue) ? savedDue : localDay()
  const start = text(saved.start)
  return {
    id,
    title,
    project:
      demo.projects.find((p) => p.id === saved.project)?.id ??
      demo.projects[0]?.id ??
      RECOVERED.id,
    owner: demo.members.find((m) => m.id === saved.owner)?.id ?? demo.viewer.id,
    ...(Array.isArray(saved.helpers) && {
      helpers: saved.helpers.filter((id): id is string =>
        demo.members.some((m) => m.id === id)
      ),
    }),
    due,
    start: isDay(start) && start <= due ? start : due,
    stage: stage ?? defaults.stage,
    done,
    priority: priorities.find((p) => p === saved.priority) ?? defaults.priority,
    labels: Array.isArray(saved.labels)
      ? saved.labels.filter((l): l is string => typeof l === "string")
      : defaults.labels,
    description: text(saved.description),
    subtasks: records(saved.subtasks)
      .filter((item) => text(item.id) && text(item.title))
      .map((item) => ({
        id: text(item.id),
        title: text(item.title),
        done: item.done === true,
      })),
    attachments: records(saved.attachments)
      .filter((item) => text(item.id) && text(item.name))
      .map((item) => ({
        id: text(item.id),
        name: text(item.name),
        type: text(item.type),
        size: Number(item.size) || 0,
        // Only inline data: a remote address could track who opens it.
        ...(text(item.url).startsWith("data:") && { url: text(item.url) }),
      })),
    comments: records(saved.comments)
      .filter((item) => text(item.id) && text(item.body))
      .map((item) => ({
        id: text(item.id),
        author: text(item.author),
        body: text(item.body),
        time: time(item.time),
      })),
  }
}

/**
 * Turns saved JSON into a complete Dashboard. Missing or invalid fields get
 * defaults; data that cannot be identified as this workspace's throws.
 * Members and viewer are fixed demo data, so they come from fixtures.
 */
export function normalize(saved: unknown, workspace: Workspace): Dashboard {
  if (
    !isRecord(saved) ||
    !isRecord(saved.workspace) ||
    saved.workspace.id !== workspace.id ||
    !Array.isArray(saved.tasks)
  )
    throw new Error("Unreadable saved data")
  const seed = makeDemo(workspace)
  const demo = {
    ...seed,
    projects: normalizeProjects(saved.projects, seed.projects),
  }
  const tasks = records(saved.tasks).flatMap((task, i) => {
    const normalized = normalizeTask(task, i, demo)
    return normalized ? [normalized] : []
  })
  const activity: Activity[] = records(saved.activity)
    .map((entry) => ({
      id: text(entry.id),
      actor: text(entry.actor),
      action: text(entry.action),
      task: text(entry.task),
      time: time(entry.time),
      read: entry.read === true,
    }))
    .filter(
      (entry) =>
        entry.id &&
        demo.members.some((m) => m.id === entry.actor) &&
        tasks.some((t) => t.id === entry.task)
    )
  const hidden: unknown[] = Array.isArray(saved.hidden) ? saved.hidden : []
  if (!demo.projects.length && tasks.length) demo.projects = [RECOVERED]
  const modules = normalizeModules(saved, demo.members, tasks)
  const name = modules.preferences.displayName
  const rename = (m: Member) =>
    name && m.id === demo.viewer.id ? { ...m, name } : m
  return {
    ...demo,
    ...modules,
    viewer: rename(demo.viewer),
    members: demo.members.map(rename),
    tasks,
    activity,
    hidden: widgets.filter((widget) => hidden.includes(widget)),
  }
}
