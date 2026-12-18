import { Plus, SlidersHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "./context"
import { Projects } from "./widgets/projects"
import { TaskList } from "./widgets/task-list"
import { Deadlines } from "./widgets/deadlines"
import { Team } from "./widgets/team"
import { Activity } from "./widgets/activity"
import { ProjectsView } from "../projects/projects-view"
import { SettingsView } from "../workspaces/settings-view"
import { Preferences } from "../workspaces/preferences"
import { localDay } from "./model"
import dynamic from "next/dynamic"
const KanbanBoard = dynamic(
  () => import("../kanban/kanban-board").then((m) => m.KanbanBoard),
  {
    loading: () => (
      <p role="status" className="text-sm text-muted-foreground">
        Loading board…
      </p>
    ),
  }
)

const loading = () => (
  <p role="status" className="text-sm text-muted-foreground">
    Loading view…
  </p>
)
const TaskTable = dynamic(
  () => import("../views/task-table").then((m) => m.TaskTable),
  { loading }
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

export function DashboardContent() {
  const { view, data, open, navigate } = useWorkspace()
  if (view === "Kanban board") return <KanbanBoard />
  const mine = data.tasks.filter((t) => t.owner === data.viewer.id)
  const due = mine.filter((t) => !t.done && t.due === localDay()).length
  const now = new Date()
  const hour = now.getHours()
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"
  const project =
    typeof view === "object"
      ? data.projects.find((p) => p.id === view.project)
      : null
  const overview = view === "Overview"
  const hidden = data.hidden
  const active = data.projects.filter((p) => !p.archived)
  const left =
    !hidden.includes("My tasks") || !hidden.includes("Recent activity")
  const right =
    !hidden.includes("Upcoming deadlines") || !hidden.includes("Team")
  return (
    <>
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
            {overview
              ? greeting + ", " + data.viewer.name.split(" ")[0]
              : typeof view === "string"
                ? view
                : project?.name}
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
          {!(typeof view === "string" && taskViews.includes(view)) && (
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
      {project && (project.description || project.archived) && (
        <p className="text-sm wrap-anywhere text-muted-foreground">
          {project.archived && "Archived project. "}
          {project.description}
        </p>
      )}
      {project && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate("Projects")}
        >
          Manage projects
        </Button>
      )}
      {view === "Task list" && <TaskTable />}
      {view === "Calendar" && <CalendarView />}
      {view === "Timeline" && <TimelineView />}
      {view === "Projects" && <ProjectsView />}
      {view === "Settings" && (
        <>
          <Preferences />
          <SettingsView />
        </>
      )}
      {project && (
        <TaskList
          key={project.id}
          title="Project tasks"
          tasks={data.tasks.filter((t) => t.project === project.id)}
          showOwner
        />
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
    </>
  )
}
