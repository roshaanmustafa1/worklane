import { assigneesOf } from "../dashboard/model"
import { useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../dashboard/context"
import { addDays, addMonths, formatDay, weekStart } from "../dashboard/dates"
import { localDay } from "../dashboard/model"
import { Empty, tones } from "../dashboard/shared"
import { ScheduleForm } from "./schedule-form"
import { useTranslation } from "react-i18next"

export function CalendarView() {
  const { t: tr } = useTranslation()
  const { data, open } = useWorkspace()
  const today = localDay()
  const [selected, setSelected] = useState(today)
  const [month, setMonth] = useState(true)
  const [project, setProject] = useState("")
  const [owner, setOwner] = useState("")
  const tasks = data.tasks.filter(
    (t) =>
      (!project || t.project === project) &&
      (!owner || assigneesOf(t).includes(owner))
  )
  const first = month ? selected.slice(0, 8) + "01" : weekStart(selected)
  const gridStart = weekStart(first)
  const lastDay = month ? addDays(addMonths(first, 1), -1) : addDays(first, 6)
  const gridEnd = addDays(weekStart(lastDay), 6)
  const days: string[] = []
  for (let day = gridStart; day <= gridEnd; day = addDays(day, 1))
    days.push(day)
  const dueOn = (day: string) => tasks.filter((t) => t.due === day)
  function step(direction: 1 | -1) {
    setSelected(
      month ? addMonths(selected, direction) : addDays(selected, 7 * direction)
    )
  }
  const title = month
    ? formatDay(first, { month: "long", year: "numeric" })
    : tr("Week of ") +
      formatDay(first, { month: "short", day: "numeric", year: "numeric" })
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label={month ? tr("Previous month") : tr("Previous week")}
          onClick={() => step(-1)}
        >
          <ChevronLeft />
        </Button>
        <Button variant="outline" onClick={() => setSelected(today)}>
          {tr("Today")}
        </Button>
        <Button
          variant="outline"
          size="icon"
          aria-label={month ? tr("Next month") : tr("Next week")}
          onClick={() => step(1)}
        >
          <ChevronRight />
        </Button>
        <h2 aria-live="polite" className="me-auto font-semibold">
          {title}
        </h2>
        <div className="flex rounded-full border bg-muted p-1">
          {[true, false].map((value) => (
            <Button
              key={String(value)}
              variant="ghost"
              size="xs"
              aria-pressed={month === value}
              onClick={() => setMonth(value)}
              className="aria-pressed:bg-card aria-pressed:shadow-xs"
            >
              {value ? tr("Month") : tr("Week")}
            </Button>
          ))}
        </div>
        <Select
          aria-label={tr("Project")}
          value={project}
          onChange={(e) => setProject(e.target.value)}
        >
          <option value="">{tr("All projects")}</option>
          {data.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
        <Select
          aria-label={tr("Assignee")}
          value={owner}
          onChange={(e) => setOwner(e.target.value)}
        >
          <option value="">{tr("All assignees")}</option>
          {data.members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="overflow-hidden rounded-2xl border bg-card shadow-panel">
        <div
          aria-hidden
          className="grid grid-cols-7 border-b text-center text-xs font-medium text-muted-foreground"
        >
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <span key={d} className="py-2">
              {tr(d)}
            </span>
          ))}
        </div>
        <ul
          // A new month or week fades in.
          key={days[0] + "-" + days.length}
          className="grid grid-cols-7 motion-safe:animate-in motion-safe:duration-400 motion-safe:fade-in"
        >
          {days.map((day) => {
            const due = dueOn(day)
            return (
              <li key={day} className="min-w-0 border-e border-b">
                <button
                  onClick={() => setSelected(day)}
                  aria-pressed={day === selected}
                  aria-current={day === today ? "date" : undefined}
                  aria-label={
                    formatDay(day, {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                    }) +
                    ", " +
                    due.length +
                    tr(" tasks due")
                  }
                  className={cn(
                    "flex h-full w-full cursor-pointer flex-col gap-1 p-1 text-start text-xs hover:bg-muted aria-pressed:bg-accent",
                    month ? "min-h-16 sm:min-h-24" : "min-h-32",
                    month &&
                      day.slice(0, 7) !== first.slice(0, 7) &&
                      "text-muted-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "grid size-6 place-items-center rounded-full",
                      day === today &&
                        "bg-primary font-semibold text-primary-foreground"
                    )}
                  >
                    {Number(day.slice(8))}
                  </span>
                  {due.slice(0, month ? 3 : 6).map((task) => (
                    <span
                      key={task.id}
                      className={cn(
                        "hidden truncate rounded px-1 sm:block",
                        tones[
                          data.projects.find((p) => p.id === task.project)
                            ?.accent ?? "info"
                        ],
                        task.done && "line-through"
                      )}
                    >
                      {task.title}
                    </span>
                  ))}
                  {due.length > (month ? 3 : 6) && (
                    <span className="hidden sm:block">
                      +{due.length - (month ? 3 : 6)} {tr("more")}
                    </span>
                  )}
                  {due.length > 0 && (
                    <span className="font-semibold sm:hidden">
                      {due.length}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
      <section
        aria-label={tr("Selected date")}
        className="rounded-2xl border bg-card px-5 py-3 shadow-panel"
      >
        <h2 className="py-2 font-semibold">
          {formatDay(selected, {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </h2>
        {dueOn(selected).map((task) => (
          <div
            key={task.id}
            className="flex flex-wrap items-end justify-between gap-3 border-t py-3"
          >
            <button
              className="min-w-0 flex-1 basis-48 cursor-pointer self-center text-start text-sm font-medium wrap-anywhere hover:text-primary"
              onClick={() => open(task)}
            >
              {task.title}
            </button>
            <ScheduleForm key={task.id + task.due} task={task} />
          </div>
        ))}
        {!dueOn(selected).length && (
          <Empty>{tr("No tasks due on this date.")}</Empty>
        )}
      </section>
    </>
  )
}
