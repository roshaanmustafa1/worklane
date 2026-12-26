"use client"

import { measurePerformance, type Performance } from "@trueteams/api-contracts"
import { useEffect, useState } from "react"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Select } from "@/components/ui/select"
import { connected, request } from "../api/client"
import { useWorkspace } from "../dashboard/context"
import { assigneesOf, localDay, type Member } from "../dashboard/model"
import { formatMinutes } from "../dashboard/modules"
import { Empty } from "../dashboard/shared"
import { useTranslation } from "react-i18next"

const periods = [
  ["7", "Last 7 days"],
  ["30", "Last 30 days"],
  ["90", "Last 90 days"],
  ["all", "All time"],
] as const
type Shown = "completed" | "onTime" | "overdue" | "open" | "time"

export function MemberPerformance({
  member,
  onClose,
}: {
  member: Member
  onClose: () => void
}) {
  const { t: tr } = useTranslation()
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        title={member.name}
        description={tr(
          "Shared tasks count in full for each assignee. Tasks nobody gave a due date are left out of On time."
        )}
        className="max-w-2xl"
      >
        <Report member={member} onOpen={onClose} />
      </DialogContent>
    </Dialog>
  )
}

function Report({ member, onOpen }: { member: Member; onOpen: () => void }) {
  const { t: tr } = useTranslation()
  const { data, open } = useWorkspace()
  const [period, setPeriod] = useState("30")
  const [shown, setShown] = useState<Shown>("completed")
  const [loaded, setLoaded] = useState<{
    period: string
    result?: Performance
    error?: string
  }>()

  useEffect(() => {
    let stale = false
    const query = {
      ...(period !== "all" && { from: localDay(1 - Number(period)) }),
      today: localDay(),
      offset: new Date().getTimezoneOffset(),
    }
    const load = async () =>
      connected
        ? request<Performance>(
            "/api/v1/workspaces/" +
              data.workspace.id +
              "/performance/" +
              member.id +
              "?" +
              new URLSearchParams({ ...query, offset: String(query.offset) })
          )
        : measurePerformance({
            ...query,
            userId: member.id,
            tasks: data.tasks.map((t) => ({
              id: t.id,
              assignees: assigneesOf(t),
              due: t.due,
              done: t.done,
            })),
            activity: data.activity.map((a) => ({
              taskId: a.task,
              action: a.action,
              at: a.time,
            })),
            // The demo records time for the viewer only.
            time: data.timeEntries.map((e) => ({
              userId: data.viewer.id,
              taskId: e.task,
              day: e.day,
              minutes: e.minutes,
            })),
          })
    load().then(
      (result) => !stale && setLoaded({ period, result }),
      (error: unknown) =>
        !stale &&
        setLoaded({
          period,
          error: error instanceof Error ? error.message : "Could not load.",
        })
    )
    return () => {
      stale = true
    }
  }, [data, member.id, period])

  const current = loaded?.period === period ? loaded : undefined
  const result = current?.result
  const dated = result?.completed.filter((id) => !result.undated.includes(id))
  const onTime = dated?.filter((id) => !result!.late.includes(id))
  const cards: [Shown, string, string | number][] = result
    ? [
        ["completed", "Completed", result.completed.length],
        [
          "onTime",
          "On time",
          dated!.length
            ? Math.round((onTime!.length / dated!.length) * 100) + "%"
            : "–",
        ],
        ["overdue", "Overdue now", result.overdue.length],
        ["open", "Open now", result.open.length],
        ["time", "Time logged", formatMinutes(result.minutes)],
      ]
    : []
  const rows = !result
    ? []
    : shown === "time"
      ? result.time.map((t) => ({
          id: t.taskId,
          note: formatMinutes(t.minutes),
        }))
      : (shown === "onTime" ? dated! : result[shown]).map((id) => ({
          id,
          note: result.late.includes(id)
            ? tr("Late")
            : result.undated.includes(id)
              ? tr("No due date")
              : "",
        }))

  return (
    <div className="space-y-4">
      <Select
        aria-label={tr("Period")}
        value={period}
        onChange={(event) => setPeriod(event.target.value)}
      >
        {periods.map(([value, label]) => (
          <option key={value} value={value}>
            {tr(label)}
          </option>
        ))}
      </Select>
      {current?.error && (
        <p role="alert" className="text-sm text-destructive">
          {tr(current.error)}
        </p>
      )}
      {!current && (
        <p role="status" className="text-sm text-muted-foreground">
          {tr("Loading…")}
        </p>
      )}
      {result && (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {cards.map(([key, label, value]) => (
              <button
                key={key}
                type="button"
                aria-pressed={shown === key}
                onClick={() => setShown(key)}
                className="cursor-pointer rounded-2xl border bg-card p-3 text-start transition-colors hover:bg-muted aria-pressed:border-primary"
              >
                <span className="block text-xs text-muted-foreground">
                  {tr(label)}
                </span>
                <span className="text-xl font-semibold tracking-tight">
                  {value}
                </span>
              </button>
            ))}
          </div>
          <ul className="stagger">
            {rows.map((row) => {
              const task = data.tasks.find((t) => t.id === row.id)
              if (!task) return null
              return (
                <li
                  key={row.id}
                  className="flex items-center gap-3 border-t py-2 text-sm"
                >
                  <button
                    type="button"
                    className="min-w-0 flex-1 cursor-pointer text-start wrap-anywhere hover:text-primary"
                    onClick={() => {
                      onOpen()
                      open(task)
                    }}
                  >
                    {task.title}
                  </button>
                  <span className="text-xs text-muted-foreground">
                    {[
                      task.priority,
                      assigneesOf(task).length > 1 ? tr("Shared") : "",
                      row.note,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </li>
              )
            })}
          </ul>
          {!rows.length && <Empty>{tr("No tasks here.")}</Empty>}
        </>
      )}
    </div>
  )
}
