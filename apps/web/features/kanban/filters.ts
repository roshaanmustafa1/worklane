import {
  assigneesOf,
  localDay,
  priorities,
  type Task,
} from "../dashboard/model"

export const defaults = {
  query: "",
  project: "",
  owner: "",
  priority: "",
  label: "",
  due: "",
  stage: "",
  sort: "Manual",
}
export type Filters = typeof defaults

/** keep is the card being edited, which stays visible under any filter. */
export function filterTasks(tasks: Task[], f: Filters, keep?: string) {
  const today = localDay()
  const matches = (t: Task) =>
    (!f.project || t.project === f.project) &&
    (!f.owner || assigneesOf(t).includes(f.owner)) &&
    (!f.priority || t.priority === f.priority) &&
    (!f.stage || t.stage === f.stage) &&
    (!f.label || t.labels.includes(f.label)) &&
    (!f.due ||
      (f.due === "Today"
        ? t.due === today
        : f.due === "Overdue"
          ? !t.done && t.due < today
          : t.due >= today && t.due <= localDay(6))) &&
    t.title.toLowerCase().includes(f.query.trim().toLowerCase())
  const visible = tasks.filter((t) => t.id === keep || matches(t))
  if (f.sort === "Due date") visible.sort((a, b) => a.due.localeCompare(b.due))
  if (f.sort === "Priority")
    visible.sort(
      (a, b) => priorities.indexOf(a.priority) - priorities.indexOf(b.priority)
    )
  if (f.sort === "Title") visible.sort((a, b) => a.title.localeCompare(b.title))
  return visible
}
