import type { WorkspaceSnapshot } from "@trueteams/api-contracts"
import { ApiRequestError, request } from "../../api/client"
import {
  localDay,
  widgets,
  type Change,
  type Dashboard,
  type DashboardProvider,
  type Member,
  type Workspace,
} from "../model"
import { notificationKinds, type Invitation } from "../modules"

type InvitationRow = {
  id: string
  email: string
  role: string | null
  status: string
  expiresAt: string
  createdAt?: string
}

let workspaces: Workspace[] = []
/** The last data loaded per workspace; edits send its versions back. */
const loaded = new Map<
  string,
  { snapshot: WorkspaceSnapshot; data: Dashboard }
>()
const listeners = new Map<string, Set<() => void>>()

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** Hidden widgets and muted notifications stay on this device. */
function localKey(workspace: string, viewer: string) {
  return "worklane:prefs:v1:" + workspace + ":" + viewer
}
function readLocal(workspace: string, viewer: string) {
  let saved: { hidden?: unknown; muted?: unknown } = {}
  try {
    saved = JSON.parse(
      localStorage.getItem(localKey(workspace, viewer)) ?? "{}"
    )
  } catch {
    // Damaged preferences fall back to the defaults.
  }
  const hidden = Array.isArray(saved.hidden) ? saved.hidden : []
  const muted = Array.isArray(saved.muted) ? saved.muted : []
  return {
    hidden: widgets.filter((w) => hidden.includes(w)),
    muted: notificationKinds.filter((k) => muted.includes(k)),
  }
}

async function fetchWorkspaces() {
  const list = await request<Workspace[]>("/api/auth/organization/list")
  workspaces = list.map(({ id, name }) => ({ id, name }))
}

async function load(id: string): Promise<Dashboard> {
  const workspace = workspaces.find((w) => w.id === id)
  if (!workspace) throw new Error("Unknown workspace")
  const [snapshot, invitations] = await Promise.all([
    request<WorkspaceSnapshot>("/api/v1/workspaces/" + id + "/snapshot"),
    // Only owners and admins may see who has been invited.
    request<InvitationRow[]>(
      "/api/auth/organization/list-invitations?organizationId=" + id
    ).catch((error): InvitationRow[] => {
      if (error instanceof ApiRequestError && error.status === 403) return []
      throw error
    }),
  ])
  const members: Member[] = snapshot.members.map((m) => ({
    id: m.userId,
    name: m.name,
    role: capital(m.role),
    ...(m.image ? { image: m.image } : {}),
  }))
  const viewer = members.find((m) => m.id === snapshot.viewerId)
  if (!viewer) throw new Error("Not a member of this workspace")
  const local = readLocal(id, viewer.id)
  const data: Dashboard = {
    workspace,
    members,
    viewer,
    hidden: local.hidden,
    preferences: { displayName: viewer.name, muted: local.muted },
    projects: snapshot.projects.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      accent: p.accent,
      archived: p.archived,
      members: p.memberIds,
      // An API from before lists existed sends none.
      lists: p.lists ?? [],
      listOwners: p.listOwners ?? {},
    })),
    tasks: snapshot.tasks.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      project: t.projectId,
      owner: t.assigneeId,
      helpers: t.coAssigneeIds,
      start: t.start,
      due: t.due,
      stage: t.stage,
      priority: t.priority,
      labels: t.labels,
      done: t.stage === "Done",
      subtasks: snapshot.subtasks
        .filter((s) => s.taskId === t.id)
        .map((s) => ({ id: s.id, title: s.title, done: s.done })),
      // An API from before files existed sends none.
      attachments: (snapshot.attachments ?? [])
        .filter((a) => a.taskId === t.id)
        .map((a) => ({ id: a.id, name: a.name, type: a.type, size: a.size })),
      comments: snapshot.comments
        .filter((c) => c.taskId === t.id)
        .map((c) => ({
          id: c.id,
          author: c.authorId,
          body: c.text,
          time: Date.parse(c.createdAt),
        })),
    })),
    activity: snapshot.activity.map((a) => ({
      id: a.id,
      actor: a.actorId,
      action: a.action === "commented" ? "commented on" : a.action,
      task: a.taskId,
      time: Date.parse(a.createdAt),
      read: a.read,
    })),
    invitations: invitations
      .filter(
        (i) =>
          i.status === "pending" &&
          // An expired one is hidden once the person has a newer link.
          (Date.parse(i.expiresAt) > Date.now() ||
            !invitations.some(
              (other) =>
                other.email === i.email &&
                other.status === "pending" &&
                Date.parse(other.expiresAt) > Date.now()
            ))
      )
      .map((i) => ({
        id: i.id,
        email: i.email,
        role: capital(i.role ?? "member") as Invitation["role"],
        time: Date.parse(i.createdAt ?? i.expiresAt),
        expired: Date.parse(i.expiresAt) <= Date.now(),
      })),
    documents: snapshot.documents.map((d) => ({
      id: d.id,
      title: d.title,
      body: d.body,
      project: d.projectId ?? "",
      updated: Date.parse(d.updatedAt),
    })),
    timeEntries: snapshot.time.map((e) => ({
      id: e.id,
      task: e.taskId,
      day: e.day,
      minutes: e.minutes,
      note: e.note,
    })),
    timer: snapshot.timer
      ? {
          task: snapshot.timer.taskId,
          started: Date.parse(snapshot.timer.startedAt),
        }
      : null,
    issues: snapshot.issues.map((i) => ({
      id: i.id,
      title: i.title,
      description: i.description,
      severity: i.severity,
      status: i.status,
      owner: i.assigneeId,
      project: i.projectId ?? "",
      task: i.taskId ?? "",
      created: Date.parse(i.createdAt),
    })),
    testCases: snapshot.tests.map((t) => ({
      id: t.id,
      title: t.title,
      steps: t.steps,
      project: t.projectId ?? "",
      result: t.result,
    })),
  }
  loaded.set(id, { snapshot, data })
  return data
}

const paths = {
  documents: "documents",
  timeEntries: "time-entries",
  issues: "issues",
  testCases: "test-cases",
} as const

/** Sends one change to the server. */
async function send(id: string, change: Change) {
  const current = loaded.get(id)
  if (!current) throw new Error("Workspace is not loaded")
  const { snapshot, data } = current
  const base = "/api/v1/workspaces/" + id
  const post = (path: string, body: unknown = {}) =>
    request(base + path, { body })
  const patch = (path: string, body: unknown) =>
    request(base + path, { method: "PATCH", body })
  const remove = (path: string) => request(base + path, { method: "DELETE" })
  const save = (path: string, item: string | undefined, body: object) =>
    item ? patch(path + "/" + item, body) : post(path, body)
  const version = (items: { id: string; version: number }[], item: string) => {
    const found = items.find((entry) => entry.id === item)
    if (!found) throw new ApiRequestError("This item no longer exists.", 404)
    return found.version
  }
  const task = (item: string, body: object) =>
    patch("/tasks/" + item, {
      version: version(snapshot.tasks, item),
      ...body,
    })

  switch (change.type) {
    case "create":
    case "edit": {
      const f = change.fields
      const body = {
        title: f.title,
        projectId: f.project,
        assigneeId: f.owner,
        due: f.due,
        ...(f.dueDefaulted && { dueDefaulted: true }),
        stage: f.stage,
        priority: f.priority,
        labels: f.labels.map((label) => label.trim()).filter(Boolean),
        ...(f.helpers && { coAssigneeIds: f.helpers }),
        ...(f.start !== undefined && { start: f.start }),
        ...(f.description !== undefined && { description: f.description }),
      }
      if (change.type === "edit") return task(change.id, body)
      const made = (await post("/tasks", body)) as { id: string }
      for (const title of f.checklist ?? [])
        await post("/tasks/" + made.id + "/subtasks", { title })
      for (const file of f.files ?? [])
        await post("/tasks/" + made.id + "/attachments", upload(file))
      return made
    }
    case "delete-task":
      return remove("/tasks/" + change.id)
    case "toggle": {
      const done = data.tasks.find((t) => t.id === change.id)?.done
      return task(change.id, { stage: done ? "To do" : "Done" })
    }
    case "schedule":
      return task(change.id, {
        due: change.due,
        ...(change.start ? { start: change.start } : {}),
      })
    case "move": {
      const column = data.tasks.filter(
        (t) => t.stage === change.stage && t.id !== change.id
      )
      const anchor = column.findIndex((t) => t.id === change.anchor)
      const before =
        anchor < 0 ? undefined : column[anchor + Number(!!change.after)]?.id
      return post("/tasks/" + change.id + "/move", {
        stage: change.stage,
        ...(before ? { beforeId: before } : {}),
      })
    }
    case "bulk": {
      const { stage, owner, priority } = change.fields
      return post("/tasks/bulk", {
        ids: change.ids,
        ...(stage ? { stage } : {}),
        ...(owner ? { assigneeId: owner } : {}),
        ...(priority ? { priority } : {}),
      })
    }
    case "description":
      return task(change.id, { description: change.description })
    case "comment":
      return post("/tasks/" + change.id + "/comments", { text: change.body })
    case "attach":
      for (const file of change.files)
        await post("/tasks/" + change.id + "/attachments", upload(file))
      return
    case "detach":
      return remove("/tasks/" + change.id + "/attachments/" + change.attachment)
    case "add-subtask":
      return post("/tasks/" + change.id + "/subtasks", { title: change.title })
    case "toggle-subtask": {
      const item = snapshot.subtasks.find((s) => s.id === change.subtask)
      return patch("/tasks/" + change.id + "/subtasks/" + change.subtask, {
        done: !item?.done,
      })
    }
    case "remove-subtask":
      return remove("/tasks/" + change.id + "/subtasks/" + change.subtask)
    case "add-list":
      return post("/projects/" + change.id + "/lists", { name: change.name })
    case "rename-list":
      return patch("/projects/" + change.id + "/lists", {
        name: change.name,
        newName: change.newName,
      })
    case "delete-list":
      return post("/projects/" + change.id + "/lists/delete", {
        name: change.name,
      })
    case "create-project":
    case "edit-project": {
      const { members, ...fields } = change.fields
      const body = { ...fields, ...(members && { memberIds: members }) }
      return change.type === "create-project"
        ? post("/projects", body)
        : patch("/projects/" + change.id, body)
    }
    case "archive-project":
      return patch("/projects/" + change.id, { archived: change.archived })
    case "delete-project":
      return remove("/projects/" + change.id)
    case "invite":
      return request("/api/auth/organization/invite-member", {
        body: {
          email: change.email.trim(),
          role: change.role.toLowerCase(),
          organizationId: id,
        },
      })
    case "remove":
      return change.collection === "invitations"
        ? request("/api/auth/organization/cancel-invitation", {
            body: { invitationId: change.id },
          })
        : remove("/" + paths[change.collection] + "/" + change.id)
    case "save-document": {
      const { title, body, project } = change.fields
      return save("/documents", change.id, {
        title,
        body,
        projectId: project || null,
        ...(change.id
          ? { version: version(snapshot.documents, change.id) }
          : {}),
      })
    }
    case "save-time": {
      const { task: taskId, day, minutes, note } = change.fields
      return save("/time-entries", change.id, {
        taskId,
        day,
        minutes,
        note,
      })
    }
    case "save-issue": {
      const f = change.fields
      return save("/issues", change.id, {
        title: f.title,
        description: f.description,
        severity: f.severity,
        status: f.status,
        assigneeId: f.owner,
        projectId: f.project || null,
        taskId: f.task || null,
        ...(change.id ? { version: version(snapshot.issues, change.id) } : {}),
      })
    }
    case "save-test": {
      const { title, steps, project } = change.fields
      return save("/test-cases", change.id, {
        title,
        steps,
        projectId: project || null,
      })
    }
    case "test-result":
      return patch("/test-cases/" + change.id, { result: change.result })
    case "start-timer":
      return post("/timer", { taskId: change.task })
    case "stop-timer":
      return post("/timer/stop", { day: localDay() })
    case "discard-timer":
      return remove("/timer")
    case "set-read":
      return patch("/notifications/" + change.id, { read: change.read })
    case "read":
      return post("/notifications/read-all")
    case "layout":
    case "preferences": {
      if (
        change.type === "preferences" &&
        !change.preferences.displayName.trim()
      )
        throw new ApiRequestError("Enter your name.", 400)
      const local = readLocal(id, data.viewer.id)
      if (change.type === "layout") local.hidden = change.hidden
      else local.muted = change.preferences.muted
      localStorage.setItem(localKey(id, data.viewer.id), JSON.stringify(local))
      if (change.type !== "preferences") return
      const name = change.preferences.displayName.trim()
      if (name !== data.viewer.name)
        await request("/api/auth/update-user", { body: { name } })
      return
    }
  }
}

export const apiProvider: DashboardProvider = {
  async connect() {
    const session = await request("/api/auth/get-session")
    if (!session) throw new ApiRequestError("Sign in to continue.", 401)
    await fetchWorkspaces()
  },
  listWorkspaces: () => workspaces,
  async createWorkspace(name) {
    const slug =
      (name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "workspace") +
      "-" +
      crypto.randomUUID().slice(0, 8)
    const created = await request<Workspace>("/api/auth/organization/create", {
      body: { name: name.trim(), slug },
    })
    await fetchWorkspaces()
    return { id: created.id, name: created.name }
  },
  async renameWorkspace(id, name) {
    await request("/api/auth/organization/update", {
      body: { organizationId: id, data: { name: name.trim() } },
    })
    await fetchWorkspaces()
  },
  async deleteWorkspace(id) {
    await request("/api/auth/organization/delete", {
      body: { organizationId: id },
    })
    loaded.delete(id)
    await fetchWorkspaces()
  },
  load,
  async update(id, change) {
    try {
      await send(id, change)
    } catch (error) {
      // Someone else changed it first: show what the server has now.
      if (error instanceof ApiRequestError && error.status === 409)
        listeners.get(id)?.forEach((refresh) => refresh())
      throw error
    }
    return load(id)
  },
  async reset() {},
  subscribe(id, onChange) {
    const set = listeners.get(id) ?? new Set()
    listeners.set(id, set.add(onChange))
    const visible = () => {
      if (document.visibilityState === "visible") onChange()
    }
    document.addEventListener("visibilitychange", visible)
    return () => {
      set.delete(onChange)
      document.removeEventListener("visibilitychange", visible)
    }
  },
}

/** The API wants the base64 after the "data:...," prefix. */
const upload = (file: { name: string; url: string }) => ({
  name: file.name,
  data: file.url.slice(file.url.indexOf(",") + 1),
})
