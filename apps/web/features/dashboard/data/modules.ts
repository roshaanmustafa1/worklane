import type { Dashboard } from "../model"
import {
  inviteRoles,
  issueStatuses,
  severities,
  testResults,
  type ModuleChange,
} from "../modules"
import { toDay } from "../dates"
import { ValidationError } from "./errors"

const changeTypes: ModuleChange["type"][] = [
  "invite",
  "save-document",
  "save-time",
  "save-issue",
  "save-test",
  "test-result",
  "remove",
  "start-timer",
  "stop-timer",
  "discard-timer",
  "set-read",
  "preferences",
]
export function isModuleChange(change: {
  type: string
}): change is ModuleChange {
  return (changeTypes as string[]).includes(change.type)
}

function required(value: string, limit: number, label: string): string {
  const text = value.trim()
  if (!text || text.length > limit)
    throw new ValidationError(
      "Enter " + label + " of up to " + limit + " characters."
    )
  return text
}
function optional(value: string, limit: number, label: string): string {
  if (value.length > limit)
    throw new ValidationError("The " + label + " is too long.")
  return value.trim()
}
function check(valid: boolean, message: string) {
  if (!valid) throw new ValidationError(message)
}
function knownProject(data: Dashboard, id: string) {
  check(!id || data.projects.some((p) => p.id === id), "Choose a project.")
}
function knownTask(data: Dashboard, id: string) {
  check(
    data.tasks.some((t) => t.id === id),
    "Choose a task."
  )
}
function upsert<T extends { id: string }>(
  items: T[],
  id: string | undefined,
  make: (previous: T | undefined) => T
): T[] {
  const previous = items.find((item) => item.id === id)
  if (id && !previous) throw new ValidationError("This item no longer exists.")
  const next = make(previous)
  return previous
    ? items.map((item) => (item.id === id ? next : item))
    : [next, ...items]
}

export function changeModule(data: Dashboard, change: ModuleChange): Dashboard {
  const newId = () => crypto.randomUUID()
  switch (change.type) {
    case "invite": {
      const email = change.email.trim().toLowerCase()
      check(
        email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
        "Enter a valid email address."
      )
      check(inviteRoles.includes(change.role), "Choose a role.")
      check(
        !data.invitations.some((i) => i.email === email),
        "This email already has a pending invitation."
      )
      const invitation = {
        id: newId(),
        email,
        role: change.role,
        time: Date.now(),
      }
      return { ...data, invitations: [invitation, ...data.invitations] }
    }
    case "save-document": {
      const { title, body, project } = change.fields
      knownProject(data, project)
      const fields = {
        title: required(title, 120, "a title"),
        body: optional(body, 20000, "document"),
        project,
      }
      return {
        ...data,
        documents: upsert(data.documents, change.id, () => ({
          ...fields,
          id: change.id ?? newId(),
          updated: Date.now(),
        })),
      }
    }
    case "save-time": {
      const { task, day, minutes, note } = change.fields
      knownTask(data, task)
      check(/^\d{4}-\d{2}-\d{2}$/.test(day), "Choose a date.")
      check(
        Number.isInteger(minutes) && minutes >= 1 && minutes <= 1440,
        "Enter between 1 and 1440 minutes."
      )
      const fields = { task, day, minutes, note: optional(note, 200, "note") }
      return {
        ...data,
        timeEntries: upsert(data.timeEntries, change.id, () => ({
          ...fields,
          id: change.id ?? newId(),
        })),
      }
    }
    case "save-issue": {
      const f = change.fields
      knownProject(data, f.project)
      if (f.task) knownTask(data, f.task)
      check(severities.includes(f.severity), "Choose a severity.")
      check(issueStatuses.includes(f.status), "Choose a status.")
      check(
        data.members.some((m) => m.id === f.owner),
        "Choose an assignee."
      )
      const fields = {
        ...f,
        title: required(f.title, 120, "a title"),
        description: optional(f.description, 5000, "description"),
      }
      return {
        ...data,
        issues: upsert(data.issues, change.id, (previous) => ({
          ...fields,
          id: change.id ?? newId(),
          created: previous?.created ?? Date.now(),
        })),
      }
    }
    case "save-test": {
      const { title, steps, project } = change.fields
      knownProject(data, project)
      const fields = {
        title: required(title, 120, "a title"),
        steps: optional(steps, 5000, "steps field"),
        project,
      }
      return {
        ...data,
        testCases: upsert(data.testCases, change.id, (previous) => ({
          ...fields,
          id: change.id ?? newId(),
          result: previous?.result ?? "Not run",
        })),
      }
    }
    case "test-result":
      check(testResults.includes(change.result), "Choose a result.")
      return {
        ...data,
        testCases: data.testCases.map((t) =>
          t.id === change.id ? { ...t, result: change.result } : t
        ),
      }
    case "remove":
      return {
        ...data,
        [change.collection]: data[change.collection].filter(
          (item) => item.id !== change.id
        ),
      }
    case "start-timer":
      knownTask(data, change.task)
      check(!data.timer, "Stop the running timer first.")
      return { ...data, timer: { task: change.task, started: Date.now() } }
    case "stop-timer": {
      const timer = data.timer
      if (!timer) throw new ValidationError("No timer is running.")
      const minutes = Math.round((Date.now() - timer.started) / 60000)
      const entry = {
        id: newId(),
        task: timer.task,
        day: toDay(new Date(timer.started)),
        minutes: Math.min(1440, Math.max(1, minutes)),
        note: "",
      }
      return {
        ...data,
        timer: null,
        timeEntries: [entry, ...data.timeEntries],
      }
    }
    case "discard-timer":
      return { ...data, timer: null }
    case "set-read":
      return {
        ...data,
        activity: data.activity.map((a) =>
          a.id === change.id ? { ...a, read: change.read } : a
        ),
      }
    case "preferences": {
      const preferences = {
        displayName: optional(change.preferences.displayName, 60, "name"),
        muted: change.preferences.muted,
      }
      return { ...data, preferences }
    }
  }
}
