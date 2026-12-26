import { useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import { useWorkspace } from "../dashboard/context"
import { addDays, formatDay, weekStart } from "../dashboard/dates"
import { localDay } from "../dashboard/model"
import { formatMinutes, type TimeEntry } from "../dashboard/modules"
import { Card, Empty } from "../dashboard/shared"
import { RecordForm } from "./record-form"
import { TaskTimer } from "./timer"
import { useTranslation } from "react-i18next"

export function TimeView() {
  const { t: tr } = useTranslation()
  const { data, save } = useWorkspace()
  const [week, setWeek] = useState(() => weekStart(localDay()))
  const [editing, setEditing] = useState("")
  const [timerTask, setTimerTask] = useState("")
  const activeTask = data.timer?.task || timerTask || data.tasks[0]?.id || ""
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i))
  const entries = data.timeEntries.filter(
    (e) => e.day >= week && e.day <= addDays(week, 6)
  )
  const total = (list: TimeEntry[]) => list.reduce((n, e) => n + e.minutes, 0)
  const task = (id: string) => data.tasks.find((t) => t.id === id)
  const options = data.tasks.map((t) => ({ value: t.id, label: t.title }))
  const byProject = data.projects
    .map((p) => ({
      name: p.name,
      minutes: total(entries.filter((e) => task(e.task)?.project === p.id)),
    }))
    .filter((p) => p.minutes)
  if (!data.tasks.length)
    return <Empty>{tr("Add a task before tracking time.")}</Empty>
  function form(entry?: TimeEntry) {
    return (
      <RecordForm
        key={entry?.id ?? "new"}
        label={entry ? tr("Edit time entry") : tr("Add time manually")}
        submitLabel={entry ? tr("Save entry") : tr("Add time")}
        {...(entry
          ? { cancel: () => setEditing(""), done: () => setEditing("") }
          : {})}
        fields={[
          {
            name: "task",
            label: "Task",
            type: "select",
            options,
            value: entry?.task,
          },
          {
            name: "day",
            label: "Date",
            type: "date",
            required: true,
            value: entry?.day ?? localDay(),
          },
          {
            name: "minutes",
            label: "Minutes",
            type: "number",
            required: true,
            value: entry ? String(entry.minutes) : undefined,
          },
          {
            name: "note",
            label: "Note",
            maxLength: 200,
            value: entry?.note,
          },
        ]}
        toChange={(value) => ({
          type: "save-time",
          ...(entry ? { id: entry.id } : {}),
          fields: {
            task: value("task"),
            day: value("day"),
            minutes: Number(value("minutes")),
            note: value("note"),
          },
        })}
      />
    )
  }
  return (
    <>
      <Card title={tr("Timer")}>
        <div className="flex flex-wrap items-center gap-3 border-t py-3">
          <div className="min-w-0 flex-1 basis-60">
            <Select
              aria-label={tr("Timer task")}
              value={activeTask}
              disabled={Boolean(data.timer)}
              onChange={(e) => setTimerTask(e.target.value)}
            >
              {options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
          <TaskTimer taskId={activeTask} />
        </div>
      </Card>
      {form()}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label={tr("Previous week")}
          onClick={() => setWeek(addDays(week, -7))}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="outline"
          onClick={() => setWeek(weekStart(localDay()))}
        >
          {tr("This week")}
        </Button>
        <Button
          variant="outline"
          size="icon"
          aria-label={tr("Next week")}
          onClick={() => setWeek(addDays(week, 7))}
        >
          <ChevronRight />
        </Button>
        <p role="status" className="font-semibold">
          {tr("Week of ")}
          {formatDay(week, { month: "short", day: "numeric" })}:{" "}
          {formatMinutes(total(entries))}
        </p>
      </div>
      <p className="text-sm text-muted-foreground">
        {byProject.length
          ? byProject
              .map((p) => p.name + " " + formatMinutes(p.minutes))
              .join(" · ")
          : tr("No time recorded this week.")}
      </p>
      {days.map((day) => {
        const list = entries.filter((e) => e.day === day)
        if (!list.length) return null
        return (
          <Card
            key={day}
            title={formatDay(day, {
              weekday: "long",
              month: "short",
              day: "numeric",
            })}
            action={
              <span className="text-sm font-semibold">
                {formatMinutes(total(list))}
              </span>
            }
          >
            <ul className="stagger">
              {list.map((entry) => (
                <li key={entry.id} className="border-t py-3 text-sm">
                  {editing === entry.id ? (
                    form(entry)
                  ) : (
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="min-w-0 flex-1 wrap-anywhere">
                        {task(entry.task)?.title}
                        {entry.note && (
                          <span className="block text-xs text-muted-foreground">
                            {entry.note}
                          </span>
                        )}
                      </span>
                      <span className="tabular-nums">
                        {formatMinutes(entry.minutes)}
                      </span>
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => setEditing(entry.id)}
                      >
                        {tr("Edit")}
                      </Button>
                      <Button
                        variant="destructive"
                        size="xs"
                        onClick={() => {
                          if (window.confirm(tr("Delete this time entry?")))
                            void save({
                              type: "remove",
                              collection: "timeEntries",
                              id: entry.id,
                            })
                        }}
                      >
                        {tr("Delete")}
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        )
      })}
    </>
  )
}
