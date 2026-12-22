import { ArrowLeft, Plus, SlidersHorizontal } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "./context"
import { Projects } from "./widgets/projects"
import { TaskList } from "./widgets/task-list"
import { Deadlines } from "./widgets/deadlines"
import { Team } from "./widgets/team"
import { Activity } from "./widgets/activity"
import { ProjectsView } from "../projects/projects-view"
import { TaskWorkspace } from "./task-workspace"
import { SettingsView } from "../workspaces/settings-view"
import { Preferences } from "../workspaces/preferences"
import { localDay } from "./model"
import dynamic from "next/dynamic"
const loading = () => (
  <p role="status" className="text-sm text-muted-foreground">
    Loading view…
  </p>
)
const CalendarView = dynamic(
  () => import("../views/calendar-view").then((m) => m.CalendarView),
  { loading }
)
const TimelineView = dynamic(
  () => import("../views/timeline-view").then((m) => m.TimelineView),
  { loading }
)
const TeamView = dynamic(
  () => import("../views/team-view").then((m) => m.TeamView),
  { loading }
)
const NotificationsView = dynamic(
  () => import("../views/notifications-view").then((m) => m.NotificationsView),
  { loading }
)
const DocumentsView = dynamic(
  () => import("../views/documents-view").then((m) => m.DocumentsView),
  { loading }
)
const TimeView = dynamic(
  () => import("../views/time-view").then((m) => m.TimeView),
  { loading }
)
const ReportsView = dynamic(
  () => import("../views/reports-view").then((m) => m.ReportsView),
  { loading }
)
const QaView = dynamic(() => import("../views/qa-view").then((m) => m.QaView), {
  loading,
})
const MessagesView = dynamic(
  () => import("../messages/messages-view").then((m) => m.MessagesView),
  { loading }
)
const taskViews = [
  "Projects",
  "Settings",
  "Team",
  "Notifications",
  "Documents",
  "Time",
  "Reports",
  "QA",
]

// Opened from the tabs above the tasks, so they need a way back.
const taskTabs = ["Documents", "QA", "Activity"]

// Each child fades in, including views that load after the page has changed.
const enter =
  "space-y-5 motion-safe:*:animate-in motion-safe:*:fade-in motion-safe:*:slide-in-from-bottom-2 motion-safe:*:duration-300"

export function DashboardContent() {
  const { view, data, open, navigate } = useWorkspace()
  // The board or project the user was on last, as a project id or view name.
  const [lastTasks, setLastTasks] = useState("Kanban board")
  const tasksKey =
    typeof view === "object"
      ? view.project
      : view === "Kanban board" || view === "Task list"
        ? view
        : null
  if (tasksKey && tasksKey !== lastTasks) setLastTasks(tasksKey)
  function backToTasks() {
    if (data.projects.some((p) => p.id === lastTasks))
      navigate({ project: lastTasks })
    else navigate(lastTasks === "Task list" ? "Task list" : "Kanban board")
  }
  if (
    view === "Kanban board" ||
    view === "Task list" ||
    typeof view === "object"
  )
    return (
      <div
        key={typeof view === "object" ? view.project : view}
        className={enter}
      >
        <TaskWorkspace />
      </div>
    )
  // The chat fills the screen, so it has no page heading above it.
  if (view === "Messages") return <MessagesView />
  const mine = data.tasks.filter((t) => t.owner === data.viewer.id)
  const due = mine.filter((t) => !t.done && t.due === localDay()).length
  const now = new Date()
  const hour = now.getHours()
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"
  const overview = view === "Overview"
  const hidden = data.hidden
  const active = data.projects.filter((p) => !p.archived)
  const left =
    !hidden.includes("My tasks") || !hidden.includes("Recent activity")
  const right =
    !hidden.includes("Upcoming deadlines") || !hidden.includes("Team")
  return (
    <div key={view} className={enter}>
      {taskTabs.includes(view) && (
        <Button variant="ghost" size="sm" onClick={backToTasks}>
          <ArrowLeft />
          Back to tasks
        </Button>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-sm text-muted-foreground">
            {now.toLocaleDateString("en-US", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {overview ? greeting + ", " + data.viewer.name.split(" ")[0] : view}
          </h1>
          {overview && (
            <p className="text-sm text-muted-foreground">
              You have {due} {due === 1 ? "task" : "tasks"} due today across{" "}
              {active.length} {active.length === 1 ? "project" : "projects"}.
            </p>
          )}
        </div>
        <div className="flex gap-2">
          {overview && (
            <Button variant="outline" onClick={() => open("customize")}>
              <SlidersHorizontal />
              Customize
            </Button>
          )}
          {!taskViews.includes(view) && (
            <Button disabled={!active.length} onClick={() => open("add")}>
              <Plus />
              Add task
            </Button>
          )}
        </div>
      </div>
      {overview && (
        <>
          {!hidden.includes("Projects") && <Projects />}
          <div
            className={
              left && right
                ? "grid gap-5 md:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3"
                : "grid gap-5"
            }
          >
            {left && (
              <div
                className={
                  right
                    ? "min-w-0 space-y-5 md:col-span-2 lg:col-span-1 xl:col-span-2"
                    : "min-w-0 space-y-5"
                }
              >
                {!hidden.includes("My tasks") && (
                  <TaskList title="My tasks" tasks={mine} compact />
                )}
                {!hidden.includes("Recent activity") && <Activity compact />}
              </div>
            )}
            {right && (
              <div className="min-w-0 space-y-5">
                {!hidden.includes("Upcoming deadlines") && (
                  <Deadlines compact />
                )}
                {!hidden.includes("Team") && <Team />}
              </div>
            )}
          </div>
        </>
      )}
      {view === "Calendar" && <CalendarView />}
      {view === "Timeline" && <TimelineView />}
      {view === "Projects" && <ProjectsView />}
      {view === "Settings" && (
        <div className="max-w-5xl divide-y">
          <Preferences />
          <SettingsView />
        </div>
      )}
      {view === "My tasks" && <TaskList title="Assigned to me" tasks={mine} />}
      {view === "Team" && <TeamView />}
      {view === "Notifications" && <NotificationsView />}
      {view === "Documents" && <DocumentsView />}
      {view === "Time" && <TimeView />}
      {view === "Reports" && <ReportsView />}
      {view === "QA" && <QaView />}
      {view === "Deadlines" && <Deadlines />}
      {view === "Activity" && <Activity />}
    </div>
  )
}
