import {
  emptyModules,
  inviteRoles,
  issueStatuses,
  notificationKinds,
  severities,
  testResults,
  type ModuleData,
} from "../modules"

type Saved = Record<string, unknown>

function isRecord(value: unknown): value is Saved {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}
function items(value: unknown): Saved[] {
  return Array.isArray(value)
    ? value.filter((v): v is Saved => isRecord(v) && typeof v.id === "string")
    : []
}
function text(value: unknown): string {
  return typeof value === "string" ? value : ""
}
function number(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0
}
function pick<T extends string>(
  options: readonly T[],
  value: unknown,
  fallback: T
): T {
  return options.find((o) => o === value) ?? fallback
}

/** Reads the module data, dropping anything that cannot be shown safely. */
export function normalizeModules(
  saved: Saved,
  members: { id: string }[],
  tasks: { id: string }[]
): ModuleData {
  const hasTask = (id: unknown) => tasks.some((t) => t.id === id)
  const timer = isRecord(saved.timer) ? saved.timer : null
  const preferences = isRecord(saved.preferences) ? saved.preferences : {}
  const muted: unknown[] = Array.isArray(preferences.muted)
    ? preferences.muted
    : []
  return {
    ...emptyModules(),
    invitations: items(saved.invitations).map((i) => ({
      id: text(i.id),
      email: text(i.email),
      role: pick(inviteRoles, i.role, "Member"),
      time: number(i.time),
    })),
    documents: items(saved.documents).map((d) => ({
      id: text(d.id),
      title: text(d.title) || "Untitled document",
      body: text(d.body),
      project: text(d.project),
      updated: number(d.updated),
    })),
    timeEntries: items(saved.timeEntries)
      .filter((e) => hasTask(e.task) && number(e.minutes) > 0)
      .map((e) => ({
        id: text(e.id),
        task: text(e.task),
        day: text(e.day),
        minutes: number(e.minutes),
        note: text(e.note),
      })),
    timer:
      timer && hasTask(timer.task) && number(timer.started) > 0
        ? { task: text(timer.task), started: number(timer.started) }
        : null,
    issues: items(saved.issues).map((i) => ({
      id: text(i.id),
      title: text(i.title) || "Untitled issue",
      description: text(i.description),
      severity: pick(severities, i.severity, "Medium"),
      status: pick(issueStatuses, i.status, "Open"),
      owner: members.find((m) => m.id === i.owner)?.id ?? members[0]?.id ?? "",
      project: text(i.project),
      task: hasTask(i.task) ? text(i.task) : "",
      created: number(i.created),
    })),
    testCases: items(saved.testCases).map((t) => ({
      id: text(t.id),
      title: text(t.title) || "Untitled test",
      steps: text(t.steps),
      project: text(t.project),
      result: pick(testResults, t.result, "Not run"),
    })),
    preferences: {
      displayName: text(preferences.displayName).slice(0, 60),
      muted: notificationKinds.filter((k) => muted.includes(k)),
    },
  }
}
