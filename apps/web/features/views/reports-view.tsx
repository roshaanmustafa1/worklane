import { assigneesOf } from "../dashboard/model"
import { useState } from "react"
import { Select } from "@/components/ui/select"
import { StatCard } from "@/components/ui/stat-card"
import { useWorkspace } from "../dashboard/context"
import { localDay, priorities, stagesOf } from "../dashboard/model"
import { formatMinutes } from "../dashboard/modules"
import { Card, Empty } from "../dashboard/shared"
import { useTranslation } from "react-i18next"

type Row = { label: string; value: number; text?: string }

/** One-hue bar list. Every value is written out, so it reads without colour. */
function Bars({
  title,
  rows,
  max,
}: {
  title: string
  rows: Row[]
  max?: number
}) {
  const { t: tr } = useTranslation()
  const top = max ?? Math.max(...rows.map((r) => r.value), 0)
  return (
    <Card title={tr(title)}>
      {rows.length && top > 0 ? (
        <ul className="stagger">
          {rows.map((row) => (
            <li key={row.label} className="space-y-1 border-t py-2 text-sm">
              <div className="flex justify-between gap-3">
                <span className="min-w-0 wrap-anywhere">{row.label}</span>
                <span className="shrink-0 text-muted-foreground tabular-nums">
                  {row.text ?? row.value}
                </span>
              </div>
              <div aria-hidden className="h-2 rounded-sm bg-muted">
                <div
                  className="h-full rounded-e-sm bg-primary"
                  style={{ width: (row.value / top) * 100 + "%" }}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>{tr("Nothing to report for these filters.")}</Empty>
      )}
    </Card>
  )
}

export function ReportsView() {
  const { t: tr } = useTranslation()
  const { data } = useWorkspace()
  const [project, setProject] = useState("")
  const [owner, setOwner] = useState("")
  const tasks = data.tasks.filter(
    (t) =>
      (!project || t.project === project) &&
      (!owner || assigneesOf(t).includes(owner))
  )
  const open = tasks.filter((t) => !t.done)
  const projects = data.projects.filter((p) => !project || p.id === project)
  const minutes = (ids: Set<string>) =>
    data.timeEntries
      .filter((e) => ids.has(e.task))
      .reduce((n, e) => n + e.minutes, 0)
  const tiles = [
    [tr("Tasks"), tasks.length],
    [tr("Completed"), tasks.length - open.length],
    [tr("Overdue"), open.filter((t) => t.due < localDay()).length],
    [
      tr("Time logged"),
      formatMinutes(minutes(new Set(tasks.map((t) => t.id)))),
    ],
  ]
  return (
    <>
      <div className="flex flex-wrap gap-2">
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
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map(([label, value]) => (
          <StatCard key={label} label={String(label)} value={value ?? ""} />
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Bars
          title={tr("Project progress")}
          max={100}
          rows={projects.flatMap((p) => {
            const list = tasks.filter((t) => t.project === p.id)
            if (!list.length) return []
            const done = list.filter((t) => t.done).length
            const percent = Math.round((done / list.length) * 100)
            return [
              {
                label: p.name,
                value: percent,
                text:
                  tr("{{done}} of {{total}}", { done, total: list.length }) +
                  " · " +
                  percent +
                  "%",
              },
            ]
          })}
        />
        <Bars
          title={tr("Tasks by status")}
          rows={stagesOf(...data.projects).map((s) => ({
            label: tr(s),
            value: tasks.filter((t) => t.stage === s).length,
          }))}
        />
        <Bars
          title={tr("Open tasks by priority")}
          rows={priorities.map((p) => ({
            label: tr(p),
            value: open.filter((t) => t.priority === p).length,
          }))}
        />
        <Bars
          title={tr("Open workload")}
          rows={data.members.map((m) => ({
            label: m.name,
            value: open.filter((t) => assigneesOf(t).includes(m.id)).length,
          }))}
        />
        <Bars
          title={tr("Time by project")}
          rows={projects.flatMap((p) => {
            const ids = tasks.filter((t) => t.project === p.id).map((t) => t.id)
            const value = minutes(new Set(ids))
            return value
              ? [{ label: p.name, value, text: formatMinutes(value) }]
              : []
          })}
        />
      </div>
    </>
  )
}
