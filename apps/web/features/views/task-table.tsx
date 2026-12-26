import { Reveal } from "@/components/ui/reveal"
import { useState } from "react"
import { ArrowDown, ArrowUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import { useToast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../dashboard/context"
import { formatDay } from "../dashboard/dates"
import {
  localDay,
  priorities,
  stages,
  stagesOf,
  type BulkFields,
  type Task,
} from "../dashboard/model"
import { Empty } from "../dashboard/shared"
import { BoardToolbar } from "../kanban/board-toolbar"
import { defaults, filterTasks } from "../kanban/filters"
import { useTranslation } from "react-i18next"

const columns = [
  "Task",
  "Project",
  "Status",
  "Assignee",
  "Priority",
  "Due",
  "Labels",
] as const
type Column = (typeof columns)[number]
type Sort = { column: Column; descending: boolean }
const PREFERENCES = "worklane:ui:task-table"

function preferences(): { hidden: Column[]; compact: boolean } {
  try {
    const saved = JSON.parse(localStorage.getItem(PREFERENCES) ?? "{}")
    return {
      hidden: columns.filter(
        (c) => c !== "Task" && saved.hidden?.includes(c) === true
      ),
      compact: saved.compact === true,
    }
  } catch {
    return { hidden: [], compact: false }
  }
}

export function TaskTable({ project }: { project?: string | undefined }) {
  const { t: tr } = useTranslation()
  const { data, open, save } = useWorkspace()
  const toast = useToast()
  const [filters, setFilters] = useState(defaults)
  const [sort, setSort] = useState<Sort>({ column: "Due", descending: false })
  const [view, setView] = useState(preferences)
  const [selected, setSelected] = useState<string[]>([])
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)

  function cell(task: Task, column: Column): string {
    if (column === "Task") return task.title
    if (column === "Project")
      return data.projects.find((p) => p.id === task.project)?.name ?? ""
    if (column === "Status") return task.stage
    if (column === "Assignee")
      return data.members.find((m) => m.id === task.owner)?.name ?? ""
    if (column === "Priority") return task.priority
    if (column === "Due") return task.due
    return task.labels.join(", ")
  }
  function compare(a: Task, b: Task) {
    if (sort.column === "Status") {
      const order = stagesOf(...data.projects)
      return order.indexOf(a.stage) - order.indexOf(b.stage)
    }
    if (sort.column === "Priority")
      return priorities.indexOf(a.priority) - priorities.indexOf(b.priority)
    return cell(a, sort.column).localeCompare(cell(b, sort.column))
  }
  const rows = filterTasks(data.tasks, {
    ...filters,
    project: project ?? filters.project,
  }).sort((a, b) => compare(a, b) * (sort.descending ? -1 : 1))
  // Bulk actions only ever reach rows that are on screen.
  const chosen = rows.filter((t) => selected.includes(t.id)).map((t) => t.id)
  const visible = columns.filter((c) => !view.hidden.includes(c))
  function remember(next: typeof view) {
    setView(next)
    try {
      localStorage.setItem(PREFERENCES, JSON.stringify(next))
    } catch {
      // The choice still applies until the page is closed.
    }
  }
  async function apply(fields: BulkFields) {
    setPending(true)
    setError("")
    const message = await save({ type: "bulk", ids: chosen, fields }, true)
    setPending(false)
    if (message) setError(message)
    else {
      toast.add({ title: tr("updatedTasks", { count: chosen.length }) })
      setSelected([])
    }
  }
  function toggle(id: string, on: boolean) {
    setSelected(on ? [...selected, id] : selected.filter((x) => x !== id))
  }
  return (
    <>
      <BoardToolbar
        filters={filters}
        onChange={setFilters}
        table
        fixedProject={Boolean(project)}
      />
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <div className="flex rounded-full border bg-muted p-1">
          {[false, true].map((compact) => (
            <Button
              key={String(compact)}
              variant="ghost"
              size="xs"
              aria-pressed={view.compact === compact}
              onClick={() => remember({ ...view, compact })}
              className="aria-pressed:bg-card aria-pressed:shadow-xs"
            >
              {compact ? tr("Compact") : tr("Comfortable")}
            </Button>
          ))}
        </div>
        <details>
          <summary className="cursor-pointer">{tr("Columns")}</summary>
          <fieldset className="mt-2 flex flex-wrap gap-3">
            <legend className="sr-only">{tr("Visible columns")}</legend>
            {columns.slice(1).map((column) => (
              <label key={column} className="flex gap-1.5">
                <input
                  type="checkbox"
                  className="accent-primary"
                  checked={!view.hidden.includes(column)}
                  onChange={(event) =>
                    remember({
                      ...view,
                      hidden: event.target.checked
                        ? view.hidden.filter((c) => c !== column)
                        : [...view.hidden, column],
                    })
                  }
                />
                {tr(column)}
              </label>
            ))}
          </fieldset>
        </details>
        <label className="ms-auto flex items-center gap-2">
          {tr("Sort by")}
          <Select
            value={sort.column}
            onChange={(event) =>
              setSort({
                ...sort,
                column:
                  columns.find((c) => c === event.target.value) ?? sort.column,
              })
            }
          >
            {columns.map((c) => (
              <option key={c} value={c}>
                {tr(c)}
              </option>
            ))}
          </Select>
        </label>
        <Button
          variant="outline"
          size="icon"
          aria-label={
            sort.descending ? tr("Sorted descending") : tr("Sorted ascending")
          }
          onClick={() => setSort({ ...sort, descending: !sort.descending })}
        >
          {sort.descending ? <ArrowDown /> : <ArrowUp />}
        </Button>
      </div>
      <Reveal open={chosen.length > 0}>
        <div
          role="group"
          aria-label={tr("Bulk actions")}
          className="flex flex-wrap items-center gap-2 rounded-2xl border border-ring bg-card p-3 text-sm"
        >
          <span className="font-medium">
            {chosen.length} {tr("selected")}
          </span>
          <Select
            aria-label={tr("Set status")}
            value=""
            disabled={pending}
            onChange={(e) => {
              const stage = stages.find((s) => s === e.target.value)
              if (stage) void apply({ stage })
            }}
          >
            <option value="">{tr("Set status…")}</option>
            {stages.map((s) => (
              <option key={s} value={s}>
                {tr(s)}
              </option>
            ))}
          </Select>
          <Select
            aria-label={tr("Set assignee")}
            value=""
            disabled={pending}
            onChange={(e) => {
              if (e.target.value) void apply({ owner: e.target.value })
            }}
          >
            <option value="">{tr("Set assignee…")}</option>
            {data.members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Select>
          <Select
            aria-label={tr("Set priority")}
            value=""
            disabled={pending}
            onChange={(e) => {
              const priority = priorities.find((p) => p === e.target.value)
              if (priority) void apply({ priority })
            }}
          >
            <option value="">{tr("Set priority…")}</option>
            {priorities.map((p) => (
              <option key={p} value={p}>
                {tr(p)}
              </option>
            ))}
          </Select>
          <Button variant="ghost" size="sm" onClick={() => setSelected([])}>
            {tr("Clear selection")}
          </Button>
        </div>
      </Reveal>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <p role="status" className="text-xs text-muted-foreground">
        {rows.length} {tr("of")} {data.tasks.length} {tr("tasks")}
      </p>
      {!rows.length ? (
        <Empty>
          {data.tasks.length
            ? tr("No tasks match these filters.")
            : tr("No tasks yet. Add one to get started.")}
        </Empty>
      ) : view.compact ? (
        <ul className="stagger divide-y rounded-2xl border bg-card shadow-panel">
          {rows.map((task) => (
            <li key={task.id} className="flex items-start gap-3 p-3 text-sm">
              <input
                type="checkbox"
                className="mt-1 size-4 accent-primary"
                aria-label={tr("Select {{name}}", { name: task.title })}
                checked={selected.includes(task.id)}
                onChange={(e) => toggle(task.id, e.target.checked)}
              />
              <div className="min-w-0 space-y-1">
                <button
                  className="cursor-pointer text-start font-medium wrap-anywhere hover:text-primary"
                  onClick={() => open(task)}
                >
                  {task.title}
                </button>
                <p className="text-xs wrap-anywhere text-muted-foreground">
                  {visible
                    .slice(1)
                    .map((column) =>
                      column === "Due"
                        ? tr("Due") +
                          " " +
                          formatDay(task.due, {
                            month: "short",
                            day: "numeric",
                          })
                        : column === "Status" || column === "Priority"
                          ? tr(cell(task, column))
                          : cell(task, column)
                    )
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div
          className="overflow-x-auto rounded-2xl border bg-card shadow-panel"
          role="region"
          aria-label={tr("Task table")}
          tabIndex={0}
        >
          <table className="w-full text-start text-sm">
            <thead>
              <tr className="border-b">
                <th className="w-10 p-3">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    aria-label={tr("Select all shown tasks")}
                    checked={chosen.length === rows.length}
                    ref={(box) => {
                      if (box)
                        box.indeterminate =
                          chosen.length > 0 && chosen.length < rows.length
                    }}
                    onChange={(e) =>
                      setSelected(e.target.checked ? rows.map((t) => t.id) : [])
                    }
                  />
                </th>
                {visible.map((column) => (
                  <th
                    key={column}
                    scope="col"
                    className="p-3 text-start whitespace-nowrap"
                    aria-sort={
                      sort.column === column
                        ? sort.descending
                          ? "descending"
                          : "ascending"
                        : "none"
                    }
                  >
                    <button
                      className="cursor-pointer font-semibold hover:text-primary"
                      onClick={() =>
                        setSort({
                          column,
                          descending:
                            sort.column === column && !sort.descending,
                        })
                      }
                    >
                      {tr(column)}
                      {sort.column === column &&
                        (sort.descending ? " ↓" : " ↑")}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((task) => (
                <tr
                  key={task.id}
                  className={cn(
                    "border-b last:border-0",
                    selected.includes(task.id) && "bg-accent/40"
                  )}
                >
                  <td className="p-3">
                    <input
                      type="checkbox"
                      className="size-4 accent-primary"
                      aria-label={tr("Select {{name}}", { name: task.title })}
                      checked={selected.includes(task.id)}
                      onChange={(e) => toggle(task.id, e.target.checked)}
                    />
                  </td>
                  {visible.map((column) => (
                    <td
                      key={column}
                      className={cn(
                        "p-3",
                        column === "Task"
                          ? "min-w-56 font-medium wrap-anywhere"
                          : "whitespace-nowrap text-muted-foreground",
                        column === "Due" &&
                          !task.done &&
                          task.due < localDay() &&
                          "text-destructive"
                      )}
                    >
                      {column === "Task" ? (
                        <button
                          className="cursor-pointer text-start hover:text-primary"
                          onClick={() => open(task)}
                        >
                          {task.title}
                        </button>
                      ) : column === "Due" ? (
                        (!task.done && task.due < localDay()
                          ? tr("Overdue") + " · "
                          : "") +
                        formatDay(task.due, { month: "short", day: "numeric" })
                      ) : (
                        cell(task, column)
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
