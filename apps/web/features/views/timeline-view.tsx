import { useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../dashboard/context"
import { addDays, daysBetween, formatDay, weekStart } from "../dashboard/dates"
import { localDay } from "../dashboard/model"
import { Empty } from "../dashboard/shared"
import { ScheduleForm } from "./schedule-form"
import { useTranslation } from "react-i18next"

const bars = { success: "bg-success", info: "bg-info", warning: "bg-warning" }
const short = { month: "short", day: "numeric" } as const

export function TimelineView() {
  const { t: tr } = useTranslation()
  const { data, open } = useWorkspace()
  const today = localDay()
  const [from, setFrom] = useState(() => addDays(weekStart(today), -7))
  const [length, setLength] = useState(28)
  const [project, setProject] = useState("")
  const [editing, setEditing] = useState("")
  const to = addDays(from, length - 1)
  const percent = (days: number) => (days / length) * 100 + "%"
  const groups = data.projects
    .filter((p) => (project ? p.id === project : !p.archived))
    .map((p) => ({
      project: p,
      tasks: data.tasks
        .filter((t) => t.project === p.id && t.due >= from && t.start <= to)
        .sort((a, b) => a.start.localeCompare(b.start)),
    }))
    .filter((group) => group.tasks.length)
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label={tr("Earlier dates")}
          onClick={() => setFrom(addDays(from, -7))}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="outline"
          onClick={() => setFrom(addDays(weekStart(today), -7))}
        >
          {tr("Today")}
        </Button>
        <Button
          variant="outline"
          size="icon"
          aria-label={tr("Later dates")}
          onClick={() => setFrom(addDays(from, 7))}
        >
          <ChevronRight />
        </Button>
        <h2 aria-live="polite" className="me-auto font-semibold">
          {formatDay(from, short)} – {formatDay(to, short)}
        </h2>
        <Select
          aria-label={tr("Range")}
          value={String(length)}
          onChange={(e) => setLength(Number(e.target.value))}
        >
          <option value="14">{tr("2 weeks")}</option>
          <option value="28">{tr("4 weeks")}</option>
          <option value="56">{tr("8 weeks")}</option>
        </Select>
        <Select
          aria-label={tr("Project")}
          value={project}
          onChange={(e) => setProject(e.target.value)}
        >
          <option value="">{tr("All active projects")}</option>
          {data.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      </div>
      {!groups.length && (
        <Empty>{tr("No tasks are scheduled in this range.")}</Empty>
      )}
      {groups.map((group) => (
        <section
          key={group.project.id}
          aria-label={group.project.name}
          className="rounded-2xl border bg-card px-4 pb-2 shadow-panel"
        >
          <h3 className="py-3 text-sm font-semibold">{group.project.name}</h3>
          <ul className="stagger">
            {group.tasks.map((task) => {
              const start = Math.max(0, daysBetween(from, task.start))
              const end = Math.min(length - 1, daysBetween(from, task.due))
              const dates =
                formatDay(task.start, short) +
                tr(" to ") +
                formatDay(task.due, short)
              return (
                <li key={task.id} className="border-t py-2">
                  <div className="grid gap-2 sm:grid-cols-[14rem_1fr] sm:items-center">
                    <button
                      className={cn(
                        "cursor-pointer truncate text-start text-sm hover:text-primary",
                        task.done && "text-muted-foreground line-through"
                      )}
                      onClick={() => open(task)}
                    >
                      {task.title}
                    </button>
                    <button
                      className="relative h-7 cursor-pointer rounded-md bg-muted"
                      aria-expanded={editing === task.id}
                      aria-label={
                        tr("Edit dates of {{name}}", { name: task.title }) +
                        ", " +
                        dates
                      }
                      title={dates}
                      onClick={() =>
                        setEditing(editing === task.id ? "" : task.id)
                      }
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "absolute inset-y-1 rounded",
                          bars[group.project.accent],
                          task.done && "opacity-50"
                        )}
                        style={{
                          insetInlineStart: percent(start),
                          width: percent(end - start + 1),
                        }}
                      />
                      {today >= from && today <= to && (
                        <span
                          aria-hidden
                          className="absolute inset-y-0 w-px bg-destructive"
                          style={{
                            insetInlineStart: percent(
                              daysBetween(from, today) + 0.5
                            ),
                          }}
                        />
                      )}
                    </button>
                  </div>
                  {editing === task.id && (
                    <div className="pt-2">
                      <ScheduleForm key={task.id} task={task} withStart />
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </>
  )
}
