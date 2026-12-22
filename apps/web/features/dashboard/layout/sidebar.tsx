import {
  Clock,
  Folder,
  Layers,
  MessageSquare,
  MoreVertical,
  Plus,
  TrendingDown,
  TrendingUp,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../context"
import { roleName } from "../modules"
import { addDays, weekStart } from "../dates"
import { localDay } from "../model"
import { Avatar } from "../shared"

const row =
  "group/row relative flex items-center gap-1 rounded-lg text-sm transition-colors hover:bg-muted"
const selected =
  "bg-accent font-semibold before:absolute before:inset-y-2 before:start-0 before:w-[3px] before:rounded-full before:bg-primary hover:bg-accent"
const headingRow = "flex items-center justify-between gap-2 px-2 pb-1.5"
const heading =
  "flex items-center gap-2 text-[0.6875rem] font-semibold tracking-widest text-navigation-muted uppercase"
const tally =
  "rounded-full bg-primary px-1.5 tracking-normal text-primary-foreground tabular-nums"
const add =
  "grid size-6 shrink-0 cursor-pointer place-items-center rounded-md bg-primary text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-ring"
const pick =
  "flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-start focus-visible:outline-ring"
const solid = {
  success: "bg-emerald-700",
  info: "bg-blue-600",
  warning: "bg-amber-700",
}

/** The panel beside the rail: projects, team members and tracked time. */
export function Sidebar({ close }: { close: () => void }) {
  const { data, navigate, view, openChat } = useWorkspace()
  const week = weekStart(localDay())
  const hours = (from: string) =>
    data.timeEntries
      .filter((e) => e.day >= from && e.day <= addDays(from, 6))
      .reduce((total, e) => total + e.minutes, 0) / 60
  const thisWeek = hours(week)
  const lastWeek = hours(addDays(week, -7))
  const change = lastWeek ? ((thisWeek - lastWeek) / lastWeek) * 100 : null
  const Trend = change !== null && change < 0 ? TrendingDown : TrendingUp
  function go(next: Parameters<typeof navigate>[0]) {
    close()
    navigate(next)
  }
  const all = view === "Kanban board" || view === "Task list"
  const projects = data.projects.filter((p) => !p.archived)
  // A project's team is whoever has a task in it; otherwise everyone shows.
  const current =
    typeof view === "object"
      ? projects.find((p) => p.id === view.project)
      : undefined
  const tasks = current
    ? data.tasks.filter((t) => t.project === current.id)
    : data.tasks
  const members = current
    ? data.members.filter((m) => tasks.some((t) => t.owner === m.id))
    : data.members
  return (
    <div className="flex min-h-full min-w-0 flex-col gap-6 bg-navigation p-2.5 pt-4 text-navigation-foreground">
      <nav aria-label="Projects" className="space-y-0.5">
        <div className={headingRow}>
          <h2 className={heading}>
            Projects
            <span className={tally}>{projects.length}</span>
          </h2>
          <button
            type="button"
            aria-label="Add project"
            title="Add project"
            className={add}
            onClick={() => go("Projects")}
          >
            <Plus className="size-4" aria-hidden />
          </button>
        </div>
        <div className={cn(row, all && selected)}>
          <button
            type="button"
            aria-current={all ? "page" : undefined}
            className={pick}
            onClick={() => go("Kanban board")}
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground">
              <Layers className="size-3.5" aria-hidden />
            </span>
            All projects
          </button>
        </div>
        {projects.map((project) => {
          const on = typeof view === "object" && view.project === project.id
          const tasks = data.tasks.filter((t) => t.project === project.id)
          const done = tasks.filter((t) => t.done).length
          const percent = tasks.length ? (done / tasks.length) * 100 : 0
          return (
            <div key={project.id} className={cn(row, on && selected)}>
              <button
                type="button"
                aria-current={on ? "page" : undefined}
                title={project.name}
                className={cn(pick, "[@media(hover:none)]:pe-8")}
                onClick={() => go({ project: project.id })}
              >
                <span
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-md text-white",
                    solid[project.accent]
                  )}
                >
                  <Folder className="size-3.5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1 space-y-1.5">
                  <span className="flex items-baseline gap-2">
                    <span className="min-w-0 flex-1 truncate">
                      {project.name}
                    </span>
                    <span className="text-xs font-normal text-navigation-muted tabular-nums group-hover/row:invisible">
                      <span className="sr-only">Done </span>
                      {done}/{tasks.length}
                    </span>
                  </span>
                  <span
                    aria-hidden
                    className="block h-1 overflow-hidden rounded-full bg-border"
                  >
                    <span
                      className={cn(
                        "block h-full rounded-full",
                        solid[project.accent]
                      )}
                      style={{ width: percent + "%" }}
                    />
                  </span>
                </span>
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={"Options for " + project.name}
                  className="absolute end-1 top-1 cursor-pointer rounded-md border bg-card p-0.5 opacity-0 shadow-sm group-hover/row:opacity-100 focus-visible:opacity-100 focus-visible:outline-ring data-popup-open:opacity-100 [@media(hover:none)]:opacity-100"
                >
                  <MoreVertical className="size-3.5" />
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => go("Projects")}>
                    Manage projects
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => {
                      close()
                      openChat({ project: project.id })
                    }}
                  >
                    Team chat
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )
        })}
      </nav>
      <section aria-label="Team members">
        <div className={headingRow}>
          <h2 className={heading}>
            Team members
            <span className={tally}>{members.length}</span>
          </h2>
          <button
            type="button"
            aria-label="Add team member"
            title="Add team member"
            className={add}
            onClick={() => go("Team")}
          >
            <Plus className="size-4" aria-hidden />
          </button>
        </div>
        {members.length ? (
          <ul>
            {members.map((member) => {
              const open = tasks.filter(
                (t) => t.owner === member.id && !t.done
              ).length
              return (
                <li
                  key={member.id}
                  className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-muted"
                >
                  <Avatar member={member} className="size-7 text-[0.6875rem]" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {member.name}
                    </span>
                    <span className="block truncate text-xs text-navigation-muted">
                      {roleName(member.role)}
                    </span>
                  </span>
                  <span
                    title={open + " open tasks"}
                    className="rounded-full bg-primary px-2 text-xs font-semibold text-primary-foreground tabular-nums"
                  >
                    {open}
                    <span className="sr-only"> open tasks</span>
                  </span>
                  {member.id === data.viewer.id ? (
                    <span aria-hidden className="size-6 shrink-0" />
                  ) : (
                    <button
                      type="button"
                      aria-label={"Chat with " + member.name}
                      title={"Chat with " + member.name}
                      className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-md border bg-card shadow-sm hover:bg-accent focus-visible:outline-ring"
                      onClick={() => {
                        close()
                        openChat({ member: member.id })
                      }}
                    >
                      <MessageSquare className="size-3.5" aria-hidden />
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="px-2 text-xs text-navigation-muted">
            No one has a task in this project yet
          </p>
        )}
      </section>
      <div className="mt-auto space-y-2">
        <button
          type="button"
          className="flex w-full cursor-pointer items-center gap-3 rounded-xl bg-muted p-3 text-start transition-colors hover:bg-accent focus-visible:outline-ring"
          onClick={() => go("Time")}
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-card text-primary shadow-xs">
            <Clock className="size-4" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs text-navigation-muted">
              This week
            </span>
            <span className="block text-sm font-semibold">
              {Number(thisWeek.toFixed(1))} hours
            </span>
          </span>
          {change !== null && (
            <span
              className={cn(
                "flex items-center gap-1 text-xs font-medium",
                change < 0 ? "text-destructive" : "text-success"
              )}
            >
              <Trend className="size-3.5" aria-hidden />
              {Math.abs(change).toFixed(0)}%
              <span className="sr-only"> from last week</span>
            </span>
          )}
        </button>
      </div>
    </div>
  )
}
