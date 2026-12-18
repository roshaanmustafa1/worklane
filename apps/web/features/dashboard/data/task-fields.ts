import {
  priorities,
  stages,
  type Change,
  type CollaborationChange,
  type ProjectChange,
  type Dashboard,
  type Task,
  type TaskFields,
} from "../model"
import { ValidationError } from "./errors"
import type { ModuleChange } from "../modules"

function seedLabel(title: string) {
  if (/test|qa|check|audit/i.test(title)) return "QA"
  if (/launch|campaign|email|photography/i.test(title)) return "Marketing"
  if (/wireframe|icon|screenshot|design|prototype|splash/i.test(title))
    return "Design"
  if (/copy|content|summary|brief/i.test(title)) return "Content"
  return "Product"
}
export function boardDefaults(
  done: boolean,
  title: string,
  index: number
): Pick<TaskFields, "stage" | "priority" | "labels"> {
  return {
    stage: done ? "Done" : stages[index % 3]!,
    priority: priorities[(index + Math.floor(index / 3)) % priorities.length]!,
    labels: [seedLabel(title)],
  }
}

function isCalendarDay(day: string) {
  const date = new Date(day + "T12:00:00Z")
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day
  )
}

type TaskChange = Exclude<
  Change,
  | { type: "read" | "layout" | "bulk" }
  | CollaborationChange
  | ProjectChange
  | ModuleChange
>
function makeTask(
  data: Dashboard,
  id: string,
  fields: TaskFields,
  currentProject?: string
): Task {
  const title = fields.title.trim()
  if (
    !title ||
    title.length > 120 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(fields.due) ||
    !isCalendarDay(fields.due) ||
    fields.labels.join(", ").length > 180 ||
    !stages.includes(fields.stage) ||
    !priorities.includes(fields.priority) ||
    !data.projects.some(
      (p) => p.id === fields.project && (!p.archived || p.id === currentProject)
    ) ||
    !data.members.some((m) => m.id === fields.owner)
  )
    throw new ValidationError(
      !title || title.length > 120
        ? "Enter a task name of up to 120 characters."
        : fields.labels.join(", ").length > 180
          ? "Keep labels under 180 characters."
          : "Check the task details, including the due date."
    )
  return {
    ...fields,
    labels: [
      ...new Set(fields.labels.map((label) => label.trim()).filter(Boolean)),
    ],
    id,
    title,
    start: fields.due,
    done: fields.stage === "Done",
    description: "",
    subtasks: [],
    comments: [],
  }
}

export function changeTask(data: Dashboard, change: TaskChange) {
  if (change.type === "create") {
    const task = makeTask(data, crypto.randomUUID(), change.fields)
    return { task, tasks: [task, ...data.tasks], action: "created" }
  }
  const previous = data.tasks.find((t) => t.id === change.id)
  if (!previous) throw new Error("Unknown task")
  const fields: TaskFields =
    change.type === "edit"
      ? change.fields
      : change.type === "schedule"
        ? { ...previous, due: change.due }
        : {
            ...previous,
            stage:
              change.type === "move"
                ? change.stage
                : previous.done
                  ? "To do"
                  : "Done",
          }
  const made = makeTask(data, previous.id, fields, previous.project)
  const requested = change.type === "schedule" ? change.start : undefined
  if (
    requested !== undefined &&
    (!isCalendarDay(requested) || requested > made.due)
  )
    throw new ValidationError(
      "The start date must be on or before the due date."
    )
  const task = {
    ...made,
    start: requested ?? (previous.start < made.due ? previous.start : made.due),
    description: previous.description,
    subtasks: previous.subtasks,
    comments: previous.comments,
  }
  let tasks = data.tasks.map((t) => (t.id === task.id ? task : t))
  // A card that changes column goes to the end of it, as a drag does.
  if (change.type === "move" || previous.stage !== task.stage) {
    tasks = data.tasks.filter((t) => t.id !== task.id)
    const index =
      change.type === "move"
        ? tasks.findIndex(
            (t) => t.id === change.anchor && t.stage === task.stage
          )
        : -1
    tasks.splice(
      index < 0
        ? tasks.length
        : index + Number(change.type === "move" && !!change.after),
      0,
      task
    )
  }
  const action =
    change.type === "schedule"
      ? "rescheduled"
      : previous.done !== task.done
        ? task.done
          ? "completed"
          : "reopened"
        : previous.stage !== task.stage
          ? "moved to " + task.stage + " ·"
          : change.type === "move"
            ? "reordered"
            : "edited"
  return { task, tasks, action }
}
